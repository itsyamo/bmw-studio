"""Bake interior visibility in the retained cabin, pack only new geometry."""
from pathlib import Path
import argparse, base64, gzip, hashlib, json, struct
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from scipy.sparse import coo_array
from scipy.sparse.csgraph import connected_components
def components(p,i):
 uniq,r=np.unique(p.round(2),axis=0,return_inverse=True)
 corners=r.reshape(-1)[i]
 g=coo_array((np.ones(corners.size),(corners.flatten(),np.roll(corners,1,axis=1).flatten())),shape=(len(uniq),)*2)
 n,l=connected_components(g,directed=False)
 ids=l[corners[:,0]]
 return [np.flatnonzero(ids==j) for j in np.unique(ids)]

def parse(o):
 n=o['nv'];ofs=o['off'];q=np.frombuffer(b,'<u2',n*3,ofs).reshape((-1,3));P=(q/65535*np.array(o['sc'])+np.array(o['lo']))*1000
 ofs+=((n*6+3)&~3)+n*4
 uv=np.frombuffer(b,'<f4',n*2,ofs).reshape((-1,2)) if o.get('uv') else None
 if uv is not None:ofs+=n*8
 I=np.frombuffer(b,'<u2' if o['w']==2 else '<u4',o['ni'],ofs).reshape((-1,3))
 return P,I,uv

# Component IDs are local to the bundled, unaltered interior source file.
retire={
 'wheel':{'chrome':[8],'black':[79,86,87,91,92],'satin':[1,2,3,4,5],
          'stA':'all','stB':'all','stC':'all','carpet':[1,2,3,4],'grip':[1],'soft':'all'},
 'console':{'black':[57,60,61,80,81,82,88],'grip':[0],'boot':'all','knob':'all',
            'satin':[0,6,8,9,10],'chrome':[2,3,4,7,9]},
 'dash':{'chrome':[11,12,13],'gloss':[0],
         'black':[96,99,101,102,104,105,107,108,109,110,112,113,114,115,116,117,118,119,120,121,122,
                  123,124,125,126,127,128,129,130,131,132,133,134,135,136,138,139,142,143],
         'leather':[22,23,24,25,26]},
 'doors':{'black':[68,69,70,71,72,73,74,76,77,78,95,97],'chrome':[0,1,5,6],'badge':'all'}
}
def relight_perforations():
 # The three perforated inserts on the front cushions used to be lit
 # from below. Sample the upholstery at each vertex of the inset.
 from scipy.spatial import cKDTree
 def field(name):
  m=next(x for x in data['parts'] if x['m']==name)
  p,_,_=parse(m);n=len(p)
  q=np.frombuffer(b,'i1',4*n,m['off']+((6*n+3)&~3)).reshape((n,4))
  return p,q.astype('d')
 p,n=field('perf');v,values=field('seat')
 mask=np.flatnonzero((p[:,1]<520)&(n[:,1]<0))
 valid=(v[:,1]<550)&(values[:,1]>65)
 d,i=cKDTree(v[valid]).query(p[mask],k=6)
 weights=(.2+d)**-2
 lighting=(np.sum(weights*values[valid][i,3],axis=1)/weights.sum(1)).clip(36,86)
 return np.column_stack([mask,np.rint(lighting)]).astype(int).tolist()
def ranges(a):
 if not len(a):return []
 q=np.flatnonzero(np.diff(a)>1)
 return list(zip((a[np.r_[0,q+1]]*3).tolist(),((a[np.r_[q,len(a)-1]]+1)*3).tolist()))
def load():
 car=[];remove={}
 for o in data['parts']:
  name=o['m']
  p,i,_=parse(o)
  cuts=[retire[stage][name] for stage in stages if name in retire[stage]]
  if cuts:
   if 'all' in cuts: rm=np.arange(len(i))
   else:
    groups=components(p,i)
    rm=np.unique(np.concatenate([groups[index] for row in cuts for index in row]))
   remove[name]=dict(count=int(i.size),ranges=ranges(rm))
   keep=np.ones(len(i),bool);keep[rm]=False;i=i[keep]
  if not i.size:continue
  if name in ['seat','seatb','spine','perf','badge']:
   for sign in [-1,1]:
    v=p.copy();v[:,2]=sign*(372-v[:,2])
    car.append(v[i])
  else:car.append(p[i])
 return car,remove
def generated(r):
 off=r['offset'];n=r['n']
 def read(w,dtype='<f4'):
  nonlocal off
  a=np.frombuffer(buf,dtype,count=w,offset=off);off+=w*4;return a
 p=read(3*n).reshape((-1,3));N=read(3*n).reshape((-1,3))
 tex=read(2*n).reshape((-1,2)) if r['uv'] else None
 I=read(r['i'],'<u4').reshape((-1,3))
 return p,N,tex,I
def visibility(P,N,samples):
 # Cosine-weighted hemispheres. Nearby occlusion and the brightness of
 # apertures between the pillars are separate terms. Locations are in mm.
 count=len(P)
 origin=(P+N*.18).astype('f')
 T=np.cross(N,np.where((np.abs(N[:,1])<.9)[:,None],[0,1,0],[1,0,0]))
 T/=np.maximum(1e-12,np.linalg.norm(T,axis=1)[:,None]);U=np.cross(N,T)
 light=np.zeros(count);ambient=np.zeros(count)
 for j in range(samples):
  k=(j+.5)/samples;a=j*2.39996322973
  d=(T*np.cos(a)+U*np.sin(a))*np.sqrt(k)+N*np.sqrt(1-k)
  distance=scene.run(origin,d.astype('f'),query='DISTANCE').astype('d')
  clear=np.clip((distance-.2)/82,0,1)**.55
  ambient+=clear
  trans=.29+.71*np.clip((distance-48)/645,0,1)
  window=np.clip(.27+.32*d[:,0]+.65*d[:,1]+.48*np.abs(d[:,2])+.14*np.maximum(0,-d[:,0]),.05,1)
  light+=clear*trans*window
 return np.sqrt(np.clip(.015+.172*ambient/samples+.49*light/samples,.008,.81))
def bake(p,n):
 N=n/np.maximum(1e-9,np.linalg.norm(n,axis=1)[:,None])
 out=[]
 for j in range(0,len(p),27000):
  out.append(visibility(p[j:j+27000],N[j:j+27000],args.rays))
 return np.concatenate(out)
def put(array):
 chunks.append(array.tobytes())
 chunks.append(bytes(-array.nbytes%4))
def save():
 for r,(p,n,uv,i) in zip(rows,meshes):
  lo=p.min(0);sc=np.maximum(.0001,p.max(0)-lo)
  wide=len(p)>65535
  h=dict(m=r['name'],nv=len(p),ni=i.size,lo=(lo*.001).tolist(),sc=(sc*.001).tolist(),w=wide,uv=r['uv'])
  a=bake(p,n)
  if args.verbose:print(r['name'],len(p),np.percentile(a,[10,50,90]).round(3))
  put(np.rint((p-lo)/sc*65535).astype('<u2'))
  put(np.rint(np.clip(n,-1,1)*32767).astype('<i2'))
  put(np.rint(a*255).astype('u1'))
  if uv is not None:put(np.rint(np.clip(uv,0,1)*65535).astype('<u2'))
  put(i.astype('<u4' if wide else '<u2'))
  meta['meshes'].append(h)
 header=json.dumps(meta,separators=(',',':')).encode()
 header+=b' '*(-len(header)%4)
 out=gzip.compress(struct.pack('<I',len(header))+header+b''.join(chunks),compresslevel=7,mtime=0)
 (root/'detail.bin').write_bytes(out)
 print(len(out),'bytes in detail.bin')
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('scratch',type=Path);cli.add_argument('--rays',type=int,default=64)
 cli.add_argument('--verbose',action='store_true')
 args=cli.parse_args()
 root=Path(__file__).resolve().parents[1]
 source=root.parent/'cabin.json'
 data=json.loads(source.read_text(encoding='utf8'))
 b=base64.b64decode(data['bin'])
 desc=json.loads((args.scratch/'meshes.json').read_text())
 buf=(args.scratch/'cockpit.bin').read_bytes()
 rows=desc['rows'];stages=desc['stages']
 car,remove=load();meshes=[generated(r) for r in rows]
 for row,(p,n,u,i) in zip(rows,meshes):
  if row['name'] not in ['letters','backlight','emboss']:car.append(p[i])
 scene=EmbreeScene();walls=TriangleMesh(scene,np.concatenate(car).astype('f'))
 meta={'mask':remove,'meshes':[],'stages':stages,'cushions':relight_perforations()}
 chunks=[]
 save()

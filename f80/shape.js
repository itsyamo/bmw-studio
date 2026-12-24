// Body-panel shading, shared by the F80 and E46 pages: puts the smoothed normals from normals.bin (made by shape-build.mjs) on the painted pieces.
// Without the file, or if it does not match the car, the pieces keep the normals they came with.
function smoothPanels(list,buf){if(!buf||buf.byteLength!==list.reduce((a,g)=>a+g.p.length/3*4,0))return;const q=new Int16Array(buf);let o=0;
  for(const g of list)for(let k=0;k<g.n.length;k+=3){let a=q[o++]/32767,b=q[o++]/32767;const z=1-Math.abs(a)-Math.abs(b);if(z<0)[a,b]=[(1-Math.abs(b))*(a<0?-1:1),(1-Math.abs(a))*(b<0?-1:1)];const l=Math.hypot(a,b,z)||1;g.n[k]=a/l;g.n[k+1]=b/l;g.n[k+2]=z/l}}

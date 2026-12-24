"""Mix four privately saved Sound effects into the three optional Roller loops.
python mix.py --ffmpeg /path/to/ffmpeg --road file.wav --e46 file.wav --f80 file.wav --g80 file.wav
All inputs are recordings from Sound. No synthesizer or online dependency.
"""
from pathlib import Path
import argparse, wave, subprocess
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import read,write

HOME=Path(__file__).resolve().parent
RATE=48000
LENGTH=12*RATE
def record(path,cut):
    sr,data=read(path)
    assert sr==RATE and data.shape==(LENGTH,2) and data.dtype==np.int16
    a=data.astype(float)/32768
    a=sosfilt(butter(2,cut,btype='highpass',fs=RATE,output='sos'),a,axis=0)
    # Use a slow linked stereo gain so the distant parts stay audible.
    rms=np.sqrt((a*a).reshape((-1,1200,2)).mean(axis=(1,2)))
    env=gaussian_filter1d(rms,10)
    gain=np.minimum(3.4,(env.max()/np.maximum(env,1e-6))**.58)
    return a*np.interp(np.arange(len(a)),600+1200*np.arange(len(gain)),gain)[:,None]
def layer(a,edits):
    dst=np.zeros((LENGTH,2))
    for src,end,at,duration,ramp in edits:
        count=round(duration*RATE)
        idx=np.linspace(src*RATE,min(len(a)-1,end*RATE),count)
        samples=np.column_stack([np.interp(idx,np.arange(len(c)),c) for c in a.T])
        time=np.linspace(0,duration,count)
        w=np.clip(np.minimum(time,duration-time)/ramp,0,1)
        dst[(round(at*RATE)+np.arange(count))%LENGTH]+=samples*(w*w*(3-2*w))[:,None]
    return dst
def normalize(a,target):
    return a*10**(target/20)/max(np.sqrt(np.mean(a*a)),1e-9)
def main():
    parser=argparse.ArgumentParser()
    for flag in ['road','e46','f80','g80','ffmpeg']:parser.add_argument('--'+flag,required=True)
    a=parser.parse_args()
    road=record(a.road,110)
    base=normalize(layer(road,[(.1,7.1,-.5,7,1),(4.43,11.43,5.5,7,1)]),-32)
    for car,edits in {
        'e46':[(2.2,11.99,-.8,10.33,1.05),(3.8,7.45,8.46,3.82,1.04)],
        'f80':[(.5,7.48,-.54,7.27,1.15),(.76,7.78,5.53,7.09,1.07)],
        'g80':[(.4,8.81,-2.12,8.3,1.02),(1.54,8.36,5.17,6.75,1.04)]
    }.items():
        src=record(getattr(a,car),41)
        motor=normalize(layer(src,edits),-21.6)
        mix=base+motor
        peak=np.abs(mix).max()
        mix*=min(1,.83/peak)
        save=HOME/'originals'/('roller-'+car+'.wav')
        write(save,RATE,np.rint(mix*32767).astype('<i2'))
        target=HOME/(car+'.mp3')
        subprocess.run([a.ffmpeg,'-hide_banner','-loglevel','error','-nostdin','-y','-i',str(save),
                        '-codec:a','libmp3lame','-q:a','2',str(target)],check=True)
        subprocess.run([a.ffmpeg,'-hide_banner','-loglevel','error','-xerror','-i',str(target),'-f','null','-'],check=True)
        print(car,target.stat().st_size,round(10*np.log10(np.mean(mix*mix)),2),'dBFS')
if __name__=='__main__':main()

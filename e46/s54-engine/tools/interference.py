"""Check the complete cycle and synchronized disassembly of one edition.

Launch from the engine directory. The slow scan is deliberately opt-in.
"""
import argparse
from pathlib import Path
import sys
import os
import csv
import subprocess

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'model'))
out=root/'work'

def run():
    ap=argparse.ArgumentParser()
    ap.add_argument('detail',choices=('web','full'))
    ap.add_argument('--sweep',action='store_true',help='Do the complete 580-pose scan, including the assembled state')
    ap.add_argument('--withdraw',action='store_true',help='Test all release events for continuous interference')
    args=ap.parse_args()
    os.environ['S54_DETAIL']=args.detail
    os.environ['DOTNET_CLI_TELEMETRY_OPTOUT']='1'
    os.environ['DOTNET_NOLOGO']='1'
    from check import assemble,collisions,compact,sweep
    from volume import volumes
    out.mkdir(exist_ok=True)
    result=volumes()
    print(result,flush=True)
    assert abs(result['clearance_cc']-51.5)<.1 and abs(result['compression']-11.5)<.02
    asm=assemble(7)
    asm.finish()
    if args.sweep:
        violations=sweep(asm,output=out/f'cycle-{args.detail}.csv')
    else:
        violations=collisions(asm)
        compact(asm,violations)
    if args.withdraw:
        from withdraw import generate
        project=root/'tools'/'travel'
        subprocess.run(['dotnet','build',str(project),'-c','Release','--nologo','-v:q'],check=True)
        exe=project/'bin'/'Release'/'net8.0'/'Travel.dll'
        data=out/f'travel-{args.detail}.bin'
        report=data.with_suffix('.csv')
        generate(asm,data)
        subprocess.run(['dotnet',str(exe),str(data),str(report)],check=True)
        with report.open(newline='',encoding='utf8') as f:
            if any(csv.DictReader(f)):raise SystemExit('Unexpected crossing in '+str(report))
    if violations:raise SystemExit(f'Found {len(violations)} overlapping pairs')

if __name__=='__main__':run()

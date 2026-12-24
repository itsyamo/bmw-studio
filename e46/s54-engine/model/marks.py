"""Simple engraving cutters, restricted to the location marks in BMW TIS
and training. No invented casting numbers, serials or manufacturer branding."""
from solids import *
STROKES={
 'E':[[(.95,1),(0,1),(0,0),(.95,0)],[(0,.52),(.8,.52)]],
 'A':[[(0,0),(.44,1),(.56,1),(1,0)],[(.2,.36),(.8,.36)]],
 '1':[[(.2,.77),(.61,1),(.61,0)],[(.2,0),(.98,0)]],
 '2':[[(.03,.75),(.16,.94),(.45,1),(.83,.93),(.98,.79),(.96,.62),(.02,0),(.98,0)]],
 '3':[[(.04,.92),(.39,1),(.78,.96),(.95,.79),(.86,.61),(.47,.53),(.84,.47),(.99,.28),(.9,.11),(.52,0),(.18,.04),(.01,.14)]],
 '4':[[(.8,0),(.8,1),(.04,.32),(1,.32)]],
 '5':[[(.98,1),(.1,1),(.05,.52),(.56,.59),(.88,.52),(.99,.27),(.88,.08),(.5,0),(.1,.06)]],
 '6':[[(.94,.94),(.6,1),(.26,.91),(.03,.62),(.06,.23),(.25,.04),(.62,0),(.93,.11),(.99,.33),(.78,.53),(.45,.55),(.04,.38)]],
 '7':[[(0,1),(.98,1),(.34,0)]]}
@lru_cache(None)
def punch(text,height=5.,depth=.46):
    chunks=[]
    width=height*.68
    for i,letter in enumerate(text):
        for line in STROKES[letter]:
            dots=[cyl(.067*height,depth,((x-.5)*width+(i-(len(text)-1)/2)*height,(y-.5)*height,0),n=8)
                  for x,y in line]
            chunks.extend(hull(a,b) for a,b in zip(dots,dots[1:]))
    return union(*chunks)

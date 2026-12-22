"""Mistakes in layout.py that are cheap to find before rendering. Every message says what to change."""
from geo import *
import itertools
def run(units):
    bad=[]
    for f,L in rooms.items():
        for a,b in itertools.combinations(L,2):
            A,B=np.array(a.poly,float),np.array(b.poly,float); lo=np.maximum(A.min(0),B.min(0)); hi=np.minimum(A.max(0),B.max(0))
            if (hi-lo<.05).any(): continue
            n=sum(inside(a.poly,x,y) and inside(b.poly,x,y) for x in np.linspace(lo[0]+.02,hi[0]-.02,24) for y in np.linspace(lo[1]+.02,hi[1]-.02,24))
            if n>2: bad.append(f'level {f}: rooms {a.name} and {b.name} overlap around x {lo[0]:.2f}..{hi[0]:.2f}, y {lo[1]:.2f}..{hi[1]:.2f}')
        seen=[r.name for r in L]
        for n in {n for n in seen if seen.count(n)>1}: bad.append(f'level {f}: two rooms are called {n}')
    for f,L in walls.items():
        for w in L:
            at=f"level {f} wall {w['a'].round(2).tolist()} to {w['b'].round(2).tolist()}"; q=sorted([(o['u']-o['w']/2,o['u']+o['w']/2,o['z0'],o['z1']) for o in w['ops']])
            for a,b,z0,z1 in q:
                if a<-.001 or b>w['L']+.001: bad.append(f'{at}: an opening runs past the end of the wall')
                if z1>FH-.15: bad.append(f'{at}: an opening is {z1:.2f} m high, the storey only {FH:.2f} m')
            for s,t in zip(q,q[1:]):
                if t[0]<s[1]-.001 and t[2]<s[3] and s[2]<t[3]: bad.append(f'{at}: two openings overlap')
    for f,L in walls.items():
        for v,w in itertools.combinations(L,2):
            if abs(v['d']@w['d'])<.999 or abs((w['a']-v['a'])@np.array((-v['d'][1],v['d'][0])))>.04: continue
            s=sorted(((w['a']-v['a'])@v['d'],(w['b']-v['a'])@v['d'])); n=min(s[1],v['L'])-max(s[0],0)
            if n>.35: bad.append(f"level {f}: the wall line {v['a'].round(2).tolist()} to {v['b'].round(2).tolist()} is drawn twice over {n:.2f} m")
    special={'glass','lit','led'}
    for n,u in units.items():
        used={q['mat'] for q in u.big}|set(u.props)|{m for d in u.dyn for m in d['parts']}
        for m in sorted(used): 
            if m not in MATS and m not in special and not m.startswith('cv:'): bad.append(f"part {n}: material '{m}' is not in materials.json")
    if bad: raise SystemExit('STOP: '+str(len(bad))+' mistake(s) in the description of the building\n  '+'\n  '.join(bad))

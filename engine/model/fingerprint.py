"""Knows which parts of the building changed since they were last rendered (out/fingerprint.json).
A part is one level (its unit name in project.json) or S, everything outside."""
import os,sys,json,hashlib,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build import units
from bakeorder import prop_iter
FP=os.path.dirname(os.path.abspath(__file__))+'/out/fingerprint.json'
def mark(u):
    h=hashlib.sha256(); r=lambda a,d:(np.round(np.asarray(a,float),d)+0.).tobytes()
    for q in u.big: h.update(q['mat'].encode()); h.update(r(q['P'],4)); h.update(r(q['lm'],5))
    for m,Q in prop_iter(u):
        h.update(m.encode())
        for x in Q: h.update(r(x[0],3))
    h.update(json.dumps(u.lights,default=lambda o:np.asarray(o,float).tolist()).encode()); return h.hexdigest()
def load(): return json.load(open(FP)) if os.path.exists(FP) else {}
def changed(): old=load(); return [n for n in units if old.get(n)!=mark(units[n])]
def stamp(names):
    d=load(); d.update({n:mark(units[n]) for n in names}); json.dump(d,open(FP,'w'),indent=1)
if __name__=='__main__':
    if '--stamp' in sys.argv: stamp(list(units))
    print('CHANGED='+','.join(changed()))

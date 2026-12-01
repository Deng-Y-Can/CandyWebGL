import sys,json
from pathlib import Path
import cadquery as cq
p=Path(sys.argv[1]); shapes=cq.importers.importStep(str(p)).vals();out=[];total=0
for i,s in enumerate(shapes):
 v,f=s.tessellate(.1,.15);total+=len(v)
 if total>500000 or len(f)>500000: raise ValueError('STEP tessellation budget exceeded')
 if v and f:out.append(dict(name=f'STEP part {i+1}',positions=[x for p in v for x in p.toTuple()],indices=[int(x) for tri in f for x in tri]))
if not out:raise ValueError('No tessellatable STEP faces')
Path(sys.argv[2]).write_text(json.dumps({'meshes':out,'unit':'mm'},allow_nan=False),encoding='utf-8')

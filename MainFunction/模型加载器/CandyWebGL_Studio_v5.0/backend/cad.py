"""Local CAD tessellation adapter. OCC converts actual B-Rep, not only explicit meshes."""
import sys,json,math
from pathlib import Path

def convert(path, tolerance=0.1, angular=0.15):
    ext=Path(path).suffix.lower()
    result=[]
    if ext=='.ifc':
        import ifcopenshell,ifcopenshell.geom
        f=ifcopenshell.open(path); settings=ifcopenshell.geom.settings(); settings.set('use-world-coords',True)
        for entity in f.by_type('IfcProduct'):
            if not entity.Representation: continue
            try: s=ifcopenshell.geom.create_shape(settings,entity)
            except RuntimeError: continue
            p=list(s.geometry.verts); i=list(s.geometry.faces)
            if p and i: result.append(dict(name=entity.Name or entity.GlobalId,positions=p,indices=i))
        unit='m'
    else:
        import cadquery as cq
        from OCP.IGESControl import IGESControl_Reader
        from OCP.IFSelect import IFSelect_RetDone
        if ext in ('.step','.stp'): shapes=cq.importers.importStep(str(path)).vals()
        elif ext in ('.igs','.iges'):
            reader=IGESControl_Reader()
            if reader.ReadFile(str(path))!=IFSelect_RetDone: raise ValueError('IGES read failed')
            reader.TransferRoots(); shapes=[cq.Shape.cast(reader.OneShape())]
        else: raise ValueError('Unsupported CAD extension')
        for j,s in enumerate(shapes):
            v,i=s.tessellate(tolerance,angular)
            if v and i: result.append(dict(name=f'CAD shape {j+1}',positions=[c for q in v for c in q.toTuple()],indices=[int(c) for face in i for c in face]))
        unit='mm'
    if not result: raise ValueError('No tessellatable faces')
    if sum(len(m['indices']) for m in result)>15_000_000: raise ValueError('CAD tessellation exceeds 5 million triangles; use coarser tolerance')
    return dict(meshes=result,unit=unit)
if __name__=='__main__':
    try:
        # OCC may log to stdout; write result separately.
        data=convert(sys.argv[1],float(sys.argv[3]),float(sys.argv[4])); Path(sys.argv[2]).write_text(json.dumps(data,allow_nan=False),encoding='utf-8')
    except Exception as e: print(str(e),file=sys.stderr); sys.exit(1)

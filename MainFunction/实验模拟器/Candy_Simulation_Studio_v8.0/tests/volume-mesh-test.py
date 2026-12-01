"""Real OpenCascade CAD meshing; optional conforming Gmsh test if installed."""
import sys, tempfile, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import cadquery as cq
from backend.volume_mesh import convert
from OCP.IGESControl import IGESControl_Writer
with tempfile.TemporaryDirectory() as d:
    solid=cq.Workplane('XY').box(30,30,10).cut(cq.Workplane('XY').box(10,10,20));p=Path(d)/'hole.step';cq.exporters.export(solid,str(p));r=convert(p,5,'voxel');assert r['unit']=='mm';assert abs(r['approximateVolume_mm3']-8000)<1e-6;assert abs(r['cadVolume_mm3']-8000)<1e-6
    assert all(not(-5<r['nodes'][t[0]][0]<5 and -5<r['nodes'][t[0]][1]<5) for t in r['tets'])
    print('OCC STEP hollow block:',len(r['nodes']),'nodes,',len(r['tets']),'tets; volume',r['approximateVolume_mm3'],'mm^3')
    p=Path(d)/'box.step';cq.exporters.export(cq.Workplane('XY').box(10,10,10),str(p));r=convert(p,5,'voxel');assert len(r['tets'])==48;assert abs(r['approximateVolume_mm3']-1000)<1e-6;print('OCC STEP box:',len(r['nodes']),'nodes,',len(r['tets']),'tets')
    try: import gmsh
    except (ImportError,OSError) as e: print('Gmsh SKIPPED: '+str(e))
    else:
        r=convert(p,5,'gmsh');assert r['tets'] and r['nodes'];print('Gmsh STEP mesh:',len(r['nodes']),len(r['tets']))

"""Run after pip install -r backend/requirements.txt. Uses generated B-Rep, not tessellated text."""
import sys,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend.cad import convert
import cadquery as cq
from OCP.IGESControl import IGESControl_Writer
with tempfile.TemporaryDirectory() as d:
    sphere=cq.Workplane('XY').sphere(3).val()
    step=Path(d)/'sphere.step';cq.exporters.export(sphere,str(step))
    r=convert(step);assert r['unit']=='mm' and len(r['meshes'][0]['indices'])>100
    print('STEP B-Rep sphere:',len(r['meshes'][0]['indices'])//3,'triangles')
    writer=IGESControl_Writer('MM',0);assert writer.AddShape(sphere.wrapped)
    iges=Path(d)/'sphere.iges';assert writer.Write(str(iges))
    r=convert(iges);assert r['unit']=='mm' and len(r['meshes'][0]['indices'])>100
    print('IGES curved sphere:',len(r['meshes'][0]['indices'])//3,'triangles')

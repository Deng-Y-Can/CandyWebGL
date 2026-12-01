"""Gmsh conforming CAD meshing (optional); OCC classified voxel fallback (approximate)."""
import sys, json, math
from pathlib import Path

def gmsh_mesh(path, size):
    import gmsh
    gmsh.initialize()
    try:
        gmsh.option.setNumber('General.Terminal', 0)
        gmsh.model.add('candy')
        gmsh.option.setString('Geometry.OCCTargetUnit', 'MM')
        gmsh.model.occ.importShapes(str(path)); gmsh.model.occ.synchronize()
        if not gmsh.model.getEntities(3): raise ValueError('CAD has no closed volume')
        gmsh.option.setNumber('Mesh.MeshSizeMin', size*.5)
        gmsh.option.setNumber('Mesh.MeshSizeMax', size)
        gmsh.option.setNumber('Mesh.ElementOrder', 1)
        gmsh.model.mesh.generate(3)
        ids, coords, _ = gmsh.model.mesh.getNodes()
        _, tet = gmsh.model.mesh.getElementsByType(4)
        if len(ids)>15000 or len(tet)>120000: raise ValueError('Mesh exceeds solver budget; increase element size')
        remap={int(v):i for i,v in enumerate(ids)}
        return dict(nodes=[[float(x) for x in coords[i:i+3]] for i in range(0,len(coords),3)],tets=[[remap[int(x)] for x in tet[i:i+4]] for i in range(0,len(tet),4)],method='Gmsh OCC conforming tetrahedral mesh',unit='mm')
    finally: gmsh.finalize()

def voxel_mesh(path,size):
    import cadquery as cq
    from OCP.BRepClass3d import BRepClass3d_SolidClassifier
    from OCP.gp import gp_Pnt
    from OCP.TopAbs import TopAbs_IN,TopAbs_ON
    from OCP.IGESControl import IGESControl_Reader
    from OCP.IFSelect import IFSelect_RetDone
    if Path(path).suffix.lower() in ('.iges','.igs'):
        reader=IGESControl_Reader()
        if reader.ReadFile(str(path))!=IFSelect_RetDone: raise ValueError('IGES read failed')
        reader.TransferRoots(); shapes=[cq.Shape.cast(reader.OneShape())]
    else: shapes=cq.importers.importStep(str(path)).vals()
    solids=[s for sh in shapes for s in sh.Solids()]
    if not solids: raise ValueError('CAD contains no closed solids')
    bs=[s.BoundingBox() for s in solids]; lo=[min(getattr(b,k+'min') for b in bs) for k in 'xyz']; hi=[max(getattr(b,k+'max') for b in bs) for k in 'xyz']
    n=[max(1,math.ceil((b-a)/size)) for a,b in zip(lo,hi)]
    if math.prod(n)>5000: raise ValueError('Voxel grid > 5000 cells; increase element size')
    d=[(b-a)/k for a,b,k in zip(lo,hi,n)]; cs=[BRepClass3d_SolidClassifier(s.wrapped) for s in solids];nodes=[];tets=[];lookup={};cells=0
    def node(i,j,k):
        key=(i,j,k)
        if key not in lookup:
            lookup[key]=len(nodes);nodes.append([lo[a]+key[a]*d[a] for a in range(3)])
        return lookup[key]
    for k in range(n[2]):
        for j in range(n[1]):
            for i in range(n[0]):
                p=gp_Pnt(*[lo[a]+([i,j,k][a]+.5)*d[a] for a in range(3)])
                inside=False
                for c in cs:
                    c.Perform(p,1e-8)
                    if c.State() in (TopAbs_IN,TopAbs_ON):inside=True;break
                if not inside: continue
                cells+=1
                a,b,c,e0,e,f,g,h=[node(i+x,j+y,k+z) for x,y,z in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]]
                tets.extend([[a,b,c,g],[a,c,e0,g],[a,e0,h,g],[a,h,e,g],[a,e,f,g],[a,f,b,g]])
    if not tets:raise ValueError('No occupied voxel; refine element size')
    return dict(nodes=nodes,tets=tets,unit='mm',method='OCC center-classified voxel tetrahedra (approximate boundary)',occupiedCells=cells,cellSize=d,approximateVolume_mm3=cells*math.prod(d),cadVolume_mm3=sum(s.Volume() for s in solids))

def convert(path,size,mode):
    if not math.isfinite(size) or size<=0:raise ValueError('Invalid mesh size')
    return gmsh_mesh(path,size) if mode=='gmsh' else voxel_mesh(path,size)
if __name__=='__main__':
    try: Path(sys.argv[2]).write_text(json.dumps(convert(sys.argv[1],float(sys.argv[3]),sys.argv[4]),allow_nan=False),encoding='utf8')
    except Exception as e: print(str(e),file=sys.stderr);sys.exit(1)

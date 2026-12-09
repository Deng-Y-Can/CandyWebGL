"""GLES3 rendering of Preview 9 geometry and open terrain profiles."""
from test_egl import *
import json,subprocess
ms=(root/'shared/mesh-core.js').read_text();extract=lambda s,k:re.search(r'const '+k+r'=`(.*?)`',s,re.S)[1];mp=link(extract(ms,'VS'),extract(ms,'FS'))
def gen(n):
 v=U();gl(n,None,I,P)(1,C.byref(v));return v.value
vao=gl('glBindVertexArray',None,U);vao(gen('glGenVertexArrays'));use=gl('glUseProgram',None,U);draw=gl('glDrawArrays',None,U,I,I);de=gl('glDrawElements',None,U,I,U,P);u1=gl('glUniform1f',None,I,F);u2=gl('glUniform2f',None,I,F,F);u3=gl('glUniform3f',None,I,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);clear=gl('glClear',None,U);bind=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,C.c_ssize_t,P,U);vb=gen('glGenBuffers');ib=gen('glGenBuffers');gl('glViewport',None,I,I,I,I)(0,0,w,h)
def read(name):
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100,name;im.save(root/'previews'/f'v110p10-{name}-gles.png');return im.tobytes()
def background():
 disable(0x0B71);disable(0x0BE2);use(bg);u1(loc(bg,b'aspect'),w/h);u1(loc(bg,b'theme'),0);u1(loc(bg,b'stars'),0);draw(4,0,3);clear(0x100)
code="global.window=global;for(const f of ['graphics-core','mesh-core','sandbox-core','simulation-core','open-terrain-core'])require('./shared/'+f+'.js');const G=StudioGraphics,S=StudioSandbox,O=StudioOpenTerrain,T=StudioSimulation;let out={};for(let k of ['shell','roman','hyperboloid','astroid','aizawa','pentacube'])out[k]=S[k]();out.custom=S.customSurface({fx:'2*u-1',fy:'sin(pi*u)*cos(pi*v)',fz:'2*v-1',segments:64});out.gyroidSolid=S.gyroidSolid();out.hydraulic=T.terrain(202610,48,1.35,'hydraulic',1800);out['terrain-delta']=O.tile(0,0,20261209,1.35,32,'delta');const c=T.newtonCradle();for(let i=0;i<180;i++)c.step(1/120,9.8,0,1,true);out.cradle=c.mesh();for(let k of ['classic','mixed','alpine','dunes','volcanic','canyon']){out['terrain-'+k]=O.tile(0,0,2026,1.35,32,k);for(let i=0;i<out['terrain-'+k].vertices.length;i+=6){out['terrain-'+k].vertices[i]=(out['terrain-'+k].vertices[i]-4)*.45;out['terrain-'+k].vertices[i+2]=(out['terrain-'+k].vertices[i+2]-4)*.45;}}for(let k in out){out[k].vertices=Array.from(out[k].vertices);out[k].indices=Array.from(out[k].indices);}out.vp=Array.from(G.multiply(G.perspective(Math.PI/4,1.5,.1,60),G.view(.45,.35,6)));console.log(JSON.stringify(out));"
data=json.loads(subprocess.check_output(['node','-e',code],cwd=root));vp=data.pop('vp');identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
for name,m in data.items():
 background();enable(0x0B71);use(mp);v=(F*len(m['vertices']))(*m['vertices']);ix=(U*len(m['indices']))(*m['indices']);bind(0x8892,vb);upload(0x8892,C.sizeof(v),v,0x88E4);bind(0x8893,ib);upload(0x8893,C.sizeof(ix),ix,0x88E4)
 for j in range(2):gl('glEnableVertexAttribArray',None,U)(j);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(j,3,0x1406,0,24,C.c_void_p(j*12))
 mat(loc(mp,b'model'),1,0,(F*16)(*identity));mat(loc(mp,b'mvp'),1,0,(F*16)(*vp));u3(loc(mp,b'tint'),.2,.76,.8);u3(loc(mp,b'light'),-3,5,6);u3(loc(mp,b'eye'),0,1,6)
 for k,v in dict(style=7 if m.get('lines') else 10 if name.startswith('terrain-') else 9,alpha=1,time=1,seaClip=-100,pbr=0,roughness=.45,metalness=.2,fog=0).items():u1(loc(mp,k.encode()),v)
 gl('glUniform4f',None,I,F,F,F,F)(loc(mp,b'environment'),0,1,0,['classic','mixed','alpine','dunes','volcanic','canyon','delta'].index(name[8:]) if name.startswith('terrain-') else 0);de(1 if m.get('lines') else 4,len(m['indices']),0x1405,None);read(name);print('PASS P10 actual mesh',name,flush=True)

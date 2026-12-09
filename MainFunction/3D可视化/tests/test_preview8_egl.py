"""Render GPU particles, warp/background lens and new meshes on actual Mesa GLES3."""
from test_egl import *
import json,subprocess
src=(root/'shared/webgl-core.js').read_text();extract=lambda s,k:re.search(r'const '+k+r'=`(.*?)`',s,re.S)[1]
ep=link(extract(src,'EV'),sh['PF']);us=(root/'shared/universe-explore-render.js').read_text();warp=link(sh['VS'],extract(us,'WARP'));sky=link(sh['VS'],extract(us,'BG'));ms=(root/'shared/mesh-core.js').read_text();mp=link(extract(ms,'VS'),extract(ms,'FS'))
def gen(n):
 v=U();gl(n,None,I,P)(1,C.byref(v));return v.value
vao=gl('glBindVertexArray',None,U);vao(gen('glGenVertexArrays'));use=gl('glUseProgram',None,U);draw=gl('glDrawArrays',None,U,I,I);de=gl('glDrawElements',None,U,I,U,P);u1=gl('glUniform1f',None,I,F);u2=gl('glUniform2f',None,I,F,F);u3=gl('glUniform3f',None,I,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);clear=gl('glClear',None,U);bind=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,C.c_ssize_t,P,U);vb=gen('glGenBuffers');ib=gen('glGenBuffers');gl('glViewport',None,I,I,I,I)(0,0,w,h)
def read(name):
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100,name;im.save(root/'previews'/f'v110p8-{name}-gles.png');return im.tobytes()
def background():
 disable(0x0B71);disable(0x0BE2);use(bg);u1(loc(bg,b'aspect'),w/h);u1(loc(bg,b'theme'),0);u1(loc(bg,b'stars'),0);draw(4,0,3);clear(0x100)
prev=None
for mode in range(1,5):
 background();use(ep)
 for k,v in dict(aspect=w/h,distance=3.7,size=7,height=h,maxSize=64,opacity=.85,emitterTime=2.3,emitterMode=mode,emitters=3,trailCount=6).items():u1(loc(ep,k.encode()),v)
 u2(loc(ep,b'rot'),.1,.35);u2(loc(ep,b'pan'),0,0);u3(loc(ep,b'colorA'),.2,.65,1);u3(loc(ep,b'colorB'),1,.35,.65);enable(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);draw(0,0,14000);out=read('gpu-emitter-'+str(mode));assert out!=prev;prev=out
print('PASS 4 GPU emitter modes, actual gl_VertexID point generation and pixels',flush=True)
disable(0x0BE2);use(sky)
for k,v in dict(aspect=w/h,fov=.57735,time=2,showStars=1,showNebula=1,skySeed=13).items():u1(loc(sky,k.encode()),v)
for k,v in {'right':[1,0,0],'up':[0,1,0],'back':[0,0,1],'lens':[0,0,0]}.items():u3(loc(sky,k.encode()),*v)
draw(4,0,3);before=read('sky-normal');u3(loc(sky,b'lens'),0,0,.13);draw(4,0,3);after=read('sky-lens');assert before!=after
use(warp);u1(loc(warp,b'aspect'),w/h);u1(loc(warp,b'time'),.5);u1(loc(warp,b'warp'),.5);enable(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);draw(4,0,3);assert after!=read('warp');print('PASS sky lens and warp actual pixels',flush=True)
code="global.window=global;for(const f of ['graphics-core','mesh-core','sandbox-core','simulation-core'])require('./shared/'+f+'.js');const G=StudioGraphics,S=StudioSandbox,T=StudioSimulation;let out={};for(let k of ['enneper','saddle','superellipsoid','dini','breather','rossler','thomas','lissajous'])out[k]=S[k]();for(let k of ['craters','mesa','archipelago','river','karst','badlands','caldera','rolling'])out[k]=T.terrain(2026,48,1.35,k);out.box=T.boxMesh();for(let k in out){out[k].vertices=Array.from(out[k].vertices);out[k].indices=Array.from(out[k].indices);}out.vp=Array.from(G.multiply(G.perspective(Math.PI/4,1.5,.1,60),G.view(.45,.35,6)));console.log(JSON.stringify(out));"
data=json.loads(subprocess.check_output(['node','-e',code],cwd=root));vp=data.pop('vp');identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
for name,m in data.items():
 background();enable(0x0B71);use(mp);v=(F*len(m['vertices']))(*m['vertices']);ix=(U*len(m['indices']))(*m['indices']);bind(0x8892,vb);upload(0x8892,C.sizeof(v),v,0x88E4);bind(0x8893,ib);upload(0x8893,C.sizeof(ix),ix,0x88E4)
 for j in range(2):gl('glEnableVertexAttribArray',None,U)(j);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(j,3,0x1406,0,24,C.c_void_p(j*12))
 mat(loc(mp,b'model'),1,0,(F*16)(*identity));mat(loc(mp,b'mvp'),1,0,(F*16)(*vp));u3(loc(mp,b'tint'),.2,.76,.8);u3(loc(mp,b'light'),-3,5,6);u3(loc(mp,b'eye'),0,1,6)
 for k,v in dict(style=7 if m.get('lines') else 9,alpha=1,time=1,seaClip=-100,pbr=0,roughness=.45,metalness=.2,fog=0).items():u1(loc(mp,k.encode()),v)
 de(1 if m.get('lines') else 4,len(m['indices']),0x1405,None);read(name);print('PASS actual mesh',name,flush=True)

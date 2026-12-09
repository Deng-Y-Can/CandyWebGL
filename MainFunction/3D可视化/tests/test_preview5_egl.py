"""用真实 GLES3 编译并绘制 V0.8 索引几何、太阳系和曼德尔球。不是浏览器 GPU 验收。"""
from test_egl import *
import subprocess,json
lod=os.environ.get("STUDIO_TEST_LOD")=="1"
scenes=json.loads(subprocess.check_output(['node',str(root/'tests/dump_preview5.js')]+(["--lod"] if lod else [])))
emitter=scenes.pop('emitter')
if lod:scenes={"terrain-lod":scenes["terrain"]}
meshsrc=(root/'shared/mesh-core.js').read_text();shader=lambda text,k:re.search(r'const '+k+r'=`(.*?)`',text,re.S)[1]
sky=link(sh['VS'],shader((root/'shared/open-terrain-core.js').read_text(),'SKY'));mp=link(shader(meshsrc,'VS'),shader(meshsrc,'FS'));bulb=link(sh['VS'],shader((root/'shared/geometry.js').read_text(),'BULB'))
use=gl('glUseProgram',None,U);draw=gl('glDrawArrays',None,U,I,I);draw_e=gl('glDrawElements',None,U,I,U,P);uniform1=gl('glUniform1f',None,I,F);uniform2=gl('glUniform2f',None,I,F,F);uniform3=gl('glUniform3f',None,I,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);mask=gl('glDepthMask',None,C.c_ubyte)
vao=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(vao));gl('glBindVertexArray',None,U)(vao);buffers=(U*2)();gl('glGenBuffers',None,I,P)(2,buffers);bind=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,C.c_ssize_t,P,U)
def screenshot(name):
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
 im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;im.save(root/'previews'/f'v110p{6 if lod else 5}-{name}-gles.png');print('PASS: actual GLES3 render',name,flush=True)
for name,batches in scenes.items():
 disable(0x0B71);disable(0x0BE2);disable(0x0B44);mask(1);use(bg);uniform1(loc(bg,b'aspect'),w/h);uniform1(loc(bg,b'time'),1);uniform1(loc(bg,b'theme'),0);uniform1(loc(bg,b'stars'),1);draw(4,0,3);
 if name.startswith('terrain'):
  use(sky);uniform1(loc(sky,b'aspect'),w/h);uniform1(loc(sky,b'pitch'),.16);uniform1(loc(sky,b'yaw'),.35);draw(4,0,3)
 gl('glClear',None,U)(0x100);use(mp);enable(0x0B71)
 for b in batches:
  m=b['m'];opt=b['opt'];verts=(F*len(m['vertices']))(*m['vertices']);indices=(U*len(m['indices']))(*m['indices']);bind(0x8892,buffers[0]);upload(0x8892,C.sizeof(verts),verts,0x88E4);bind(0x8893,buffers[1]);upload(0x8893,C.sizeof(indices),indices,0x88E4)
  for j in range(2):gl('glEnableVertexAttribArray',None,U)(j);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(j,3,0x1406,0,24,C.c_void_p(j*12))
  model=b['model'];vp=b['vp'];mvp=[sum(vp[k*4+r]*model[c*4+k] for k in range(4)) for c in range(4) for r in range(4)];mat(loc(mp,b'model'),1,0,(F*16)(*model));mat(loc(mp,b'mvp'),1,0,(F*16)(*mvp));
  for k,v in {'tint':opt.get('color',[.25,.7,1]),'light':opt.get('light',[-3,5,6]),'eye':opt.get('eye',[0,0,6])}.items():uniform3(loc(mp,k.encode()),*v)
  for k,v in {'style':opt.get('style',0),'alpha':opt.get('alpha',1),'time':opt.get('time',0),'seaClip':opt.get('seaClip',-100),'pbr':opt.get('pbr',0),'metalness':opt.get('metalness',0),'roughness':opt.get('roughness',.45),'fog':opt.get('fog',0)}.items():uniform1(loc(mp,k.encode()),v)
  uniform2(loc(mp,b'tileOffset'),*opt.get('tileOffset',[0,0]));draw_e(1 if m['lines'] else 4,len(m['indices']),0x1405,None)
 screenshot(name)

# Actual emitter points use the same point vertex/fragment shaders as the browser.
if lod:raise SystemExit(0)
disable(0x0B71);disable(0x0BE2);use(bg);uniform1(loc(bg,b'aspect'),w/h);uniform1(loc(bg,b'time'),2.3);uniform1(loc(bg,b'theme'),0);uniform1(loc(bg,b'stars'),1);draw(4,0,3);use(points);pb=(U*3)();gl('glGenBuffers',None,I,P)(3,pb)
for i,k in enumerate(['pos','col','style']):
 v=(F*len(emitter[k]))(*emitter[k]);bind(0x8892,pb[i]);upload(0x8892,C.sizeof(v),v,0x88E4);gl('glEnableVertexAttribArray',None,U)(i);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(i,2 if i==2 else 3,0x1406,0,0,None)
for k,v in {'aspect':w/h,'distance':3.7,'size':6,'height':h,'maxSize':64,'opacity':.75,'spin':0,'time':2.3,'twinkle':0}.items():uniform1(loc(points,k.encode()),v)
uniform2(loc(points,b'rot'),.1,.35);uniform2(loc(points,b'pan'),0,0);enable(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);draw(0,0,emitter['count']);screenshot('emitter')

"""Actual GLES3 shared-depth pixel test and sample rendering, separate from browser UI mock."""
from test_composition_egl import *
import subprocess
code='''global.window=global;global.parent=global;for(const k of ['project','graphics-core','composition-core','mesh-core','sandbox-core','particle-sources','animation-core','shader-core','live-core','live-render','world-core'])require('./shared/'+k+'.js');const C=StudioComposition,W=StudioWorld,G=StudioGraphics,p=C.validate(JSON.parse(require('fs').readFileSync('examples/composition-world-demo.json'))),s=p.scenes[0],t=1.25,cam=W.camera(s.camera,960,540),get=id=>p.assets.find(a=>a.id===id),data=s.layers.filter(l=>l.world&&l.asset!=='words').map(l=>{const a=get(l.asset),m=W.model(l.world,t,t,s.duration);if(a.work.module==='geometry'){const d=StudioSandbox[a.work.state.shape]();return {kind:'mesh',v:Array.from(d.vertices),i:Array.from(d.indices),model:Array.from(G.multiply(m,G.rotateY(G.identity(),t*a.work.state.speed*.3))),color:a.work.state.palette==='gold'?[1,.71,.28]:[.26,.86,.72]};}const q=StudioLive.particle(a.work),o=q.evaluate(t);return {kind:'points',pos:Array.from(q.pos),col:Array.from(q.cols),mvp:Array.from(G.multiply(cam.vp,m)),o};});let camera=W.camera({...C.cameraDefault(),pitch:0,yaw:0,distance:5},960,540),sphere=StudioMesh.sphere(),models=[-.8,.8].map(z=>Array.from(W.model({...C.worldDefault(),position:[0,0,z],scale:.65},0,0,1)));console.log(JSON.stringify({data,cam:{vp:Array.from(cam.vp),eye:cam.eye,light:cam.light},sphere:{v:Array.from(sphere.vertices),i:Array.from(sphere.indices)},test:{vp:Array.from(camera.vp),eye:camera.eye,light:camera.light,models},shader:StudioLiveRender.shaderSource(StudioShader.presets.rings),shaderState:get('rings').work.state}));'''
# StudioLiveRender initialization uses StudioLive, function references CompositionRender only when drawing.
d=json.loads(subprocess.check_output(['node','-e',code],cwd=root));
def program_file(file,vs,fs):
 s=(root/'shared'/file).read_text();return link(*[re.search(r'const '+k+r'=`(.*?)`',s,re.S)[1] for k in (vs,fs)])
mesh=program_file('mesh-core.js','VS','FS');point=program_file('live-render.js','POINT_VS','POINT_FS');text=program_file('world-text.js','VS','FS');shader=link(src('VS'),d['shader']);
vao=gl('glBindVertexArray',None,U);vgen=gl('glGenVertexArrays',None,I,P);bgen=gl('glGenBuffers',None,I,P);bbind=gl('glBindBuffer',None,U,U);bdata=gl('glBufferData',None,U,C.c_ssize_t,P,U);attr=gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P);attr_on=gl('glEnableVertexAttribArray',None,U);elements=gl('glDrawElements',None,U,I,U,P);mask=gl('glDepthMask',None,C.c_ubyte);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);u3=gl('glUniform3f',None,I,F,F,F);u4=gl('glUniform4f',None,I,F,F,F,F);clearcolor=gl('glClearColor',None,F,F,F,F);blendsep=gl('glBlendFuncSeparate',None,U,U,U,U);viewport=gl('glViewport',None,I,I,I,I)
fullscreen=U();vgen(1,C.byref(fullscreen));tex=texture();fbo=U();fgen(1,C.byref(fbo));fbind(0x8D40,fbo);attach(0x8D40,0x8CE0,0x0DE1,tex,0);rb=U();gl('glGenRenderbuffers',None,I,P)(1,C.byref(rb));gl('glBindRenderbuffer',None,U,U)(0x8D41,rb);gl('glRenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,w,h);gl('glFramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,rb);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
arrf=lambda x:np.ascontiguousarray(x,dtype=np.float32)
def matrix(pr,k,x):
 a=arrf(x);mat(loc(pr,k.encode()),1,0,a.ctypes.data)
def setup_buffer(data,attribute,size,stride=0,offset=0):
 a=arrf(data);b=U();bgen(1,C.byref(b));bbind(0x8892,b);bdata(0x8892,a.nbytes,a.ctypes.data,0x88E4);attr(attribute,size,0x1406,0,stride,offset);attr_on(attribute);return b
def upload_mesh(v,i):
 va=U();vgen(1,C.byref(va));vao(va);vb=setup_buffer(v,0,3,24,0);attr(1,3,0x1406,0,24,12);attr_on(1);a=np.array(i,np.uint32);eb=U();bgen(1,C.byref(eb));bbind(0x8893,eb);bdata(0x8893,a.nbytes,a.ctypes.data,0x88E4);return va,len(a)
def begin_world():
 fbind(0x8D40,fbo);viewport(0,0,w,h);disable(0xBE2);enable(0xB71);mask(1);clearcolor(0,0,0,0);clear(0x4100)
def mesh_draw(m,model,cam,color,style=9):
 use(mesh);vao(m[0]);enable(0xB71);disable(0xBE2);mask(1);matrix(mesh,'model',model);mvp=(arrf(cam['vp']).reshape(4,4).T@arrf(model).reshape(4,4).T).T;matrix(mesh,'mvp',mvp);u3(loc(mesh,b'tint'),*color);u3(loc(mesh,b'light'),*cam['light']);u3(loc(mesh,b'eye'),*cam['eye']);u1(loc(mesh,b'style'),style);u1(loc(mesh,b'alpha'),1);u1(loc(mesh,b'time'),1.25);u1(loc(mesh,b'seaClip'),-100);elements(4,m[1],0x1405,None)
def point_draw(pos,col,mvp,size,opacity):
 va=U();vgen(1,C.byref(va));vao(va);setup_buffer(pos,0,3);setup_buffer(col,1,3);use(point);matrix(point,'vp',mvp);u1(loc(point,b'size'),size);u1(loc(point,b'height'),min(w,h));u1(loc(point,b'opacity'),opacity);enable(0xB71);mask(0);enable(0xBE2);blendsep(0x302,0x303,1,0x303);draw(0,0,len(pos)//3);mask(1);disable(0xBE2)
def read_world():
 gl('glFinish',None)();raw=(C.c_ubyte*(w*h*4))();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;return np.frombuffer(bytes(raw),np.uint8).reshape(h,w,4).copy()
# two opaque spheres exactly aligned in image, nonintersecting in depth; reverse submission order.
cam=d['test'];sphere=upload_mesh(d['sphere']['v'],d['sphere']['i']);models=cam['models'];begin_world();mesh_draw(sphere,models[0],cam,[0,0,1],7);mesh_draw(sphere,models[1],cam,[1,0,0],7);a=read_world();begin_world();mesh_draw(sphere,models[1],cam,[1,0,0],7);mesh_draw(sphere,models[0],cam,[0,0,1],7);b=read_world();assert np.array_equal(a,b);assert a[h//2,w//2,0]==255 and a[h//2,w//2,2]==0 and a[0,0,3]==0
point_draw([0,0,-2],[0,1,0],cam['vp'],20,1);c=read_world();assert np.array_equal(b,c),'particle behind opaque surface must be rejected';point_draw([0,0,2],[0,1,0],cam['vp'],20,1);e=read_world();assert int(e[h//2,w//2,1])>int(b[h//2,w//2,1])+30;print('PASS real shared depth: reversed mesh order pixel-identical; rear particle rejected; front particle visible; transparent background')
# Actual sample shader and world objects, in one context and one depth target.
fbind(0x8D40,targets[0][1]);viewport(0,0,w,h);disable(0xB71);disable(0xBE2);vao(fullscreen);use(shader);s=d['shaderState'];u1(loc(shader,b'uTime'),s.get('time',0)+1.25*s.get('speed',1));u2(loc(shader,b'uResolution'),w,h);u2(loc(shader,b'uMouse'),.5,.5);u4(loc(shader,b'uParams'),*[s.get('p'+str(i),1) for i in range(4)]);u1(loc(shader,b'liveEV'),s.get('ev',0));u1(loc(shader,b'liveTone'),1);draw(4,0,3)
begin_world();for_mesh=[x for x in d['data'] if x['kind']=='mesh'];
for q in for_mesh:mesh_draw(upload_mesh(q['v'],q['i']),q['model'],d['cam'],q['color'])
# Actual character atlas and vertices exported from browser's application logic, not a screenshot.
fixture=root/'tests/v100rc21-logs/world-text-batch.json'
if fixture.is_file():
 t=json.loads(fixture.read_text());batch=t['text'];atlas=np.array(Image.open(io.BytesIO(base64.b64decode(t['atlas'].split(',',1)[1]))).convert('RGBA'))[::-1].copy();tx=U();gen(1,C.byref(tx));active(0x84C0);bind(0x0DE1,tx);teximage(0x0DE1,0,0x8058,atlas.shape[1],atlas.shape[0],0,0x1908,0x1401,atlas.ctypes.data)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 va=U();vgen(1,C.byref(va));vao(va)
 for i,n in enumerate([3,2,3,1]):setup_buffer(batch['attrs'][str(i)],i,n)
 use(text);matrix(text,'mvp',batch['mvp']);ui(loc(text,b'atlas'),0);enable(0xB71);mask(1);disable(0xBE2);before=read_world();draw(4,0,batch['n']);after=read_world();assert np.count_nonzero(np.any(before!=after,axis=2))>10;print('PASS actual glyph atlas / vertex data rendered with world depth shader')
else:print('NOTE glyph atlas fixture absent; text shader compiled only')
for q in d['data']:
 if q['kind']=='points':point_draw(q['pos'],q['col'],q['mvp'],q['o']['size'],q['o']['opacity'])
# Premultiplied transparent world texture composed over the background.
fbind(0x8D40,targets[0][1]);disable(0xB71);enable(0xBE2);blend(1,0x303);vao(fullscreen);use(lp);active(0x84C0);bind(0x0DE1,tex);ui(loc(lp,b'image'),0);u2(loc(lp,b'fit'),1,1);u2(loc(lp,b'offset'),0,0);u1(loc(lp,b'scale'),1);u1(loc(lp,b'opacity'),1);u1(loc(lp,b'key'),0);u1(loc(lp,b'nativeY'),1);u1(loc(lp,b'premul'),1);draw(4,0,3);disable(0xBE2);a=output(0);assert np.unique(a[:,:,:3]).size>100;Image.fromarray(a).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(root/'previews/v100rc21-world-gles.png');print('PASS actual GLES3 world sample with background composite')

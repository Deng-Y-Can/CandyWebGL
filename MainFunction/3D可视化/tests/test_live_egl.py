"""独立 GLES3 验证 RC2 实际 shader、点云、网格、FBO 合成与时间复现，不等同浏览器 GPU 端到端。"""
from test_composition_egl import *
import subprocess
code='''global.window=global;for(const k of ['graphics-core','mesh-core','sandbox-core','particle-sources','animation-core','shader-core','live-core','live-render'])require('./shared/'+k+'.js');const p=JSON.parse(require('fs').readFileSync('examples/lab-cosmic.json'));const lab=StudioLive.particle(p),frames=[0,.5].map(t=>{const o=lab.evaluate(t);return {pos:Array.from(lab.pos),col:Array.from(lab.cols),o}});console.log(JSON.stringify({shader:StudioLiveRender.shaderSource(StudioShader.presets.rings),mesh: {vertices:Array.from(StudioSandbox.mobius().vertices),indices:Array.from(StudioSandbox.mobius().indices)},frames}));'''
data=json.loads(subprocess.check_output(['node','-e',code],cwd=root))
source=(root/'shared/live-render.js').read_text();point=link(re.search(r'const POINT_VS=`(.*?)`',source,re.S)[1],re.search(r'const POINT_FS=`(.*?)`',source,re.S)[1]);shader=link(src('VS'),data['shader']);meshsrc=(root/'shared/mesh-core.js').read_text();mesh=link(*[re.search(r'const '+k+r'=`(.*?)`',meshsrc,re.S)[1] for k in ['VS','FS']]);print('PASS actual RC2 shader / point / mesh compile')
# 第三张颜色目标与独立深度附件，模拟共享上下文动态图层路径。
tex=texture();fbo=U();fgen(1,C.byref(fbo));fbind(0x8D40,fbo);attach(0x8D40,0x8CE0,0x0DE1,tex,0);rb=U();gl('glGenRenderbuffers',None,I,P)(1,C.byref(rb));gl('glBindRenderbuffer',None,U,U)(0x8D41,rb);gl('glRenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,w,h);gl('glFramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,rb);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
u4=gl('glUniform4f',None,I,F,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);u3=gl('glUniform3f',None,I,F,F,F)
# 绑定 VAO 与 VBO；矩阵用与公共列主序数学等价的计算。
def array(x):return np.asarray(x,np.float32)
def matrix(y=0,x=0,d=3.7):
 c,s=np.cos(y),np.sin(y);ry=np.array([[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]])
 c,s=np.cos(x),np.sin(x);rx=np.array([[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1]])
 v=np.eye(4);v[2,3]=-d;f=1/np.tan(np.pi/8);proj=np.array([[f/(w/h),0,0,0],[0,f,0,0],[0,0,-50.1/49.9,-10/49.9],[0,0,-1,0]])
 return array((proj@v@rx@ry).T.copy())
def buffer(a,attribute,stride=0,off=0):
 b=U();gl('glGenBuffers',None,I,P)(1,C.byref(b));gl('glBindBuffer',None,U,U)(0x8892,b);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,a.nbytes,a.ctypes.data,0x88E4);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(attribute,3,0x1406,0,stride,off);gl('glEnableVertexAttribArray',None,U)(attribute);return b
fullscreen=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(fullscreen));pv=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(pv));mv=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(mv));vao=gl('glBindVertexArray',None,U)
verts=array(data['mesh']['vertices']);indices=np.array(data['mesh']['indices'],np.uint32);vao(mv);buf=buffer(verts,0,24,0);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(1,3,0x1406,0,24,12);gl('glEnableVertexAttribArray',None,U)(1);ebo=U();gl('glGenBuffers',None,I,P)(1,C.byref(ebo));gl('glBindBuffer',None,U,U)(0x8893,ebo);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8893,indices.nbytes,indices.ctypes.data,0x88E4)
# GLSL FBO 输出按 nativeY=1 采样，防止上下翻转。每层绘制前后显式恢复状态。
def composite(target,texture_,mode,scale=1):
 fbind(0x8D40,target[1]);disable(0xB71);use(lp);vao(fullscreen);enable(0xBE2);blend(1,1 if mode=='add' else 0x301 if mode=='screen' else 0x303);active(0x84C0);bind(0x0DE1,texture_);ui(loc(lp,b'image'),0);u1(loc(lp,b'nativeY'),1);u2(loc(lp,b'fit'),1,1);u2(loc(lp,b'offset'),0,0);u1(loc(lp,b'scale'),scale);u1(loc(lp,b'opacity'),1);u1(loc(lp,b'key'),0);draw(4,0,3);disable(0xBE2)
def start():
 fbind(0x8D40,fbo);disable(0xB71);disable(0xBE2);gl('glDepthMask',None,C.c_ubyte)(1);gl('glClearColor',None,F,F,F,F)(0,0,0,1);clear(0x4100)
def render(t,i):
 start();use(shader);vao(fullscreen);u1(loc(shader,b'uTime'),t);u2(loc(shader,b'uResolution'),w,h);u2(loc(shader,b'uMouse'),.5,.5);u4(loc(shader,b'uParams'),1,1,1,1);u1(loc(shader,b'liveEV'),-.5);u1(loc(shader,b'liveTone'),1);draw(4,0,3);composite(targets[0],tex,'normal')
 start();use(mesh);vao(mv);enable(0xB71);model=array(np.eye(4));mvp=matrix(t*.5,.38,4.6);mat(loc(mesh,b'model'),1,0,model.ctypes.data);mat(loc(mesh,b'mvp'),1,0,mvp.ctypes.data);u3(loc(mesh,b'tint'),.26,.86,.72);u3(loc(mesh,b'light'),-3,5,6);u3(loc(mesh,b'eye'),0,0,6);u1(loc(mesh,b'style'),9);u1(loc(mesh,b'alpha'),1);u1(loc(mesh,b'time'),t);u1(loc(mesh,b'seaClip'),-100);gl('glDrawElements',None,U,I,U,P)(4,len(indices),0x1405,None);composite(targets[0],tex,'screen',.8)
 start();use(point);vao(pv);frame=data['frames'][i];a,b=array(frame['pos']),array(frame['col']);buffers=[buffer(a,0),buffer(b,1)];o=frame['o'];mvp=matrix(o['rot'][1],o['rot'][0],o['distance']);mat(loc(point,b'vp'),1,0,mvp.ctypes.data);u1(loc(point,b'size'),o['size']);u1(loc(point,b'height'),h);u1(loc(point,b'opacity'),o['opacity']);enable(0xBE2);blend(0x302,1);draw(0,0,len(a)//3);disable(0xBE2);composite(targets[0],tex,'add',.55);gl('glDeleteBuffers',None,I,P)(1,C.byref(buffers[0]));gl('glDeleteBuffers',None,I,P)(1,C.byref(buffers[1]));vao(fullscreen);return output(0)
a=render(0,0);b=render(.5,1);c=render(0,0);assert np.array_equal(a,c);assert np.mean(np.abs(a.astype(float)-b.astype(float)))>0.3;assert np.unique(a[:,:,:3]).size>100;Image.fromarray(a).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(root/'previews/v100rc2-live-0-gles.png');Image.fromarray(b).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(root/'previews/v100rc2-live-1-gles.png');print('PASS same-context FBO shader + rotating mesh + changing particle cloud, repeated time pixel-identical')

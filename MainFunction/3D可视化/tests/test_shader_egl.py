"""真实 Mesa GLES3：使用项目生成的片元源码和后处理，验证浮点目标与像素输出。"""
from test_egl import *
import subprocess,json
shaderfile=root/'shared/shader-core.js'
code="global.window=global;require(process.argv[1]);console.log(JSON.stringify(Object.fromEntries(Object.entries(StudioShader.presets).map(([k,v])=>[k,StudioShader.source(v)]))));"
sources=json.loads(subprocess.check_output(['node','-e',code,str(shaderfile)]))
visual=(root/'shared/visual-core.js').read_text();vs,ex,bl,co=[re.search(r'const '+k+r'=`(.*?)`',visual,re.S)[1] for k in ['VS','EXTRACT','BLUR','COMPOSITE']];extract,blur,composite=[link(vs,s) for s in [ex,bl,co]]
def gen(name):
 v=U();gl(name,None,I,C.POINTER(U))(1,C.byref(v));return v.value
bindtex=gl('glBindTexture',None,U,U);bindfb=gl('glBindFramebuffer',None,U,U);use=gl('glUseProgram',None,U);viewport=gl('glViewport',None,I,I,I,I);draw=gl('glDrawArrays',None,U,I,I);active=gl('glActiveTexture',None,U);u1=gl('glUniform1f',None,I,F);ui=gl('glUniform1i',None,I,I);u2=gl('glUniform2f',None,I,F,F);u4=gl('glUniform4f',None,I,F,F,F,F)
def target(width,height,fmt):
 t=gen('glGenTextures');bindtex(0x0DE1,t);gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,fmt,width,height,0,0x1908,0x140B if fmt==0x881A else 0x1401,None);param=gl('glTexParameteri',None,U,U,I)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 f=gen('glGenFramebuffers');bindfb(0x8D40,f);gl('glFramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,t,0);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
 return (f,t,width,height)
scene=target(w,h,0x881A);a=target(w//3,h//3,0x881A);b=target(w//3,h//3,0x881A);gl('glBindVertexArray',None,U)(gen('glGenVertexArrays'));gl('glDisable',None,U)(0x0BE2);gl('glDisable',None,U)(0x0B71)
def render_pass(p,dst,source,settings):
 bindfb(0x8D40,dst[0]);viewport(0,0,dst[2],dst[3]);use(p);active(0x84C0);bindtex(0x0DE1,source[1]);ui(loc(p,b'src'),0);settings(p);draw(4,0,3)
def read():
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;return Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
for name,source in sources.items():
 p=link(sh['VS'],source);bindfb(0x8D40,scene[0]);viewport(0,0,w,h);use(p);u1(loc(p,b'uTime'),1.7);u2(loc(p,b'uResolution'),w,h);u2(loc(p,b'uMouse'),.5,.5);u4(loc(p,b'uParams'),1,1,1,1);draw(4,0,3)
 render_pass(extract,a,scene,lambda p:u1(loc(p,b'threshold'),1));render_pass(blur,b,a,lambda p:u2(loc(p,b'direction'),1/a[2],0));render_pass(blur,a,b,lambda p:u2(loc(p,b'direction'),0,1/b[3]))
 def comp(p,exposure=.707,tone=1):
  active(0x84C1);bindtex(0x0DE1,a[1]);ui(loc(p,b'glow'),1)
  for key,val in {'strength':.55,'grade':.5,'exposure':exposure,'tone':tone}.items():u1(loc(p,key.encode()),val)
 render_pass(composite,(0,0,w,h),scene,comp);out=read();assert len(out.getcolors(w*h))>100;out.save(root/'previews'/f'v091-{name}-gles.png')
 render_pass(composite,(0,0,w,h),scene,lambda p:comp(p,.25,2));low=read();assert out.tobytes()!=low.tobytes();print('PASS: actual RGBA16F + four post passes + exposure/tone change',name,flush=True)
# Gray-Scott feedback programs: compile Buffer A + Image and render two ping-pong passes.
feedback=json.loads(subprocess.check_output(['node','-e',"global.window=global;require(process.argv[1]);console.log(JSON.stringify({buffer:StudioShader.source(StudioShader.feedback.reactionBuffer),image:StudioShader.source(StudioShader.feedback.reactionImage)}))",str(shaderfile)]))
pbuf=link(sh['VS'],feedback['buffer']);pimg=link(sh['VS'],feedback['image']);reactionScene=target(w,h,0x8058)
# Clear the previous-frame source to exercise deterministic seed initialization.
bindfb(0x8D40,b[0]);viewport(0,0,b[2],b[3]);gl('glClearColor',None,F,F,F,F)(0,0,0,1);gl('glClear',None,U)(0x4000)
front=b
for frame in range(260):
 dst=a if frame%2==0 else b;src=b if frame%2==0 else a
 bindfb(0x8D40,dst[0]);viewport(0,0,dst[2],dst[3]);use(pbuf);active(0x84C0);bindtex(0x0DE1,src[1]);ui(loc(pbuf,b'uBuffer'),0);u1(loc(pbuf,b'uTime'),frame/60);u2(loc(pbuf,b'uResolution'),dst[2],dst[3]);u2(loc(pbuf,b'uMouse'),.5,.5);u4(loc(pbuf,b'uParams'),1,1,1,1);draw(4,0,3);front=dst
bindfb(0x8D40,reactionScene[0]);viewport(0,0,w,h);use(pimg);active(0x84C0);bindtex(0x0DE1,front[1]);ui(loc(pimg,b'uBuffer'),0);u1(loc(pimg,b'uTime'),4.3);u2(loc(pimg,b'uResolution'),w,h);u2(loc(pimg,b'uMouse'),.5,.5);u4(loc(pimg,b'uParams'),1,1,1,1);draw(4,0,3)
rd=read();assert len(rd.getcolors(w*h))>100;rd.save(root/'previews'/'v110p10-reaction-diffusion-gles.png');print('PASS actual Gray-Scott Buffer A + Image feedback rendering',flush=True)
# Invalid user shader must fail on real compiler.
try:link(sh['VS'],'#version 300 es\ninvalid GLSL');raise RuntimeError('invalid shader accepted')
except AssertionError:print('PASS: real compiler rejects invalid GLSL')

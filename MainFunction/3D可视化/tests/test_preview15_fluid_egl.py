"""实际 GLES3 运行流体的全部计算通道，分别测试 RGBA16F 和 RGBA8 编码。"""
from test_egl import *
import subprocess,json,math
sources=json.loads(subprocess.check_output(['node','-e',"global.window=global;require(process.argv[1]);console.log(JSON.stringify(StudioFluid.sources))",str(root/'shared/fluid-core.js')]))
programs={k:link(sh['VS'],v) for k,v in sources.items()}
N=128
def gen(name):
 x=U();gl(name,None,I,P)(1,C.byref(x));return x.value
vao=gen('glGenVertexArrays');gl('glBindVertexArray',None,U)(vao)
bindfb=gl('glBindFramebuffer',None,U,U);bindtex=gl('glBindTexture',None,U,U);active=gl('glActiveTexture',None,U);use=gl('glUseProgram',None,U);viewport=gl('glViewport',None,I,I,I,I);draw=gl('glDrawArrays',None,U,I,I);u1=gl('glUniform1f',None,I,F);ui=gl('glUniform1i',None,I,I);u2=gl('glUniform2f',None,I,F,F);u3=gl('glUniform3f',None,I,F,F,F);param=gl('glTexParameteri',None,U,U,I);clear=gl('glClear',None,U);clearcolor=gl('glClearColor',None,F,F,F,F);gl('glDisable',None,U)(0x0BE2);gl('glDisable',None,U)(0x0B71)
for encoded in [0,1]:
 targets=[]
 def target(dye=False):
  t=gen('glGenTextures');f=gen('glGenFramebuffers');bindtex(0x0DE1,t);gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058 if encoded else 0x881A,N,N,0,0x1908,0x1401 if encoded else 0x140B,None)
  for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
  bindfb(0x8D40,f);gl('glFramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,t,0);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
  zero=128/255 if encoded and not dye else 0;clearcolor(zero,zero,0,1);clear(0x4000);targets.append((f,t));return (f,t)
 v=[target(),target()];d=[target(True),target(True)];p=[target(),target()];div=target();curl=target()
 def run(key,out,inputs,obstacle=0,**values):
  pr=programs[key];bindfb(0x8D40,out[0]);viewport(0,0,N if out[0] else w,N if out[0] else h);use(pr)
  for i,(k,a) in enumerate(inputs.items()):
   assert out!=a;active(0x84C0+i);bindtex(0x0DE1,a[1]);ui(loc(pr,k.encode()),i)
  for k,val in {'encoded':encoded,'texel':(1/N,1/N),'obstacle':obstacle,'obstacleTransform':(.62,.41,1.4),'obstacleAngle':.61,**values}.items():
   l=loc(pr,k.encode());(u2 if len(val)==2 else u3)(l,*val) if isinstance(val,(list,tuple)) else u1(l,val)
  draw(4,0,3)
 def swap(key,a,inputs,**vals):run(key,a[1],inputs,**vals);a.reverse()
 for i in range(12):
  t=i/30;swap('advect',v,{'src':v[0],'vel':v[0]},decay=.985)
  for j in range(2):
   a=t*.85+j*math.pi;settings={'center':(.5+.18*math.cos(a),.5+.19*math.sin(a)),'force':(-math.sin(a)*3.75,math.cos(a)*3.75),'radius':.035,'ink':(.064,.18,.4) if j==0 else (.348,.072,.32),'swirl':22.5}
   swap('impulse',v,{'src':v[0]},**settings);swap('ink',d,{'src':d[0]},**settings)
  run('curl',curl,{'vel':v[0]});swap('confine',v,{'src':curl,'vel':v[0]},swirl=.24);run('divergence',div,{'vel':v[0]})
  for _ in range(12):swap('pressure',p,{'src':p[0],'aux':div})
  swap('project',v,{'src':p[0],'vel':v[0]});run('divergence',div,{'vel':v[0]});run('curl',curl,{'vel':v[0]});swap('dye',d,{'src':d[0],'vel':v[0]},decay=.992)
  assert gl('glGetError',U)()==0
 run('display',(0,0),{'src':d[0]});gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
 im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;assert max(max(c) for c in im.getdata())>80;im.save(root/'previews'/('v110p15-fluid-ldr-gles.png' if encoded else 'v110p15-fluid-gles.png'));print('PASS: actual fluid passes, 12 steps, '+('RGBA8' if encoded else 'RGBA16F'),flush=True)
 for fire in [0,1]:
  run('volume',(0,0),{'src':d[0]},aspect=w/h,volumeDepth=.65,volumeAngle=.4,volumeTime=2.4,volumeFire=fire);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
  im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;im.save(root/'previews'/('v110p15-volume-'+str(encoded)+'-'+str(fire)+'-gles.png'));print('PASS volume reconstruction',encoded,fire,flush=True)
 for shape in [1,2,3,4]:
  # Obstacle boundary: run a short inlet stream around a fixed circular solid region.
  for i in range(16):
   swap('advect',v,{'src':v[0],'vel':v[0]},obstacle=shape,decay=.985)
   settings={'center':(.12,.5),'force':(4.2,0),'radius':.035,'ink':(.22,.45,.8),'swirl':0}
   swap('impulse',v,{'src':v[0]},obstacle=shape,**settings);swap('ink',d,{'src':d[0]},obstacle=shape,**settings)
   run('curl',curl,{'vel':v[0]},obstacle=shape);swap('confine',v,{'src':curl,'vel':v[0]},obstacle=shape,swirl=.24);run('divergence',div,{'vel':v[0]},obstacle=shape)
   for _ in range(12):swap('pressure',p,{'src':p[0],'aux':div},obstacle=shape)
   swap('project',v,{'src':p[0],'vel':v[0]},obstacle=shape);run('divergence',div,{'vel':v[0]},obstacle=shape);run('curl',curl,{'vel':v[0]},obstacle=shape);swap('dye',d,{'src':d[0],'vel':v[0]},obstacle=shape,decay=.992)
  run('display',(0,0),{'src':d[0]},obstacle=shape);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
  obs=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(obs.getcolors(w*h))>100;assert (shape not in [1,2,4]) or max(obs.getpixel((int(.62*w),int((1-.41)*h))))<100;obs.save(root/'previews'/('v110p15-fluid-obstacle-'+str(shape)+'-'+str(encoded)+'-gles.png'));print('PASS obstacle no-through boundary + pressure projection',encoded,shape,flush=True)
  for name,src,mode in [("velocity",v[0],1),("pressure",p[0],2),("vorticity",curl,2),("divergence",div,3)]:
   run("diagnostic",(0,0),{"src":src},obstacle=shape,diagnosticMode=mode);gl("glFinish",None)();gl("glReadPixels",None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl("glGetError",U)()==0;im=Image.frombytes("RGBA",(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert("RGB");assert len(im.getcolors(w*h))>2;im.save(root/"previews"/f"v110p15-{name}-{shape}-{encoded}-gles.png");print("PASS diagnostic",name,shape,encoded,flush=True)

for f,t in targets:gl('glDeleteFramebuffers',None,I,P)(1,C.byref(U(f)));gl('glDeleteTextures',None,I,P)(1,C.byref(U(t)))

"""Actual GLES3 compile and pixel rendering; browser control flow tested separately."""
from test_egl import *
import subprocess,json
D=json.loads(subprocess.check_output(['node',str(root/'tests/dump_preview7.js')]))
def shader(path,name):return re.search(r'const '+name+r'=`(.*?)`',(root/'shared'/path).read_text(),re.S)[1]
def gen(name):
 v=U();gl(name,None,I,P)(1,C.byref(v));return v.value
bind=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,C.c_ssize_t,P,U);vao=gl('glBindVertexArray',None,U);vao(gen('glGenVertexArrays'));use=gl('glUseProgram',None,U);draw=gl('glDrawArrays',None,U,I,I);viewport=gl('glViewport',None,I,I,I,I);active=gl('glActiveTexture',None,U);bindtex=gl('glBindTexture',None,U,U);bindfb=gl('glBindFramebuffer',None,U,U);u1=gl('glUniform1f',None,I,F);ui=gl('glUniform1i',None,I,I);u2=gl('glUniform2f',None,I,F,F);u3=gl('glUniform3f',None,I,F,F,F);u4=gl('glUniform4f',None,I,F,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);disable=gl('glDisable',None,U);enable=gl('glEnable',None,U);clear=gl('glClear',None,U);clearcolor=gl('glClearColor',None,F,F,F,F)
def read(name):
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;im.save(root/'previews'/('v110p7-'+name+'-gles.png'));return im.tobytes()
def target():
 t=gen('glGenTextures');bindtex(0x0DE1,t);gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,w//2,h//2,0,0x1908,0x1401,None)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gl('glTexParameteri',None,U,U,I)(0x0DE1,k,v)
 f=gen('glGenFramebuffers');bindfb(0x8D40,f);gl('glFramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,t,0);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5;clearcolor(0,0,0,1);clear(0x4000);return f,t
bp,ip=[link(sh['VS'],D['feedback'][k]) for k in ['buffer','image']];active(0x84C0);targets=[target(),target()];disable(0x0B71);disable(0x0BE2)
def pass_(p,fb,tex,W,H,t):
 bindfb(0x8D40,fb);viewport(0,0,W,H);use(p);bindtex(0x0DE1,tex);ui(loc(p,b'uBuffer'),0);u1(loc(p,b'uTime'),t);u2(loc(p,b'uResolution'),W,H);u2(loc(p,b'uMouse'),.5,.5);u4(loc(p,b'uParams'),1,1,1,1);draw(4,0,3)
first=None
for i in range(61):
 f,t=targets[1-i%2];pass_(bp,f,targets[i%2][1],w//2,h//2,i/30)
 if i in [0,60]:
  pass_(ip,0,t,w,h,i/30);out=read('feedback-'+str(i));assert first is None or first!=out;first=out
print('PASS actual RGBA8 feedback ping-pong and image pass',flush=True)
# Actual terrain mesh and instanced trees from project data.
mp=link(shader('mesh-core.js','VS'),shader('mesh-core.js','FS'));sp=link(sh['VS'],shader('open-terrain-core.js','SKY'));tp=link(shader('terrain-vegetation.js','VS'),shader('terrain-vegetation.js','FS'));base=gen('glGenBuffers');inst=gen('glGenBuffers');vbo=gen('glGenBuffers');ebo=gen('glGenBuffers');attr=gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P);ena=gl('glEnableVertexAttribArray',None,U);div=gl('glVertexAttribDivisor',None,U,U);drawE=gl('glDrawElements',None,U,I,U,P)
def buf(b,values,typ=F,target=0x8892):
 a=(typ*len(values))(*values);bind(target,b);upload(target,C.sizeof(a),a,0x88E4)
def attrs():
 for i in range(2):ena(i);attr(i,3,0x1406,0,24,C.c_void_p(i*12));div(i,0)
def mesh(m,origin,vp,env,style,offset=(0,0),soft=False):
 use(mp);buf(vbo,m['vertices']);attrs();buf(ebo,m['indices'],U,0x8893);model=[1,0,0,0,0,1,0,0,0,0,1,0,*origin,1];mvp=[sum(vp[k*4+r]*model[c*4+k] for k in range(4)) for c in range(4) for r in range(4)];mat(loc(mp,b'model'),1,0,(F*16)(*model));mat(loc(mp,b'mvp'),1,0,(F*16)(*mvp));u3(loc(mp,b'tint'),.17,.76,.85);u3(loc(mp,b'light'),*([x*1000 for x in env['sun']] if not soft else [-3,5,6]));u3(loc(mp,b'eye'),*([0,0,0] if not soft else [0,1,5]));u4(loc(mp,b'environment'),0 if soft else 1,env['day'],env['cloudiness'],0);u3(loc(mp,b'fogColor'),*env['fog']);u2(loc(mp,b'tileOffset'),*offset)
 for k,v in dict(style=style,alpha=1,time=1,seaClip=-.001,pbr=int(soft),roughness=.35,metalness=.2,fog=0 if soft else 1).items():u1(loc(mp,k.encode()),v)
 drawE(4,len(m['indices']),0x1405,None)
vao(gen('glGenVertexArrays'));treevao=gen('glGenVertexArrays');meshvao=gen('glGenVertexArrays');bindfb(0x8D40,0);viewport(0,0,w,h);disable(0x0B44)
for i,env in enumerate(D['env']):
 vao(meshvao);disable(0x0B71);use(sp);u1(loc(sp,b'aspect'),w/h);u1(loc(sp,b'pitch'),.16);u1(loc(sp,b'yaw'),.35);u4(loc(sp,b'environment'),1,env['day'],env['cloudiness'],0);u3(loc(sp,b'sunDir'),*env['sun']);u1(loc(sp,b'weatherTime'),4);draw(4,0,3);clear(0x100);enable(0x0B71)
 for t in D['tiles']:
  vao(meshvao);mesh(t['mesh'],t['origin'],D['vp'],env,10,t['offset']);mesh(D['water'],t['origin'],D['vp'],env,11,t['offset']);
  if not t['trees']:continue
  vao(treevao);use(tp);buf(base,D['tree']);attrs();buf(inst,t['trees']);ena(2);attr(2,4,0x1406,0,16,None);div(2,1);mat(loc(tp,b'vp'),1,0,(F*16)(*D['vp']));u3(loc(tp,b'origin'),*t['origin']);u3(loc(tp,b'fogColor'),*env['fog']);u2(loc(tp,b'climate'),env['day'],env['cloudiness']);u1(loc(tp,b'time'),4);u1(loc(tp,b'sea'),0);gl('glDrawArraysInstanced',None,U,I,I,I)(4,0,len(D['tree'])//6,len(t['trees'])//4)
 out=read('terrain-'+str(i));assert i==0 or prev!=out;prev=out
print('PASS actual terrain sky, day/night, cloud and instanced tree render',flush=True)
vao(meshvao);disable(0x0B71);use(bg);u1(loc(bg,b'aspect'),w/h);u1(loc(bg,b'theme'),0);draw(4,0,3);clear(0x100);enable(0x0B71);mesh(D['soft'],[0,.8,0],D['softVP'],D['env'][0],9,soft=True);read('soft-volume');print('PASS actual volume-constraint mesh render',flush=True)

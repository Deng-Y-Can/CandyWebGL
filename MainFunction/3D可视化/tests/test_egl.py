"""Optional Linux Mesa EGL shader check. Runs GLES3 compile/link and renders actual shader pixels, not a browser test."""
import ctypes as C, os, re, sys
from pathlib import Path
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
E=C.CDLL('libEGL.so.1');I=C.c_int;U=C.c_uint;F=C.c_float;P=C.c_void_p
root=Path(__file__).resolve().parents[1]
def ef(n,r,a):
 f=getattr(E,n);f.restype=r;f.argtypes=a;return f
def arr(*a):return (I*len(a))(*a)
d=ef('eglGetDisplay',P,[P])(None);i=I();j=I();assert ef('eglInitialize',I,[P,C.POINTER(I),C.POINTER(I)])(d,C.byref(i),C.byref(j)), 'EGL initialize failed'
assert ef('eglBindAPI',I,[U])(0x30A0)
cfg=P();n=I();assert ef('eglChooseConfig',I,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])(d,arr(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3038),C.byref(cfg),1,C.byref(n)) and n.value
w,h=960,640
surf=ef('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,cfg,arr(0x3057,w,0x3056,h,0x3038));ctx=ef('eglCreateContext',P,[P,P,P,C.POINTER(I)])(d,cfg,None,arr(0x3098,3,0x3038));assert ctx and surf and ef('eglMakeCurrent',I,[P,P,P,P])(d,surf,surf,ctx)
get=ef('eglGetProcAddress',P,[C.c_char_p]);
def gl(n,r,*a):
 p=get(n.encode());assert p,n;return C.CFUNCTYPE(r,*a)(p)
print('OpenGL ES renderer:',gl('glGetString',C.c_char_p,U)(0x1F01).decode())
def compile_shader(src,kind):
 s=gl('glCreateShader',U,U)(kind);v=C.c_char_p(src.encode());gl('glShaderSource',None,U,I,C.POINTER(C.c_char_p),P)(s,1,C.byref(v),None);gl('glCompileShader',None,U)(s);ok=I();gl('glGetShaderiv',None,U,U,C.POINTER(I))(s,0x8B81,C.byref(ok));msg=C.create_string_buffer(8192);gl('glGetShaderInfoLog',None,U,I,P,P)(s,8192,None,msg);assert ok.value,msg.value.decode();return s
def link(v,f):
 p=gl('glCreateProgram',U)();a=compile_shader(v,0x8B31);b=compile_shader(f,0x8B30);attach=gl('glAttachShader',None,U,U);attach(p,a);attach(p,b);gl('glLinkProgram',None,U)(p);ok=I();gl('glGetProgramiv',None,U,U,C.POINTER(I))(p,0x8B82,C.byref(ok));msg=C.create_string_buffer(8192);gl('glGetProgramInfoLog',None,U,I,P,P)(p,8192,None,msg);assert ok.value,msg.value.decode();return p
src=(root/'shared/webgl-core.js').read_text();sh={k:re.search(r'const '+k+r'=`(.*?)`',src,re.S)[1] for k in ('VS','BG','PV','PF')};taiji=re.search(r'gpu.make\(StudioGL.VS,`(.*?)`\)',(root/'modules/taiji.html').read_text(),re.S)[1];poem=(root/'shared/text-art.js').read_text();ps=[re.search(r'const '+k+r' = `(.*?)`',poem,re.S)[1].strip() for k in ['vsSource','fsSource']]
native=(root/'shared/render-engine.js').read_text();legacy={k:re.search(r'const '+k+r'=`(.*?)`',native,re.S)[1] for k in ('VERT','FRAG','BACK')};legacy_program=link(legacy['VERT'],legacy['FRAG']);link(sh['VS'],legacy['BACK']);print('PASS: migrated particle/drone vertex, fragment and gradient shaders');
bg=link(sh['VS'],sh['BG']);points=link(sh['PV'],sh['PF']);disk=link(sh['VS'],taiji);link(*ps);print('PASS: background, point cloud, Taiji, poetry shader compile and link')
# Render actual procedural Taiji shader, using same GLSL as browser module.
gl('glViewport',None,I,I,I,I)(0,0,w,h);gl('glUseProgram',None,U)(disk);loc=gl('glGetUniformLocation',I,U,C.c_char_p);gl('glUniform1f',None,I,F)(loc(disk,b'aspect'),w/h);gl('glUniform1f',None,I,F)(loc(disk,b'theme'),0);gl('glUniform3f',None,I,F,F,F)(loc(disk,b'angles'),.37,.42,.23);gl('glDrawArrays',None,U,I,I)(4,0,3);gl('glFinish',None)();raw=(C.c_ubyte*(w*h*4))();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
from PIL import Image
im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;assert im.getpixel((w//2,h//2))!=im.getpixel((5,5));print('PASS: actual Mesa GLES3 Taiji framebuffer has rendered geometry and varying colors')
if len(sys.argv)>1:im.save(sys.argv[1])
# 可选：用浏览器逻辑测试导出的实际宇宙数据，在 Mesa 上执行相同 GLSL。
if len(sys.argv)>3:
 import json
 batches=json.loads(Path(sys.argv[2]).read_text());use=gl('glUseProgram',None,U);uniform1=gl('glUniform1f',None,I,F);uniform2=gl('glUniform2f',None,I,F,F);draw=gl('glDrawArrays',None,U,I,I);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);blend=gl('glBlendFunc',None,U,U);mask=gl('glDepthMask',None,C.c_ubyte)
 use(bg);uniform1(loc(bg,b'aspect'),w/h);uniform1(loc(bg,b'time'),1);uniform1(loc(bg,b'theme'),0);uniform1(loc(bg,b'stars'),1);draw(4,0,3);gl('glClear',None,U)(0x100);use(points)
 vb=(U*3)();gl('glGenBuffers',None,I,C.POINTER(U))(3,vb)
 for batch in batches:
  N=batch['n'];o=batch['o'];sty=batch['s'] or [1,0]*N
  for index,data in enumerate((batch['p'],batch['c'],sty)):
   a=(F*len(data))(*data);gl('glBindBuffer',None,U,U)(0x8892,vb[index]);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(a),a,0x88E8);gl('glEnableVertexAttribArray',None,U)(index);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(index,2 if index==2 else 3,0x1406,0,0,None)
  for k,v in {'aspect':w/h,'distance':o.get('distance',3.7),'size':o.get('size',5),'height':h,'maxSize':255,'opacity':o.get('opacity',.85),'spin':o.get('spin',0),'time':o.get('time',0),'twinkle':o.get('twinkle',0)}.items():uniform1(loc(points,k.encode()),v)
  for k in ['rot','pan']:uniform2(loc(points,k.encode()),*o.get(k,[0,0]))
  enable(0xBE2);solid=o.get('solid',False);blend(0x0302,0x0303 if solid else 1);(enable if solid else disable)(0x0B71);mask(1 if solid else 0);draw(0,0,N);mask(1)
 gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');im.save(sys.argv[3]);assert len(im.getcolors(w*h))>100;print('PASS: real GLES3 point-cloud preview using actual JS data batches')
# V0.5.1: optional native particle/drone batch readback from actual editor-generated data.
# Example: NATIVE_BATCH_PREFIX=/tmp/native- python tests/test_egl.py
if os.environ.get('NATIVE_BATCH_PREFIX'):
 import json
 prefix=os.environ['NATIVE_BATCH_PREFIX'];use=gl('glUseProgram',None,U);loc=gl('glGetUniformLocation',I,U,C.c_char_p);uniform1=gl('glUniform1f',None,I,F);uniform3=gl('glUniform3f',None,I,F,F,F);uniform4=gl('glUniform4f',None,I,F,F,F,F);draw=gl('glDrawArrays',None,U,I,I)
 vbo=(U*4)();gl('glGenBuffers',None,I,C.POINTER(U))(4,vbo)
 for name in ['particles','drone']:
  batch=json.loads(Path(prefix+name+'.json').read_text());u=batch['uniforms'];n=batch['n'];assert n>0
  gl('glDisable',None,U)(0x0BE2);gl('glDisable',None,U)(0x0B71);gl('glClearColor',None,F,F,F,F)(.012,.025,.055,1);gl('glClear',None,U)(0x4100);use(legacy_program)
  for j,size in enumerate([3,3,1,3]):
   data=(F*len(batch['attrs'][str(j)]))(*batch['attrs'][str(j)]);assert len(data)==n*size;gl('glBindBuffer',None,U,U)(0x8892,vbo[j]);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(data),data,0x88E8);gl('glEnableVertexAttribArray',None,U)(j);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(j,size,0x1406,0,0,None)
  for k in ['rot','offset','scale']:uniform3(loc(legacy_program,k.encode()),*u[k])
  uniform4(loc(legacy_program,b'camera'),*u['camera'])
  for k in ['aspect','dpr','maxSize','pointScale','opacity','glow','time','mode','ambient']:uniform1(loc(legacy_program,k.encode()),w/h if k=='aspect' else u[k])
  gl('glEnable',None,U)(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);draw(0,0,n);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
  im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>10;im.save(root/'previews'/f'v055-{name}-gles.png');print('PASS: real GLES3 framebuffer from actual editor-generated data',name,n,'points')

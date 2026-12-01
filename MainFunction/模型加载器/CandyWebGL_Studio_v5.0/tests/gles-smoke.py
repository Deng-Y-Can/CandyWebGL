import ctypes as c, os, subprocess, json
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=c.CDLL('libEGL.so.1');P=c.c_void_p;I=c.c_int;U=c.c_uint;S=c.c_char_p

def egl(n,r,*a):
 f=getattr(E,n);f.restype=r;f.argtypes=a;return f
get=egl('eglGetDisplay',P,P);init=egl('eglInitialize',U,P,c.POINTER(I),c.POINTER(I));bind=egl('eglBindAPI',U,U);choose=egl('eglChooseConfig',U,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I));ctx=egl('eglCreateContext',P,P,P,P,c.POINTER(I));surf=egl('eglCreatePbufferSurface',P,P,P,c.POINTER(I));make=egl('eglMakeCurrent',U,P,P,P,P);proc=egl('eglGetProcAddress',P,S)
d=get(None);a=I();b=I();assert init(d,c.byref(a),c.byref(b)), 'egl init';assert bind(0x30A0);cfg=P();n=I();attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3038);assert choose(d,attrs,c.byref(cfg),1,c.byref(n)) and n.value;ct=ctx(d,cfg,None,(I*3)(0x3098,3,0x3038));su=surf(d,cfg,(I*5)(0x3057,64,0x3056,64,0x3038));assert ct and su and make(d,su,su,ct)
def gl(n,r,*a):
 p=proc(n.encode());assert p,n;return c.CFUNCTYPE(r,*a)(p)
root=Path(__file__).resolve().parents[1]
shader=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {vertex,fragment} from './src/core/shaders.js';import {postVertex,postFragment} from './src/engine/render-pipeline.js';console.log(JSON.stringify({vertex,fragment,postVertex,postFragment}))"],cwd=root))
print('GL',gl('glGetString',S,U)(0x1F02).decode());create=gl('glCreateShader',U,U);source=gl('glShaderSource',None,U,I,c.POINTER(S),P);compile=gl('glCompileShader',None,U);getiv=gl('glGetShaderiv',None,U,U,c.POINTER(I));info=gl('glGetShaderInfoLog',None,U,I,P,P);createp=gl('glCreateProgram',U);attach=gl('glAttachShader',None,U,U);link=gl('glLinkProgram',None,U);piv=gl('glGetProgramiv',None,U,U,c.POINTER(I));pinfo=gl('glGetProgramInfoLog',None,U,I,P,P)

def program(v,f,feedback=False):
 p=createp()
 for typ,txt in [(0x8B31,v),(0x8B30,f)]:
  sh=create(typ);text=S(txt.encode());source(sh,1,c.byref(text),None);compile(sh);ok=I();getiv(sh,0x8B81,c.byref(ok));buf=c.create_string_buffer(8192);info(sh,len(buf),None,buf);assert ok.value,buf.value;attach(p,sh)
 if feedback:
  gl('glTransformFeedbackVaryings',None,U,I,c.POINTER(S),U)(p,1,(S*1)(b'P'),0x8C8C)
 link(p);ok=I();piv(p,0x8B82,c.byref(ok));buf=c.create_string_buffer(8192);pinfo(p,len(buf),None,buf);assert ok.value,buf.value;return p
p=program(shader['vertex'],shader['fragment'],True);program(shader['postVertex'],shader['postFragment']);print('Model and post-process GLSL: compile/link passed')
use=gl('glUseProgram',None,U);use(p);loc=gl('glGetUniformLocation',I,U,S);F=c.c_float
ui=lambda k,v:gl('glUniform1i',None,I,I)(loc(p,k.encode()),v)
uf=lambda k,v:gl('glUniform1f',None,I,F)(loc(p,k.encode()),v)
u3=lambda k,x:gl('glUniform3f',None,I,F,F,F)(loc(p,k.encode()),*x)
mat=(F*16)(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);gl('glUniformMatrix4fv',None,I,I,c.c_ubyte,c.POINTER(F))(loc(p,b'vp'),1,0,mat)
vao=U();gl('glGenVertexArrays',None,I,c.POINTER(U))(1,c.byref(vao));gl('glBindVertexArray',None,U)(vao)
gen=gl('glGenTextures',None,I,c.POINTER(U));active=gl('glActiveTexture',None,U);bindtex=gl('glBindTexture',None,U,U);param=gl('glTexParameteri',None,U,U,I);tex2=gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P);tex3=gl('glTexImage3D',None,U,I,I,I,I,I,I,U,U,P)
def texture(unit,target):
 t=U();gen(1,c.byref(t));active(0x84C0+unit);bindtex(target,t);param(target,0x2801,0x2600);param(target,0x2800,0x2600);param(target,0x2802,0x812F);param(target,0x2803,0x812F);return t
texture(0,0x0DE1);tex2(0x0DE1,0,0x8058,1,1,0,0x1908,0x1401,(c.c_ubyte*4)(255,255,255,255))
texture(11,0x0DE1);tex2(0x0DE1,0,0x822E,64,64,0,0x1903,0x1406,(F*(64*64))(*([1]*(64*64))))
texture(14,0x806F);param(0x806F,0x8072,0x812F);gl('glPixelStorei',None,U,I)(0x0CF5,1);tex3(0x806F,0,0x8229,2,2,2,0,0x1903,0x1401,(c.c_ubyte*8)(*([200]*8)))
texture(15,0x0DE1);palette=(F*32)(1,0,0,0,0,1,0,0,0,0,1,0,.25,0,0,1,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0);tex2(0x0DE1,0,0x8814,8,1,0,0x1908,0x1406,palette)
ui('skinTex',15);ui('volumeTex',14);ui('opaqueDepth',11);ui('volumeMode',1);ui('gpuSkin',0);ui('clipAxis',-1);uf('opacity',1);uf('volumeThreshold',.1);uf('volumeOpacity',.1);u3('volumeMin',[-1,-1,-.5]);u3('volumeMax',[1,1,.5]);u3('eye',[0,0,2]);u3('volumeDir',[0,0,-1]);ui('orthoVolume',1)
# Render a proxy covering the viewport; verify non-black center pixel and depth termination.
gl('glViewport',None,I,I,I,I)(0,0,64,64);gl('glClearColor',None,F,F,F,F)(0,0,0,1);gl('glClear',None,U)(0x4000)
buf=U();gl('glGenBuffers',None,I,c.POINTER(U))(1,c.byref(buf));bindbuf=gl('glBindBuffer',None,U,U);bindbuf(0x8892,buf);verts=(F*9)(-1,-1,0,3,-1,0,-1,3,0);gl('glBufferData',None,U,c.c_ssize_t,P,U)(0x8892,c.sizeof(verts),verts,0x88E4);gl('glEnableVertexAttribArray',None,U)(0);gl('glVertexAttribPointer',None,U,I,U,c.c_ubyte,I,P)(0,3,0x1406,0,0,None);draw=gl('glDrawArrays',None,U,I,I);draw(0x0004,0,3);px=(c.c_ubyte*4)();gl('glReadPixels',None,I,I,I,I,U,U,P)(32,32,1,1,0x1908,0x1401,px);assert max(px[:3])>40,list(px);print('GPU ray-marching center RGBA:',list(px))
# Verify GPU vertex deformation via transform feedback of actual shader varying P.
ui('volumeMode',0);ui('gpuSkin',1);gl('glDisableVertexAttribArray',None,U)(0);attr=gl('glVertexAttrib4f',None,U,F,F,F,F);attr(11,0,0,0,0);attr(12,1,0,0,0);attr(13,.2,.3,.4,1);attr(14,0,1,0,0);out=U();gl('glGenBuffers',None,I,c.POINTER(U))(1,c.byref(out));bindbuf(0x8C8E,out);gl('glBufferData',None,U,c.c_ssize_t,P,U)(0x8C8E,12,None,0x88E8);gl('glBindBufferBase',None,U,U,U)(0x8C8E,0,out);gl('glEnable',None,U)(0x8C89);gl('glBeginTransformFeedback',None,U)(0);draw(0,0,1);gl('glEndTransformFeedback',None)();gl('glDisable',None,U)(0x8C89);ptr=gl('glMapBufferRange',P,U,c.c_ssize_t,c.c_ssize_t,U)(0x8C8E,0,12,1);assert ptr;v=list((F*3).from_address(ptr));gl('glUnmapBuffer',c.c_ubyte,U)(0x8C8E);assert all(abs(a-b)<1e-5 for a,b in zip(v,[.45,.3,.4])),v;assert gl('glGetError',U)()==0;print('GPU skin transform feedback:',v)

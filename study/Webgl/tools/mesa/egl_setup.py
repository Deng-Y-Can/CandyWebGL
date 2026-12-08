import ctypes as c, os
os.environ['EGL_PLATFORM']='surfaceless'; os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
e=c.CDLL('libEGL.so.1'); P=c.c_void_p; I=c.c_int; U=c.c_uint
def f(n,r,a):
 x=getattr(e,n); x.restype=r;x.argtypes=a;return x
get=f('eglGetDisplay',P,[P]); init=f('eglInitialize',U,[P,c.POINTER(I),c.POINTER(I)]); bind=f('eglBindAPI',U,[U]); choose=f('eglChooseConfig',U,[P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I)]); context=f('eglCreateContext',P,[P,P,P,c.POINTER(I)]); surface=f('eglCreatePbufferSurface',P,[P,P,c.POINTER(I)]); current=f('eglMakeCurrent',U,[P,P,P,P]); proc=f('eglGetProcAddress',P,[c.c_char_p]); error=f('eglGetError',U,[])
d=get(None); a=I();b=I();print('init',init(d,c.byref(a),c.byref(b)),a.value,b.value,hex(error()));print('bind',bind(0x30A0));config=P();n=I();attr=(I*9)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3038);print('choose',choose(d,attr,c.byref(config),1,c.byref(n)),n.value);ctx=context(d,config,None,(I*3)(0x3098,2,0x3038)); surf=surface(d,config,(I*5)(0x3057,32,0x3056,32,0x3038));print('context',ctx,surf,current(d,surf,surf,ctx),hex(error()));
def gl(n,r,*a):return c.CFUNCTYPE(r,*a)(proc(n.encode()))
print(gl('glGetString',c.c_char_p,U)(0x1F02))

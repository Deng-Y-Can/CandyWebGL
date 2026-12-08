"""Actual Mesa GLES 3 validation of original 2.1 shaders/mesh, edited shader, Uniform and restore.
This is not a browser WebGL integration test; the JavaScript transaction is checked separately.
"""
from pathlib import Path
import ctypes as c, re, sys, numpy as np
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[2]
exec((Path(__file__).resolve().parent/'egl_setup.py').read_text().replace('(I*9)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3038)','(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)').replace('(I*3)(0x3098,2,0x3038)','(I*3)(0x3098,3,0x3038)').replace('0x3057,32,0x3056,32','0x3057,320,0x3056,240'))
F=c.c_float; B=c.c_ubyte; Z=c.c_ssize_t
from functools import lru_cache
@lru_cache(None)
def f(n,r,*a):return gl('gl'+n,r,*a)
def call(n,r,types,*args):return f(n,r,*types)(*args)
def status(kind,o,enum):
 n=I();call('Get'+kind+'iv',None,[U,U,c.POINTER(I)],o,enum,c.byref(n));return n.value
def log(kind,o):
 b=c.create_string_buffer(4096);call('Get'+kind+'InfoLog',None,[U,I,c.POINTER(I),c.c_char_p],o,4096,None,b);return b.value.decode()
def shader(t,src,expect=True):
 o=call('CreateShader',U,[U],t);p=c.c_char_p(src.encode());call('ShaderSource',None,[U,I,c.POINTER(c.c_char_p),c.POINTER(I)],o,1,c.byref(p),None);call('CompileShader',None,[U],o);ok=status('Shader',o,0x8B81);assert bool(ok)==expect,log('Shader',o);return o
html=(ROOT/'2.1-平移旋转/index.html').read_text();vs=re.search(r'var vertexShaderSource = `([\s\S]*?)`;',html).group(1);fs=re.search(r'var fragmentShaderSource = `([\s\S]*?)`;',html).group(1);edited=fs.replace('outColor = u_color;','outColor = vec4(u_color.bgr, u_color.a);');data=np.array([float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',re.search(r'function setGeometry\(gl\)[\s\S]*?new Float32Array\(\[([\s\S]*?)\]\)',html).group(1))],np.float32)
def prog(src):
 a=shader(0x8B31,vs);b=shader(0x8B30,src);p=call('CreateProgram',U,[]);call('AttachShader',None,[U,U],p,a);call('AttachShader',None,[U,U],p,b);call('BindAttribLocation',None,[U,U,c.c_char_p],p,0,b'a_position');call('LinkProgram',None,[U],p);assert status('Program',p,0x8B82),log('Program',p);call('DeleteShader',None,[U],a);call('DeleteShader',None,[U],b);return p
original=prog(fs);changed=prog(edited);bad=shader(0x8B30,fs+'\nBROKEN',False);assert log('Shader',bad);print('Expected GLSL compiler rejection:',log('Shader',bad).strip());call('DeleteShader',None,[U],bad)
for p in [original,changed]:assert call('GetAttribLocation',I,[U,c.c_char_p],p,b'a_position')==0
v=U();b=U();call('GenVertexArrays',None,[I,c.POINTER(U)],1,c.byref(v));call('BindVertexArray',None,[U],v.value);call('GenBuffers',None,[I,c.POINTER(U)],1,c.byref(b));call('BindBuffer',None,[U,U],0x8892,b.value);call('BufferData',None,[U,Z,P,U],0x8892,data.nbytes,data.ctypes.data,0x88E4);call('EnableVertexAttribArray',None,[U],0);call('VertexAttribPointer',None,[U,I,U,B,I,P],0,2,0x1406,0,0,None);call('Viewport',None,[I,I,I,I],0,0,320,240);call('Disable',None,[U],0x0BD0)
def setu(p,n,vals):
 loc=call('GetUniformLocation',I,[U,c.c_char_p],p,n.encode());assert loc>=0,n
 a=np.array(vals,np.float32);call('Uniform'+str(len(vals))+'fv',None,[I,I,P],loc,1,a.ctypes.data)
def readu(p,n,k):
 loc=call('GetUniformLocation',I,[U,c.c_char_p],p,n.encode());a=(F*k)();call('GetUniformfv',None,[U,I,c.POINTER(F)],p,loc,a);return list(a)
call('UseProgram',None,[U],original)
for n,vv in [('u_resolution',[320,240]),('u_translation',[100,58]),('u_rotation',[0,1]),('u_color',[.10,.57,.52,1])]:setu(original,n,vv)
def render(p,override=None):
 call('UseProgram',None,[U],p)
 if p!=original:
  for n,k in [('u_resolution',2),('u_translation',2),('u_rotation',2),('u_color',4)]:setu(p,n,override if n=='u_color' and override else readu(original,n,k))
 call('ClearColor',None,[F,F,F,F],.05,.11,.13,1);call('Clear',None,[U],0x4000);call('DrawArrays',None,[U,I,I],4,0,len(data)//2);a=np.empty((240,320,4),np.uint8);call('ReadPixels',None,[I,I,I,I,U,U,P],0,0,320,240,0x1908,0x1401,a.ctypes.data);assert call('GetError',U,[])==0;call('UseProgram',None,[U],original);return a[::-1,:,:3].copy()
base=render(original);edit=render(changed);over=render(changed,[.85,.22,.12,1]);restore=render(original)
assert np.max(np.abs(base.astype(int)-restore.astype(int)))<=1;assert not np.array_equal(base,edit) and not np.array_equal(edit,over);assert np.allclose(readu(original,'u_color',4),[.10,.57,.52,1]);print('PASS: actual 2.1 shaders, 102 vertices, edited shader, Uniform replay/override, original restore within 1 LSB, zero GL error')
# RGBA8 FBO real readback
tex=U();fb=U();call('GenTextures',None,[I,c.POINTER(U)],1,c.byref(tex));call('BindTexture',None,[U,U],0xDE1,tex.value);call('TexImage2D',None,[U,I,I,I,I,I,U,U,P],0xDE1,0,0x8058,320,240,0,0x1908,0x1401,None);call('GenFramebuffers',None,[I,c.POINTER(U)],1,c.byref(fb));call('BindFramebuffer',None,[U,U],0x8D40,fb.value);call('FramebufferTexture2D',None,[U,U,U,U,I],0x8D40,0x8CE0,0xDE1,tex.value,0);assert call('CheckFramebufferStatus',U,[U],0x8D40)==0x8CD5;fbo=render(original);assert np.max(np.abs(base.astype(int)-fbo.astype(int)))<=1;call('BindFramebuffer',None,[U,U],0x8D40,0);print('PASS: RGBA8 FBO complete and same color readback')
canvas=Image.new('RGB',(652,540),'#102b33');d=ImageDraw.Draw(canvas)
for i,(label,pixels) in enumerate([('Original GLSL',base),('Edited fragment shader: BGR',edit),('Uniform override + edited shader',over),('Restored original (within 1 LSB)',restore)]):
 x=4+(i%2)*324;y=4+(i//2)*270;d.text((x+6,y+2),label,fill='#d8e8df');canvas.paste(Image.fromarray(pixels),(x,y+22))
output=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'previews/alpha10/mesa-shader-check.png';output.parent.mkdir(parents=True,exist_ok=True);canvas.save(output)

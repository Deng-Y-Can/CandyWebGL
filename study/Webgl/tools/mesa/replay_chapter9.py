from pathlib import Path
exec((Path(__file__).resolve().parent/'egl_setup.py').read_text().replace('(I*9)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3038)','(I*15)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3026,8,0x3038)').replace('(I*3)(0x3098,2,0x3038)','(I*3)(0x3098,3,0x3038)').replace('0x3057,32,0x3056,32','0x3057,800,0x3056,500'))
import numpy as np,json,sys, pathlib
from PIL import Image
F=c.c_float; B=c.c_ubyte; Z=c.c_ssize_t
const=dict(VERTEX_SHADER=0x8B31,FRAGMENT_SHADER=0x8B30,ARRAY_BUFFER=0x8892,STATIC_DRAW=0x88E4,DYNAMIC_DRAW=0x88E8,FLOAT=0x1406,TRIANGLES=4,LINES=1,POINTS=0,DEPTH_TEST=0xB71,BLEND=0xBE2,COLOR_BUFFER_BIT=0x4000,DEPTH_BUFFER_BIT=0x100,TEXTURE_2D=0xDE1,TEXTURE_CUBE_MAP=0x8513,TEXTURE_CUBE_MAP_POSITIVE_X=0x8515,TEXTURE0=0x84C0,RGBA8=0x8058,RGBA=0x1908,UNSIGNED_BYTE=0x1401,UNSIGNED_INT=0x1405,DEPTH_COMPONENT24=0x81A6,DEPTH_COMPONENT=0x1902,LINEAR=0x2601,NEAREST=0x2600,TEXTURE_WRAP_S=0x2802,TEXTURE_WRAP_T=0x2803,TEXTURE_WRAP_R=0x8072,TEXTURE_MIN_FILTER=0x2801,TEXTURE_MAG_FILTER=0x2800,CLAMP_TO_EDGE=0x812F,FRAMEBUFFER=0x8D40,DEPTH_ATTACHMENT=0x8D00,COLOR_ATTACHMENT0=0x8CE0,NONE=0,FRAMEBUFFER_COMPLETE=0x8CD5,SRC_ALPHA=0x302,ONE_MINUS_SRC_ALPHA=0x303,ONE=1,LEQUAL=0x203,LESS=0x201,POLYGON_OFFSET_FILL=0x8037)
# node trace needs numeric enum addition / bitwise operations; see trace generator.
from functools import lru_cache
@lru_cache(None)
def fn(n,r,*a):return gl('gl'+n,r,*a)
def call(n,r,types,*a):return fn(n,r,*types)(*a)
def checkobj(n,obj,pname):
 ok=I();call('Get'+n+'iv',None,[U,U,c.POINTER(I)],obj,pname,c.byref(ok));
 if not ok.value:
  buf=c.create_string_buffer(8192);call('Get'+n+'InfoLog',None,[U,I,c.POINTER(I),c.c_char_p],obj,8192,None,buf);raise RuntimeError(buf.value.decode())
SIMPLE={'bindVertexArray':('BindVertexArray',[U]),'bindBuffer':('BindBuffer',[U,U]),'enableVertexAttribArray':('EnableVertexAttribArray',[U]),'vertexAttribPointer':('VertexAttribPointer',[U,I,U,B,I,P]),'attachShader':('AttachShader',[U,U]),'deleteShader':('DeleteShader',[U]),'useProgram':('UseProgram',[U]),'uniform1f':('Uniform1f',[I,F]),'uniform1i':('Uniform1i',[I,I]),'activeTexture':('ActiveTexture',[U]),'bindTexture':('BindTexture',[U,U]),'texParameteri':('TexParameteri',[U,U,I]),'bindFramebuffer':('BindFramebuffer',[U,U]),'framebufferTexture2D':('FramebufferTexture2D',[U,U,U,U,I]),'readBuffer':('ReadBuffer',[U]),'viewport':('Viewport',[I,I,I,I]),'enable':('Enable',[U]),'disable':('Disable',[U]),'depthMask':('DepthMask',[B]),'clearColor':('ClearColor',[F,F,F,F]),'clear':('Clear',[U]),'drawArrays':('DrawArrays',[U,I,I]),'blendFunc':('BlendFunc',[U,U]),'depthFunc':('DepthFunc',[U]),'polygonOffset':('PolygonOffset',[F,F])}
SIMPLE.update({'bindRenderbuffer':('BindRenderbuffer',[U,U]),'renderbufferStorageMultisample':('RenderbufferStorageMultisample',[U,I,U,I,I]),'framebufferRenderbuffer':('FramebufferRenderbuffer',[U,U,U,U]),'blitFramebuffer':('BlitFramebuffer',[I,I,I,I,I,I,I,I,U,U]),'stencilMask':('StencilMask',[U]),'clearStencil':('ClearStencil',[I]),'stencilFunc':('StencilFunc',[U,I,U]),'stencilOp':('StencilOp',[U,U,U]),'generateMipmap':('GenerateMipmap',[U]),'bindBufferBase':('BindBufferBase',[U,U,U]),'uniformBlockBinding':('UniformBlockBinding',[U,U,U]),'bindTransformFeedback':('BindTransformFeedback',[U,U]),'beginTransformFeedback':('BeginTransformFeedback',[U]),'endTransformFeedback':('EndTransformFeedback',[])})
SIMPLE.update({'renderbufferStorage':('RenderbufferStorage',[U,U,I,I]),'drawElements':('DrawElements',[U,I,U,P]),'drawElementsInstanced':('DrawElementsInstanced',[U,I,U,P,I]),'drawArraysInstanced':('DrawArraysInstanced',[U,I,I,I]),'vertexAttribDivisor':('VertexAttribDivisor',[U,U]),'texStorage2D':('TexStorage2D',[U,I,U,I,I]),'texStorage3D':('TexStorage3D',[U,I,U,I,I,I]),'uniform2f':('Uniform2f',[I,F,F])})
folder=pathlib.Path(sys.argv[1]);dest=pathlib.Path(sys.argv[2]);dest.mkdir(exist_ok=True)
for file in sorted(folder.glob('*.json'),key=lambda x:tuple(map(int,x.stem.split('.')))):
 refs={};count=0;call('BindVertexArray',None,[U],0)
 for attr in range(16):call('DisableVertexAttribArray',None,[U],attr);call('VertexAttribDivisor',None,[U,U],attr,0)
 checks=0;captures=[];draws=0;shaders=0;programs=0
 # reset GL state between lesson traces
 for k in [0xBE2,0x8037,0xB44,0x0B90,0x8C89]:call('Disable',None,[U],k)
 call('DepthFunc',None,[U],0x201);call('DepthMask',None,[B],1);call('BindFramebuffer',None,[U,U],0x8D40,0)
 def cv(a):
  if isinstance(a,dict) and 'ref'in a:return refs[a['ref']]
  if isinstance(a,str) and a in const:return const[a]
  return a
 def arr(a):return np.array(a['data'],dtype={'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint32Array':np.uint32,'Uint16Array':np.uint16,'Int16Array':np.int16,'Int8Array':np.int8,'Int32Array':np.int32}[a['type']])
 for cmd in json.load(open(file)):
  k=cmd['k'];a=[cv(x) for x in cmd['args']];result=cmd.get('result');v=None
  try:
   if k=='createShader':v=call('CreateShader',U,[U],*a);shaders+=1
   elif k=='createProgram':v=call('CreateProgram',U,[]);programs+=1
   elif k in ['createVertexArray','createBuffer','createTexture','createFramebuffer','createRenderbuffer','createTransformFeedback']:
    id=U();call('Gen'+k[6:]+'s',None,[I,c.POINTER(U)],1,c.byref(id));v=id.value
   elif k=='shaderSource':s=c.c_char_p(a[1].encode());call('ShaderSource',None,[U,I,c.POINTER(c.c_char_p),c.POINTER(I)],a[0],1,c.byref(s),None)
   elif k=='compileShader':call('CompileShader',None,[U],a[0]);checkobj('Shader',a[0],0x8B81)
   elif k=='linkProgram':call('LinkProgram',None,[U],a[0]);checkobj('Program',a[0],0x8B82)
   elif k=='bindAttribLocation':call('BindAttribLocation',None,[U,U,c.c_char_p],a[0],a[1],a[2].encode())
   elif k=='texSubImage3D':
    data=arr(a[-1]);call('TexSubImage3D',None,[U,I,I,I,I,I,I,I,U,U,P],*a[:-1],data.ctypes.data)
   elif k=='getUniformBlockIndex':v=call('GetUniformBlockIndex',U,[U,c.c_char_p],a[0],a[1].encode());assert v!=0xFFFFFFFF
   elif k=='transformFeedbackVaryings':names=(c.c_char_p*len(a[1]))(*[x.encode() for x in a[1]]);call('TransformFeedbackVaryings',None,[U,I,c.POINTER(c.c_char_p),U],a[0],len(a[1]),names,a[2])
   elif k=='readPixels':
    if isinstance(a[6],int):call('ReadPixels',None,[I,I,I,I,U,U,P],*a[:6],a[6]);
    else:
     pixel=np.empty(4,np.uint8);call('ReadPixels',None,[I,I,I,I,U,U,P],*a[:6],pixel.ctypes.data);assert pixel[0]==2,list(pixel);print('sync picked pixel',list(pixel),flush=True)
   elif k=='fenceSync':v=call('FenceSync',P,[U,U],*a)
   elif k=='flush':call('Flush',None,[])
   elif k=='clientWaitSync':
    result_status=call('ClientWaitSync',U,[P,U,c.c_uint64],a[0],0,1000000000);assert result_status in (0x911A,0x911C),hex(result_status)
   elif k=='getBufferSubData':
    # GLES lacks WebGL getBufferSubData: use native mapped readback for actual byte verification.
    ptr=call('MapBufferRange',P,[U,Z,Z,U],a[0],a[1],4,1);assert ptr;data=list(c.string_at(ptr,4));assert call('UnmapBuffer',B,[U],a[0]);assert data[0]==2,data;print('PBO picked pixel',data,flush=True)
   elif k=='deleteSync':call('DeleteSync',None,[P],a[0])
   elif k=='getUniformLocation':v=call('GetUniformLocation',I,[U,c.c_char_p],a[0],a[1].encode())
   elif k=='bufferData':
    if isinstance(a[1],dict):data=arr(a[1]);sz=data.nbytes;ptr=data.ctypes.data
    else:sz=a[1];ptr=None
    call('BufferData',None,[U,Z,P,U],a[0],sz,ptr,a[2])
   elif k=='bufferSubData':data=arr(a[2]);call('BufferSubData',None,[U,Z,Z,P],a[0],a[1],data.nbytes,data.ctypes.data)
   elif k in ['uniform2fv','uniform3fv','uniform4fv']:
    data=np.array(a[1]['data'] if isinstance(a[1],dict) else a[1],np.float32);assert np.isfinite(data).all();call(k[0].upper()+k[1:],None,[I,I,P],a[0],1,data.ctypes.data)
   elif k=='uniformMatrix4fv':data=np.array(a[2]['data'] if isinstance(a[2],dict) else a[2],np.float32);assert np.isfinite(data).all();call('UniformMatrix4fv',None,[I,I,B,P],a[0],1,a[1],data.ctypes.data)
   elif k=='texImage2D':
    data=arr(a[8]) if a[8] is not None else None;call('TexImage2D',None,[U,I,I,I,I,I,U,U,P],*a[:8],data.ctypes.data if data is not None else None)
   elif k=='drawBuffers':data=(U*len(a[0]))(*[cv(x) for x in a[0]]);call('DrawBuffers',None,[I,c.POINTER(U)],len(a[0]),data)
   elif k=='checkFramebufferStatus':status=call('CheckFramebufferStatus',U,[U],a[0]);assert status==0x8CD5,hex(status);checks+=1
   elif k=='deleteProgram':call('DeleteProgram',None,[U],a[0])
   elif k in ['deleteVertexArray','deleteBuffer','deleteTexture','deleteFramebuffer','deleteRenderbuffer']:
    id=U(a[0]);call('Delete'+k[6:]+'s',None,[I,c.POINTER(U)],1,c.byref(id))
   elif k=='capture':
    data=np.empty((500,800,4),np.uint8);call('ReadPixels',None,[I,I,I,I,U,U,P],0,0,800,500,0x1908,0x1401,data.ctypes.data);pix=data[::-1,:,:3];unique=len(np.unique(pix.reshape(-1,3),axis=0));assert unique>1,unique;Image.fromarray(pix).save(dest/(file.stem+'-'+a[0]+'.png'));captures.append((a[0],unique))
   elif k in SIMPLE:
    name,types=SIMPLE[k];a=[0 if x is None and t==U else x for x,t in zip(a,types)];call(name,None,types,*a);draws+=k.startswith('draw')
   else:raise RuntimeError('unknown '+k)
   if result:refs[result['ref']]=v
   err=call('GetError',U,[]);assert err==0,hex(err)
  except Exception as ex:raise RuntimeError(f'{file.stem} call {count}: {k}: {ex}') from ex
  count+=1
 print(file.stem,'calls',count,'draws',draws,'shaders',shaders,'programs',programs,'FBO checks',checks,'captures',captures,flush=True)

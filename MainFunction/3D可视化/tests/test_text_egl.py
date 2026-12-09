"""Actual GLES3 shader and FBO execution using text geometry and atlas captured by the UI logic test.
Usage: DUMP_TEXT=/tmp/text.json python tests/test_native_logic.py; python tests/test_text_egl.py /tmp/text.json previews/v060-text-gles.png
"""
import sys, json, re, base64, io, ctypes as C
from pathlib import Path
# Use EGL helpers but avoid executing the earlier test's CLI render branches.
args=sys.argv[:];sys.argv=[sys.argv[0]]
from test_egl import gl,link,sh,bg,loc,w,h,U,I,F,P,raw,Image
sys.argv=args
root=Path(__file__).resolve().parents[1]
src=(root/'shared/visual-core.js').read_text();vs,ex,bl,co=[re.search(r'const '+k+r'=`(.*?)`',src,re.S)[1] for k in ['VS','EXTRACT','BLUR','COMPOSITE']];extract,blur,composite=[link(vs,s) for s in [ex,bl,co]]
print('PASS: 3 Bloom shaders compile/link')
if len(args)<3:raise SystemExit(0)
text=(root/'shared/text-art.js').read_text();pr=link(*[re.search(r'const '+k+r' = `(.*?)`',text,re.S)[1] for k in ['vsSource','fsSource']]);data=json.loads(Path(args[1]).read_text());b=data['batch'];im=Image.open(io.BytesIO(base64.b64decode(data['atlas'].split(',')[1]))).convert('RGBA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
def gen(name):
 v=U();gl(name,None,I,C.POINTER(U))(1,C.byref(v));return v.value
bindtex=gl('glBindTexture',None,U,U);bindfb=gl('glBindFramebuffer',None,U,U);use=gl('glUseProgram',None,U);viewport=gl('glViewport',None,I,I,I,I);draw=gl('glDrawArrays',None,U,I,I);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);active=gl('glActiveTexture',None,U);u1=gl('glUniform1f',None,I,F);ui=gl('glUniform1i',None,I,I);u2=gl('glUniform2f',None,I,F,F)
def tex(width,height,raw=None):
 t=gen('glGenTextures');bindtex(0x0DE1,t);gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,width,height,0,0x1908,0x1401,raw);param=gl('glTexParameteri',None,U,U,I)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 return t
def target(width,height,depth=False):
 t=tex(width,height);f=gen('glGenFramebuffers');bindfb(0x8D40,f);gl('glFramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,t,0)
 if depth:
  r=gen('glGenRenderbuffers');gl('glBindRenderbuffer',None,U,U)(0x8D41,r);gl('glRenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,width,height);gl('glFramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,r)
 assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
 return (f,t,width,height)
scene=target(w,h,True);a=target(w//3,h//3);c=target(w//3,h//3);atlas=tex(*im.size,C.c_char_p(im.tobytes()));vao=gen('glGenVertexArrays');gl('glBindVertexArray',None,U)(vao)
bindfb(0x8D40,scene[0]);viewport(0,0,w,h);disable(0x0BE2);disable(0x0B71);use(bg);u1(loc(bg,b'aspect'),w/h);u1(loc(bg,b'time'),0);u1(loc(bg,b'theme'),0);u1(loc(bg,b'stars'),.42);draw(4,0,3);gl('glClear',None,U)(0x100);use(pr)
for j,size in enumerate([3,2,3,2]):
 arr=(F*len(b['attrs'][str(j)]))(*b['attrs'][str(j)]);v=gen('glGenBuffers');gl('glBindBuffer',None,U,U)(0x8892,v);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(arr),arr,0x88E4);gl('glEnableVertexAttribArray',None,U)(j);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(j,size,0x1406,0,0,None)
# The captured viewport aspect is retained in the matrix; readback uses a matching framing ratio for the geometry.
mat=(F*16)(*b['vp']);gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P)(loc(pr,b'vp'),1,0,mat);active(0x84C0);bindtex(0x0DE1,atlas);ui(loc(pr,b'atlas'),0);u2(loc(pr,b'texel'),*b['texel']);u1(loc(pr,b'material'),b['material']);enable(0x0BE2);enable(0x0B71);gl('glBlendFunc',None,U,U)(0x0302,0x0303);draw(4,0,b['n']);assert gl('glGetError',U)()==0
# Four passes from the exact visual-core shader sources.
disable(0x0BE2);disable(0x0B71);empty=gen('glGenVertexArrays');gl('glBindVertexArray',None,U)(empty)
def render_pass(p,dst,source,settings):
 bindfb(0x8D40,dst[0]);viewport(0,0,dst[2],dst[3]);use(p);active(0x84C0);bindtex(0x0DE1,source[1]);ui(loc(p,b'src'),0);settings(p);draw(4,0,3)
render_pass(extract,a,scene,lambda p:u1(loc(p,b'threshold'),.57));render_pass(blur,c,a,lambda p:u2(loc(p,b'direction'),1/a[2],0));render_pass(blur,a,c,lambda p:u2(loc(p,b'direction'),0,1/c[3]))
def composite_settings(p):
 active(0x84C1);bindtex(0x0DE1,a[1]);ui(loc(p,b'glow'),1);u1(loc(p,b'strength'),.78);u1(loc(p,b'grade'),1)
render_pass(composite,(0,0,w,h),scene,composite_settings);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;out=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(out.getcolors(w*h))>100;assert sum(1 for r,g,b in out.getdata() if r>130 and g>70 and r>b*1.6)>100;out.save(args[2]);print('PASS: actual glyph atlas rendering + four Bloom FBO passes, readback',args[2])

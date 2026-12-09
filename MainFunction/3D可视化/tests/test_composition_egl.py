"""真实 Mesa GLES3：使用组合器实际 GLSL、FBO、混合模式和示例素材进行像素验证。"""
from test_egl import *
import json,io,base64,numpy as np
source=(root/'shared/composition-render.js').read_text();src=lambda k:re.search(r'const '+k+r'=`(.*?)`',source,re.S)[1]
lp=link(src('VS'),src('LAYER'));mp=link(src('VS'),src('MIX'))
w,h=960,540
bind=gl('glBindTexture',None,U,U);active=gl('glActiveTexture',None,U);gen=gl('glGenTextures',None,I,P);param=gl('glTexParameteri',None,U,U,I);teximage=gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P);fgen=gl('glGenFramebuffers',None,I,P);fbind=gl('glBindFramebuffer',None,U,U);attach=gl('glFramebufferTexture2D',None,U,U,U,U,I);use=gl('glUseProgram',None,U);u1=gl('glUniform1f',None,I,F);ui=gl('glUniform1i',None,I,I);u2=gl('glUniform2f',None,I,F,F);draw=gl('glDrawArrays',None,U,I,I);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);blend=gl('glBlendFunc',None,U,U);clear=gl('glClear',None,U)
def texture(data=None):
 t=U();gen(1,C.byref(t));bind(0x0DE1,t);teximage(0x0DE1,0,0x8058,w,h,0,0x1908,0x1401,data.ctypes.data if data is not None else None)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 return t
active(0x84C0);targets=[]
for i in range(2):
 t=texture();f=U();fgen(1,C.byref(f));fbind(0x8D40,f);attach(0x8D40,0x8CE0,0x0DE1,t,0);assert gl('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5;targets.append((t,f))
def solid(rgb):
 a=np.zeros((h,w,4),np.uint8);a[:,:,:3]=rgb;a[:,:,3]=255;return texture(a)
red,blue=solid((160,0,0)),solid((0,0,160))
def scene(layers,target):
 fbind(0x8D40,target[1]);gl('glViewport',None,I,I,I,I)(0,0,w,h);disable(0xB71);disable(0xBE2);gl('glClearColor',None,F,F,F,F)(0,0,0,1);clear(0x4000);use(lp);enable(0xBE2);gl('glBlendEquation',None,U)(0x8006);active(0x84C0);ui(loc(lp,b'image'),0)
 for t,l in layers:
  blend(1,1 if l.get('blend')=='add' else 0x301 if l.get('blend')=='screen' else 0x303);bind(0x0DE1,t);u2(loc(lp,b'fit'),1,1);u2(loc(lp,b'offset'),l.get('x',0),l.get('y',0));u1(loc(lp,b'scale'),l.get('scale',1));u1(loc(lp,b'opacity'),l.get('opacity',1));u1(loc(lp,b'key'),l.get('key',0));draw(4,0,3)
 disable(0xBE2)
def output(mix):
 fbind(0x8D40,0);use(mp);active(0x84C0);bind(0x0DE1,targets[0][0]);ui(loc(mp,b'first'),0);active(0x84C1);bind(0x0DE1,targets[1][0]);ui(loc(mp,b'second'),1);u1(loc(mp,b'amount'),mix);draw(4,0,3);gl('glFinish',None)();raw=(C.c_ubyte*(w*h*4))();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;active(0x84C0);return np.frombuffer(bytes(raw),np.uint8).reshape(h,w,4).copy()
scene([(red,{})],targets[0]);scene([(blue,{})],targets[1]);a=output(.5);assert np.allclose(a[h//2,w//2,:3],[80,0,80],atol=1)
scene([(red,{}),(blue,{'blend':'normal','opacity':.5})],targets[0]);a=output(0);assert np.allclose(a[h//2,w//2,:3],[80,0,80],atol=1)
for mode in ('add','screen'):
 scene([(red,{}),(blue,{'blend':mode,'opacity':.5})],targets[0]);a=output(0);assert np.allclose(a[h//2,w//2,:3],[160,0,80],atol=1)
dim=solid((20,20,20));scene([(red,{}),(dim,{'blend':'normal','key':.5})],targets[0]);a=output(0);assert np.allclose(a[h//2,w//2,:3],[160,0,0],atol=1)
scene([(red,{}),(blue,{'scale':.5,'x':.25})],targets[0]);a=output(0);assert np.allclose(a[h//2,10,:3],[160,0,0],atol=1) and np.allclose(a[h//2,int(w*.7),:3],[0,0,160],atol=1)
p=json.loads((root/'examples/composition-demo.json').read_text());textures={}
for asset in p['assets']:
 data=np.array(Image.open(io.BytesIO(base64.b64decode(asset['png'].split(',',1)[1]))).convert('RGBA'));textures[asset['id']]=texture(data)
for s,t in zip(p['scenes'],targets):scene([(textures[l['asset']],l) for l in s['layers'] if l['visible']],t)
a=output(0);assert np.unique(a[:,:,:3]).size>100;Image.fromarray(a).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(root/'previews'/'v100-composition-gles.png')
a=output(.5);assert np.unique(a[:,:,:3]).size>100;Image.fromarray(a).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(root/'previews'/'v100-crossfade-gles.png')
print('PASS real GLES3 compositor: normal/add/screen, brightness key, transform, FBO crossfade, actual sample textures')

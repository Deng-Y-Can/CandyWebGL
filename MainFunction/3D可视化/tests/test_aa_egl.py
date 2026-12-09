"""真实 GLES3：比较同一斜边图形关闭/开启方向性边缘抗锯齿后的像素。"""
from test_egl import *
import numpy as np
visual=(root/'shared/visual-core.js').read_text();src=lambda k:re.search(r'const '+k+r'=`(.*?)`',visual,re.S)[1]
p=link(src('VS'),src('COMPOSITE'))
# 生成阶梯状斜边及均匀区域，作为公共后处理输入纹理（测试素材，不是软件场景）。
a=np.zeros((h,w,4),dtype=np.uint8);a[:,:,3]=255;yy,xx=np.indices((h,w));a[:,:,:3]=np.where((xx>yy*.77+155)[:,:,None],240,12)
tex=U();gl('glGenTextures',None,I,P)(1,C.byref(tex));gl('glBindTexture',None,U,U)(0x0DE1,tex);gl('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,w,h,0,0x1908,0x1401,a.ctypes.data);param=gl('glTexParameteri',None,U,U,I)
for k,v in [(0x2801,0x2600),(0x2800,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
gl('glUseProgram',None,U)(p);u=gl('glUniform1f',None,I,F);gl('glUniform1i',None,I,I)(loc(p,b'src'),0);gl('glUniform1i',None,I,I)(loc(p,b'glow'),0)
for k,v in {'strength':0,'grade':0,'tone':0,'exposure':1}.items():u(loc(p,k.encode()),v)
def capture(aa):
 u(loc(p,b'aa'),aa);gl('glDrawArrays',None,U,I,I)(4,0,3);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;return np.frombuffer(bytes(raw),dtype=np.uint8).reshape(h,w,4).copy()
off,on=capture(0),capture(1);diff=np.any(off!=on,axis=2);assert 100<diff.sum()<w*h*.02;assert np.array_equal(off[10:20,10:20],on[10:20,10:20]);assert np.unique(on[:,:,0]).size>np.unique(off[:,:,0]).size
# 裁切局部并以最近邻放大，仅用于观察像素差异。
from PIL import ImageDraw
ims=[Image.fromarray(x).transpose(Image.Transpose.FLIP_TOP_BOTTOM).crop((380,315,426,361)).resize((368,368),Image.Resampling.NEAREST) for x in (off,on)]
out=Image.new('RGB',(752,404),(18,23,32));d=ImageDraw.Draw(out);d.text((8,8),'AA OFF / 8x pixels',fill='white');d.text((384,8),'AA ON / 8x pixels',fill='white');out.paste(ims[0],(4,32));out.paste(ims[1],(380,32));out.save(root/'previews'/'v094-edge-aa-gles.png');print('PASS real GLES3 edge AA: changed',int(diff.sum()),'pixels, flat areas unchanged')

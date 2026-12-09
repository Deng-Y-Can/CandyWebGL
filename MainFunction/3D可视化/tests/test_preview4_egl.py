"""Actual Mesa GLES3 pixel rendering of Preview 4's Taiji shapes/materials."""
from test_egl import *
use=gl('glUseProgram',None,U);u1=gl('glUniform1f',None,I,F);u3=gl('glUniform3f',None,I,F,F,F);draw=gl('glDrawArrays',None,U,I,I)
use(disk);images=[]
for shape in range(2):
 for mat in range(3):
  for k,v in {'aspect':w/h,'theme':0,'shape':shape,'material':mat}.items():u1(loc(disk,k.encode()),v)
  u3(loc(disk,b'angles'),.37,.42,.23);draw(4,0,3);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0
  im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;assert im.getpixel((w//2,h//2))!=im.getpixel((5,5));images.append(im);print('PASS Preview4 Taiji',shape,mat)
assert len(set(im.tobytes() for im in images))==6
sheet=Image.new('RGB',(w*3//2,h));
for i,im in enumerate(images):sheet.paste(im.resize((w//2,h//2)),(i%3*w//2,i//3*h//2))
sheet.save(root/'previews'/'v110p4-taiji-gles.png')

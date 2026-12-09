"""Render actual JS-generated spherical terrain in Mesa GLES3; not browser GPU acceptance."""
from test_egl import *
import json,subprocess
src=(root/'shared/planet-surface-render.js').read_text();shader=lambda k:re.search(r'const '+k+r'=`(.*?)`',src,re.S)[1]
sky=link(sh['VS'],shader('SKY'));terrain=link(shader('TV'),shader('TF'));data=json.loads(subprocess.check_output(['node',str(root/'tests/test_planet_surface.js'),'--dump']))
use=gl('glUseProgram',None,U);u1=gl('glUniform1f',None,I,F);u3=gl('glUniform3f',None,I,F,F,F);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);draw=gl('glDrawArrays',None,U,I,I);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P)
def uniforms(p,values):
 for k,v in values.items():
  l=loc(p,k.encode());u3(l,*v) if isinstance(v,list) else u1(l,v)
sun=[.75*x+.5*y-.2*z for x,y,z in zip(data["radial"],data["right"],data["back"])];skycolor=[.16,.39,.86];use(sky);disable(0x0B71);uniforms(sky,dict(aspect=w/h,fov=.57735,alt=data['alt'],air=.85,time=0,clouds=.95,seed=2.4,showStars=1,right=data['right'],up=data['up'],back=data['back'],radial=data['radial'],sun=sun,skyColor=skycolor));draw(4,0,3);gl('glClear',None,U)(0x100);enable(0x0B71);disable(0x0B44);use(terrain);uniforms(terrain,dict(eye=data['eye'],sun=sun,skyColor=skycolor,tint=[.22,.63,.92],radial=data['radial'],type=0,sea=data['sea'],air=.85,alt=data['alt'],time=0));mat(loc(terrain,b'vp'),1,0,(F*16)(*data['vp']))
vao=U();gl('glGenVertexArrays',None,I,C.POINTER(U))(1,C.byref(vao));gl('glBindVertexArray',None,U)(vao);buf=(U*2)();gl('glGenBuffers',None,I,C.POINTER(U))(2,buf)
for m in data['meshes']:
 a=(F*len(m['vertices']))(*m['vertices']);b=(U*len(m['indices']))(*m['indices']);gl('glBindBuffer',None,U,U)(0x8892,buf[0]);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(a),a,0x88E4);gl('glBindBuffer',None,U,U)(0x8893,buf[1]);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8893,C.sizeof(b),b,0x88E4)
 for i in range(2):gl('glEnableVertexAttribArray',None,U)(i);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(i,3,0x1406,0,24,C.c_void_p(i*12))
 gl('glDrawElements',None,U,I,U,P)(4,len(b),0x1405,None)
gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;assert im.getpixel((w//2,20))!=im.getpixel((w//2,h-20));im.save(root/'previews/v110-planet-surface-gles.png');print('PASS: terrain and atmosphere real GLES3 pixels',len(data['meshes']),'tiles')

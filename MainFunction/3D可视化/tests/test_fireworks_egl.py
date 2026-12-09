"""实际烟花粒子数据与公共点云 GLSL 绘制。"""
from test_egl import *
import subprocess,json
b=json.loads(subprocess.check_output(['node',str(root/'tests/dump_fireworks.js')]))
use=gl('glUseProgram',None,U);u1=gl('glUniform1f',None,I,F);u2=gl('glUniform2f',None,I,F,F);draw=gl('glDrawArrays',None,U,I,I)
gl('glDisable',None,U)(0x0BE2);gl('glDisable',None,U)(0x0B71);use(bg)
for k,v in {'aspect':w/h,'time':1.75,'theme':0,'stars':.7}.items():u1(loc(bg,k.encode()),v)
draw(4,0,3);use(points);vao=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(vao));gl('glBindVertexArray',None,U)(vao);vbo=(U*3)();gl('glGenBuffers',None,I,P)(3,vbo)
for i,data in enumerate([b['p'],b['c'],b['style']]):
 a=(F*len(data))(*data);gl('glBindBuffer',None,U,U)(0x8892,vbo[i]);gl('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(a),a,0x88E8);gl('glEnableVertexAttribArray',None,U)(i);gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(i,2 if i==2 else 3,0x1406,0,0,None)
for k,v in {'aspect':w/h,'distance':6,'size':15,'height':h,'maxSize':96,'opacity':.95,'spin':0,'time':0,'twinkle':0}.items():u1(loc(points,k.encode()),v)
u2(loc(points,b'rot'),.18,.35);u2(loc(points,b'pan'),0,0);gl('glEnable',None,U)(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);draw(0,0,b['n']);gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>100;im.save(root/'previews/v092-fireworks-gles.png');print('PASS: actual firework particle data and trails',b['n'])

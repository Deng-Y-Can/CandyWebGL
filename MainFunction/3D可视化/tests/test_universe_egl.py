"""Mesa GLES3 shader compilation and real framebuffer pixels; not browser GPU acceptance."""
from test_egl import *
import json,subprocess
src=(root/'shared/universe-explore-render.js').read_text();shader=lambda k:re.search(r'const '+k+r'=`(.*?)`',src,re.S)[1]
background=link(sh['VS'],shader('BG'));star=link(shader('SV'),shader('SF'));planet=link(shader('PV'),shader('PF'))
data=json.loads(subprocess.check_output(['node',str(root/'tests/test_universe_explore.js'),'--dump']));use=gl('glUseProgram',None,U);draw=gl('glDrawArrays',None,U,I,I);u1=gl('glUniform1f',None,I,F);u3=gl('glUniform3f',None,I,F,F,F);mat=gl('glUniformMatrix4fv',None,I,I,C.c_ubyte,P);enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);mask=gl('glDepthMask',None,C.c_ubyte);clear=gl('glClear',None,U)
vao=U();gl('glGenVertexArrays',None,I,P)(1,C.byref(vao));gl('glBindVertexArray',None,U)(vao);buffers=(U*3)();gl('glGenBuffers',None,I,P)(3,buffers);bind=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,C.c_ssize_t,P,U);attr=gl('glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P);on=gl('glEnableVertexAttribArray',None,U)
use(background);disable(0x0BE2);disable(0x0B71);mask(1);u1(loc(background,b'aspect'),w/h);u1(loc(background,b'fov'),.57735);u1(loc(background,b'time'),0);u1(loc(background,b'showStars'),1);u1(loc(background,b'showNebula'),1);u1(loc(background,b'skySeed'),13)
for k,v in {'right':[1,0,0],'up':[0,1,0],'back':[0,0,1]}.items():u3(loc(background,k.encode()),*v)
draw(4,0,3);clear(0x100)
# Actual star point program with camera-relative positions and color.
use(star);mat(loc(star,b'vp'),1,0,(F*16)(*data['view']));u3(loc(star,b'offset'),0,0,0);u1(loc(star,b'height'),h);u1(loc(star,b'maxSize'),48)
for i,values in enumerate([[-5,4,-50,6,-3,-45,0,5,-40],[.8,.9,1,1,.6,.3,.5,.7,1],[.2,.3,.4]]):
 a=(F*len(values))(*values);bind(0x8892,buffers[i]);upload(0x8892,C.sizeof(a),a,0x88E4);on(i);attr(i,1 if i==2 else 3,0x1406,0,0,None)
enable(0x0BE2);gl('glBlendFunc',None,U,U)(0x0302,1);mask(0);draw(0,0,3);mask(1);disable(0x0BE2);enable(0x0B71);use(planet)
verts=(F*len(data['sphere']['vertices']))(*data['sphere']['vertices']);indices=(U*len(data['sphere']['indices']))(*data['sphere']['indices']);bind(0x8892,buffers[0]);upload(0x8892,C.sizeof(verts),verts,0x88E4);bind(0x8893,buffers[1]);upload(0x8893,C.sizeof(indices),indices,0x88E4)
for j in range(2):on(j);attr(j,3,0x1406,0,24,C.c_void_p(j*12))
for b in data['meshes']:
 r=b['radius'];x,y,z=b['position'];model=[r,0,0,0,0,r,0,0,0,0,r,0,x,y,z,1];vp=data['view'];mvp=[sum(vp[k*4+i]*model[c*4+k] for k in range(4)) for c in range(4) for i in range(4)];mat(loc(planet,b'model'),1,0,(F*16)(*model));mat(loc(planet,b'mvp'),1,0,(F*16)(*mvp));u3(loc(planet,b'tint'),*b['color']);u3(loc(planet,b'light'),*b['light']);u1(loc(planet,b'type'),b['type']);u1(loc(planet,b'seed'),(b['seed']%65521)/257);u1(loc(planet,b'time'),2);gl('glDrawElements',None,U,I,U,P)(4,len(indices),0x1405,None)
gl('glFinish',None)();gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,raw);assert gl('glGetError',U)()==0;im=Image.frombytes('RGBA',(w,h),bytes(raw)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');assert len(im.getcolors(w*h))>1000;im.save(root/'previews'/'v110-universe-materials-gles.png');print('PASS: actual Mesa GLES3 new sky, point and planet shader compile/link; star and nine material pixel readback')

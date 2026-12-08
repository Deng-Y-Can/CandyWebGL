"""Real browser DOM + Canvas2D fixture test; deliberately mock WebGL, no GPU rendering claim.
Requires playwright. Optional --executable /path/to/chromium.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
FIXTURE = r'''<style>body{margin:0;background:#102329}#demo{width:640px;height:400px;display:block}</style><canvas id="demo" width="640" height="400"></canvas><script>
const original=HTMLCanvasElement.prototype.getContext;
const gl={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,FRAMEBUFFER:36160,DRAW_FRAMEBUFFER:36009,ACTIVE_ATTRIBUTES:35721,TRIANGLES:4,FLOAT:5126,UNSIGNED_SHORT:5123,COLOR_BUFFER_BIT:16384,RASTERIZER_DISCARD:35977,TRANSFORM_FEEDBACK_BUFFER:35982};
for(const n of ['shaderSource','attachShader','linkProgram','useProgram','bindBuffer','bufferData','bufferSubData','bindVertexArray','vertexAttribPointer','enableVertexAttribArray','uniformMatrix4fv','clear','drawElements','drawArrays','bindFramebuffer','viewport'])gl[n]=()=>{};
Object.assign(gl,{getUniformLocation:()=>({}),getProgramParameter:()=>2,getActiveAttrib:(p,i)=>({name:['aPos','aNormal'][i]}),getAttribLocation:(p,n)=>['aPos','aNormal'].indexOf(n),getExtension:()=>null});
HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?gl:original.call(this,type,...args)};
window.drawFixture=function(offscreen=false){const g=document.getElementById('demo').getContext('webgl2');let sh={},p={},vao={},fb=offscreen?{}:null;g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,640,400);g.clear(g.COLOR_BUFFER_BIT);g.shaderSource(sh,'layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;void main(){gl_Position=uVP*uModel*vec4(aPos,1);}');g.attachShader(p,sh);g.linkProgram(p);g.useProgram(p);const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(const n of ['uVP','uModel'])g.uniformMatrix4fv(g.getUniformLocation(p,n),false,I);g.bindVertexArray(vao);for(const [i,data] of [[0,[-.6,-.5,.1,.6,-.5,.1,0,.6,.1]],[1,[.6,0,.8,.6,0,.8,.6,0,.8]]]){g.bindBuffer(g.ARRAY_BUFFER,{});g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),35044);g.vertexAttribPointer(i,3,g.FLOAT,false,0,0);g.enableVertexAttribArray(i);}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,{});g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2]),35044);g.drawElements(g.TRIANGLES,3,g.UNSIGNED_SHORT,0);};
</script>'''

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--executable');args=ap.parse_args()
    with sync_playwright() as pw:
        kw={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
        if args.executable:kw['executable_path']=args.executable
        browser=pw.chromium.launch(**kw);page=browser.new_page(viewport={'width':960,'height':640});errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content(FIXTURE);page.add_style_tag(path=ROOT/'assets/geometry-debug.css');page.add_script_tag(path=ROOT/'assets/geometry-debug.js');page.evaluate('drawFixture()');page.locator('#candy-geometry summary').click()
        for key in ['axes','wire','points','normals','face']:page.locator(f'[data-f={key}]').click()
        page.wait_for_timeout(200)
        info=page.evaluate('''() => {let c=document.querySelector('#candy-geometry-overlay'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return {pixels:n,stats:document.querySelector('.cgd-stats').textContent,note:document.querySelector('.cgd-note').textContent,display:c.style.display,error:CandyGeometryDebug.states[0].debugError||null}}''')
        assert info['pixels']>100 and info['display']=='block' and '提交三角形 1' in info['stats'] and not info['error'],info
        print('PASS: real DOM controls, Canvas2D axes/wire/points/normals, static indexed draw; nontransparent pixels:',info['pixels'])
        page.evaluate('drawFixture(true)');page.wait_for_timeout(200);assert '离屏源几何' in page.locator('.cgd-note').text_content();print('PASS: offscreen source isolated preview')
        page.locator('[data-reset]').click();page.wait_for_timeout(120);assert page.locator('#candy-geometry-overlay').evaluate('(e)=>e.style.display')=='none';assert not errors,errors;print('PASS: reset hides overlay; no JS page errors');browser.close()
if __name__=='__main__': main()

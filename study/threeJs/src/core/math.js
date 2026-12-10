export function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
export function frameDelta(now,last){return last===null?0:clamp((now-last)/1000,0,.1);}
export function pixelRatio(dpr=1,cap=2){return clamp(Number.isFinite(dpr)?dpr:1,.5,cap);}
export function fitDistance(radius,fov,aspect,padding=1.15){const vertical=fov*Math.PI/360;const horizontal=Math.atan(Math.tan(vertical)*Math.max(.01,aspect));return Math.max(.1,radius)*padding/Math.sin(Math.min(vertical,horizontal));}
export function progressText(loaded,total){return total>0&&Number.isFinite(total)?`${Math.min(100,Math.round(loaded/total*100))}%`:`${Math.round((loaded||0)/1024)} KB`;}
export function fxaaResolution(width,height,dpr){return [1/Math.max(1,Math.floor(width*dpr)),1/Math.max(1,Math.floor(height*dpr))];}

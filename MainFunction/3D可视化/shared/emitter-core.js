/* P5 deterministic ballistic emitters; analytic lifetime, bounded point capacity. */
(()=>{'use strict';const modes=['off','fountain','vortex','orbit','rain'];
function rand(i,g,k){let h=Math.imul(i+1,374761393)^Math.imul(g,668265263)^Math.imul(k+1,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function particle(i,time,mode,emitters=3){const id=i%emitters,offset=rand(i,0,0)*3,life=2+rand(i,0,1)*1.5,cycle=Math.floor((time+offset)/life),age=(time+offset)-cycle*life,u=age/life,a=rand(i,cycle,2)*Math.PI*2,r=rand(i,cycle,3),theta=id*2*Math.PI/emitters,ex=.58*Math.cos(theta),ez=.58*Math.sin(theta);let x,y,z;
if(mode==='fountain'){const speed=.25+.55*r;x=ex+Math.cos(a)*speed*age;z=ez+Math.sin(a)*speed*age;y=-.8+(1.8+.7*rand(i,cycle,4))*age-.9*age*age;}
else if(mode==='vortex'){const rad=.12+r*.5+u*.25,b=a+age*(2.8+2*r);x=ex*.55+Math.cos(b)*rad;z=ez*.55+Math.sin(b)*rad;y=-1+u*2.3;}
else if(mode==='orbit'){const rad=.24+.62*r,b=a+age*(1.4+r);x=ex*.6+rad*Math.cos(b);z=ez*.6+rad*Math.sin(b);y=.45*Math.sin(b*2+theta)+.18*Math.sin(theta);}
else{x=ex+(r-.5)*1.3+.16*age;z=ez+(rand(i,cycle,4)-.5)*1.3;y=1.15-2.3*u;}
return {x,y,z,u,cycle,life,id,fade:Math.min(1,u*10,(1-u)*5)};}
function fill(pos,col,style,n,time,mode,emitters,trail,c0,c1){let k=0;for(let i=0;i<n;i++){const p=particle(i,time,mode,emitters);for(let j=0;j<=trail;j++){const q=j?particle(i,time-j*.055,mode,emitters):p;if(q.cycle!==p.cycle)break;const f=q.fade*(1-j/(trail+1)),h=(i%emitters)/Math.max(1,emitters-1);pos[k*3]=q.x;pos[k*3+1]=q.y;pos[k*3+2]=q.z;for(let c=0;c<3;c++)col[k*3+c]=(c0[c]+(c1[c]-c0[c])*h)*f;style[k*2]=j?.55:1;style[k*2+1]=0;k++;}}return k;}
window.StudioEmitter=Object.freeze({modes,particle,fill});})();

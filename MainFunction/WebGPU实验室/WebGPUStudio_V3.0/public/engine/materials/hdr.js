// Radiance RGBE, standard -Y +X orientation, modern scanline RLE and raw scanlines.
export function parseHDR(buffer){
 const b=new Uint8Array(buffer),dec=new TextDecoder();let p=0;
 function line(){let s=p;while(p<b.length&&b[p]!==10)p++;if(p===b.length)throw Error('HDR 文件头截断');return dec.decode(b.subarray(s,p++)).trim();}
 if(!/^#\?(RADIANCE|RGBE)$/.test(line()))throw Error('不是 Radiance HDR');let format='';for(let i=0;i<256;i++){const l=line();if(!l)break;if(l.startsWith('FORMAT='))format=l.slice(7);if(i===255)throw Error('HDR 头过长');}if(format!=='32-bit_rle_rgbe')throw Error('不支持的 HDR 编码');
 const m=/^-Y\s+(\d+)\s+\+X\s+(\d+)$/.exec(line());if(!m)throw Error('仅支持 -Y +X HDR 方向');const h=+m[1],w=+m[2];if(w<1||h<1||w*h>16777216)throw Error('HDR 尺寸超限（最多 16M 像素）');
 const data=new Float32Array(w*h*4),scan=new Uint8Array(w*4);const need=n=>{if(p+n>b.length)throw Error('HDR 像素截断');};
 for(let y=0;y<h;y++){need(4);if(w>=8&&w<=32767&&b[p]===2&&b[p+1]===2&&!(b[p+2]&128)){if((b[p+2]*256+b[p+3])!==w)throw Error('HDR 扫描线宽度错误');p+=4;for(let c=0;c<4;c++){let x=0;while(x<w){need(1);let n=b[p++];if(n===0)throw Error('HDR RLE 无效');if(n>128){n-=128;need(1);if(x+n>w)throw Error('HDR RLE 越界');const v=b[p++];for(let j=0;j<n;j++)scan[(x+j)*4+c]=v;}else{need(n);if(x+n>w)throw Error('HDR RLE 越界');for(let j=0;j<n;j++)scan[(x+j)*4+c]=b[p++];}x+=n;}}}else{need(w*4);scan.set(b.subarray(p,p+w*4));p+=w*4;for(let x=0;x<w;x++){if(scan[x*4]===1&&scan[x*4+1]===1&&scan[x*4+2]===1)throw Error('不支持旧式 RGBE 重复编码');}}
 for(let x=0;x<w;x++){const k=x*4,i=(y*w+x)*4,e=scan[k+3],s=e?2**(e-136):0;for(let c=0;c<3;c++)data[i+c]=Math.min(65504,scan[k+c]*s);data[i+3]=1;}}
 return {width:w,height:h,data};
}
export function studioEnvironment(w=128,h=64){const data=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/(h-1),u=x/w,light=Math.exp(-((u-.28)**2/.004+(t-.28)**2/.009))*8+Math.exp(-((u-.73)**2/.01+(t-.45)**2/.025))*2;const i=(y*w+x)*4;data.set([.14+.30*(1-t)+light,.16+.32*(1-t)+light*.92,.20+.38*(1-t)+light*.8,1],i);}return {width:w,height:h,data,name:'Studio HDR'};}
export function float16(v){v=Math.max(0,Math.min(65504,v));if(!v)return 0;if(v<2**-14)return Math.round(v/2**-24);let e=Math.floor(Math.log2(v)),m=Math.round((v/2**e-1)*1024);if(m===1024){e++;m=0;}return ((e+15)<<10)|m;}
export function rgbaHalf(data){return Uint16Array.from(data,float16);}

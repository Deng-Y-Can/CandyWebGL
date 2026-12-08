/* 教学说明 9.5 · 墨彩变体 · Shader Manager 着色器管理
 * 原理：宏定义组合形成规范化缓存键，仅在缺少对应变体时编译链接程序。
 * 阅读重点：ShaderCache / #define
 * 验证：重复切换相同宏组合时缓存命中增加，编译次数不必增加。
 */
'use strict';
const L=Lab(),E=Engine9,{gl,mat,object,orbit,run,clear}=L;const checker=L.toggle('棋盘宏 CHECKER',true),normal=L.toggle('法线宏 NORMAL',false),show=E.info(),cache=new E.ShaderCache(d=>E.solidMaterial(L,d),p=>gl.deleteProgram(p.p));E.button('清空变体缓存',()=>cache.clear());
run(t=>{let defs={CHECKER:checker()?1:0,NORMAL:normal()?1:0},p=cache.get(defs);clear();let cam=orbit(8,[0,1,0]);E.gallery(L,cam);for(let i=0;i<3;i++)object(i===1?L.box:L.ball,mat([(i-1)*1.9,1,0],[.2,t*.4,0],[1.55,1.55,1.55]),i===1?L.gold:L.jade,cam,p,{roughness:.4,metallic:.2,alpha:1});show(`当前宏 ${JSON.stringify(defs)}\n缓存变体 ${cache.map.size}\n命中 ${cache.hits}\n实际编译 ${cache.misses}`);return '宏变体缓存 · 同一组合只编译一次';});

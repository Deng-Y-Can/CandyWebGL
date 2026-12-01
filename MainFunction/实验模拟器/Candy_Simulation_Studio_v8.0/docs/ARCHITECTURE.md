# 架构与二次开发

## 实验插件接口

每个实验定义一个对象 `{id, group, name, description, params, create(params)}`；参数使用 `number` / `choice` 声明，registry.validate 限制取值范围。create 返回 `step(dt)`、`frame({debug,trails,selected})`、`metrics()`，可选 `world`（刚体编辑）、`assets`（Map<string,{positions,normals}>）、`pick({o,d})`、`logs()`。step只更新模型状态；frame输出 Frame，不直接调用GL；metrics返回扁平键值数据供曲线和CSV。新增实验在 registry.js 注册并加入 tests/core.test.js 的通用运行测试。

```js
import {Frame} from '../render/renderer.js';
import {number} from './common.js';
export const demo = {
 id:'demo',group:'物理与化学',name:'匀速运动',description:'m/s',
 params:[number('v','速度',2,0,10,.1)],
 create(p){let x=0;return {
  step(dt){x+=p.v*dt;},
  frame(){const f=new Frame();f.sphere([x,1,0],.3,'#72cce0');return f;},
  metrics(){return {'位移 m':x};}
 };}
};
```

## 查询接口

World（`src/physics/world.js`）可在 Node 或浏览器独立调用，不需要渲染上下文。长度单位 m，射线方向在入口归一化，结果距离为实际长度。

- `world.raycast(origin, direction, maxDistance, options)` → hit 或 null。
- `world.raycastAll(...)` → 按距离和对象ID排序，每个碰撞体的最近有效交点。
- `world.linecast(a,b,options)` → 有限线段最近命中。
- `world.spherecast(origin,direction,radius,maxDistance,options)`。
- `world.boxcast(origin,direction,halfExtents,quaternion,maxDistance,options)`，盒对盒平移。
- `world.capsulecast(a,b,direction,radius,maxDistance,options)`，a/b为胶囊轴端点。
- `world.overlapSphere(p,r,options)` / `world.overlapBox(p,h,q,options)` / `world.overlapCapsule(a,b,r,options)` → Body[]。
- `options={mask:0xffffffff, includeTriggers:false, ignoreId:undefined}`。
- hit={distance,point,normal,body,id,contactPoint?}；扫掠 point 是移动形状的中心，sphere/capsule 的 contactPoint 是形状表面近似接触位置；BoxCast 没有接触流形。初始重叠的法线属于近似。
- `new TriangleBVH(Float32Array positions, Uint32Array indices).raycast(o,d,max)` → {distance,point,normal,barycentric,triangle}。

## 刚体世界

`new World({gravity:[0,-9.81,0],iterations:12})`。`add({shape:'sphere'|'box',p,q,v,w,r,h,type:'dynamic'|'static'|'kinematic',mass,restitution,friction,layer,mask,trigger,ccd,color})`。h是半尺寸；q为单位四元数 XYZW。`force(f,p)` 与 `impulse(j,p)` 位置为世界坐标。`step(dt)` 接受(0,0.05]，调用方固定时间步长。`events` 是本子步事件；`contacts` 是本步接触记录，含法线、深度、接触点。`stats()` 能量与数量诊断，不计外部力做功。DistanceJoint 和 Spring 使用质心端点，非通用局部锚点约束。`remove(id)`同步移除关联约束和弹簧。

## 生命周期

UI选择实验 → 验证参数 → 创建实例 → 清理旧自定义GPU几何 → 重建参数面板和监测曲线 → 固定时钟执行step → 构建Frame → 渲染。配置文件只保存实验初始化参数；模型实时状态不与配置混淆。实验切换后旧实例不再被调度。新增求解器应保持独立计算模块，控制步长与数值稳定性，不直接依赖DOM；高计算量后续可移入Worker或WASM。

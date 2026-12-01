# V8 模块与数据契约

- `electromagnetics/maxwell3d.js`: E/H三分量 Float64Array；周期邻接表，curl前向/后向差分；标量介质 eps，PEC掩码，耗散缓冲。`step(duration, source)`，`snapshot()/restore()`。固定外部步长；不要任意改变步长后假定相位精确。归一化模型。
- `optics/polarized-trace.js`: `traceBranches({origin,direction,E,surfaces,wavelength,maxDepth,maxRays,minPower,maxDistance})`。E 为三个复数对，功率为平方模和；透射振幅按折射率与方向余弦的能流比归一化。surface kind: sphere, cap (axis/aperture/flip), triangle (vertices), plane, polarizer, retarder, detector。界面外侧沿法线、内侧反向，outside/inside 或 n/Cauchy A,B。有限孔径及几何边界必须合理；分支不做相干叠加。
- `compute/dispatch.js`: WebGPU设备、显式布局、分阶段提交、读回与释放。`spatial-neighbors.js`：vec4点位置（xyz在[0,1]），原子head和next链表，count和截断索引。`gpu-pcg.js`：CSR offsets/cols/values，Jacobi对角、GPU状态vec4、独立Ap，工作组归约，每次迭代CPU汇总。GPU为FP32；最终FP64真残差。PCG仅适用于SPD；不保证任意约束与病态矩阵收敛。
- `components/catalog.js`: 组件描述 params、inputs、outputs；create返回 step(dt,inputs)、outputs(函数表)、frame、save/load。显式状态字段并校验长度。`graph.js` 按上一步端口数据计算所有组件，之后统一发布新值。端口单位完全匹配；电阻和杆采用真实反馈但有时间延迟。新增组件必须实现状态适配器和回归测试。单位转换由显式比例执行器承担。
- `workflow/pool.js`: 有界并发、独立任务、结果顺序保持、取消与异常传播；`parallel-batch.js` 将原扫描拆分，合并时执行共享回放预算。`checkpoint.js` 对组件快照推进N步并返回新快照与采样行。组件页30步分块、已完成任务可以随时保存，未完成分块不会伪装为已计算。
- `physics/world-state.js`: 球盒刚体实验的状态编码，保存距离/弹簧关系、接触缓存和事件、待施加力。恢复后保留ID关系；不覆盖Rapier或复杂编辑器关节。

## 真实状态文件
组件：`{format:'CandyState',version:1,solver:'8.0',graph,tick,dt,values,states}`。实验：`{format:'CandyLabState',version:1,solver:'8.0',experiment,params,time,state,rows}`。批断点：`{format:'CandyCheckpointBatch',version:1,jobs:[{state,remaining}]}`。版本严格匹配；文件≤64MiB级预算。不可将采样帧或历史重算称为真实断点。恢复后默认暂停。

## 回归
运行 `npm test`，`node --test tests/v8.test.js`；浏览器测试 `python tests/v8-ui-smoke.py`（Playwright + Chromium）。真实WebGPU强制及对照若无adapter应报错；自动模式明确CPU回退。本版本仍为工程原型。

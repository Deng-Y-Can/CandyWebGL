# Candy Simulation Studio V4.0 — P2 科学计算与仿真工作流

基于 V3.0 P1 完整源码。保留全部31个原实验、P0独立场景编辑器和已有模型/碰撞/物理功能。增加5个P2实验、独立并行计算工作站和仿真工作流工作站。现有实验库共36个；GPU计算工作站另有2个计算核。纯前端 ES Modules，无新增 npm 依赖，不需 CDN；旧版可选 Rapier/CAD 安装方式保持不变。

## 启动

Windows 解压进入 `CandySim`，Node.js 20+，双击 `start.bat` 或 `node server.mjs`。访问：
- http://127.0.0.1:8080/ — 实验库（P0/P1/P2）
- http://127.0.0.1:8080/editor.html — P0 场景编辑器
- http://127.0.0.1:8080/compute.html — P2 GPU/CPU并行计算
- http://127.0.0.1:8080/workflow.html — P2 参数扫描、比较与回放

基础模式无需 npm install。WebGL2 用于3D显示；无法创建上下文时实验仍能输出数值/CSV。WebGPU要求支持该API的浏览器和可信上下文（localhost/127.0.0.1 或 HTTPS），硬件/驱动/浏览器策略可能阻止启用。自动模式回退CPU，强制GPU不会伪造GPU结果。WebGPU 与 WebGL2 独立。

旧功能详细说明：`README_V3_reference.md`、`README_V2_reference.md`、`README_V1_reference.md`。P0成熟Rapier路径仍需要 `npm install && npm run setup:physics` 后执行 `npm run test:wasm`；STEP内核仍需 `install-cad.bat`。本轮未重新下载/验收外部内核。旧版场景/实验配置格式保持兼容。

## P2 实验操作与实际求解范围

| 实验 | 实现 | 关键参数/结果 |
|---|---|---|
| 三维实体有限元 / 悬臂梁 | 规则块六四面体剖分、常应变线性单元、各向同性材料、面力积分、固支消元、CSR稀疏矩阵、Jacobi-PCG、应力及位移云图 | 长向/截面网格数、E、泊松比、密度、载荷、显示倍率、显示原始网格/应力/位移；节点、单元数、最大位移、Von Mises、应变能、残差 |
| 有限元低阶模态 | 集总质量，质量正交化逆迭代，前3阶估计 | 同网格材料参数，振型选择、显示振幅、固有频率及相对残差；慢速示意振型 |
| 热力耦合 | 1D有限体积传热映射至3D FEM；热膨胀本征应变、结构每0.1 s重新求解 | 热源、热膨胀系数、导热率、单/双端固定；温度、位移、热应力、热平衡误差 |
| 流固耦合 | 1D线性压力-速度交错网格，压力推动弹簧质量活塞，活塞速度反馈边界流量；稳定子步 | 压力振幅、激励频率、质量、弹簧、阻尼；压力、位移、速度、能量、耗散 |
| 电热耦合 | 一维串联电阻的温变电阻率，局部I²R热源反馈有限体积传热，端部固定温度/线性散热 | 电压、电阻率、温度系数、散热；电流、总电阻、功率、最高温度、热平衡误差 |

静力FEM是一次求解的平衡结果，不是瞬态动力学；变形倍率仅用于显示。应力为四面体常值，色谱按当前显示量0到最大值自动归一化；不同算例请以数值结果为准。示例梁固定尺寸4×0.8×0.8 m，UI最大18×4×4规则单元/1728四面体；求解器API支持更一般的节点、四面体及固定自由度回调，不提供CAD自动四面体划分或网格编辑器。最大位移超过5%梁长提示仅是粗略小变形警告，不构成安全判定。模态质量集总、有限迭代，接近重根时可能不收敛，查看残差，不把未收敛值当作可靠频率。暂不含塑性、非线性大变形、疲劳、接触FEM、材料失效、复杂CAD网格自动划分或专业CAE验证。

热力仅热→结构，未反馈变形对热传递影响；流固是线性声学与弹簧活塞双向耦合（固定参考网格，小扰动，人工声速），不是3D CFD-FEM/ALE；电热为1D电阻网络，不是3D电磁-热场。热源/材料参数是抽象模拟设置。可独立扩展为更一般求解器。

## WebGPU Compute

`compute.html`：选择独立粒子或热扩散，选择自动/强制GPU/CPU，初始化后单批、连续运行、暂停。选择后端或参数后需重新初始化；每批时间步可动态修改。
- 粒子：3D位置和速度，重力、边界反弹，最多131072粒子；每个线程独立粒子，无粒子间压力/碰撞/SPH。
- 科学计算：二维五点热扩散，无通量边界，r=αΔt/Δx²（0–0.25），最多512²网格；固定步长1/120s，每批1–120步。
- `kernels.js` 的 WGSL 与CPU参考核；`webgpu.js` 创建 device、pipeline、bind group、双 storage buffer、uniform、dispatch(128线程/workgroup)、读回 staging buffer，支持资源清理和device lost检测。计算结果每批读回供独立2D预览，非零拷贝WebGL/WebGPU共享。
- “GPU/CPU 对照测试”从相同初态执行相同步数，输出最大绝对误差/RMSE和耗时（GPU含提交及读回）。GPU不可用时报告原因；不把CPU耗时标注为GPU。导出JSON状态含核类型、数据尺寸、步长、时间、后端、Float32数值。
- 尚未把全P1 SPH、XPBD、FEM迁移至GPU；本轮是两个实际并行计算核及可扩展后端。真实GPU执行和WGSL编译未在当前受限容器验证，须在支持WebGPU的设备上运行对照。

## 仿真工作流

`workflow.html`：选择36个实验之一 → 选择数值扫描参数 → 配置开始/结束、组数（1–24）、时长（0–30s）、采样（0.05–2s） → 按需修改其他基础参数 → 启动。整数参数自动取整；重复组可能出现。所有组固定1/120s积分，时长和采样量化到固定步长。每组同初始化条件，仅扫描项变化。手动键盘或鼠标输入不参与批量过程。当前一次只扫描一个数值参数；API `executeBatch` 可传不同多参数cases组合。

- Worker优先顺序执行各组，进度显示、取消；Worker加载失败则主线程分批降级，单个求解/初始化可能阻塞，取消在子批边界检查。
- 实时比较多组指标曲线；最终/最小/最大/算术均值及样本数；表中颜色对应曲线。输出全部采样CSV、指标比较CSV；`.candybatch` 完整结果保存与打开。
- 可视化回放记录Frame命令与自定义几何资源，不重新求解。选择组、拖动时间轴或播放；不是完整物理状态检查点，不可从历史帧继续仿真。总预算150万数值槽（JS对象/JSON实际占用更高），超限回放截断但保留数值结果。单文件读入上限50MiB。
- `examples/P2/beam-load-sweep.candybatch` 为实际生成的三组载荷结果；打开后可比较位移与应力。另有5个 `.candysim` 配置。

## 新增目录

```
src/fem/{mesh,sparse,elasticity}.js
src/multiphysics/{thermal,fsi}.js
src/compute/{kernels,webgpu,main}.js
src/workflow/{batch,worker,main}.js
src/experiments/p2/{structural,coupled,index}.js
compute.html, workflow.html, p2.css
examples/P2/
tests/p2.test.js, tests/workflow-worker-node.mjs
```
计算核心不直接依赖DOM或WebGL；新增实验插件通过原有Frame/metrics/step接口复用时间控制、图表和配置管理。具体公式与架构见 `docs/P2_TECHNICAL.md`。

## 验证与限制

运行 `npm test`（Node 20+，无需 npm install），测试包含原100项、5项自动新增实验回归和24项P2专项，共129项。专项含网格体积、仿射应变补片、轴向解析解、模态残差/质量正交、热膨胀及约束应力、热量守恒、流固反馈及封闭能量、CPU粒子/热扩散、Worker入口传输、批量/回放往返。浏览器受限于本机HTTP导航策略，使用源码注入验证5个新实验、CPU计算、工作流回退及回放界面；无真实WebGL2和WebGPU，不能宣称完整GPU运行验收。Node Worker桥接测试验证消息路径，真实浏览器模块Worker仍待验收。

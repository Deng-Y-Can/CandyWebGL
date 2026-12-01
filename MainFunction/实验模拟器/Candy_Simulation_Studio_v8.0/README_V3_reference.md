# Candy Simulation Studio V3.0 — P1 多领域仿真升级

基于 V2.0 P0 完整源码增量升级。保留原有 17 个实验及 P0 独立场景编辑器；新增 14 个交互实验，总计 31 个实验，七类 P1 模块均含实际数值求解器。通用仿真开发版，不是商业车辆、机器人、CFD、光学或化工求解器的替代品。

## 快速开始

1. 解压，进入 CandySim，双击 `start.bat` 或运行 `node server.mjs`（Node.js 20+）。访问 http://127.0.0.1:8080/ 。
2. 左侧实验库选择 P1 分类，填写参数，点击“应用参数 / 重新初始化”，再运行或单步。实时曲线可切换观测量，CSV 导出包含仿真时间和数值；保存配置 `.candysim` 可恢复实验参数。实验配置不是状态快照或完整回放。
3. 点击顶部 P0 场景编辑器或访问 `/editor.html`，继续使用 V2 的模型导入、关节、角色、装配分析和 `.candyscene`。详见 `README_V2_reference.md`。P1 求解器以实验插件形式接入，不是 P0 编辑器中可任意组合的物理组件，暂不支持跨域联合仿真。
4. 基础 JS 模式及所有 P1 实验无需 npm/CDN 依赖。Rapier 和 STEP 为原有 P0 可选功能：`npm install`、`npm run setup:physics`；`python -m pip install -r backend/requirements.txt`。安装脚本仍保留。ZIP 不含第三方 WASM 二进制，真实 Rapier 测试需安装后运行 `npm run test:wasm`；本轮未完成该验收。

## P1 模块与实验

| 系统 | 新实验 ID | 计算与可调参数 | 当前边界 |
|---|---|---|---|
| 车辆仿真 | vehicle | 四轮独立悬挂弹簧/阻尼、车身升沉/俯仰/侧倾及平面速度/偏航、轮胎滑移/摩擦圆、独立车轮转动、后驱开放/限滑/高耦合锁止差速器；平地/周期起伏/分离附着；键盘或参数控制 | 集总质量和简化线性胎力，不含完整悬挂几何、非簧载质量、真实锁止刚性约束、发动机变速器曲线、刚体碰撞；高度查询路面，不是任意网格道路 |
| 机器人 | robot-arm | 三旋转关节空间位置 FK、双肘支 IK、关节限位、连杆与球障碍距离、RRT、边离散检查及路径捷径化、定速关节跟踪 | 不含末端姿态6DOF/动力学/力矩、任意碰撞网格、连续严格安全认证或全局最优；不可达/失败时保持当前位置 |
| 软体 | soft-cloth / soft-rope / soft-block | XPBD 合规性距离、剪切、跨边弯曲近似，固定节点、重力、风力、地面/球碰撞；四面体体积约束和表面提取 | 无自碰撞、撕裂、塑性、真实材料本构或双向刚柔耦合；体积约束不是非线性FEM |
| 流体 | sph / sph-3d / shallow-water | 2D与3D WCSPH、归一化维度核、空间哈希、压力/黏性成对作用、CFL/黏性子步，反弹水箱；2D Saint-Venant 守恒方程、Rusanov通量、CFL步长、反射边界，径向/平面溃坝 | 弱可压自由表面密度有偏差，未做边界粒子补偿、严格不可压、湍流、表面张力、自由面重建；浅水为平底水深平均，无湿干激波专用处理或地形源项 |
| 光学 | multi-lens / prism-spectrum | 真实球面交点、孔径、两组透镜、平行/点源、多波长 Cauchy 折射率、Snell、Fresnel、棱镜界面追迹及TIR；光谱颜色、焦点和色差指标 | 透镜顺序主光路 TIR 后终止，棱镜可多次内部反射；不遍历全部部分反射支路，不含衍射、干涉、偏振、吸收、成像像素和像差优化 |
| 电磁 | em-fields / charged-particle | 软化库仑电场，圆电流环 Biot–Savart 数值积分，3D 矢量采样；均匀/电荷/线圈外场，非相对论 Boris 速度推进及位置更新 | 预定义外场、近场软化，非 Maxwell/PIC 自洽求解，不含相对论和辐射；q/m 为可调宏观模型尺度 |
| 化学 | reaction-network / reaction-diffusion | 任意非负整数计量的质量作用网络 API，实验含 A+B⇌C 与 C⇌D；正逆速率、多组平衡浓度、守恒残差；二维三物种扩散、反射零通量边界及可逆反应 | 实验为抽象理想定容体系，UI预设网络，任意网络需代码构建；不含真实物种库、活度、热化学、电解质和刚性隐式求解；粒子仅浓度图示 |

## 使用建议

- 车辆：选择平路 + 自动模式观察直行加速；转向角非零观察偏航。分离附着路面、开放/限滑/高耦合锁止三种后轴对比后轮速度差；手动模式 W/↑ 油门、S/↓ 制动、A/D 或左右键转向；失焦清除按键。视口随车平移，里程与世界运动通过曲线记录。
- 机械臂：默认目标必须绕过球形障碍；运行约数秒查看关节规划和末端误差。IK 模式点选地面修改目标 X/Z，Y 由参数控制；FK 模式输入关节角，仍检查可达路径。未找到路径时不强行穿过障碍。离散边检查并非连续碰撞安全证明。
- 软体：布料、绳索、柔性块分别运行，比较柔顺度、迭代次数、应变和体积保持率。关闭“碰撞接触点”可简化约束网格显示。高分辨率 CPU 负担较大。
- 流体：2D SPH 默认180粒子，3D默认288粒子、最多720；人工声速控制可压缩性及步长，运动黏性影响速度扩散。浅水网格最多64×40，选择径向高水位观察二维波，观察体积守恒误差。
- 光学：透镜组和棱镜优先正面视图；色散系数 B=0 时不同波长重合。静态光路由参数初始化即计算；多步推进不会人为改变固定光路。轴交点为有限孔径光线平均估计，不是理想焦距。
- 电磁：场分布选择电荷或电流环，修改探针位置、查看各分量。带电粒子均匀场 E=0 时磁场不做功，比较单位质量动能；非均匀场指标中的理论均匀回旋角频率仅作参考。粒子轨迹视口随 X/Z 平移，不代表世界坐标重置。
- 化学：反应网络切换单组平衡/多组可逆反应，查看平衡残差与 A+C+D、B+C+D 两个守恒量。反应扩散切换 ABC 混合及单通道色图，检查 A+C、B+C 总量。浓度单位 mol/L，二维积分为单位深度下的模型守恒指标，不是完整反应器物料衡算。

## 解耦设计

- `src/vehicles/dynamics.js`：车辆模型，不依赖DOM、GL或Rapier。
- `src/robotics/arm.js`：空间正逆运动学、连杆距离、关节姿态验证和RRT规划。
- `src/softbody/xpbd.js`：XPBD 粒子、距离与体积约束，布料/绳索/四面体生成。
- `src/fluids/sph.js`、`sph3d.js`、`shallow-water.js`：独立流体求解器。
- `src/optics/system.js`：球面、透镜、棱镜、多波长追迹；复用 V1 `rays.js`。
- `src/electromagnetics/fields.js`：电场、磁场、Boris 步进。
- `src/chemistry/network.js`、`reaction-diffusion.js`：计量反应网络、平衡与反应扩散。
- `src/experiments/p1/`：七类独立UI适配器；`index.js` 统一注册实验，`create(params)` 返回 `step(dt)` / `frame(options)` / `metrics()`，可选 `pick` / `control` / `logs`。求解器不直接调用渲染。
- `src/render/renderer.js`：增加带每顶点颜色的动态粒子和三角面批次；同一帧每种批次一次 drawArrays，不为每个流体粒子创建单独 sphere draw call。仍保留原对象、线条、透明渲染。点大小为屏幕像素而非真实球体半径。
- `src/main.js`：增加可选实时按键回调，沿用固定时钟、曲线、参数校验与配置管理。120Hz 默认时钟、单帧最大24步；各求解器内可细分。CPU计算和渲染都在主线程，本轮尚未引入 Worker/WebGPU。

## 测试与验收

- `npm test` 100/100：65项原功能回归、14项新增实验运行验证、21项P1数值/接口专项；每个新实验默认参数步进3秒，验证渲染命令与指标有限。
- 专项包括四轮静态载荷平衡、加速/制动、摩擦圆、差速器、实时驾驶；双支IK、RRT绕障及目标到达；XPBD固定点、地面、表面和体积；2D/3D SPH容器与固定质量；浅水静水/二维对称传播/质量守恒；球面交点、色散及无色散对照；库仑与电流环解析对照、Boris纯磁场速度保持；化学平衡与反应扩散守恒。
- Chromium 源码 Blob 注入的实际界面逻辑测试：31实验注册，14新增实验切换与单步，手动驾驶成功，无页面脚本异常。环境无法创建真实 WebGL2，本次未验收真实GPU画面、批次着色器实机运行或帧率。
- 全部 JavaScript 模块语法检查；本地HTTP入口验证。原P0 Rapier实际WASM仍未安装；完整CAD装配、专业机械多体、复杂实体碰撞等上一版边界不变，详见历史说明。

## 算法资料

- Macklin, Müller, Chentanez, XPBD: Position-Based Simulation of Compliant Constrained Dynamics, 2016. https://doi.org/10.1145/2994258.2994272
- Blender XPBD method documentation: https://developer.blender.org/docs/features/nodes/xpbd_solver/xpbd_method/
- Boris particle pusher overview: https://ricardo-fonseca.github.io/zpic/about/particles

数值测试记录位于 `tests/P1_V3_results.txt`，浏览器操作日志位于 `tests/P1_V3_ui_results.txt`。用户可在真实浏览器复测模型画面与性能，当前平台适合开发、教学、定性物理试验，未经工程认证。

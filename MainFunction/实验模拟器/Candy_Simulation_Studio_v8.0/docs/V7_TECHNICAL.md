# V7 技术增量：车辆 / 软体 / CFD 与 FSI

## 模块及输入输出

| 模块 | 职责 |
|---|---|
| vehicles/suspension.js | 平面双横臂、轮跳逆解、Ackermann |
| vehicles/spatial-suspension.js | 三维硬点、闭环残差、Newton 线搜索、运动比差分、整车适配 |
| vehicles/tire.js | 非线性 Magic Formula 纵向与侧向力、载荷敏感、联合限幅、回正力矩 |
| vehicles/powertrain.js | 发动机转速、离合器滑移、变速箱、主减速、差速及分配 |
| vehicles/engineering.js | 1 ms 内部步进的集总车辆动力学 |
| softbody/continuous-contact.js | 顶点-面/边-边最近点、保守推进/区间细分、接触厚度、扫掠筛选、质量加权修正 |
| softbody/fracture.js | 邻接单元黏结界面、损伤/塑性演化、拓扑拆分、质量重分配 |
| fluids/mac3d.js | 交错速度、中心压力、半拉格朗日对流、涡黏度、压力投影及自适应子步 |
| multiphysics/immersed-surface.js | 三角积分、共享插值核、局部阻尼冲量与结构膜 |
| multiphysics/immersed-solid.js | 四面体质量/变形梯度/超弹性内力、弹性波 CFL |
| fluids/surface-mesh.js | 网格清理、拓扑检查、单位及固定点选择 |
| fluids/cfd-task.js / cfd-worker.js | 求解任务初始化、步进、快照与独立线程 |
| fluids/openfoam-case.js / io/zip-store.js | OpenFOAM 字典、残差解析、ZIP32 算例导出 |
| fluids/main.js / cfd.html / cfd.css | 工程工作站与数据呈现 |
| experiments/v7/ | 8 个独立实验插件 |

## 车辆

坐标 X 向前、Y 向上、Z 横向，单位 SI；角度在核心 API 中为弧度。`SpatialSuspension(defaultHardpoints())` 用 11 个三维硬点构建上下控制臂轴和转向节。三个未知量：上下臂转角、绕主销的转角。闭环残差：两球头距离与参考长度的差、轮心 Y 位移与指定轮跳的差、转向拉杆两端长度差。有限差分 3×3 Jacobian + 有界 Newton 线搜索。`motionRatio` 通过中心差分求负减振器长度导数。`sweep` 支持 2–500 点。硬点 JSON 示例用于代码/API，界面台架提供主要硬点及激励参数，不是全车型硬点编辑器。

轮胎 `F = D sin(C atan(B s − E(B s − atan(B s))))`，纵向和侧向各自计算，载荷敏感 D，合力裁剪到摩擦圆；轮胎侧偏、松弛长度与外倾参与计算。动力总成通过滑差离合器将发动机和驱动轴连接，换挡时降低传动，输出按轴分配；限滑与锁止用轮速差反馈扭矩近似。车身及四个车轮的运动由弹簧、减振器、运动比、非簧载质量和轮胎反力积分；防倾杆采用左右同时间状态。当前不是完整多体系统或 MF 6.x 标定实现。

## 软体

连续查询给定旧/新顶点坐标，对线性轨迹的两个基本几何特征求首次进入有限厚度的时间。最大相对顶点位移为距离变化的 Lipschitz 上界。保守推进收敛慢时使用区间细分，预算耗尽时报告保守候选而不是无碰撞。`surfaceCCD` 以扫掠 AABB 筛选，排除共享节点/一环邻接，按时间排序，使用质量逆数和重心权重修正端点。XPBD 在预测及每次约束迭代后执行；已有布料/柔性块可选开启。并不保证所有初始相交、同时冲击或拓扑改变后的表面完全无交。

`CohesiveFracture` 对共享边/面的拉伸应变能代理累计不可逆损伤，达阈值后删除界面连通。对每个原顶点建立仍连通的单元扇，断开扇使用独立节点，按单元关联数量分配质量并复制速度。保留单元数量，重建局部边与新暴露面。损伤能是可比较的模型代理，不具有经试验标定的断裂能精度。

## CFD 与 FSI

速度存储于各法向网格面，压力存储于单元中心。半拉格朗日 RK2 回溯，显式涡黏度扩散；压力 Poisson 方程使用矩阵无关预条件 CG，Neumann 边界和零均值规范，投影后计算散度 RMS。时间步受 CFL、黏性稳定条件约束。涡黏度采用 Smagorinsky `(Cs Δ)^2 |S|`，Δ 为单元体积立方根。均匀网格、低阶数值格式、顶盖边界，局限见 README。

浸入结构在每个三角面上作三点积分，使用一致的三线性权重插值和散布。按流体及结构局部有效质量计算指数阻尼冲量。流体收到 `-J`，结构节点收到 `+J`（固定节点记入支座）；随后流体压力投影，重新测量界面滑移。体网格结构通过四面体形函数梯度构建变形梯度，由 V6 材料模块得到一阶 Piola 应力，装配内力并显式积分。结构弹性波速度限制内部子步，反转单元会报错；无接触及重网格。压力投影前的界面冲量抵消，不是整个域严格动量守恒。

## 工业路径

原生 OpenFOAM v2312 导出模板详见 README。支持稳态不可压矩形通道、可选封闭静态障碍、层流及 k-omega SST；导出字段、求解器字典、网格与运行脚本，并解析残差日志。实际 OpenFOAM 未安装，未验证原生字典执行和模型精度。外部 VTK 用外部后处理工具读取，本版仅回读残差日志。后续可通过真实 OpenFOAM/结构求解器 + preCICE 实现贴体双向 FSI，但当前未集成，不作完成声明。

## 验证方法

`npm test` 全量运行；`node --test tests/v7.test.js` 专项；`python tests/v7-ui-smoke.py` 为受限 Chromium 下的源码注入 UI 流程测试（不等同真实 WebGL）。`unzip -t examples/V7/openfoam-channel.zip` 检查算例压缩结构。实际结果详见 `tests/V7_validation.txt`。

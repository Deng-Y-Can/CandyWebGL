# V5.0 技术增量与验收说明

## 分层

门户 src/ui/home.js → 实验 src/main.js + src/ui/workbench.js → experiments/registry.js → 每个 create/step/frame/metrics 插件。编辑器 src/editor 与 src/ui/editor-layout.js 独立。五个入口共享数值模块和可视化基础设施，不共用运行中的实验状态。workbench.css 管理面板隐藏与窄屏布局。

| 文件 | 数据/算法 | 约束 |
|---|---|---|
| core/linear.js | 小矩阵带主元消元 | 奇异返回null |
| robotics/serial-arm.js | 串联FK，6维几何Jacobian，阻尼最小二乘与线搜索 | 数值IK可能局部收敛失败；RRT离散边检查 |
| physics/body.js, collision.js, world.js | 小凸体支持映射、单接触GJK/EPA与冲量、静态目标平移CCD | 1024顶点上限，近似惯量；非完整流形 |
| advanced/solid-containment.js | 焊接边拓扑校验、固体角、单闭壳包含及体积 | 双BVH表面相交、退化或多壳时不声称一般交集体积 |
| softbody/self-contact.js | 空间哈希、排除相邻节点、粒子距离约束 | 粒子离散接触；断边非连续材料撕裂 |
| fem/import-mesh.js | Gmsh 2.2 type4/JSON，节点ID重映射、体积方向 | ASCII线性四面体；忽略物理组 |
| fem/scalar.js | 标量四面体梯度、电导PCG、节点焦耳功率、集总热质量、显式有界子步、结构热应变 | 温变电导；热到结构单向 |
| fem/transient.js | 低阶模态质量正交化，阻尼解析常载荷子步，单轴塑性返回映射 | 前3阶近似、塑性仅1D |
| multiphysics/particle-piston.js | 三维WCSPH流体与移动边界、反作用冲量 | 简化弹簧活塞，非任意CFD-FEM |
| electromagnetics/fdtd.js | 二维TMz Yee离散、PEC/介质、吸收层 | 归一化c=1，非PML；场时间与实验时钟分开 |
| chemistry/implicit.js | 质量作用隐式Euler、解析Jacobian、阻尼Newton、拒绝子步 | 非负浓度，非真实化学数据库 |
| compute/sph-kernel.js | 密度阶段及压力/黏性阶段，WGSL双缓冲，CPU对照 | O(N²) 1024粒子、固定小步长 |
| compute/reaction-kernel.js | Gray–Scott双场周期扩散、反应 | 维度无量纲，显式稳定步长限制 |
| workflow/sweep.js, restart.js | 多轴笛卡尔积、验证、去重、固定步长重算 | 24组、30秒；非完整检查点 |

## 数值与性能

原有1/120秒时钟保留，各求解器根据模型执行内部子步。实验UI观测刷新限频约250ms，隐藏曲线时跳过曲线绘制。粒子/曲面继续批绘制。并行计算后端与渲染独立，不把WebGL批绘制误认为GPU求解。多参数扫描使用原Worker接口，失败时CPU分批兼容。场景保存、.candysim、.candyscene、.candybatch 格式保留，新增字段使用默认值补齐；历史数据重新求解以本版模型为准。

## 测试及尚待实机验收

155项Node测试全部通过（129旧版，8新实验，18新增专项）。通过六轴位姿逆解、温变电导/焦耳热与能量收支、线性模态响应、塑性杆、FDTD有限场、隐式反应、软体自碰撞、流体活塞反馈、GPU参考核、网格导入、封闭体包含、离线凸体CCD、多轴扫描及回放重算验证。真实WebGPU执行未验证，不声称GPU加速。当前UI烟雾测试以Chromium注入源码验证五个工作站操作、未发现脚本错误；无真实GPU画面和正常HTTP导航路径验收。Rapier和CAD外部依赖见历史文档，未在此轮重新安装验收。完整工程能力的未完事项见README末节。

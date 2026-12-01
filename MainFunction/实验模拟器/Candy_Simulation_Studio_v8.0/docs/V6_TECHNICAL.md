# V6 技术增量说明

## 模块和数据流

- `advanced/poly-manifold.js`: EPA法线与支持特征→切平面坐标→二维凸包裁剪→提升至两个支持平面中间，最多四点。平滑体、非平行退化接触回退单点。`collision.js` 的 contactGroups 将复合体各部件不同法线分组并去重复点，每组最多8点、最多8组。冲量循环使用父刚体的速度和惯量，位置修正每父体对一次，仍为近似。
- `advanced/compound.js`: 凸部件数据校验、局部姿态→世界姿态、角运动包围半径、四面体部件转换。`voxel-compound.js`: 闭合壳拓扑、固体角占用分类、贪心合并盒。禁止直接对整个凹体做GJK；`convexQuery` 与 `castConvex` 分派部件组合。JS主体及Raycast等保留；原BoxCast针对盒目标的SAT接口契约不变。
- `advanced/rotational-ccd.js`: x(t)=x0+vt, q(t)=exp(ωt/2)q0。用GJK分离法线 n 得分离下界 gap=min_B(n·b)-max_A(n·a)。全局相对速度上界 L=|vA−vB|+|ωA|RA+|ωB|RB。推进0.9 gap/L；未命中且推进超过时长才判定无碰撞。近接触容差1e-5m；256次上限。不可把不收敛当作无碰撞。初始穿透、剩余子步、动态互撞仍有边界。
- `advanced/rapier.js`: 部件Collider分别附着同一rb，局部位姿、质量分摊、handle→{id,part}映射。参考 https://rapier.rs/docs/user_guides/javascript/colliders/ 。固定0.17.3，真实依赖待验收。
- `backend/volume_mesh.py` / `volume-route.mjs`: POST /api/volume-mesh?ext=step&mode=voxel&size=5，Header X-Candy-Local: 1，body CAD字节。输入64MiB，单任务，120秒子进程；临时目录清理。本机Origin检查。Gmsh调用occ.importShapes→synchronize→mesh.generate(3)→getElementsByType(4)，参考 https://gmsh.info/doc/texinfo/gmsh.html 。体素路径通过OCC BRepClass3d_SolidClassifier分类实体中心，网格共享节点与一致单元对角线。非封闭曲面拒绝。
- `fem/nonlinear-material.js`: F=I+∇u，Neo-Hookean P=μ(F−F^−T)+λ ln(J) F^−T；StVK Green应变 E=(F^TF−I)/2，P=FS；Cauchy应力 P F^T/J。J2小应变试应力、von Mises屈服、Δγ=(σeq−σy−Hα)/(3μ+H)，径向返回并更新等效塑性应变及塑性张量。两类有限变形模型刚体旋转无应力，J2则非有限变形模型。J≤1e-6拒绝。
- `fem/nonlinear.js`: 积分内部力∫P∇N，逐单元9分量F扰动构造材料切线再装配；仅对接触相关自由度数值微分接触力。增量载荷/规定位移、带主元高斯消元、残差下降线搜索。收敛后提交J2历史状态。450自由度，非通用稀疏非线性引擎。`nonlinear-contact.js`: 刚性平面或主三角面法向罚力，节点投影在面内才参与；主面按重心分摊反力。穿透超过捕获带可能漏检，需限制增量并核查结果。`nonlinear-task.js` 与 worker/UI分离。
- `robotics/urdf.js`: 受限XML解析、树与关节顺序、mimic展开、SRDF排除。URDF约定参考 https://ros-industrial.github.io/ros2_i_training/_source/urdf/introduction.html 。`resources.js` 解析本地相对及package资源，视觉网格与碰撞代理分离。`urdf-dynamics.js`: 世界系递推位姿、速度、角速度、线/角加速度，根线加速度−g；COM惯量旋转，F=m a，N=Iα+ω×Iω+r×F；从叶到根累积wrench，旋转轴取矩、移动轴取力，mimic乘数映射到独立广义力。外载为世界系link原点wrench。质量矩阵以零重力零速度逐轴单位加速度生成。
- `robotics/self-collision.js`: 多碰撞体按link对检查，SRDF/相邻过滤，默认凸查询，双mesh精确表面距离可选；报告不确定/缺失几何，路径采样检查。圆柱以外接32边形近似；大凸点集减少采样会标记uncertain。视觉着色和报告不影响动力学结果。

## 工程验证要求

线性材料与小载荷解析/已有FEM对照；有限变形客观性；J2屈服面及加载历史；接触反力守恒、残差和网格/罚刚度收敛；URDF解析单摆与质量矩阵对称性；CCD纯角运动、分离间隙和复合凹空区域。当前提供可执行的测试及实际OCC示例。用户实际零件、复杂装配、三维摩擦接触与工程强度认证必须另做验证。不要将收敛、示例及近似代理等同商业级求解精度。

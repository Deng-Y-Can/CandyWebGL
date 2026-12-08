# 第八章 · 科学计算与工程可视化

Alpha 8 / WebGL 2。所有示例数据为合成教学数据，不是实测雷达、医学或工程检测结果。各节保留独立 scene.js、统一实验面板、版本化脚本及原几何调试入口。

| 节 | 技术 | 实现与实验 |
|---|---|---|
| 8.1 扫描云图 | Point Cloud | 60,000 个可重复生成的模拟管廊点；实际 VBO、POINTS、圆点精灵、高度颜色、轴向截面筛选。切换 2,000–60,000 点、点大小与截面位置。 |
| 8.2 百万山云 | LOD | 1024×1024 候选网格（1,048,576 点），顶点着色器由 gl_VertexID 计算高度；距离决定步长 1/2/4/8，另有固定百万点和固定低细节（16）。实际提交点数可读；全局规则 LOD，非八叉树分块流式加载，无无缝过渡。 |
| 8.3 八域寻点 | Octree | 3,600 个点，八叉划分、容量 24、最大深度 5，AABB 范围查询；显示查询盒、命中点和实际测试点数，可切换树层级。 |
| 8.4 城郭裁剪 | Frustum Culling | 225 个建筑 AABB，VP 矩阵提取六平面，正顶点保守测试，剔除后实际跳过绘制调用；独立相机、方向、FOV、总览与不剔除对照。不是遮挡剔除。 |
| 8.5 射线寻踪 | BVH | 193 个三角形，最长轴中位数切分、Slab 射线盒、Möller–Trumbore 三角形求交、近到远遍历和最近命中剪枝。显示射线、访问的盒、命中点、实际三角形测试次数。 |
| 8.6 玉石透视 | Volume Rendering | 48³ RGBA8 3D 纹理（R 通道密度），逆 VP 射线重建、盒相交、三线性纹理采样、指数吸收、前向颜色/透明度合成、早停、MIP 最大强度投影及轴向切片。 |
| 8.7 等值浮雕 | Marching Cubes | 经典 256-case 表、规则体素格、边线性插值、中心差分梯度法线、三角形朝向校正；3 种标量场、12–40 分辨率及 iso。经典算法不保证模糊案例拓扑一致，不是 MC33 或水密 CAD 网格。 |
| 8.8 墨玉隐面 | Ray Marching | SDF 球体、圆环、光滑并集、球面追踪、有限差分法线和直接光照；步数热图、法线预览，无实体顶点网格。 |
| 8.9 水墨流场 | GPU Fluid | 128² RGBA16F 速度/压力/染料双缓冲，散度和投影后散度纹理；半拉格朗日平流（手动双线性）、旋流注入、Jacobi 压力迭代、梯度减法、染料扩散外观由平流插值与耗散产生。教学级近似不可压二维流场，非工程 CFD；有限压力迭代、简化墙边条件，无显式粘性扩散步骤。 |
| 8.10 青纹生长 | GPU Ping-Pong | 192² RGBA16F，Gray–Scott 反应扩散，9 点 Laplacian、显式 Euler、周期边界；两组参数和自定义 F/K，可显示 A/B 浓度或青金配色。 |

## 关键公式
- 六平面：clip = VP * world，平面为第四行 ± 第一/二/三行；对每平面选择 AABB 最大支持点，若在外侧则保守拒绝。
- Marching Cubes 边交点：p = a + (b-a)*(iso-fa)/(fb-fa)。每个网格立方体分类后从边表生成三角形。
- 体积合成：alpha = 1-exp(-density*step)，C += (1-A)*alpha*color，A += (1-A)*alpha。
- 流体投影：div = ∇·v，近似求解 ∇²p=div，v ← v-∇p；半拉格朗日回溯使用以 texel/step 为单位的速度。
- Gray–Scott：A' = DA∇²A - AB² + F(1-A)，B' = DB∇²B + AB² - (F+K)B。每次渲染执行若干固定模拟步，速度依帧率而异，未做真实时间同步。

## 设备及调试说明
新增课程均无运行时外网依赖。8.9 / 8.10 必须具备 EXT_color_buffer_float；不支持时显示明确错误，未提供低精度回退。8.2 的百万点模式可能在低端设备较慢。8.2 顶点为着色器程序化生成，统一几何工具只统计提交量，不推断点位置。8.6、8.8、8.9、8.10 是屏幕空间计算，不具有可提取的实体三维网格；8.8 法线为逐像素计算。8.7 的等值面与 8.1/8.3 的点数据可直接由几何调试器读取。

## 检查与运行
`node tools/check_chapter8.js`：空间算法和等值面数值检查。`node tools/mesa/trace_chapter8.js . /tmp/alpha8trace` 与 `python tools/mesa/replay_chapter6.py /tmp/alpha8trace /tmp/alpha8render`：记录 WebGL 调用并在 Mesa OpenGL ES 中重放；需要 Node、Python、NumPy、Pillow、Mesa EGL/GLES。不是完整浏览器验收。

经典 Marching Cubes 表来自 scikit-image 的 CASESCLASSIC，许可与归属见 THIRD_PARTY_MC.txt；表以 Base64 存放在 assets/mc-table.js。运行时无需 Python/scikit-image。

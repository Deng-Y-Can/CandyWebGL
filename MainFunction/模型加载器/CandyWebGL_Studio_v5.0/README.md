# Candy WebGL Studio V5.0 — 通用三维工作站（高级内核升级）

V4.0 完整工程增量升级，保留原 12 工作区及原有模型格式、纹理、测量、工程文件、多视口、LOD、动画功能。核心面向任意三维模型，不依赖管道业务。默认球体。前端原生 WebGL2 / ES Modules，无 npm 或 CDN 依赖。可选 CAD 服务在同一台电脑运行，另需 Python 库。

## 启动

1. Windows：安装 Node.js 20+，解压后双击 `start.bat`。或在 CandyWebGL 下运行 `node server.mjs`，用 Chrome/Edge 打开 http://127.0.0.1:8080，开启硬件加速。不可直接双击 index.html。
2. 纯前端模式可用 `python -m http.server 8080 --bind 127.0.0.1`，但没有 CAD 内核服务。
3. 可选 STEP/IGES 内核：Python 环境执行 `python -m pip install -r backend/requirements.txt`（或双击 install-cad.bat）；可选 IFC 内核另执行 `python -m pip install ifcopenshell`。建议独立虚拟环境，并通过环境变量 CANDY_PYTHON 指定该 Python 的可执行文件路径。安装时可能需联网；运行时模型只发送给本机 127.0.0.1 服务，不上传第三方。重启 Node 服务即可使用。
4. `npm test` 不依赖 npm 包；`python tests/cad_kernel_test.py` 需 CadQuery/OCP；`python tests/gles-smoke.py` 需 Linux Mesa EGL/GLES、Node 和 Python 标准库。

## V5 功能与真实边界

| 模块 | 新增/修正 | 边界 |
|---|---|---|
| CAD | 本地 Node API 调用 Python CadQuery / OpenCascade 解析传统 STEP B-Rep 和 IGES 曲面并离散化；IFC 可调用 IfcOpenShell 世界坐标网格 | 需要安装内核；可编辑 B-Rep、参数历史、装配树、颜色语义、BIM 属性未接入；IFC 原生路径未验证。STEP/IGES 默认 mm、IFC 默认 m；不强制转换场景单位 |
| QEM | 面平面二次误差、边折叠候选、局部独立批次、拓扑 link 检查、防翻面/重复面、边界/接缝保护 | 单子网格25万顶点/50万面；目标可能未达；UV与颜色取保留代表顶点，非纹理误差最优；不保证全局无自交 |
| 高级网格修复 | 清理焊接、分离断开顶点扇、邻接一致绕序、耳切填补近似平面凹/凸简单边界、单闭壳体朝外修正 | 不保证所有非流形、自交、非平面或复杂拓扑修复；保留报告，嵌套壳体需人工检查；填洞UV继承原边界 |
| 曲面偏差 | 精确最近三角面点（投影/边/顶点）、BVH AABB下界裁剪；参考所有三角面，源最多10万抽样 | 无符号、采样源点到离散三角面距离，不是解析 CAD 曲面、连续 Hausdorff 或计量认证 |
| PBR | 线性色空间乘色、sRGB 转换、GGX 预过滤环境、余弦漫反射卷积、BRDF LUT、Smith 可见性、IOR/Fresnel 环境折射 | 有限采样近似，环境透射不采样场景后方物体；未完整实现体积吸收、各向异性、全部 glTF 扩展或路径追踪 |
| GPU 体渲染 | R8 3D纹理、192步光线步进、前向合成、复制不透明深度以截断射线、透视/正交、剖切 | 原始标量随工程保存，GPU 8位归一化；1600万体素/显卡最大3D纹理限制；多透明体合成近似，非医学诊断；支持平移，旋转缩放需重采样；保留原切片显示 |
| GPU 蒙皮 | glTF 4权重线性混合，RGBA32F 骨骼矩阵/法线纹理，顶点着色器执行；保守包围盒；播放暂停同步 CPU 几何 | 100万总顶点导入上限；骨骼纹理超限时 CPU 回退；刚性节点与内置双骨骼示例仍走 CPU；Morph、FBX动画、8权重、IK未实现；播放期间不拾取GPU蒙皮网格 |

## 使用要点

- 目录资源解析、PLY face texcoord + TextureFile、PCD多分量字段、FBX 静态层级及 glTF 独立 UV 保留。`examples/PLY面角UV` 可验证纹理关联；复杂 CAD 示例在 `examples/P2-CAD`（sphere-brep.step / sphere-surface.iges）。
- 网格工作区：选择 QEM 二次误差边折叠，输入目标保留比例（0.5 表示约50%），执行生成新对象。大模型先拆分或使用聚类粗简化。高级修复检查报告中的 holes/skipped/nonManifoldEdges/remainingBoundaryEdges/splitVertexFans/flippedShells。原对象自动隐藏，不覆盖源文件。
- 工程测量：选择源对象及参考三角网格，设置公差，点击“精确三角面偏差热力图”。报告以模型原始单位计，源顶点采样上限10万。原最近顶点偏差仍保留，适合点云间比较。
- 科学数据：导入 NRRD 或生成体数据示例，选 GPU 光线步进/透明切片，设置归一化阈值与透明度。选中 GPU 体数据可重新生成参数副本；GPU体不能用于普通三角面测量或PLY导出，保留请保存 .candy。
- 动画：导入 glTF/GLB，选择动画片段，播放导入动画；“暂停并同步测量几何”同步当前姿态，之后测量/导出。停止恢复初始姿态。工程操作会结束当前播放。
- CAD：目录导入 STEP/IGES/IFC 优先调用 `/api/cad`，若失败记录告警并尝试 V4 内置子集。Node 服务仅本地监听，API单任务、128MiB输入、120秒子进程时限、500万输出三角面上限，转换临时文件清理。默认曲面离散线性容差0.1、角度0.15 rad（OCC），不是可编辑 CAD 文件转换器。安装库后的单位/装配需用已知尺寸校验。

## 保留能力与限制

- 26个扩展名：PLY OBJ STL PCD FBX GLTF GLB USD USDA XYZ PTS PTX TXT CSV ASC LAS OFF DXF VTK 3DS STEP STP IGES IGS IFC NRRD。详见 `README_V2_reference.md` / `README_V3_reference.md` / `README_V4_reference.md` 的格式细节。它们是历史说明，旧版限制由本 README 的新增能力覆盖。Draco/Meshopt/KTX2、USDC/USDZ、LAZ/E57、DWG、DICOM 等仍非完整支持。
- 保留点云体素代表点/均匀采样、ROR/SOR、欧式聚类、RANSAC、ICP；网格清理/焊接/聚类/平滑；直线/平面/圆/球拟合、射线壁厚、真实剖面、基础测量、模型生成、扫掠放样拉伸、纹理及 UV 编辑、关键帧和相机路径。
- 普通加载512MiB，固定记录二进制纯点云 PLY/PCD 大于64MiB进入分块路径；131072点/块、50万总览、最多16细节块和2请求；默认静止200万、交互25万点。流式模型只测可见驻留点，不开放全源编辑。纹理默认最长边4096受硬件限制。
- 工程为自包含 `.candy`（保持 V3 归档格式），包含纹理/几何/体素/动画资源与设置；不保存 GPU 缓冲及历史栈。历史12步/768MiB预算。工程打开替换场景，先保存。普通PLY导出不含纹理UV/PBR。操作均使用模型坐标，不自动校准量纲。
- QEM/高级修复/几何分析仍以 Worker CPU 运行，Worker 不可用可降级主线程。首次 BVH/Octree 同步构建、CPU IBL 预计算可能阻塞；真实大模型性能需测试。

## 模块

新增 `backend/cad.py`、`backend/cad-route.mjs`、`src/loaders/cad-kernel.js`、`src/algorithms/qem.js`、`repair.js`、`surface-distance.js`、`src/engine/ibl.js`、`src/science/gpu-volume.js`、`src/animation/gpu-skin.js`。与 V4 原有 loader/registry/resolver、algorithms/jobs、renderer/shaders/render-pipeline、project/archive/history/controller、UI 工作区配合。原几何及纹理资源不因算法结果覆盖。V5 修正非有限点的附加属性同步处理、旧填洞绕序、材质预设残留透射、HDR重复预计算、GPU体代理误导拾取/统计/导出和动画播放时的拾取问题。

## 本次验证

- `npm test` 83/83 项（70项回归 + 13项V5专项）。全部 JS 模块通过 Node 语法检查。
- CAD：实际球体 STEP B-Rep → 3536 个三角面，IGES 曲面 → 1324 个三角面；本地 HTTP 请求 STEP 返回3536面。测试环境未安装 IfcOpenShell。
- Mesa OpenGL ES 3.2：模型/后处理 GLSL 编译链接通过；体光线步进测试中心像素 RGBA [255,92,0,255]；实际顶点着色器变换反馈 [0.449999988,0.300000012,0.400000006]，预期 [.45,.3,.4]。是独立 shader 核心验证，不等同完整渲染器所有 Pass 画面验证。
- Chromium 无法创建 WebGL2；模拟 GL 下完成启动、建模、网格、拟合、材质、体数据和动画界面流程，无页面错误。真实浏览器 WebGL2、Worker、生产级多格式模型、亿点和多百万面性能仍需现场验收。没有宣称已完成商业级 CAD/BIM、任意复杂修复或完整物理光传输。

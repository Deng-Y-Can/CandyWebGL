# Candy WebGL Studio V3.0 — 通用三维工作站（P0 基础版）

原生 WebGL2 + ES Modules，完全本地处理，不依赖 CDN / npm 下载。基于 V2.0 完整项目升级，保留原有 20 个文件扩展名的加载器、测量、纹理编辑、几何分析及几何生成能力。默认展示通用球体；管道、点云管道仅为可选生成类型，不是场景或坐标系统的前提。

## 1. 启动

解压后进入 `CandyWebGL`。Windows 可双击 `start.bat`（需要 Node.js 20+），或执行 `node server.mjs`，打开 `http://127.0.0.1:8080`。也可用 Python 3 执行 `python -m http.server 8080 --bind 127.0.0.1`。建议使用启用硬件加速的 Chrome/Edge，不能直接以 file:// 打开 ES Modules 页面。无需安装 npm 包。

## 2. P0 功能及真实边界

| 功能 | 本版实际实现 | 限制 |
|---|---|---|
| HDR | RGBA16F 线性场景缓冲、后处理阶段色调映射；Radiance RGBE HDR 文件解码（-Y +X、现代 RLE 或平坦像素）与内置工作室环境 | 浮点渲染和混合扩展不足时降级 RGBA8；EXR 和其它扫描排列未支持 |
| IBL | 环境方向采样、Fresnel、粗糙度控制 Mip 层级及粗略漫反射 | 不是严格 GGX 预卷积、BRDF LUT 或球谐漫反射的完整 IBL |
| 阴影 | 方向光深度图、3×3 PCF、分辨率和偏移控制 | 仅不透明三角网格投影；无点云、透明阴影或级联阴影 |
| EDL | 基于深度纹理、线性化视深和对数深度差的邻域增强 | 透明 OIT 点没有写入不透明深度，不参与完整 EDL；不同模型尺度需要调强度 |
| 后处理 | 屏幕空间边缘平滑（FXAA 近似）、邻域亮度泛光、Reinhard/ACES 近似 | 非完整 FXAA 官方实现；未加入 SSAO/SSR、多级高斯 Bloom |
| 透明渲染 | 浮点加法累积与对数透射率合成的近似 OIT；无扩展自动回退按网格距离排序 | 不保证精确透明层颜色，非物理折射；透射仍是透明混合近似 |
| BVH | 三角形空间中值分层、射线-AABB 裁剪、精确三角面求交 | 首次使用同步构建，百万面模型首次拾取仍可能短时阻塞 |
| Octree/LOD | 内存点云空间八叉树、视锥剔除、可见叶节点预算分配、交互/静止点数分级 | 八叉树首次同步建立；不是 GPU 驱动的完整屏幕误差 LOD，不对网格做自动简化 |
| 分块加载 | >64 MiB 的固定记录二进制纯点云 PLY（大小端）、未压缩二进制 PCD 使用 File.slice；逐块读出真实包围盒、全局 Overview、相机关注块 Detail、缓存淘汰、替换相应 Overview 样本 | 首次需扫描全文件；块沿原文件记录顺序切分，不是磁盘八叉树；大型纹理网格、ASCII、压缩 PCD 仍走普通加载（512 MiB 单文件上限）；未承诺 GB/亿点实机性能 |
| UI | 场景/渲染/测量/分析/材质工作区，单/双/四视口共享 GPU 数据；独立相机、可联动中心及缩放、面板宽度拖动、左右交换停靠、显隐、最大化 | 非任意浮动窗口或完整拖放 DockManager；渲染设置仍全局，测量文字标签显示于主视口，三维辅助线所有视口可见 |
| 工程 | `.candy` 自包含二进制包，保存几何、索引、材料、纹理、HDR、源流式文件、模型显隐/平移、相机、视点、布局、设置及测量 | 不保存 GPU 缓冲、空间索引或历史栈；打开流式工程时重建索引；未实现自动保存/跨会话撤销 |
| 撤销重做 | 对象新增、删除、显隐、改名、变换、纹理/材质、完成的测量和渲染设置等快照；Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z | 12 步/768 MiB 共享 CPU 数据预算，超限丢弃旧快照；大工程撤销重建 GPU 资源；相机/布局不单独记录历史，工程保存会记录 |

### 分块点云使用

直接导入符合条件的 PLY 或 PCD 文件。索引构建显示进度，可取消；初始总览默认最多 50 万采样点，文件记录块默认 131072 点，静止时按视锥及相机中心逐步请求细节。最多 16 个细节块、2 个并发请求；交互时缩小驻留预算并停止发起新细节请求。源文件不修改；导出流式模型时下载原始文件（不烘焙平移），工程包另保存变换。测量拾取仅针对已渲染的点；流式模型全源截面/几何破坏性编辑暂不开放，防止局部缓存冒充完整数据。普通模型仍可做完整分析。

## 3. 格式兼容增量

- PLY：保留 V2 面角 UV、TextureFile、大小端、顶点 UV、多纹理及同名资源匹配；增加 UV 字段别名、重复相同接缝坐标复用顶点，减少重复数据。普通网格仍按索引渲染。不支持所有厂商私有 element 语义；一般多边形仍用扇形三角化，凹多边形可能需预处理。
- FBX：常见 ASCII/Binary 版本和压缩数组、Geometry 多实例、父子变换、常用 RotationOrder、Pre/PostRotation、Rotation/Scaling Pivot 与 Offset、Geometric TRS、镜像绕序、法线索引别名、材质连接。复杂 InheritType、约束、动画、骨骼/蒙皮和专有材质网络仍不完整。
- glTF/GLB：保留外部/内嵌 Buffer 和图片、交错/稀疏 Accessor、索引/非索引图元；5 个主要纹理槽独立选择 UV 集和 KHR_texture_transform，保留采样器过滤、法线缩放和 AO 强度；镜像节点修正三角绕序；明确报告 Draco/Meshopt 解码器缺失。仅静态几何；KTX2/Basis、蒙皮、动画、Morph 等仍未实现，Transmission 仅近似透明。各纹理槽缺少 UV 时使用已有通用 UV，不保证原始材质效果。
- PCD：保留 ASCII / Binary / LZF binary_compressed；支持 RGBA 打包透明、法线别名、强度别名，保存 COUNT 多分量额外字段和组织化尺寸、VIEWPOINT 元数据（不自动应用 VIEWPOINT）；普通解析附加字段 Float64Array 预算 128 MiB，尚无任意字段交互染色面板。流式路径仅保留 XYZ/颜色/法线/强度等常用显示属性，其他字段仍在原始源文件内。
- 其他 V2 格式继续保持原有支持范围：OBJ/MTL、STL、USDA、XYZ/PTS/PTX、LAS、OFF、DXF、VTK、3DS、TXT/CSV/ASC。详细基础兼容性见 README_V2_reference.md；旧文件内的状态描述对应 V2，不代表 V3 测试结论。

## 4. 模块结构

- `src/engine/hdr.js`：Radiance 解码及程序化工作室环境。
- `src/engine/render-pipeline.js`：浮点/普通场景目标、方向光阴影、OIT 累积、后处理。
- `src/engine/gl-utils.js`：GPU 程序及纹理、Framebuffer 工具。
- `src/core/renderer.js` 与 `shaders.js`：原有渲染核心与材质 shader，接入新管线。
- `src/spatial/bvh.js`、`octree.js`、`chunked-cloud.js`：空间索引、层级抽样与分块读取。
- `src/project/archive.js`、`history.js`、`controller.js`：工程编码、历史管理、应用接入。
- `src/workspaces/viewports.js`、`docking.js`：视口与面板布局。
- `src/ui/pipeline-controls.js`：高级管线参数面板。
- `src/loaders/`：各格式独立加载器及 CPU 解析器。
- `src/tools/`：拾取、测量、剖面、统计与导出；`src/geometry/`：通用参数化生成。

## 5. 操作流程

1. 文件夹导入：选择包含模型、材质、图片的整个目录，或选择多个关联文件。PLY `comment TextureFile mesh30.png` 自动查找同目录图片。
2. 右侧渲染页顶部“高级渲染管线 · V3”可启停 HDR、IBL、阴影、EDL、抗锯齿、泛光、OIT、Octree；色调映射在原有光照与曝光区。
3. 顶部第二行 `1/2/4` 切换视口；鼠标操作所在视口，联动开关同步中心/尺度。侧栏可交换、折叠和拖动宽度。
4. 保存工程导出 scene.candy；打开工程时会替换当前场景。先保存重要项目。源几何与纹理包含在工程中，普通项目无需再次选择原始文件。
5. 普通模型导出为基础 PLY（位置、颜色、面索引），不保存全部材质/UV；需要保留全部材质请使用 `.candy` 工程。

## 6. 验证和已知限制

运行 `npm test`（仅使用 Node 内置测试运行器）。49 项测试通过：35 项 V2 回归、14 项 P0 新测试。`node tests/large-ply.mjs` 复现用户提供的 1556322 顶点、3111358 面片的合成纹理 PLY；本次解析 130.57 MiB 输入约 7.46 秒，全部几何和 UV 保留。不是用户真实模型和 GPU 性能基准。两套 GLSL 程序均在 Mesa OpenGL ES 3.2 环境编译及链接成功。JavaScript 模块语法检查通过。

Chromium 测试环境禁止普通页面导航并禁用 WebGL2。使用本地源码注入及模拟 GL 接口验证应用启动、四视口切换、对象删除、撤销、重做；这不是实际 GPU 渲染验证。真实 WebGL2 下的 HDR/阴影/OIT/纹理效果与性能、浏览器 Worker 路径、各种真实厂商文件仍需在用户设备上验证。本版是 P0 可开发基础版本，不是完整 Blender/CloudCompare 等价产品。

# Candy WebGL Studio V2.0

独立的多格式模型解析、渲染、测量和分析工作台。原生 WebGL2 + ES Modules，无 npm 第三方依赖，不需要上传模型。V2 在 V1 基础上重点修复 PLY 面角纹理坐标，并扩展加载器变体、渲染模式、分析和场景工具。

## 启动与使用

Windows 安装 Node.js 20+ 后双击 `start.bat`，或执行 `node server.mjs`，用新版 Chrome/Edge 打开 `http://127.0.0.1:8080`。也可以在项目目录执行 `python -m http.server 8080 --bind 127.0.0.1`。不要直接双击 HTML（file:// 不支持完整模块加载）。推荐开启浏览器硬件加速。无需 npm install。

1. 点击“导入文件夹”递归索引模型和资源；建议选择包含所有依赖的上级目录。模型文件及贴图在浏览器本地读取，不自动请求远程资源。选择文件也可多选；相对路径优先、唯一文件名兜底，歧义输出日志。
2. 先清空默认模型，再导入 `examples/PLY面角UV`，验证 mesh30.ply 与 mesh30.png。该小型样例有四个彩色象限，面片 UV 指向正确纹理位置。`examples/纹理平面` 验证 OBJ/MTL/子目录纹理，`examples/点云` 验证点云。
3. 左键旋转，右键或中键平移，滚轮缩放，F 适应视口。六视图、轴测、透视/正交、Y/Z 向上、FOV、自动旋转、视点保存可在界面切换。
4. 左侧管理各模型；右侧分别为渲染、测量、纹理、分析、场景工具。可生成圆管、方管、管道点云、球、圆柱、圆锥、圆环、立方体、平面。
5. 测量选择模式后按提示拾取。多点路径和面积点击完成或 Enter，Esc 取消。模型单位不会因取景缩放而变化；按实际来源设置单位与换算比例。例如毫米坐标以米显示，倍率填 0.001。坡度按当前竖直轴计算；点到平面是无限平面距离，点到直线是无限直线距离。
6. 分析页执行网格统计、指定轴/位置的真实平面交线或点云带宽截取，并导出剖面 CSV。面积为三角面面积之和；体积是有向三角面体积积分的绝对值，仅在闭合、定向一致的网格上可靠，不会自动修复拓扑。场景页提供模型旋转/缩放、复制、显隐、包围盒、视点及场景信息 JSON。
7. 截图输出 WebGL 画布 PNG；测量导出 JSON；模型导出 PLY（几何、颜色，不保留 UV/纹理/PBR）；场景信息 JSON 不等于可恢复的完整工程文件。

## PLY 专项修复

支持 `comment TextureFile mesh30.png` 及 `property list uint8 uint32 vertex_indices` / `property list uint8 float32 texcoord`。顶点 UV 与面角 UV 都可识别，面角优先；同一原始顶点的 UV 冲突时扩展索引顶点，避免不同面之间贴图错位。没有冲突时复用索引。支持多纹理声明、面纹理编号、相对路径及同名图片兜底，缺失纹理会告警。二进制字段根据 header 定义读取，非固定结构体；未知字段按声明跳过。读取非法索引、截断数据、错误 UV 列表长度时拒绝导入。多纹理组可能重复 GPU 缓冲；UV 冲突较多会增加内存。本实现不是流式磁盘分页器。

## 格式及变体

| 扩展名 | 本版支持 | 主要限制 |
|---|---|---|
| PLY | ASCII、binary little/big endian、常见类型别名、点/面、RGB/A、法线、强度、顶点UV、面角UV、多个纹理及面编号 | 凹多边形建议预三角化，非标准自定义属性不一定可视化 |
| OBJ/MTL | 多组/材质、正负索引、顶点色、法线、UV、面/线/点、相对贴图、常见 MTL 参数和贴图 | 高级 MTL UV 变换未完整实现 |
| STL | ASCII、binary、VisCAM/SolidView 与 Magics 常见颜色扩展 | 无标准纹理，非标准颜色存在歧义 |
| PCD | ASCII、binary、binary_compressed (LZF)，不同 SIZE/TYPE/COUNT、packed 或分量 RGB/A、法线、强度等 | 非标准字段仅部分映射显示，不做传感器解算 |
| glTF/GLB | 2.0，JSON/GLB、外部及内嵌 BIN/图像、稀疏/交错/归一化 accessor、静态节点变换、7种图元、常见 PBR 与 unlit、基础 UV 变换 | 不支持 Draco/Meshopt/KTX2、动画/蒙皮；每材质共用一套主 UV，不完整支持不同通道各自 UV |
| FBX | 常见 ASCII/Binary、32/64 位节点记录、压缩数组、多网格、法线/UV映射、材质分组、连接关系、基础 TRS、外部与部分 binary 内嵌纹理 | 不完整支持复杂 pivot、骨骼、动画、ASCII 嵌入图片等 |
| USDA/USD | ASCII Mesh、面、颜色、法线、常见 primvars:st/uv 及索引 | 不支持 USDC/USDZ、完整材质网络和场景组合 |
| XYZ/PTS/TXT/CSV/ASC | 文本 XYZ、RGB、常见强度、PTS 点数头 | 非标准列顺序需转换；TXT/CSV 在有其他模型的文件夹中视作辅助资源，可单独打开 |
| PTX | ASCII 组织化扫描、多个扫描、矩阵变换、RGB/强度 | 不进行配准或扫描解算 |
| OFF | 常见 ASCII OFF/COFF/NOFF/STOFF | 不支持所有二进制扩展 |
| LAS | 未压缩 LAS 1.0–1.4、点记录格式 0–10 的 XYZ、强度、分类及可用 RGB | 不支持 LAZ；以 header offset 为局部原点，跨文件需自行对齐；不做 CRS 转换 |
| DXF | ASCII 基础 3DFACE、SOLID、TRACE、LINE、POINT、LWPOLYLINE | 不支持完整 CAD 实体、曲线/块/装配、DWG、二进制 DXF |
| VTK | legacy ASCII POLYDATA 的点、面、线及部分属性 | 不支持 legacy binary、VTP、体网格 |
| 3DS | 基础 binary 静态三角网格、UV、材质贴图 | 不完整支持局部矩阵、关键帧/动画 |

共 20 个扩展名、15 个独立格式加载器模块（别名共用实现）。这是兼容范围，不代表完整实现所有格式标准。对于 STEP/IGES/DWG/E57/LAZ、USDC/USDZ 等，请使用专业转换器转换为支持的格式。本版不含商业 CAD 内核。大多数多边形格式采用扇形三角化，凹多边形需要预三角化。

## 渲染与纹理

- 模式：PBR（GGX 直接光）、Blinn-Phong、无光照、平面光照、灰模、法线、线框、点、纯纹理、UV 棋盘、深度、顶点颜色、XYZ 染色、强度色谱、分类色、X-Ray。X-Ray 和透明混合为视觉近似，不是物理透射。
- 光照：环境、方向、补光、相机点光，光色、强度、曝光、色调映射、金属度、粗糙度、双面显示、法线/凹凸强度。支持剖切平面、背景、网格、点大小、点数预算。
- 纹理：BaseColor、Normal、Bump、Metallic/Roughness 合图及独立通道、AO、Emissive、Alpha、Specular。支持浏览器解码的 PNG/JPEG/WebP/BMP 等及常见无色表 TGA（原始/RLE，灰度/真彩）；TGA 缩略预览依赖浏览器，实际渲染走自定义解码。支持手动替换、翻转、删除、mipmap、最长边 2048/4096/8192/16384 选项（受 GPU 上限约束）。贴图需 UV。没有完整 HDR IBL、实时阴影、真实折射/透射、OIT、KTX/DDS 压缩纹理；透明子网格排序不保证重叠准确。

## 代码结构与扩展

```
index.html / styles.css          UI 与响应式样式
server.mjs / start.bat           本地服务
src/main.js                      应用入口与生命周期
src/core/                        camera / math / scene / renderer / shaders / texture-decoder
src/loaders/registry.js          注册、校验与统一导入
src/loaders/resolver.js          目录资源解析
src/loaders/worker.js            Worker 后台解析
src/loaders/<format>.js          每类格式独立模块
src/loaders/parsers/             具体 CPU 解析实现
src/geometry/primitives.js       参数化模型
src/tools/                       picking / triangle-index / measure / geometry-analysis / analysis-worker / export
src/ui/controls.js               基础界面
src/ui/advanced.js               分析、变换、视点及高级界面
examples/                        本地验证样例
tests/                           兼容性测试及大 PLY 压测
```

新加载器实现 `async function load(file, ctx)` 返回 geometry 数组，必需 `positions: Float32Array`，可选 `normals`、`colors`、`uvs`、`indices`、`scalar`、`classification`、`material`、`mode: triangles|points|lines`。`material.maps` 对应 renderer 的贴图槽，值为 `{blob, flip, wrapS, wrapT}`。`ctx.resolver` 解析引用资源，`ctx.warn` 汇总提示。登记 registry 即可接入，不依赖 UI 或 GL 上下文。CPU 分析可通过 Worker 执行；Worker 不可用时回退主线程并提示。模型渲染与拾取使用同一几何坐标系。

## 性能与验证

- 默认静止点云预算 200 万、交互预算 25 万，显示上限可配置。模型数据仍保留在内存，非空间分页。单文件 512 MiB 安全上限；GB 级点云需要独立的磁盘分块、渐进 LOD。删除模型释放 GPU 资源。网格拾取先检查三角面块的 AABB，再精确求交；非完整 BVH。拾取不完全模拟透明纹理/背面等 GPU 状态。
- `npm test`：35 项自动测试通过。`node tests/large-ply.mjs`：按用户提供的 PLY 文件头生成 1,556,322 顶点、3,111,358 三角面、130.57 MiB 合成数据，全部保留并校验纹理资源关联、UV、法线和索引。一次测量解析约 6.34 秒、输出主要 typed array 83.10 MiB。该压测无 UV 接缝，纹理为资源关联占位文件，不是用户实际模型；真实大文件性能可能不同。
- GLSL 在 OpenGL ES 3.2 Mesa 软件环境中编译及链接成功。使用受限测试浏览器，通过 Blob 模块加载方式完成小型真实 PLY + PNG 渲染、纹理方向、拾取、正交、面积、剖面和视点验证。普通本地 HTTP 页面导航及模块 Worker 受测试环境策略限制，不能宣称正常 HTTP Worker 路径或目标设备 GPU 已验证。真实百万面纹理模型仍需现场导入确认。
- 测量使用 Float32 模型坐标，精度受输入、坐标大小和拾取误差限制，不是经计量认证的检测系统。场景信息导出不包含完整贴图工程归档；没有实时雷达/视频采集、WPF 报告、布尔内核及完整 CAD 编辑。

V2 延续 V1 对上传 ZIP 中 21 个源码文件的参考和解析层/数学库复用，旧查看器、CAD 数据库和旧 runtime 不作为运行依赖。

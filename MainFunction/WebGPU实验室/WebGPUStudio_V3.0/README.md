# WebGPU Studio V3.0

V0.1–V3.0 集成版本。原生 HTML / CSS / JavaScript ES Modules / WGSL，渲染内核只使用 WebGPU；无 TypeScript、Three.js、Babylon.js、Vue 或 npm 运行依赖。Node.js 提供静态资源、网络资源库、协同及应用发布，GPU 运算在浏览器端执行。

## 1. 启动与部署

**index.html 已移到项目根目录，与 server.js 同级。**

Node.js 18+：在工程根目录运行 `node server.js` 或 `npm start`，Windows 可双击 `start.bat`。不需要 `npm install`。打开 http://localhost:8080/ 。若使用已有的 Node Server，仅使用原有静态渲染功能时，复制 **根目录 index.html 和整个 public/ 目录** 到同一个静态站点目录即可。网络、协同及发布功能需挂载服务端模块（第19节）。确保 JS MIME 为 JavaScript，WGSL 可作为文本获取。

端口可通过 PORT 环境变量指定，监听地址通过 HOST 设置。跨设备访问建议使用可信 HTTPS；内置服务器支持 TLS_KEY 和 TLS_CERT 两个 PEM 路径环境变量，也可由反向代理提供 HTTPS。普通 HTTP 局域网地址不满足多数浏览器的安全上下文要求。服务器默认仅监听本机；远程绑定必须配置共享令牌。服务包含上传与协同接口，不建议直接公开生产部署。

## 2. 版本功能

| 版本 | 功能 |
|---|---|
| V0.4 | PLY ASCII/二进制大小端、OBJ/MTL、STL ASCII/二进制、glTF 2.0/GLB 静态网格；本地图片纹理、UV、外部资源解析、模型目录/多文件导入 |
| V0.5 | 搜索/折叠场景树、模型文件拖放、材质检查器、撤销/重做（30 步）、项目 JSON 导出/导入、保留之前对象管理和变换工具 |
| V0.6 | 方向光+环境光、直接光 GGX/Smith/Schlick 金属粗糙度 PBR、基础色与金属粗糙度贴图、阴影映射/PCF、遮罩与透明混合、光照和材质参数控制 |

| V0.7 | GPU 深度坐标拾取、距离/角度/三角面积、文字标注、世界平面剪裁、顶点/图元编辑、重算法线、UV 翻转、几何历史 |
| V0.8 | WGSL Compute 粒子模拟、实例化圆形粒子、数组加法/乘法/缩放、工作组归约及回读校验 |
| V0.9 | Worker 空间分块、保守剔除、点云紧凑 LOD、实验性网格 LOD、GPU 实例化、分帧上传、闲置资源 LRU、mipmap、阴影缓存 |
| V1.0 | 单/双/四视口共享 GPU 资源、可信插件、二进制项目与 IndexedDB 保存、网页 API 文档 |
| V1.1 | GPU 丢失限次恢复、兼容初始化、资源生命周期与诊断、画布分辨率上限 |
| V1.2 | Render Graph、渲染队列、回读缓冲池、渲染目标池 |
| V1.3 | WGOC 八叉树索引、本地 Blob 分页、HTTP Range、离线转换、预算与取消读取 |
| PLY 增强 | TextureFile 外部图像、face texcoord、UV 接缝顶点拆分、Worker 解析和设备 Buffer 超限分块上传 |

保留 V0.1–V0.3 的 GPU/资源/数学管理、场景与相机、基础几何、GPU ID 拾取、点线面渲染、鼠标交互及 SVG 变换控制器。不是行业专用引擎。

## 3. 使用说明

- 导入模型：选中一个或多个模型及其配套文件。OBJ 的 MTL、图片，glTF 的 BIN、图片，以及带 TextureFile 的 PLY 与其图片必须一同选择。涉及子目录时，优先使用“导入目录”。也可将模型和配套文件一起拖入视口。
- 左键点击选择，左键拖动旋转相机，右键/中键/Shift+左键拖动平移，滚轮缩放。Q/W/E/R = 选择/移动/旋转/缩放；F 聚焦，Delete 删除，Esc 取消当前变换或选择。Ctrl+Z 撤销，Ctrl+Y 或 Ctrl+Shift+Z 重做。重做历史随新编辑截断。重新指定父节点保留局部变换而非世界位置。
- 选中具体 Mesh（而不是导入模型的父分组）可编辑材质。金属度、粗糙度、不透明度、Alpha 裁切阈值实时生效。选择半透明模式默认使用 Weighted OIT（可关闭回到普通 Alpha 混合）；遮罩模式依据阈值剔除像素。基础色纹理和 MR 纹理分别加载/清除；MR 纹理 G=粗糙度、B=金属度。
- 灯光与阴影面板控制方向光、环境光、阴影强度、分辨率；对象可独立设置投射、接收阴影。示例场景包含阴影接收平面，便于测试。
- 项目保存为二进制 `.wgstudio`，兼容旧 JSON；包含几何、纹理、HDR 原始字节、节点图、相机、测量标注、剪裁、灯光、后处理、性能、多视口设置。共享资源去重。活动分页模型不能保存到普通项目。
- 数据本地解析，不向服务器上传文件。依赖资源只解析用户选择的本地文件或 glTF 内嵌 data URI，不自动从外部网址请求。

### 内置示例模型

`public/examples/models/` 包含 5000 点彩色 PLY、ASCII STL、带 MTL 的 OBJ、带外部 BIN/PNG 的 glTF、内嵌贴图 GLB，以及基础色棋盘和 MR 纹理。使用“导入模型”分别选择 `sphere-points.ply`、`triangle.stl`、`quad.obj + quad.mtl + checker.png`、`quad.gltf + quad.bin + checker.png + metallic-roughness.png` 或单独 `quad.glb`。不要一次选择整个目录用于单模型测试（其中几个模型会重叠）。

## 4. 工程结构

```text
WebGPUStudio_v1.6/
├── index.html                 # 主入口（项目根目录）
├── server.js                  # Node HTTP/HTTPS 静态服务器
├── package.json
├── start.bat
├── README.md
├── public/
│   ├── engine/
│   │   ├── index.js           # 引擎公共 API
│   │   ├── core/              # GPU、资源与调度
│   │   ├── math/              # V3 / M4 / Q / 射线
│   │   ├── scene/             # Scene / Object3D / Mesh / 材质参数
│   │   ├── geometry/          # 基础图元、UV
│   │   ├── camera/
│   │   ├── controls/
│   │   ├── render/            # 颜色、透明、阴影、拾取管线
│   │   ├── loaders/           # PLY / OBJ / STL / glTF / 图片
│   │   ├── editor/            # 撤销重做、项目持久化
│   │   ├── tools/             # 测量、网格编辑
│   │   ├── compute/           # Compute、GPU 粒子
│   │   └── workers/           # PLY Worker
│   ├── shaders/               # basic、particles、parallel WGSL
│   ├── studio/                # 编辑器 UI、CSS
│   └── examples/              # 独立示例、测试模型
├── benchmarks/                # 同规模 PLY 合成解析测试
└── tests/                     # Node 单元测试、模拟 GPU 测试
```

## 5. 引擎调用

从根目录 HTML 引用：

```html
<canvas id="view" style="width:100%;height:500px"></canvas>
<script type="module">
import { Engine, Mesh, Geometries, OrbitControls, Loaders } from './public/engine/index.js';
const engine = new Engine(document.querySelector('#view'));
const controls = new OrbitControls(engine);
const mesh = new Mesh('Cube', Geometries.cube(2), [.35,.7,.95,1]);
mesh.material.metallic = .3;
mesh.material.roughness = .25;
engine.scene.add(mesh);
await engine.initialize();
engine.fit();
// 修改属性后 engine.invalidate()；结构改变可调用 engine.changed()。
// 使用 Loaders.loadModels(File[]) 导入本地模型，返回 {objects,warnings}。
// 页面退出时 controls.dispose() 与 engine.dispose()。
</script>
```

独立示例：`/public/examples/basic.html`。位置/法线/RGB 仍为每顶点 9 个 float，UV 独立 2 个 float；`new Geometries.Geometry(vertices, indices, topology, uvs)`。几何视为不可变；需要修改时替换整个 geometry，再请求重绘。右手系 Y-up、列主序矩阵，深度 NDC 0–1。编辑器颜色输入采用 sRGB；PBR 在着色器中转换到线性空间计算再输出显示色。

## 6. 当前范围和限制

- **glTF 基础子集**：支持普通未压缩网格、节点 TRS/可分解矩阵、索引及交错/sparse accessor、UV0、RGB 顶点色、基础色和 MR 贴图、OPAQUE/MASK/BLEND、KHR_materials_unlit。支持首段 LINEAR/STEP TRS 动画；外部蒙皮、其他动画类型、morph、Draco/Meshopt/KTX2、AO/自发光贴图及其他扩展未完整实现；必要的未知扩展拒绝导入，部分可选功能忽略并给出提示。暂不支持顶点 Alpha、多套 UV 和严格单面剔除。
- PLY/OBJ 多边形采用三角扇，适合凸面；复杂凹面请先三角化。OBJ 支持面和无面的顶点集合，不支持 OBJ 曲面/曲线及所有 MTL 选项。STL 不读取厂商自定义颜色扩展。
- PBR 为一盏方向光的金属粗糙度 BRDF + 环境光和近似 HDR IBL，不包含完整 GGX 环境预滤波、全局光照或区域光。阴影使用单张方向光深度图、PCF；只由不透明/遮罩三角网格投射，半透明物体不投射阴影。透明默认使用 Weighted Blended OIT，可切回对象中心排序；OIT 是近似法，颜色合成在线性 HDR 浮点目标。粒子保留普通混合。
- V0.9 已加入 GPU mipmap、Worker 空间分块、视锥剔除、点云 LOD 和分帧上传；PLY 仍在 Worker 中全量解析，其他格式仍在主线程解析。CPU 需要容纳源模型、空间块、纹理和历史，普通导入路径不支持磁盘/网络真正分页；预转换 WGOC 支持。超大纹理超出设备限制时明确报错。点/线原生单像素渲染。图元及 GPU 拾取全部使用 WebGPU，变换手柄与方向标使用 SVG UI。无 WebGL 回退。
- 最多 30 步撤销记录保留 CPU 几何/图像引用以便恢复；独立几何总量超过约 768 MiB 时尽量裁减历史，保留至少两个快照，故不是硬性内存上限；GPU 资源随场景变化释放，估算字节数不含驱动开销。性能栏 CPU Time 不等同 GPU 耗时；Draw Calls 为所有视口颜色 pass 合计，不含阴影与拾取额外 pass。

## 7. 验收

执行 `npm test`，包含旧版数学、场景、相机、资源及模拟 GPU 测试，新增文件解析、历史、项目往返测试。已通过 Node.js 测试、JS 语法、静态资源路径及 ZIP 校验。当前容器 Chromium 的管理策略禁止访问本地网页，**真实 WGSL 编译、GPU 纹理上传、画面、阴影和鼠标操作尚未实机验证**；不能把模拟 GPU 检查视为真机通过。

请在本机 Chrome/Edge 等支持 WebGPU 的浏览器测试：打开首页看 WebGPU Ready 和示例模型；切换相机、拾取和变换；导入上述样例并修改材质；开启/关闭阴影；移动模型观察阴影变化；设置透明度、遮罩，选择重叠对象；导出/打开项目；重连 GPU 验证纹理及几何能重建。遇到问题提供浏览器 F12 控制台错误，便于定位。


## 8. V0.7 专业工具

顶部点击“专业工具”展开右侧面板。

- 坐标/距离/角度/面积：选择工具后依次点击可见模型表面（1/2/3/3 点）；测量从 GPU ID 和深度附件反投影得到世界坐标，而不是对象中心或包围盒。单位 u 为用户模型的世界坐标单位，不自动假定为米。面积是三点构成的三角面积，非曲面面积；角度以第二点为顶点。按 Esc 退出测量。
- 文字标注：先输入文字再点击模型，支持单条删除、全部清除、JSON 导出及项目保存恢复。标记固定于世界坐标，不随被测物体移动；SVG 层投影显示，不进行深度遮挡测试。粒子与辅助网格不是可拾取模型。
- 剪裁：世界 X/Y/Z 平面、坐标偏移、反向保留、从选中模型或场景中心定位；在颜色、拾取、阴影三个 Pass 中执行相同的平面判定。剪裁预览不改原始数据，不生成封口截面。
- 几何编辑：选择具体几何对象，在索引输入框填写从 0 开始的顶点/图元索引；支持读取/修改局部 XYZ、删除指定图元、删除完全处于剪裁舍弃侧的整图元、反转三角面绕序、重算法线和翻转 V。跨平面的图元保留，不做精确布尔切割、拓扑修复或封口。UV、材质及共享原始几何保持；编辑替换几何而非直接修改共用对象，可撤销重做。纹理接缝的拆分顶点编辑需分别修改，重算法线可能改变接缝处平滑效果。

## 9. V0.8 GPU 计算

点击顶部“GPU 计算”展开面板。粒子数量可选 1 万至 50 万，重力及屏幕显示半径可调；启动、暂停/继续、重置、释放。位置与速度驻留在 StorageBuffer，由 WGSL 每帧计算并由 WebGPU 实例化绘制六顶点圆形 billboard，不回读 CPU；采用简单独立弹跳边界、阻尼和重力，不包含粒子间碰撞、流体或模型碰撞。粒子位于世界原点附近，独立于项目场景树，不保存到项目、不参与模型剪裁/阴影/拾取。若相机远离原点，使用示例场景/全景后启动。

并行数组演示：A+B、A×B、A×2.5，1 万至 400 万元素。每组 128 线程，GPU 逐元素计算并进行 workgroup 归约，CPU 合计各组部分和；显示前 8 项、最大元素误差、总和误差及提交到回读耗时（包含排队及回读，不是纯 GPU 执行时间）。输入可由其他网页直接传入 `Float32Array`：

```js
import { ParallelCompute, ParticleSystem } from './public/engine/index.js';
// engine 已 initialize 后
const compute = new ParallelCompute(engine.gpu.device);
const result = await compute.run(new Float32Array([1,2,3]), new Float32Array([4,5,6]), {mode:'add'});
console.log(result.values, result.sum);
// 独立粒子组件：由 Renderer 调度 compute pass 和 draw pass
const particles = new ParticleSystem(engine.gpu, engine.renderer.resources);
await particles.initialize(50000);
engine.renderer.particles = particles;
particles.running = true;
engine.invalidate();
// 使用完毕 particles.dispose(); engine.renderer.particles=null; engine.invalidate();
```

## 10. 带纹理 PLY（重点修复）

支持以下 PLY 头结构：

```ply
ply
format binary_little_endian 1.0
comment TextureFile mesh30.png
element vertex 1556322
property float32 x
property float32 y
property float32 z
element face 3111358
property list uint8 uint32 vertex_indices
property list uint8 float32 texcoord
end_header
```

**导入方式：** 点击导入模型，同时选择 `mesh30.ply` 和 `mesh30.png`；或点击导入目录，选择包含二者的文件夹；也可一起拖入视口。浏览器不能只凭本地 PLY 中的文件名读取未经授权的图片。支持唯一文件名的大小写不敏感匹配及相对路径解析；找不到图片会提示并保留网格和 UV，可在材质面板手动补选基础色纹理。

face 级 UV 按角点读取（每三角面 6 个 float）；按原始索引和 UV 组合去重，在 UV 接缝拆分顶点，保留三角索引及原始顶点法线/重新生成的平滑法线，不把整网格无条件展开为独立三角面。默认 V=1−v 适配 PLY 纹理坐标约定；如果贴图上下颠倒，选中对象 → 专业工具 → 翻转纹理 V。自动加载纹理后默认无光照材质以尽量显示原始图像颜色，可切换 PBR。单张外部 TextureFile 支持；多图集/逐面纹理编号暂不支持，发现多个 TextureFile 会提示并只选第一张。原有顶点 UV(u/v、s/t、texture_u/texture_v)、顶点 RGB、ASCII/大端/小端及无面点云保持支持。

新增同结构小样例：`public/examples/models/textured-ply/mesh30.ply` + `mesh30.png`（4 个原始顶点、2 面、一个 UV 接缝）；它们不是你的原始文件。

大文件验证：`node benchmarks/large-ply.mjs` 生成与你给出的元素数量完全相同的合成二进制 PLY，约 130.6 MiB，原始 1,556,322 顶点、3,111,358 面、9,334,074 索引，测试中按接缝拆分后 2,000,802 顶点；本容器 Node.js 22 CPU 解析约 2.7 秒。不是实际用户模型，也不代表浏览器 GPU 渲染速度或峰值内存。完整导入还包含 Worker、纹理解码和 GPU 上传。

## 11. V0.8 验收补充

V0.8 基准版本 `npm test` 共 30 项通过（含模拟 GPU 命令和数据回读，不执行真实 WGSL）。新增面级 UV、纹理依赖解析、Buffer 分块、几何编辑、测量、标注持久化、Compute 和粒子资源测试。请在真实 WebGPU 浏览器执行下列验收：

1. 导入 `textured-ply/mesh30.ply` 与 `mesh30.png`，验证棋盘纹理及 UV 接缝；试翻转 V 后撤销。
2. 导入实际 `mesh30.ply` 及图像，检查模型及贴图分辨率、F12 错误、显存占用；初次上传大模型可能较慢。
3. 测量两点、三点，切换标准视图，验证标注及项目保存；切换剪裁方向，确认被剪裁区域不再被拾取且不投射原阴影。
4. 修改顶点、删除图元、撤销/重做，确认纹理没有丢失。
5. 启动/暂停/释放粒子，切换数量；运行数组计算观察误差及回读耗时。
6. 重连 GPU、重新加载场景，检查资源恢复。

当前运行环境 Chromium 的 URLBlocklist 管理策略为 `*`，无法访问本地服务器完成真实 GPU/WGSL/画面验证。不要把 Node 测试、合成 PLY 压力测试及 GPU mock 当作实际浏览器验收结果。


## 12. V0.9 性能优化

顶部“性能 / 平台”打开新面板，配置点云自动 LOD、实验性网格 LOD、视锥剔除、GPU 实例化、闲置几何缓存预算及每帧几何上传预算。

- 大模型以原始图元质心在 4×4×4 空间网格内分组，组内按顶点/索引上限切分，完整保留三角面、法线、颜色和 UV；大于约 8 MiB 的几何通过独立 Worker 分块。每个块独立包围盒与 GPU Buffer；默认单块原始属性数据约不超过 8 MiB，各 Buffer 满足设备限制。分块会复制/重排共享顶点，内存可能增加，CPU 源模型继续用于项目保存、几何编辑、恢复。
- 点云按屏幕投影大小选择全量、每 4 点取 1、每 16 点取 1，低精度层单独生成紧凑顶点及 UV 数据，仅在需要时上传；已驻留的其他层可作为切换时的临时预览。选中对象恢复全精度目标。实验性网格 LOD 通过块内顶点聚类改写索引，仅对无纹理网格，可能有块边裂缝，默认关闭。**带外部纹理的 PLY 保留完整精度，不进行自动几何简化**。测量与拾取对应当前驻留显示层，若需要原始数据精度，应关闭 LOD、等待上传完成再测量。
- 默认每帧新几何上传 24 MiB（单个块过大时允许例外），按需渲染自动继续待上传帧。闲置几何 LRU 预算 512 MiB，当前使用的块不强制驱逐，故不是显存硬上限。纹理、深度、实例、CPU 缓存、历史和驱动开销不计入几何预算。大模型首次加载可能出现渐进显示；普通 PLY/OBJ/STL/glTF 导入仍不实现磁盘/网络分页；V1.3 的独立 WGOC 路径支持。
- 相同 Geometry、颜色与材质的小型不透明三角网格自动通过 GPU instance buffer 合批。实例网格插件可生成 100/1000/5000/10000 个对象进行测试，仍可单独选择。阴影和拾取逐对象绘制；启用实验性网格 LOD 时不进行普通模型实例化合批。较大的分组默认折叠，场景树最多显示 1000 个匹配节点，请搜索名称定位其他对象。
- GPU mipmap：基础色使用 sRGB 纹理、金属粗糙度使用线性纹理，逐级 GPU downsample、三线性采样。阴影图在可见几何、变换、剪裁、投射材质、方向及尺寸变化时刷新；纯相机操作可复用已完成阴影图。大模型阴影可能使更多块驻留；优先观察交互性能时可关闭阴影。
- 统计包含所有视口颜色 pass 的 Draw Calls、图元、实例数量、剔除数量、LOD 块、驻留块、估算资源字节。CPU ms 是提交前 CPU 耗时，不是 GPU 执行时间。

## 13. V1.0 完整平台接口

- 主工具栏“单视口 / 双视口 / 四视口”切换布局。辅助视口分别为前、俯、右视图，可独立旋转、平移、缩放、设置投影/预设和全景，点击选择同步主场景。复用同一 GPU Device、Renderer、几何与纹理，深度与拾取附件按视口分配。主视口保留测量标注、变换手柄和 GPU 粒子；辅助视口不重复运行粒子模拟或显示其粒子，暂不支持独立手柄和测量覆盖层。
- 项目文件 `.wgstudio` 默认使用二进制 WGSTUDIO 容器：JSON 仅保存元数据，几何和图片使用原始二进制段，保持共享资源身份；兼容旧 V0.4–V0.8 JSON 项目。保存场景层级、变换、材质、纹理、主/辅助相机、布局、剪裁、标注、光照、背景和性能设置。不保存粒子运行状态、历史栈或插件可执行代码。
- “浏览器本地项目”使用 IndexedDB，按项目名称保存、打开、列出、删除；存储按网站 origin 隔离，可能受浏览器配额及清理影响，重要项目建议另外导出文件。
- `PluginManager` 支持可信模块注册、启用、禁用、命令及事件、清理函数；示例 `public/plugins/instance-grid.js`。禁用插件撤销命令和事件，不自动删除其生成的普通场景对象。插件需由应用明确导入注册，不执行外部项目内的脚本，不提供第三方插件安全沙箱。
- 浏览器 API 文档：`http://localhost:8080/public/docs/index.html`，也可点页面顶部“API 文档”。引擎公共入口 `public/engine/index.js`。详细使用示例及二进制容器格式见文档。

## 14. V1.0 验收与已知限制

`npm test`：40 项通过（含原有 30 项、新增分块、剔除、LOD、缓存、mipmap 计数、二进制项目兼容、插件、相机与实例化/多视口模拟 GPU 测试）。

执行 `node benchmarks/large-ply-spatial.mjs` 可复现同规模合成 PLY 测试。此次环境：1,556,322 原始顶点 / 3,111,358 三角面，9,334,074 索引；解析约 3.15 秒，空间分块约 2.55 秒，52 块，分块后 CPU 几何约 427.3 MiB，Node 进程 RSS 约 772.9 MiB。原始 PLY 约 130.6 MiB。此合成模型包含大量重复三角面和 UV 变体，分块可能增加顶点副本；此数值不是实际用户模型的显存或帧率。Worker 跨线程拷贝、图片解码和 GPU 上传均未计入。

当前 Chromium 管理策略 URLBlocklist 为 `*`，不能访问本地服务进行真实浏览器 GPU 验收。真实 WGSL 编译、GPU mipmap、实例化画面、交互、多视口及 IndexedDB 浏览器行为需在目标设备验证。Node 测试不等同 GPU 实机通过。V1.0 是集成功能版本，不宣称生产级兼容性或任意规模模型性能保证。请实测：纹理 PLY 导入、远近 LOD、关闭/打开阴影、实例网格、四视口独立相机与共享选择、导出/打开二进制项目及旧 JSON 项目、GPU 重连。大文件仍需足够 RAM/VRAM；纹理网格无自动简化，多图集 PLY 暂不支持。


## 15. V1.1–V1.3 新增功能

### V1.1 稳定性

- 意外 Device Lost 自动最多三次恢复（0.5/1/2 秒退避），也可关闭自动恢复和手动重建。CPU 场景、几何、材质、相机、多视口配置保留；重建 GPU 管线、缓存和视口资源。粒子运行状态不恢复，插件私有 GPU 资源需插件自行管理。显式 dispose 不触发自动恢复。
- 初始化先申请较高的设备限制，失败后尝试默认限制。初始化校验 error scope、未捕获 GPU error 事件、最近 50 条诊断及重复错误合并；连续三次同步绘制异常暂停绘制。诊断页提供画布 DPR 上限 0.5–2、资源数量、峰值估算、池复用、CPU pass 耗时和 JSON 导出。
- `public/examples/validation.html` 提供真实浏览器验证入口：初始化、拾取、Compute 回读、手动 GPU 重建及 HTTP 分页；应在目标浏览器运行，当前环境未运行成功（Chromium 管理策略禁止网页地址）。

### V1.2 渲染架构

- RenderGraph 在实际颜色帧内调度 Shadow、Compute、Color；支持显式依赖、按注册顺序推导读写依赖、拓扑排序、环和缺失依赖检查、条件执行、CPU 耗时。不是完整的自动资源生命周期编译器，拾取仍为独立按需 Pass。
- RenderQueue 区分不透明、透明与选中覆盖，透明按视深从远到近，保留实例合批。当前不透明和透明仍在同一 Color Pass 中绘制。
- ReadbackPool（默认空闲 4 MiB）：只在成功 mapAsync 后 unmap 的回读缓冲复用，失败或超预算销毁；RenderTargetPool（默认空闲 32 MiB）：按尺寸、格式、用途复用主/辅助视口深度和拾取附件；设备重建时全部释放。预算为闲置池估算，不是总 GPU 显存硬限制。

### V1.3 超大模型：WGOC 1

普通 PLY 加载仍保留。真正的分页入口在右侧“超大模型与磁盘分页”，可打开本地 .wgoc、远程 URL 或内置示例。打开时仅读取 16 字节尾部和 JSON 八叉树索引，按当前所有视口的视锥选择叶子，读取 Blob.slice 或 HTTP Range（严格校验 206），最多三个并发，超视野取消、CPU 几何预算、释放离开目标集的块。几何由原渲染器逐帧上传、剔除及点云 LOD。默认 CPU 几何驻留预算 128 MiB；预算包含叶子基础 TypedArray 和预留的基础几何，不包含索引 JSON、临时读取/解码、点云 LOD 副本、GPU、纹理等。视野超预算时只显示优先叶子，暂无父节点粗层全局预览；此时会出现未加载区域。

离线转换（Node.js，无依赖）：

```bash
node scripts/pack-model.mjs points.xyz points.wgoc
node scripts/pack-model.mjs points.ply points.wgoc --leaf 50000
node scripts/pack-model.mjs mesh30.ply mesh30.wgoc --mesh --texture mesh30.png
```

点云转换支持 XYZ（每行 x y z 或 x y z r g b）和固定标量顶点属性的二进制大/小端点 PLY，流式输入、临时磁盘分区，内存不随全量点数线性增加。坐标以 Float32 保存，颜色归一化。ASCII PLY 点云可继续用旧加载器或先转换 XYZ。网格转换使用 V0.8 的 UV-aware PLY 解析器（离线阶段仍需要完整模型内存，旧解析器元素上限 2000 万）；三角面按质心分区、保留完整角点属性，面级 UV、单张外部纹理可随文件嵌入。无索引角点记录增大磁盘占用，但不跨块共享顶点。纹理只支持单张 PNG/JPEG/WebP（原图上限 64 MiB）。默认在 PLY 同目录读取 TextureFile；其它位置用 --texture。转换时需要足够临时磁盘和输出空间。切勿将输入输出写成同一文件，输出文件不能已存在。

内置 `public/examples/models/octree-demo.wgoc`（16000 点）和 `public/examples/models/textured-ply/mesh30.wgoc`（两面小型 UV 接缝测试）。远程部署需 HTTP Range/HEAD；跨源需 CORS 允许相应请求及暴露 Content-Range、ETag。内置 Node Server 已支持单区间、后缀、416、If-Range。自有服务器须保持该能力。

WGOC 文件格式：按小端顺序存储叶子载荷；点云每点 24 字节（XYZ float32 + RGB float32），网格每角点 44 字节（位置/法线/RGB/UV float32）；可选纹理原始字节；JSON 索引；最后 16 字节 WGOC0001 + u32 索引字节数 + u32 版本 1。索引记录实际 AABB、子节点编号或叶子 offset/length/count，三角网格 count 指角点数。读取前检查树、范围、大小、重叠及节点总数。

分页模型是外部只读资源，不参与普通选择、测量、编辑、阴影投射、项目保存和撤销历史。活动分页模型存在时明确阻止普通项目保存，关闭后可保存普通场景；原 WGOC 文件独立保留。只支持一个活动分页数据源。暂不支持任意原始 PLY 随机分页、网格保纹理 LOD、多纹理图集或 OPFS 缓存。

### 验证

`npm test`：53 项通过（40 项原测试 + 13 项新测试）；覆盖 GPU 恢复状态模拟、资源池、渲染图、队列、索引校验、预算/关闭、二进制 PLY 流式转换、UV 纹理与真实 Node HTTP Range。`node benchmarks/out-of-core.mjs 1000000` 可复现磁盘分页合成压力测试；此测试不是 GPU 帧率或峰值显存测量。实机 WebGPU 验证页面见上，尚未进行真实浏览器 GPU 验收。

本轮 100 万点合成二进制 PLY 测试：输入 15,000,181 字节，输出 24,008,917 字节，73 个树节点，转换约 1.74 秒；初次只读 8,917 字节索引（含尾部），16 MiB 基础几何预算下选择 24 个叶子、375,000 点、9,000,000 字节磁盘载荷，对应 16,500,000 字节基础几何。该结果受数据分布、磁盘和 CPU 影响，不能外推为真实 GPU 性能。


## 16. V1.4–V1.6

顶部“材质与环境”“后处理”“几何建模”分别打开对应功能。HDR：加载 Radiance RGBE `.hdr`（-Y +X，现代 RLE/原始像素，最多16M像素），或启用内置 Studio 环境。RGBE 解码到 Float32，上传 RGBA16F，普通 mip 近似漫反射与粗糙反射，非严格 PBR 环境卷积。支持 glTF UV0 法线贴图，也可选中网格手动加载；屏幕空间导数构建切线基，强度0–2。HDR 强度、原始资产、法线图和节点定义随普通项目保存。节点图可通过卡片增删节点、选择连接并编辑 JSON，Scalar/Color/Add/Multiply/Mix，应用常量输出到颜色、金属度、粗糙度、不透明度；不执行任意脚本或自定义 WGSL。

后处理：线性 RGBA16F + 深度纹理；曝光、Reinhard、ACES 近似及旧截断色调映射；深度邻域 AO、3×3 Bloom、加权混合 OIT。OIT 透明颜色/权重累积与 revealage 独立附件，按需申请并复用；禁用 OIT 回到排序混合。后处理按视口执行。粒子仍是普通 Alpha，不参与 OIT 累积；AO 只根据不透明深度估算，不是完整 SSAO/GTAO。

建模：拓扑报告（位置量化合并，仅检测边 incidence、退化与绕序）、退化面清理、四分细分（≤25万面）、Laplacian 平滑（≤30万顶点，固定索引边界）、Bezier 4×4 控制点/旋转/任意参数曲面 API、BSP 并/交/差（合计≤5000面，闭合且一致绕序外向输入，实验性）。布尔输出世界坐标，保留角点 UV/RGB 但 UI 使用 A 的基础颜色，不合并多材质；空交集返回 null。源对象隐藏而不删除，操作可撤销。复杂、自交、极薄或数值尺度异常的模型不保证正确，不能视为工业 CAD 精确内核。曲面仅离散三角网格，不是 NURBS 或精确 B-rep。

新增示例 `public/examples/models/advanced/studio.hdr` 与 `normal-wave.png`；新版实机验证页 `/public/examples/validation.html` 检查 HDR/OIT 透射率 GPU 回读、法线图和后处理提交。

`npm test`：70 项全部通过（53 项旧测试 +17 项新增），包括 RGBE、材质节点、BSP 体积及封闭边、曲面、网格编辑、项目往返、HDR/OIT 模拟命令与资源释放。真实浏览器 GPU 验证仍受当前环境管理策略限制，不宣称实机通过。完整中文技术文档见根目录 `WebGPUStudio_V2.2_技术手册.docx`。


## 17. V1.7–V1.9

- **二维编辑**：首页顶部“二维编辑”，或 `public/workspaces/2d.html`。矩形、椭圆、简单凹多边形、线段、Bezier、栅格文字图集、柱状/折线/散点图。图层选择/显隐/排序、拖动、平移、缩放、属性修改、撤销/重做、独立 WG2D JSON 保存恢复、PNG 导出。CPU 三角化与字体栅格化，最终图形由 WebGPU 绘制；无 WebGL 回退。多边形不含孔洞/自交，文字非 SDF，无完整排版或 SVG 导入。
- **三维动画**：首页工具栏“动画时间轴”。选中对象，定位时间，设置变换，记录关键帧；支持线性/阶跃、四元数 SLERP、循环/倍率、暂停/停止。可创建对象示例与双骨骼加权蒙皮示例，并选择关节记录局部 XYZ 旋转关键帧。`Animation.Skeleton` 和 `Animation.SkinRig` 支持父子关节、逆绑定矩阵、每点4权重、CPU 蒙皮（最多5万顶点、128关节），由 WebGPU 渲染。WGSTUDIO 保存原始绑定几何及轨道、权重，恢复时暂停。glTF 仅导入第一段 LINEAR/STEP TRS 动画；外部 skin、Morph、CUBICSPLINE、动画混合暂未支持。蒙皮对象不支持直接修改网格拓扑。
- **GPU 计算**：首页顶部“GPU 算法”或 `public/workspaces/compute.html`。GPUAlgorithms 提供平方、绝对值、缩放、包含式 Scan、Sum、Bitonic Sort、稳定阈值 Filter，最多1048576 Float32 元素，GPU 内部 ping-pong，筛选输出计数及结果回读；非严格浮点精确算法。ComputeTasks 可编译可信 WGSL、管理绑定、编码 dispatch/readback；ComputeGraph 串行拓扑任务依赖（可复用 GPUBuffer；界面平方→求和示例有 CPU 回读）。自定义界面固定 binding 0/1 和128工作组。SpringPhysics 使用 GPU 双缓冲、弹簧力、重力、阻尼及边界反弹，2–256质点，固定步长1/120s，直接从 GPU 状态绘制。尚非通用刚体、流体或布料引擎。
- 实机验证：`public/examples/validation-v19.html`，检查 2D GPU 图集及绘制、GPU 数组回读、弹簧模拟、CPU 蒙皮。Chromium 当前管理策略 URLBlocklist 为 `*`，未在本环境执行真实浏览器渲染；请在目标设备运行。
- `npm test`：88 项通过（70 项原测试 +18 项新增）；新增 GPU 测试为 CPU 模拟命令执行及回读，不等同 WGSL 真机验证。

二维与计算工作区独立 Canvas/Device，可通过浏览器标签页打开；关闭工作区释放资源。仍将根目录 `index.html` 和整个 `public/` 放入已有 Node Server 静态目录，不需要 npm 安装运行依赖。旧版 WGStudio 格式仍可读取；新版骨骼/动画数据只由 V1.9 及后续支持的读取器恢复。

## 18. V2.0–V2.2

### V2.0 专业工作区与 SDK

主界面顶部“工作区与资源”：拖动左右分隔线（也可聚焦后用方向键），折叠/恢复场景树和检查器，本地保存布局；资源面板按身份去重几何和图片并定位引用对象；命令面板支持搜索和执行（Ctrl+Shift+P）；插件面板启用、禁用及调用命令；性能面板显示 Render Graph CPU 编码耗时。二维、GPU 计算继续使用独立页面。不是完整的任意浮动停靠系统或在线插件市场。

`public/engine/index.js` 公开 SDK_VERSION、createStudioEngine、definePlugin、CommandRegistry、listAssets。SDK 封装初始化、导入、项目文件保存/恢复、生命周期；返回项目设置供宿主处理。可信内置插件包括 instance-grid、sphere-grid、scene-stats。PluginManager 增加 listCommands、unregister，并串行处理禁用与重新启用。插件与宿主权限相同，不运行项目文件中脚本。参见 `public/docs/sdk-v22.html`、`public/examples/sdk.html`。

### V2.1 GPU Driven

默认关闭，打开“性能与调度”面板中的 GPU 驱动开关（也可 `await engine.configureGPUDriven(true)`）。实际 Render Graph 在颜色 Pass 前执行 GPU 剔除/LOD Compute；实例矩阵压缩到三个 GPU 缓冲区区域，atomicAdd 写入 drawIndexedIndirect 的 instanceCount；普通点/网格/线空间块通过另一 GPU 任务缓冲生成 drawIndirect/drawIndexedIndirect。屏幕包围盒阈值 70 / 200 像素；纹理几何保持原始精度，网格 LOD 须显式打开旧性能选项。CPU 仍管理数据驻留、LOD 几何构建、上传、透明/阴影/拾取以及分页。选中、辅助对象和分页节点使用原路径；超过设备限制、任务上限（4096块/视口）或未就绪的几何回退。GPU 路径可能同时驻留多层几何；不是全 GPU 场景调度、遮挡剔除或 GPU 构建 LOD。实际可见计数不做逐帧回读，状态栏显示 GPU 候选对象/块和 CPU 已知的图元计数；不能把后者当完整三角面数。支持单、双、四视口独立提交。首次使用建议在目标设备验证页通过后开启。

### V2.2 BVH 与 Compute Ray Tracing

顶部“光线追踪”打开独立 Canvas（共享主 GPUDevice）。提取当前场景快照并在 Worker 构建世界空间三角形 BVH，最长中心跨度中位数切分，默认叶子最多8个三角面；支持取消。节点48字节，三角形160字节，包含顶点、法线、基础颜色、UV、材质常量与纹理层。GPU 逐像素发射透视或正交射线，迭代 AABB/三角形求交、最近命中、方向光阴影、漫反射及粗糙金属反射，1–8次反弹；基础色纹理采样、Alpha Mask、世界剪裁、渐进累积、Reinhard 色调映射。画面可旋转/缩放，改变相机或参数重置样本；暂停/重建/关闭释放资源。UI 320/640/960宽度、16/64/256 spp。默认最多25万面、16个基础色纹理（统一重采样到最大512×512），符合设备限制才加载。透明混合、点线、分页模型不参与；法线/MR贴图仅在传统渲染使用，光追使用平滑法线和材质常量。非完整物理精确 BRDF、硬件光追、动态 TLAS/BLAS、去噪器或实时无噪声路径追踪。场景编辑后需重建快照。原始 PLY/纹理栅格渲染仍保留，不受光追限制。

### 验证与交付

`npm test`：101 项 Node 自动化测试（88 旧测试 + 13 新增），包括 BVH 拓扑/求交、纹理快照、SDK、插件、模拟 GPU 驱动/间接绘制与光追命令/资源。浏览器打开 `public/examples/validation-v22.html`，实际编译新 WGSL、读取 GPU 计数与光追像素；尚未在本环境真实 GPU 验收。之前版本的限制仍然保留，详见 Word 手册。部署入口仍为根目录 index.html + public/。

### 功能导航
主页面按功能分类，不再按新增版本分组。属性检查器顶部“功能导航”可直接展开并定位：对象/变换/PBR、渲染设置、灯光与阴影、测量与标注、空间剪裁、几何建模与网格编辑、材质纹理与环境光、后处理与透明渲染、动画与骨骼、超大模型与磁盘分页、渲染性能与GPU调度、插件与实例测试、本地项目管理、设备诊断、GPU粒子与并行计算。原有操作控件 ID 保留。

## 19. 网络资源、协同与综合图形开发平台（V3.0）

页面按照功能归类，新增顶部「网络与协同」「节点编程」。本轮保留现有引擎、PLY 外部纹理、WGOC、二维/动画/计算、GPU Driven、光线追踪等模块。新增模块均为原生 JS，Node 服务无 npm 依赖。

### 网络部署

`node server.js` 默认监听 127.0.0.1:8080（本机使用）。`STUDIO_STORAGE` 指定服务端可写存储目录，默认工程根目录 `storage/`，不在公开静态目录内。备份整个 storage 目录，单个服务进程使用，不支持多个进程共享写入。配置 LAN/公网时须设置至少 16 字符随机 `STUDIO_TOKEN`，同时配置 HTTPS 证书（`TLS_KEY`、`TLS_CERT`）；勿在不可信网络明文传输访问令牌。Windows PowerShell 示例：

```powershell
$env:HOST='0.0.0.0'
$env:STUDIO_TOKEN='<替换为随机长令牌>'
$env:TLS_KEY='C:\certs\server.key'
$env:TLS_CERT='C:\certs\server.crt'
node server.js
```

已有 Node Server：纯静态功能仍可复制 `index.html` 与 `public/`；网络功能必须同时挂载 `server/service.js` 的 `createService` 路由，或使用本工程 server.js。`createService({dir,token,maxBytes,quotaBytes})` 返回异步处理函数 `(req,res,url)`；在静态路由前调用，返回 true 即已处理。API 默认根路径 `/api/platform/`，因此部署在网站根路径，使用同源 HTTP(S)。反向代理须保留 Host，并确保后端原始协议与 Origin 检查一致；当前实现未信任任意转发头。使用共享访问令牌，不提供账户级 ACL；只有可信团队应共享此服务。登录后 HttpOnly SameSite=Strict 会话 cookie 有效 12 小时，服务重启后须重新登录。建议部署前配置防火墙、TLS、限流、备份。

### 资源库

选择模型和配套文件，或整个目录，上传形成资源包；服务流式写临时文件，计算 SHA-256，按内容去重，目录 JSON 原子替换。保留相对路径，支持 PLY+PNG、OBJ+MTL+纹理、glTF+BIN+纹理，以及单 GLB、STL、WGOC、项目文件。单文件上限 1 GiB、资源库内容预算 20 GiB、最多 4 个并行上传。普通模型下载采用 ReadableStream 进度和取消，最终仍全量解析；单 WGOC 通过 HEAD/206 随机访问，不全量下载。直接 URL 导入支持 HTTP(S) 独立文件，外部 URL 需允许 CORS，WGOC 需要暴露 Content-Length、Content-Range、ETag 等响应头。多文件模型通过资源包导入；不自动遍历外部站点。取消按钮作用于普通上传/下载；WGOC 请使用原有分页关闭操作。删除资源包/取消发布只移除目录项，内容文件仍保留以保护历史版本；暂无自动垃圾回收。

### 协同编辑

两客户端使用同一服务器、登录后选择房间，输入显示名称。空房间从 revision=0 开始；已有版本先同步再编辑。编辑后明确点击「提交当前场景」，二进制快照上传、按内容去重，提交携带 base revision。服务器串行校验与原子提交，竞争请求返回 HTTP 409，不覆盖本地工作；先本地另存，再手动同步、合并和提交。SSE 推送版本变化，5 秒心跳更新在线列表，约 20 秒超时。自动跟随需确认，会以远端场景替换本地，适用于查看客户端。历史恢复是追加新 revision，不删除旧记录。服务器保存共享目录及历史，在线状态和会话仅内存。同步粒度是提交后的完整 `.wgstudio` 快照，不是每次鼠标移动/字段级 CRDT/OT；分页只读模型暂不支持普通项目保存，因此也不能直接同步或发布。共享令牌持有者均有目录读写权限，作者为自报名称而非安全身份。

### 节点编程与材质编程

场景逻辑 DAG：时间、常量、加法、乘法、sin、cos、clamp、negate；拖动节点卡片、选择输入连接，检查循环、缺失引用及数值。输出动作绑定场景树路径，支持位置/缩放/旋转（弧度）、显隐及材质金属度/粗糙度/透明度。层级变化后需重新验证对象路径；预览按秒更新，通过停止预览还原对象属性。图保存于项目 settings，亦可独立导入导出 `.wgprogram`。图运行限制 128 节点/64 动作，不执行任意 JS。

程序材质 DAG：scalar、color、u、v、add、multiply、sin、fract、checker、mix，编译为 WGSL compute shader；使用 rgba8unorm storage texture，按 8×8 工作组运行，通过对齐的 copyTextureToBuffer 回读并编码 PNG，应用到选中对象的 Base Color。支持 128/256/512/1024 分辨率。节点定义保存为 `.wgmaterial` 或项目 settings；烘焙图片随项目保存。是 GPU 程序纹理烘焙，不是动态片元材质或任意着色器编辑器。已有 PBR/HDR/IBL/法线贴图功能保留。

### 应用发布

网络面板点击「发布当前场景及程序」，保存二进制快照与已校验 DAG，生成独立访问地址 `/public/apps/view.html?id=<uuid>`。浏览器加载项目，创建 SDK 引擎及相机交互，执行声明式场景动作，可暂停/继续/重播/全景。发布的是静态场景快照和逻辑图，不是编辑器权限隔离或独立离线 EXE；访问仍使用同一服务器权限。支持发布目录和取消发布；同一场景重新发布生成新应用 ID。只读是播放器 UI 不提供编辑操作，不代表拥有共享令牌的用户没有后台管理权限。

### SDK 与协议

```js
import {ResourceClient, ProgramRuntime, compileMaterialProgram, bakeMaterial} from './public/engine/index.js';
const api = new ResourceClient();
await api.login(token); // 无令牌本机部署可省略
const {hash} = await api.upload(projectBlob);
const room = await api.createRoom('共享场景');
await api.commit(room.id,{base:0,hash,author:'开发者',message:'初始场景'});
const runtime = new ProgramRuntime(engine.scene, program);
runtime.frame(1.5); engine.invalidate();
// runtime.reset();
```

- `/api/platform/session` GET/POST；`blobs` POST、`blobs/:hash` GET/HEAD；`bundles` GET/POST、`bundles/:id` DELETE。
- `rooms` GET/POST、`rooms/:id` GET、`rooms/:id/presence` POST、`rooms/:id/events` GET SSE、`rooms/:id/commit` POST。
- `apps` GET/POST、`apps/:id` GET/DELETE。返回 JSON，文件 GET/HEAD 返回二进制；401 登录，403 同源检查，409 冲突，413 超限，416 错误 Range，507 存储额度不足。

### 验收

`npm test` 累计 109 项通过：新增 8 项含真实 Node HTTP 请求、去重、Range、重启持久化、并发提交 409、SSE、在线状态、历史恢复、发布 API、登录及同源保护，另有 DAG、WGSL 生成和二进制项目往返的 Node 测试。真实浏览器 WebGPU 画面、材质编译/烘焙、多人 UI 交互未完成实机验证。实机步骤见 `public/docs/platform.html`。原有模块仍有前述能力边界。

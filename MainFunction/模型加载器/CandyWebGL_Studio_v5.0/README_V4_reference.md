# Candy WebGL Studio V4.0 — 通用三维工作站（P1 + 部分 P2）

基于 V3.0 P0 完整源码升级，保留全部原有模型导入、WebGL2 渲染、HDR/IBL/EDL/OIT、BVH/Octree/分块点云、测量、场景和工程功能。纯本地 ES Modules，无 npm/CDN 在线依赖。默认球体，核心完全不依赖管道业务；适合普通网格、建筑、机械、点云、地形、数字内容和科学可视化。

## 快速启动

- Windows 解压后进入 CandyWebGL，双击 start.bat（Node.js 20+），或执行 `node server.mjs`，浏览器访问 http://127.0.0.1:8080。
- 没有 Node.js 时使用 `python -m http.server 8080 --bind 127.0.0.1`。必须通过本地 HTTP 打开；Chrome/Edge 启用 WebGL2 硬件加速。
- `npm test` 使用 Node 自带测试执行器，无需 npm install。
- 文件夹导入继续自动关联模型与纹理（含 PLY TextureFile 和 face texcoord），相关回归测试保持通过。`README_V3_reference.md`、`README_V2_reference.md` 记录历史版本 P0 和格式细节；历史说明中关于 glTF 静态动画的限制已由本版取代。

## 新工作区

顶部工作区和右侧标签增加：点云、网格、工程测量、建模、材质、科学数据、动画。参数区滚动，顶部工具栏横向滚动。原有场景、渲染、测量、分析、纹理及多视口保留。算法在 Worker 中运行，受限制时记录日志并回退 CPU 主线程。处理结果创建新的对象，原对象保留并自动隐藏，方便对比；不修改磁盘源文件。显示单位默认模型单位解释，工程分析报告按原始坐标单位给出。

## P1 功能与边界

| 模块 | 已实现 | 边界 |
|---|---|---|
| 点云 | 体素代表点、均匀步长、半径离群过滤、KNN统计离群过滤（SOR）、欧式连通聚类、RANSAC平面分割、Point-to-Point刚体ICP | 体素选代表点而非重心；KNN最多64；近邻算法单次100万点，聚类最多100个子网格，密集大邻域可能耗时；ICP采样、需要初始粗对齐，不是全局配准；流式点云未开放全源算法 |
| 网格 | 退化/重复三角面清理、孤立顶点移除、同位置同UV/颜色焊接、空间顶点聚类简化、边界保护Laplacian平滑、简单凸平面孔洞填补、法线重建 | 不是QEM，简化使用代表顶点，保护已识别的同位置UV接缝；普通UV/颜色近似，可能改变细节；非流形/自交/复杂孔洞未修复；平滑前对非索引网格先焊接；单次最多200万顶点 |
| 工程测量 | PCA直线和平面、多点最小二乘圆和球、平面残差极差、径向极差、拟合RMSE、BVH内法向射线厚度、采样顶点最近邻偏差、公差超限统计、标量热力图、JSON报告 | 拟合不是最小区域GD&T认证；厚度需闭合、一致外法线，不保证最短厚度；偏差为无符号采样顶点到顶点距离，非点到三角面精确距离或M3C2；拟合最多约5万采样点，偏差10万源/20万参考，壁厚最多2万抽样面 |
| 材质 | 每子网格独立基本PBR颜色、metallic/roughness、IOR、clearcoat及粗糙度、透射近似、alpha模式/cutoff、法线/AO强度、自发光、双面、6种材质预设；原10个纹理槽、过滤/包裹、贴图替换/预览、UV平面/圆柱/球面投影、UV缩放/偏移/旋转及拓扑预览 | 透射为透明近似，不是物理折射；clearcoat为直接光+环境近似，未实现全部glTF扩展贴图、物理体积吸收、各向异性等；UV自动投影非专业展开/图集打包；原始UV副本保留；全局材质覆盖及双面设置可能覆盖局部参数 |
| 建模 | 简单凹/凸二维闭合轮廓耳切三角化、拉伸、等顶点数多截面放样、三维折线路径扫掠、旋转/缩放副本，原有场景平移及模型变换 | 非CAD精确B-Rep或布尔内核；轮廓须无自交，放样绕序及对应顶点一致；急转弯扫掠可能自交；现为参数编辑而非视口Gizmo |

### 操作示例

1. 点云：导入 examples/P1-点云/cluster.xyz，选择点云 → 半径过滤/聚类等 → 执行。用左侧显隐恢复原对象；ICP 选择不同对象作为参考，先在场景页粗对齐。
2. 网格：选择三角网格，运行清理/焊接/简化/修复/平滑。调整空间网格尺寸（实际模型单位），较大尺寸可能改变几何。原对象保留。
3. 工程测量：选择完整模型或用已有测量点进行拟合。壁厚和偏差生成新的标量点云；渲染页可调整标量范围。结果按原始模型单位保存，不能视为经计量认证结果。
4. 材质：选子网格 → 修改参数或应用预设；原纹理页继续替换图片。UV生成和变换创建副本。
5. 建模：修改轮廓、路径或各截面 JSON，点击生成。场景页旋转/缩放参数可在建模页应用到副本。

## P2 CAD 与科学数据

- STEP/STP：AP242 `COORDINATES_LIST`、`TRIANGULATED_FACE`、`TRIANGULATED_SURFACE_SET`（含 pnindex）显式三角化子集；也接受兼容的 TRIANGULATED_FACE_SET 表达。未做解析曲面/实体拓扑、装配变换、单位转换及颜色。没有显式三角化数据会明确报错。传统 AP203/AP214 B-Rep 需先用成熟 CAD 内核离散化。
- IFC：IFC4 `IFCTRIANGULATEDFACESET`，含 PnIndex 映射。局部坐标预览，未应用 IFCLOCALPLACEMENT、映射实例、单位、语义对象树、参数化挤出体或布尔实体。不能用作完整BIM审查。
- IGES/IGS：固定列 P 段，110直线、116点、126有理B样条曲线、128未裁剪有理B样条曲面；参数域采样，有限度数与控制点数，曲线最多512段、曲面每轴最多128段。没有应用目录变换、全局自定义分隔符、裁剪边界、B-Rep连接；有裁剪实体时只显示底层未裁剪曲面并记录告警。
- NRRD：3D轴对齐标量，嵌入数据 raw/ascii，常见uint8/int16/uint16/float32/float64及大小端，最多1600万体素。支持程序化标量场，轴向透明切片体显示，X/Y/Z切换、归一化阈值和alpha控制，每轴最多64采样。不是完整3D纹理GPU ray marching；未支持DICOM、压缩/分离/斜向NRRD或医学诊断。原始体数据随工程保存，可重新生成切片。
- CAD实体字段参考 STEPtools AP242 triangulated_face / triangulated_surface_set schema、buildingSMART IfcTriangulatedFaceSet 与 Eclipse IGES Parameter Data 文档。完整规范覆盖仍需 CAD/IFC 几何内核。

## P2 动画系统

- 相机与对象关键帧：输入时间，记录视点（目标、角度、缩放、投影等）或对象平移/透明度；多轨播放、跳转、删除、清空、导出JSON；相机连续关键帧即路径漫游。线性插值，yaw走较短角度，不是样条路径编辑器。
- glTF/GLB：读取节点层级与TRS关键帧，STEP、LINEAR（旋转使用四元数slerp）、CUBICSPLINE插值，CPU线性混合蒙皮（JOINTS_0/WEIGHTS_0、inverseBindMatrices、世界矩阵及法线变换）。选择含动画的对象，在动画工作区选择片段并播放、跳转或恢复初始姿态。限制15万总顶点；只动画三角网格、每点最多4骨骼影响，不支持Morph、FBX骨骼、IK或GPU蒙皮。复杂动画需要进一步测试；有动态测量应在停止后重取点。
- 内置双骨骼弯曲模型：独立测试动态顶点和法线更新。
- 工程包含关键帧、glTF动画资源、体数据和最终几何/材质。保留原V3归档格式及读取V3工程能力。处理结果保留操作元数据及部分报告；历史12步/768MiB仍有效，动画播放中间帧不作为独立编辑命令。改动几何的副本不继承旧骨骼绑定。

## 新增模块

- `src/algorithms/common.js`：KDTree、Jacobi、线性方程、属性重映射、刚体配准。
- `src/algorithms/pointcloud.js`、`mesh.js`、`engineering.js`：独立算法库；`jobs.js`、`worker.js`：CPU任务。
- `src/materials/editor.js`：预设、UV计算；`src/core/shaders.js`：IOR与clearcoat光照。
- `src/geometry/modeling.js`：耳切、扫掠、放样、拉伸。
- `src/loaders/cad-step.js`、`ifc.js`、`iges.js`、`nrrd.js`：新增解析器。
- `src/science/volume.js`：标量体可视化。
- `src/animation/timeline.js`、`gltf-animation.js`：关键帧、蒙皮及动画资源。
- `src/ui/p1-workspaces.js`：新增工作区控制，不直接实现CPU算法。
- `tests/p1-p2.test.js`：新增专项测试。

## 测试与未验证项

原49项P0/V2回归、新增21项P1/P2专项合计70项自动测试通过，包括实际合成glTF+BIN蒙皮导入与工程往返、STEP/IFC索引、IGES曲线曲面、体数据、拟合、网格厚度等。JavaScript模块语法检查通过；模型及后处理shader在Mesa OpenGL ES 3.2编译链接成功。Chromium环境禁止真实WebGL2，采用模拟GL接口验证启动、拉伸、网格清理、拟合、材质应用、体数据生成、双骨骼和关键帧流程，无页面异常。该模拟不证明GPU画面正确。真实WebGL2渲染、Worker运行路径、复杂真实CAD/动画文件及生产规模性能需要在目标设备验证。本次未声称达到完整CAD内核/专业计量或商业三维软件等价能力。

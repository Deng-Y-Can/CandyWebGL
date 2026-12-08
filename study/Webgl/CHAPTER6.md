# 第六章 · 高级光照与屏幕空间特效（Alpha 6）

全部新课程为原生 WebGL 2，程序化几何和纹理，无额外 CDN、模型或字体依赖。原 59 节保留，新增 10 节（总计 69 节）。

## 公共数据与空间

`assets/lab6.js` 使用 MRT 输出光照颜色、编码法线/反射权重、屏幕速度/上一帧深度，另有 DEPTH_COMPONENT24 深度纹理。每个屏幕空间算法使用当前视图投影矩阵的逆矩阵重建世界坐标：`world = inverse(VP) * vec4(uv*2-1, depth*2-1, 1)`，随后除以 w。深度 1 代表未绘制背景；线性视距取 `-(view * world).z`。速度纹理 RGBA8，RG 以 128/255 为零点、4 倍缩放编码，极端速度会截断。这里选择普通 RGBA8 颜色缓冲以减少额外扩展依赖，非 HDR 管线。

| 课程 | 算法实现 | 可观察的现象与实验 | 已知限制 |
|---|---|---|---|
| 6.1 古院遮蔽 / SSAO | 世界坐标重建、旋转半球采样、深度遮蔽比较、5×5 深度/法线双边过滤 | 最终、原始光照、原始 AO、双边 AO、深度；半径、强度、偏差、样本数 | 仅使用可见表面深度，可能有噪声、漏遮蔽、遮蔽条纹；为教学级近似 |
| 6.2 金玉天光 / IBL | 64² 六面环境贴图、余弦半球蒙特卡洛积分、GGX 重要性采样、Fresnel 与 Smith 几何项 | 漫反射、镜面、环境方向；粗糙度、金属度、亮度 | 每像素各 32 个样本，噪声可见；非 split-sum/预滤波 LUT，程序化环境非实拍 HDRI |
| 6.3 镜廊寻迹 / SSR | 世界空间反射射线投影、逐步深度比较、5 次二分、边缘与距离衰减 | 原始、反射、命中遮罩、深度；步数、距离、厚度、强度 | 屏幕外/遮挡后的物体不可恢复，存在断裂与错命中；未使用 Hi-Z |
| 6.4 青砖浮雕 / POM | 高度纹理、导数 TBN、分层步进、交点插值、扰动法线 | 普通法线、单次视差、POM、高度图；高度、步数、重复次数 | 仅改变纹理采样；几何轮廓、真实阴影不变；无自阴影 |
| 6.5 微缩庭院 / DOF | 线性深度、带符号弥散圆、32 点圆盘采样、深度权重 | 原图、CoC、深度；焦距、光圈、最大模糊半径 | 教学型单层 gather，复杂遮挡边缘可能产生漏色；非真实镜头模型 |
| 6.6 流光飞珠 / Motion Blur | 当前与上帧模型/视图投影、速度缓冲、邻域速度扩张、沿速度采样 | 速度图、原图、深度；飞珠速度、快门、样本数 | RGBA8 速度量化；边缘扩张为近似，速度随实际帧间隔变化；非离线多时间采样 |
| 6.7 寺院光柱 / 体积光 | 聚光灯深度图、沿相机射线步进、阴影可见性、Beer–Lambert 消光、单次散射 | 光源深度、散射分量、原图；密度、亮度、步数、角度 | 有限距离均匀介质、各向同性近似，非多次散射与体积云 |
| 6.8 细栅时序 / TAA | Halton 8 点抖动、双 G-buffer/双历史、深度重投影、3×3 颜色约束、历史拒绝 | 无 AA、抖动当前帧、历史拒绝、累积；历史权重、幅度、深度拒绝 | 实验场景为静态网格+可移动相机，未实现动态物体历史重投影；背景不积累；可能闪烁或模糊 |
| 6.9 山谷长影 / CSM | 相机视锥三段划分、光源正交投影包围、3 张 1024² 深度图、PCF | 级联着色、近/中/远级深度、无阴影；近级分割、最大距离、偏差、PCF | 未做级联过渡混合及 texel snapping，移动相机可有接缝、抖动；教学级方向光阴影 |
| 6.10 山水镜湖 / 水面 | 平面镜像 VP、水上/水下裁剪、反射与折射 FBO、解析波纹法线、Fresnel、深度吸收 | 反射图、折射图、波纹法线；波纹、速度、反射、折射 | 平面水面，不实际位移网格；无真实折射追迹、焦散、泡沫或流体模拟 |

## 建议学习路径

先学 4.9 MRT、4.13 延迟光照、3.18 阴影与 5.6 PBR，再学习第六章；6.8 可与 4.12 的 MSAA/FXAA 对照。几何调试中的法线指网格法线，而不是法线贴图、POM 或水面逐片元扰动后的法线。多遍实验优先显示相机 G-buffer 源几何；几何叠加不修改 GL 绘制状态。

## 运行与复查

在全新解压目录（含 index.html）执行 `python -m http.server 8060`，访问 `http://localhost:8060/index.html?v=6.0.0`。Chrome/Edge 需支持 WebGL 2。弱 GPU 建议缩小浏览器窗口，降低步数/样本数。测试脚本：

```
python -m pip install playwright
python tools/check_browser.py --channel chrome --chapter 6 --geometry
python tools/check_browser.py --channel chrome --lesson 4.12
```

Linux + Mesa/EGL 的可选软件绘制复现（需 Node.js、Python、numpy、Pillow、libEGL、Mesa 软件驱动）：

```
node tools/mesa/trace_chapter6.js . ./trace6
python tools/mesa/replay_chapter6.py ./trace6 ./render6
```

Node 录制使用模拟 DOM 与 GL API，EGL 重放使用真实 GLSL 编译、链接、FBO 和绘制。它不验证浏览器 WebGL 特有约束、交互性能或所有参数组合，不等同实机验收。

技术参考：MDN WebGL2 drawBuffers（https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/drawBuffers）；MDN framebufferTexture2D（https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/framebufferTexture2D）；TAA survey（https://doi.org/10.1111/cgf.14018）。

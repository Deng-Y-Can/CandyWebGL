# Candy WebGL Study · Alpha 10（10.0.0）

第1–9章共101节教程保持原算法；本轮新增统一着色器 / 管线实验室（左下角），与原几何调试工具（右下角）同时存在。所有课程均接入入口；是否可查看/编辑取决于实际 WebGL 程序和接口类型。

## 使用方式

1. 解压到新目录，进入含 index.html 的文件夹，运行 `python -m http.server 8100`。
2. Chrome/Edge 访问 `http://localhost:8100/index.html?v=10.0.0`，选择课程。
3. 展开「着色器 / 管线实验室」，选择上下文、程序和 Draw 快照，点「刷新当前快照」更新。快照以最近同步任务为组，不保证等于物理显示帧；保留前180个 Draw，统计为全组调用数。默认折叠，仍会记录必要元数据以支持静态课程。
4. GLSL 编辑保留行号、Tab 缩进、原始源码、编译/链接错误日志。默认手动编译，可勾选停止输入700ms后自动编译。修改只在内存中生效，不修改项目源码。
5. 静态课程没有每帧重绘，可操作原滑块触发绘制，或使用「编译并重载（静态课程）」。后者将一个源匹配补丁存入当前标签页 sessionStorage，重载时再次编译；完全相同源程序可能同时应用补丁。清除补丁并重载可恢复。

## 推荐动手实验

|课程|步骤|预期结果|
|---|---|---|
|1.1 窗棂轮廓|片元 `outColor` 改为 `vec4(0.8,0.35,0.18,1.0)`；编译并重载|窗棂变为朱砂色|
|2.1 王字平移旋转|将 `outColor = u_color;` 改为 `outColor = vec4(u_color.bgr, u_color.a);`，编译并重载|交换红蓝通道，原滑块仍生效|
|2.1 Uniform|恢复原始源码；输入 u_color = `0.8,0.25,0.15,1`，编译并应用覆盖；移动滑块|覆盖颜色但原程序参数不被改写|
|2.7 透视王字|矩阵页，选择 u_matrix 作为合成矩阵，修改局部 XYZ|查看 Clip / NDC / 视口坐标|
|3.12 层级动画|选不同 Draw，检查 uModel 与 uVP|观察每个部件模型矩阵|
|4.9 MRT / 4.13 延迟渲染|管线页查看 FBO Draw，资源页查看附件|区分离屏与屏幕 Pass|
|4.12 抗锯齿|切换模式，刷新快照|查看采样/解析相关 FBO 和绘制差异（blit 本身不计 Draw）|
|5.4 UBO / 5.5 TF|选择程序，查看源码和接口|复杂接口只读，不修改 UBO 或 TF 布局|
|9.7 批处理|切换普通、静态合并、实例化；刷新快照|比较 Draw 数、顶点数量、实例除数|
|9.11 Worker|切换主线程模式，再刷新快照|主线程可记录；Worker 内部不能跨线程直接读取|

## 七个页签

- GLSL 编辑：在同一 GL 上下文新建 program，绑定原属性位置，检查活跃 attribute/uniform 类型和数组长度，限制片元输出声明不变。绘制时临时使用新 program，从原 program 复制 Uniform，应用覆盖，完成后恢复原 program。编译/接口验证失败时保留原程序或之前有效的补丁。并非任意 shader 可替换；不支持新增活跃输入、UBO、Transform Feedback、复杂结构体数组等。运行时 shader 逻辑仍可能造成视觉变化、高负载或 GL 错误。
- Uniform：记录 `uniform*` 调用的提交值，显示已知 scalar/vector/matrix，输入逗号或空格分隔的覆盖值。数组、采样器、Uniform Block 成员只读。原程序未提交的值标为未记录，不假定默认数值。实际复制从 gl.getUniform 读取。单程序最多复制256个 Uniform 元素。补丁记录不计入原资源统计。
- Attribute：Draw 快照中的 VAO、索引缓冲、属性位置、数据类型、分量、字节步长与偏移、归一化、实例除数。矩阵属性的后续列、常量顶点属性值可能未完整展示。
- 矩阵/空间：mat3、mat4 列主序数据按行展示；选择实际 Uniform 构建数学链路，可输入任意局部坐标。识别常见名称（uModel、uVP、u_matrix 等）；合成矩阵只计算可观测阶段，不逆猜拆分。NDC 进行齐次除法，显示 XY 标准裁剪区域和视口坐标；单点判断不代表整个图元可见。并非任意 GLSL 的解释执行。已编辑 Draw 的有效矩阵覆盖也可参与计算。
- 渲染管线：顶点输入、着色器、理论图元装配、裁剪/光栅化、片元深度/模板/混合、输出目标和真实 Draw 列表。仅显示 CPU 观察到的命令状态，并非 GPU 硬件逐指令、逐像素捕获；不会计算实际裁剪后的图元数。
- GPU资源：记录 Buffer、Texture、VAO、FBO、Renderbuffer 创建及删除，最多1600对象；显示已知分配尺寸、纹理格式、附件关系。颜色预览为显式操作、下次绘制结束时的中心最多256×256像素，保存恢复读取帧缓冲、readBuffer、PBO、pack 状态。仅支持已知 RGBA8/RGB8 或默认颜色缓冲；深度、浮点、多采样、数组层等使用课程自带预览。同步 readPixels 可能短暂阻塞，默认不读取 GPU 像素。资源描述不是显存计量。
- 源码：同源 JS / 内联 JS 浏览，基础语法高亮及下载，预览长度限制18万字符，下载完整。第三方 CDN 不能跨域读取。

## 几何调试关系

原 Alpha 5 几何调试保留。新模块与旧模块分别捕获原始管线；GLSL 顶点变形或 Uniform 覆盖后，旧 CPU 叠加不一定与新画面重合。GPU 生成几何、隐式曲面和 Worker 资源不应推断为 CPU 顶点。上下文丢失时清空记录，重建后重新捕获。未逐节验证所有课程的所有 shader 可编辑。

## 验收方法

- `python tools/check_shader_inspector.py --executable /usr/bin/chromium`：真实浏览器 DOM 交互 + 模拟 WebGL；不代表真实 GPU。
- `python tools/mesa/check_alpha10_shader.py`：Linux Mesa GLES 3 实际编译、2.1 原网格绘制、颜色替换、Uniform 拷贝、恢复及 RGBA8 FBO；与浏览器 JS 路径分开验证。
- `python tools/check_alpha10_browser.py --channel chrome`：真实 Chrome/Edge 集成测试（本环境未能完成，需支持 WebGL2）。
- `python tools/check_browser.py --channel chrome --geometry`：全课原实验 smoke test。

4.12继续使用 `aa-alpha5.js`，版本引用更新至10.0.0。本轮另进行了旧脚本的 Mesa 软件回归。完整浏览器渲染及工具实际接口兼容性仍需实机验收。

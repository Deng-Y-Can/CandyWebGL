# 3D Visual Studio V0.3 — 统一编辑器基础版

## 快速启动（Windows）

1. 完整解压 ZIP，保留 `shared`、`modules`、`vendor` 等目录。
2. 首次联网双击 `install-deps.cmd`，下载固定版本 Three.js r158 和 MIT 许可证到 `vendor/`。当前交付环境不能下载库，因此 ZIP 中**不包含实际 Three.js 文件**。脚本不是运行时 CDN 加载；安装好之后当前五个模块均不发起 CDN 请求。
3. 使用 Chrome 或 Edge 打开 `index.html`。无须 Node.js、npm、CMake 或编译。若浏览器安全策略拦截本地文件，在目录运行 `python -m http.server 8000`，访问 `http://localhost:8000/`。其他系统可运行 `python tools/install_deps.py`。手动安装方式见 `vendor/README.md`。
4. 需要支持 WebGL 的显卡和浏览器。诗歌空间需要 WebGL 2.0。没有 Three.js 时，太极图和宇宙模块仍可启动，粒子与无人机入口会显示明确的安装提示。

## V0.3 的核心变更

- **一个实际的 Three.js WebGLRenderer**：`shared/render-engine.js` 懒加载一个 renderer，由父工作台持有。两个粒子模块保留各自的 Scene、Camera 和原动画逻辑；切换时复用同一个 canvas/WebGL 上下文，重新应用当前模块的尺寸、DPR、clear color、透明度。隐藏模块的渲染请求被拦截；已有 runtime 暂停其 RAF。重载释放对应场景及其缓存资源，不销毁另一模块。WebGL 上下文丢失/恢复会显示状态提示。
- **共用编辑器**：左侧导航与实际 Three.js 场景树（相机、光源、粒子、星空），中央视窗，右侧对象信息、公共帧属性和实时渲染诊断。场景树反映当前场景对象，不是支持添加/删除任意对象的完整场景编辑器。点击场景节点查看位置、旋转、可见性、顶点数量等，只读。非 Three.js 模块保留各自的内部参数面板，公共树与诊断尚不适用。
- **帧编辑**：选择粒子/无人机，右侧点击“读取 / 刷新”，修改文字、持续时间、采样间隔、主色后点击“应用修改”。通过现有经过校验的项目适配器还原参数，保留所有其他帧和高级配置。公共面板支持每模块最多 20 次撤销/重做，仅针对其自身提交的修改；外部参数或相机状态不一致时拒绝覆盖，提示重新读取或清除历史。帧总览与 V0.2 作品导入/导出继续有效。
- **相机与资源基础**：`shared/camera-core.js` 提供共用旋转/缩放数学函数。保留原拖拽方向与对象旋转逻辑（不是统一的 OrbitControls）；新增无人机滚轮缩放及重置距离。资源管理以场景图、缓存粒子系统和纹理释放为基础，GPU 内存显示为 renderer 全局资源计数，不是字节数。
- **PNG 截图**：共享 renderer 重新绘制后即时复制 framebuffer 至 2D 输出画布，合成粒子渐变背景，输出实际渲染分辨率的 PNG，不包含 UI。只针对已迁移模块。
- **修复渐变背景**：原 V0.2 尝试在 WebGL canvas 上再取得 2D context，实际上不可行。改为透明 WebGL canvas + CSS 渐变背景，截图时合成同样的渐变。
- **依赖本地化**：固定原项目 r158，不升级 Three.js API。安装脚本及手动下载文档均包含；脚本检查基本文件内容，运行时校验 revision。原始 `legacy/` 仍有历史 CDN 引用，不属于离线工作台路径。

## 结构与继续开发

```text
index.html
install-deps.cmd
shared/
  render-engine.js       # 单 renderer / 场景租约 / 截图 / 诊断
  camera-core.js         # 视图旋转和缩放数学
  particle-core.js       # V0.2 粒子采样、材质、缓冲区
  editor.js              # 场景树、公共属性与命令历史
  studio.js              # 模块导航、文件操作、帧总览
  studio.css             # 编辑器布局
  project.js             # V0.2 JSON v1 作品协议
  runtime.js             # RAF 生命周期桥
  module-bundle.js       # 生成的同源 srcdoc 模块内容
modules/                 # 五个模块的可维护源文件
vendor/                  # 本地 Three.js 及许可证（首次安装）
tools/                   # 依赖安装、模块打包
examples/                # 兼容 V0.2 示例作品
legacy/                  # 原始 14 个 HTML，不改动
tests/                   # 静态、浏览器、模拟后端测试
ROADMAP.md
```

平台用同源 `iframe srcdoc` 隔离原来的全局变量/CSS，同时通过父页面共用实际 renderer。修改 `modules/*.html` 或模块内部引用的 `shared/runtime.js`、`project.js`、`particle-core.js`、`camera-core.js` 后运行 `python tools/build_modules.py`，更新 `shared/module-bundle.js`（交付文件已生成，用户运行不需 Python）。直接打开单独模块文件会创建独立的 renderer，不与工作台共享。新增模块需注册导航、作品适配器等入口，并重新生成 bundle。

JSON 作品仍使用 `{"format":"3d-visual-studio","version":1,"module":"...","state":{...}}`，没有改变 V0.2 格式。作品不记录 GPU 数据、真实模拟状态、公共历史或多个模块组合。高级参数面板仍使用原模块实现。保存、导入和公共编辑会暂停对应动画。

## 测试与限制

- 静态检查：`python tests/test_static.py`（需 Node.js，仅用于开发测试），检查所有内联 JS、共享脚本、模块 bundle、外部 script 引用与 renderer 构造入口。
- 浏览器测试：`python tests/test_browser.py`（需 Playwright、BeautifulSoup4 和 Chromium）。容器策略拦截 file:// / 本地 HTTP，测试将实际首页静态资源内联，模块使用交付的真实 srcdoc bundle；首页、依赖缺失提示、太极/宇宙的 JSON 下载和导入、模块状态保留及面板开关通过，无 JS 页面异常。
- **模拟测试**：单 renderer 创建次数、canvas 跨 iframe 移动、隐藏场景拒绝渲染、资源释放、场景树、公共属性、撤销/重做、PNG 文件导出通过。这里使用明确的测试替身和简化作品适配器，不等同于真实 Three.js 渲染或原粒子模块验收。
- 环境无法下载 Three.js 文件且 Chromium 不支持实际 WebGL 2.0，Windows 安装器及真实 WebGL 渲染、GPU 资源切换、截图效果、粒子/无人机的真实项目适配器仍需在用户电脑上验证。没有实测 FPS、显存节省比例。测试替身不包含在生产运行路径中。
- 现阶段未统一诗歌、宇宙和太极的渲染技术；没有跨模块场景合成、完整自由相机、通用预设库或可拖动时间轴。无人机仍为视觉仿真。

## 下一轮 V0.4

优先真机完成 V0.3 验收，再接入通用粒子形态（几何体、图片、文字、固定点数映射和形变），逐步拓展模型采样。复用共享 renderer、ParticleCore、作品协议与公共编辑面板。不新增多套独立 renderer。

# 3D Visual Studio V0.9.1 — 高级渲染与 Shader 实验室

在 V0.8.0 的完整工程基础上新增第十个实验。所有场景使用原生 WebGL2 / GLSL；不使用 Three.js，不需要 npm、CDN 或运行时依赖。

## 运行

完整解压，使用支持 WebGL2 的 Chrome / Edge 打开 `index.html`。也可使用本地静态服务器（例如 `python -m http.server 8000`），无需构建。若 WebGL2 不可用，请检查硬件加速和显卡驱动。历史版本原样归档，不参与运行。

## 十个实验

粒子文本、无人机表演、粒子创作、动画导演台、三维文字艺术、宇宙漫游、音乐与交互、数学几何、Shader 实验室、太极几何。旧作品继续使用 version:1 的 JSON 格式。

## Shader 工作区

- 内置星云、能量光环、SDF 雕塑、极光丝带四套 GLSL 片元程序。选择预设 → 载入代码 → 编译并应用。
- 编辑 `vec3 paint(vec2 uv)` 和辅助函数，无需自己编写 `main`、版本声明与 uniform；uv 原点在左下，范围 0–1。`uTime` 为秒，`uResolution` 为渲染尺寸，`uMouse` 为归一化指针坐标，`uParams` 为 X/Y/Z/W 四维可调参数。
- Ctrl+Enter 编译。编译或链接失败时，保留旧 GPU Program 与画面，日志展示 GLSL 编译器原始诊断（注入 #line 尽量对应编辑器行号）。手动恢复有效代码；保存 JSON 时保留有效程序与草稿，导入只编译有效程序。
- 时间速度、暂停、时间归零、曝光 EV（乘数 2^EV）、Bloom 强度、亮部阈值、四个通用参数；支持 ACES 近似、Reinhard、LDR 柔光、直接渲染和跟随全局。曝光只在 HDR 色调映射模式生效。动画最多约30 FPS，暂停时按需刷新。复杂自定义程序可能导致 GPU 卡顿；只导入可信作品，可先暂停并降低画质。源码上限 20000 字符，不执行用户 JavaScript。
- 示例 `examples/shader-rings.json`；四张实际 GLES3 软件渲染图片在 `previews/v091-*-gles.png`。

## 公共高级后处理

工具栏新增 HDR / ACES。原始、柔光、电影模式保留；太极仍直接渲染。Shader 工作区可单独覆盖全局模式。HDR 先检测 EXT_color_buffer_float，再尝试三个 RGBA16F 帧缓冲并检查完整性；失败自动降级 RGBA8。亮部提取、横/纵向模糊、色调映射与合成均通过原生 GLSL；模糊目标宽高为原画面的约1/3。切换画质、关闭效果、退出模块时释放或重建目标。属性面板新增实际目标格式诊断。该功能是内部高动态范围缓冲与 SDR 色调映射，不是 HDR 显示器输出；旧场景尚未全面进行线性色彩/PBR 校准。

## 开发

`shared/shader-core.js` 管理预设和 GLSL 包装；`shared/shader.js` 管理编辑、编译及状态；`shared/visual-core.js` 管理目标和后处理。修改模块/公共脚本后运行 `python tools/build_modules.py` 重新生成 module-bundle.js。运行不需要 Python，只有开发和测试需要。

见 TEST_REPORT.md、ROADMAP.md。真实 Chromium WebGL2 当前环境不可用；GLES3 软件渲染及模拟浏览器逻辑验证不等同于用户显卡上的全量验收。旧版本说明见 README_V080.md 等。

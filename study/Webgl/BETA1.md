# Candy WebGL 图形学实验室 · Beta 1

## 使用方法

在全新解压目录（包含 index.html）运行 `python -m http.server 8110`，打开 `http://localhost:8110/`。可通过 `#4.12` 等课号定位课程。

- 左侧课程树：按名称、课号、知识点及接口搜索，支持全部、收藏、未完成筛选。
- 中间实验窗口：通过同源 iframe 保留原独立课程及其渲染、参数控制。支持重置、全屏及独立打开。
- 右侧教学讲义：原理、实验、源码三个页签；可下载本节 Markdown 讲义。窄屏默认折叠侧栏。
- 底部工具：调用原课程的几何调试和 GLSL / 管线面板，两者互斥，避免遮挡。独立页面仍保留原工具入口。
- 本地学习记录：完成状态、收藏与工作台主题保存到 localStorage；不同浏览器、端口或清空站点数据后记录不共享。
- 青绿、浅色、深色仅作用于统一工作台外观，不改变实验自身颜色或 GLSL。

## 文档与源码

[9章教学索引](docs/README.md)，以及 `docs/lessons/` 中的101份逐课讲义。每节包含学习目标、原理、源码阅读重点、动手实验和自查问题。

对101节主要脚本追加针对本节的中文教学注释（62个外部脚本、39个HTML内联脚本），另对9个公共模块追加模块说明，对选定的核心算法与4.12渲染步骤添加29处中文注释。保留已有注释、许可证和第三方代码。没有把中文注释写入 GLSL 字符串以免影响编译和行号。讲义的源码重点词可能表示概念/API，而不一定是函数的精确变量名。

## 实现边界

本版主要更新呈现层及教学说明，不统一重写各课程内部参数控件，也不更换原渲染算法。前期课程仍使用其原滑块，后期课程保留参数栏；工作台嵌入模式隐藏重复页眉及学习提示。中间是实际课程页面，非截图。保留底层调试模块版本 10.0.0 以兼容已有着色器补丁与回归工具。部分小屏课程需在实验窗口中滚动或切换独立页。4.5 仍需要原有 CDN；扩展要求及只读限制与 Alpha 10 相同。

## 验收

- `python tools/check_alpha10_static.py`：所有课程及路径、语法检查。
- `node tools/check_chapter7.js`、`node tools/check_chapter8.js`、`node tools/check_chapter9.js`、`node tools/check_geometry.js`：算法及几何调试回归。
- `python tools/check_beta1_ui.py --channel chrome`：真实本地 HTTP 工作台界面测试；本环境 HTTP 被 Chromium 禁止，未通过真实导航。
- `python tools/check_beta1_fixture.py`：实际 Chromium DOM 加载工作台脚本，模拟 iframe、存储与源码传输；不代表 WebGL 通过。
- `python tools/check_browser.py --channel chrome --geometry`：独立课程实机绘制测试，仍需用户电脑执行。

详细结果见 [Beta1-检查记录.txt](Beta1-检查记录.txt)。

## 来源和许可

早期工程基于原 study.zip 教学工程改编，原示例可能源于 WebGL Fundamentals 等项目。保留原有库及版权声明；正式对外发布前应核实相应许可。该说明不在主界面展示。见 README 中的历史记录及工程内各许可证文件。

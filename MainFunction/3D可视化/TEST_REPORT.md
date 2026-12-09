# V1.0 RC2.1 测试报告

本报告只记录本轮实际执行的测试；历史版本记录保留在 TEST_REPORT_RC2.md 及相应测试日志中。

| 检查项 | 结果 |
|---|---|
| JS语法、14个模块本地依赖及 bundle | 通过（test_static.py） |
| RC1/RC2 工程校验、时间轴和确定性粒子求值 | 通过（test_composition.js、test_live.js） |
| 世界 TRS、相机逆变换、对象位置插值、参数非法拒绝、绘制顺序、旧工程默认二维、历史 | 通过（test_world.js） |
| 世界对象共同帧缓冲、深度开启、无中间深度清除、实体及文字深度写入、粒子不写深度 | 浏览器逻辑及 GL 调用测试通过（test_world_browser.py） |
| 对象/相机参数编辑、保存、撤销重做、1080p PNG及预览恢复 | 实际浏览器 UI 与 PNG 编码测试通过，图形使用测试替身 |
| 实际原生网格、点、文字及合成 GLSL | Mesa GLES3 编译及绘制通过 |
| 两个重叠实体反向提交 | Mesa GLES3像素完全一致 |
| 位于实体后面的粒子 / 前面的粒子 | Mesa GLES3：后方像素完全被遮挡、前方可见 |
| 透明世界目标与背景合成 | Mesa GLES3实际渲染通过 |
| 实际字符图集与几何数据 | 浏览器生成字形图集、GLES3实际深度着色器绘制通过 |
| RC1 素材捕获/更新、工程及历史、PNG/序列 | 浏览器逻辑及实际编码测试通过 |
| RC2 实时图层、720p组合视频、24帧ZIP序列、时间恢复 | 浏览器逻辑及实际编码通过，图形使用测试替身 |
| 旧14个独立实验 | native、music、shader、simulation 测试通过；音乐使用实际Web Audio解码 |
| 外部网络请求 | 上述浏览器测试期间0次 |
| 真实 Chromium WebGL2 | 未通过环境能力探测，跳过真机验收 |

`tests/v100rc21-logs/` 保存本轮输出及实际文字顶点/图集测试数据。`previews/v100rc21-world-gles.png` 是使用实际项目着色器、样例网格、粒子数据、文字图集和世界矩阵进行的独立 Mesa 软件渲染，非完整浏览器截图。本次像素遮挡测试使用自有球体网格作可控对照。实际浏览器测试使用测试专用 WebGL API 替身；当前环境同时禁止 file:// 导航。未逐项重跑14个旧实验的独立视频录制；未进行物理显卡性能测试。不能由软件渲染推出真实GPU性能或正式稳定性。

复现新增测试：在项目根目录运行 `node tests/test_world.js`，使用安装了 Playwright 和 BeautifulSoup 的测试环境运行 `python tests/test_world_browser.py`，在具备 Mesa EGL GLES3、NumPy、Pillow 的 Linux 测试环境运行 `python tests/test_world_egl.py`。浏览器测试先生成文字数据，随后 GLES3 测试读取。运行软件本身不需要这些测试依赖。

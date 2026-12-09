# V0.8.0 测试报告

- `python tests/test_static.py`：通过。9 个模块均接入原生 WebGL2，源码语法、内嵌脚本、本地依赖检查通过。
- `node tests/test_sandbox.js`：通过。网格索引边界及有限值、莫比乌斯闭合接缝、4D 拓扑、分形三角面计数、随机种子、轨道半径。
- `node tests/test_graphics.js`、`test_animation.js`、`test_music.js`、`test_text_art.js`：通过（公共图形、动画、音乐和文字数学）。
- `python tests/test_native_logic.py`：通过。八个非音频模块启动及恢复，九种旧粒子形态、图片/OBJ/glTF/GLB、旧诗歌、旧宇宙导入、三种星系选项、种子设置、太阳系模式及焦点参数、六种数学场景与非法数据拒绝。19 次释放应答均为已释放、上下文登记数 0；模拟上下文丢失恢复、公共编辑器撤销重做、PNG 下载路径。测试期间无外部网络请求和 JS 错误。测试使用 WebGL API 替身，不是 GPU 验收。
- `python tests/test_music_browser.py`：通过。真实 Web Audio 合成、WAV 解码、播放/暂停/定位、频谱、模拟麦克风媒体流停止与释放。
- `python tests/test_sandbox_egl.py`：通过。Mesa llvmpipe GLES3 编译/链接新增网格与曼德尔球着色器，实际离屏绘制太阳系、地球、莫比乌斯带、三叶纽结、洛伦兹、四维超立方体、谢尔宾斯基、曼德尔球 8 张预览；亦编译原背景、点云、太极、文字与粒子/无人机着色器。预览使用实际 JS 网格数据、GLSL 和太阳系绘制参数，未经过浏览器 UI 或公共 Bloom。
- `CHROMIUM_PATH=/usr/bin/chromium python tests/test_webgl_browser.py`：跳过（无法创建 WebGL2 上下文）。file:// 被当前浏览器策略阻止，逻辑测试改用实际内嵌页面资源。没有真实浏览器 GPU 验收，也没有测量帧率提升或显存节省比例。

复现测试：Node.js、Python 3、Playwright+Chromium、BeautifulSoup、Pillow、Mesa EGL/GLES3（仅开发验证需要，发布运行不依赖）。测试输出预览保存在 previews/。

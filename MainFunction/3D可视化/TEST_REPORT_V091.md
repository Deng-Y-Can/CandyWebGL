# V0.9.1 测试报告

实际运行的测试：

| 脚本 | 结果 |
|---|---|
| test_static.py | 10 个模块注册、脚本语法、原生 WebGL2 核心与本地依赖检查通过 |
| test_graphics.js / test_animation.js / test_music.js / test_sandbox.js / test_text_art.js | 公共数学、资源、动画、音频、几何与文字单元测试通过 |
| test_visual.js | 模拟浮点成功、缺扩展及 FBO 不完整回退、缩放及资源回收通过 |
| test_native_logic.py | 原有八个非音频模块浏览器逻辑、作品兼容、素材、19 次释放应答、零外网请求通过（WebGL API 测试替身） |
| test_music_browser.py | 实际 Web Audio 合成音乐、WAV 解码、播放/暂停/定位；模拟麦克风及图形，零外网请求通过 |
| test_shader_browser.py | 四套预设、模拟编译失败回滚、Program 数量、错误导入、HDR 回退、关闭及全局模式、草稿恢复、模块切换、零外网请求通过（WebGL API 测试替身） |
| test_shader_egl.py | Mesa llvmpipe GLES3：四个真实 GLSL 编译链接、RGBA16F 三个目标、四道后处理、两种曝光/色调映射输出差异、真实编译器拒绝非法 GLSL；生成四张 960×640 图像 |
| test_text_egl.py | 旧基础着色器及三套 Bloom GLSL 编译链接；太极离屏渲染通过（本轮未提供文字批次参数，未重新执行文字完整合成） |
| test_webgl_browser.py | SKIP：Chromium 无法创建 WebGL2 Context；不可视为通过 |

环境限制：Chromium file:// 被环境策略阻止，浏览器逻辑测试通过项目真实内联资源运行；GPU 调用由测试替身模拟。真实 GLES3 软件离屏预览不包含浏览器编辑器界面。Windows 双击、真实显卡 HDR/浮点混合、长期压力、HDR 显示器输出不在本次验收范围。性能未做量化基准。自定义 GLSL 不受严格执行时限保护，复杂代码可能造成卡顿。

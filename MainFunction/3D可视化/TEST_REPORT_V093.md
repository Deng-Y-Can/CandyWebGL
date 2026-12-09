# V0.9.3 测试报告

## 本轮结果

| 命令/场景 | 结果 |
|---|---|
| python tests/test_static.py | 14 模块、所有 JS 语法、内嵌 bundle、本地依赖通过（最终源码） |
| node tests/test_*.js（逐项运行） | 动画、图形、音乐、数学、模拟、文字、HDR 单元测试通过 |
| python tests/test_native_logic.py | 8 个非音频模块、旧作品及素材导入、19 次释放、上下文模拟恢复、零网络通过 |
| python tests/test_simulation_browser.py | 四个高级模拟实验控制、非法作品拒绝、恢复、释放通过 |
| python tests/test_shader_browser.py | Shader 草稿恢复、编译错误模拟回滚、HDR 回退通过 |
| python tests/test_music_browser.py | 真实 Web Audio 原创合成、WAV 解码、播放暂停定位；模拟麦克风流停止；五模式恢复通过 |
| python tests/test_export_browser.py | 14 模块经实际 UI 下载 PNG；320×240 文件头尺寸验证；预览恢复；4K 3840×2160 PNG 验证 |
| 同上 | 360×640 WebM 实际编码，ffprobe 确认 VP9 视频及 Opus 音轨；FFmpeg 解码 PCM 确认非静音；暂停、继续、手动停止及模块切换锁通过 |
| 同上 | 静态场景 320×240 无音轨 WebM 自动停止；320×240 MP4 实际 H.264 编码；非法尺寸拒绝；零网络及页面 JS 异常 |

## 测试边界

浏览器环境无法创建真实 WebGL2 上下文、file:// 受管理策略限制。浏览器交互测试使用实际页面资源内联及测试专用 WebGL API 替身。新增输出测试中的画面由替身绘制彩条，真实 PNG 编码、MediaRecorder 编码、Web Audio、下载及 ffprobe/FFmpeg 解码均为实际运行；不应将其视为真实三维浏览器画面验收或 4K GPU 性能验收。V0.9.2 流体 RGBA16F/RGBA8 与新增四实验 GLES3 软件渲染的历史测试及实际预览保留（TEST_REPORT_V092.md），本轮未重跑全套离屏 GLSL 测试。四组旧模块浏览器回归在最终输出错误保护微调之前运行，最终输出回归及静态检查在微调后重新运行。

待真机验证：实际 WebGL2 画布 captureStream、HDR 画面截图、4K GPU 分配/长时录制、24/30/60 FPS 实际吞吐、MP4 音视频组合、浏览器 file:// 双击启动。麦克风不参与录制；未进行真实物理麦克风测试。未宣称确定性逐帧输出。

## 真机验收建议

Chrome/Edge 开启硬件加速，打开 index.html；在流体/物理/地形/烟花分别导出 1920×1080 PNG，比较画质与画布宽高；在 Shader 实验室启用 HDR，导出 3840×2160；音乐实验室播放内置音乐，录制 10 秒 WebM，检查声音和画面；测试横竖屏、录制暂停、自动停止、关闭后原画质恢复、切换模块释放。MP4 若无法编码，选 WebM。

# V0.7.0 测试报告

## 已运行
| 命令/项目 | 结果 |
|---|---|
| `python tests/test_static.py` | 八模块注册、语法、全部本地依赖审计通过 |
| `node tests/test_music.js` | 频段隔离、瞬态检测、五模式×四力场、有限坐标、原创合成采样通过 |
| `node tests/test_graphics.js` | 图形数学、缓冲、VAO、资源测试通过 |
| `node tests/test_animation.js` | 动画插值通过 |
| `node tests/test_text_art.js` | 文字布局、动画、配色通过 |
| `python tests/test_native_logic.py` | 原七模块浏览器逻辑回归通过，17 次资源释放应答通过，零外网请求 |
| `DUMP_MUSIC=/tmp/music-batch.json python tests/test_music_browser.py` | 实际 Web Audio 原创合成、WAV 解码、播放暂停、进度定位、频谱；五模式、作品恢复、错误音频回滚、释放、零外网请求；使用实际浏览器 MediaStream 的模拟麦克风路由和停止测试通过 |
| `python tests/test_egl.py /tmp/taiji.png /tmp/music-batch.json previews/v070-music-ring-gles.png` | Mesa GLES3 公共着色器编译和实际音乐点云读回通过 |
| `python tests/test_text_egl.py` | 旧文字着色器及 Bloom GLSL 编译链接通过 |

## 测试边界
- Chromium 的文件 URL 受环境策略限制，采用真实页面资源内联加载。浏览器 WebGL API 使用测试替身，不代表真实 GPU 绘制。Mesa GLES3 软件渲染是真实 GLSL 绘制，使用真实浏览器音频分析生成的粒子数据；音乐预览为直接渲染路径。
- 麦克风测试使用程序生成的 MediaStream，未访问物理麦克风，也未验证用户授权 UI。
- WAV 实际解码通过，其他音频格式取决于浏览器，尚未逐一测试。
- 没有声卡试听、真实显卡、实际显存、长时间运行与 file:// 端到端验收；不宣称量化性能提升。

# V1.0 RC2 测试报告

## 本轮实际执行

| 测试 | 结果 | 范围 |
|---|---|---|
| test_static.py | 通过 | 14模块、所有JS语法、原生核心、运行时本地依赖 |
| test_composition.js | 通过 | RC1 格式、场景时间、淡化、引用及撤销重做 |
| test_live.js | 通过 | 实时适配能力、时间映射、图层插值、lab/director 两次跳转一致 |
| test_live_egl.py | 通过 | llvmpipe GLES3，真实 GLSL 编译、第三 FBO 及深度附件、动态 Shader、旋转网格、实际粒子数据同上下文组合、不同时间像素变化、相同时间像素一致 |
| test_composition_browser.py | 通过 | RC1捕获、混合、撤销、1080p PNG、24帧 ZIP、导入、原实验更新、无异常和外部请求；WebGL测试替身 |
| test_live_browser.py | 通过 | lab/director 动态点上传、内置 Shader 时间、数学网格绘制、动态字段保存、720p 实际视频编码（无音轨，ffprobe核对）、时间恢复、实际24帧序列ZIP；图形为测试替身 |
| test_native_logic.py | 通过 | 8个原非音频模块、重复切换、旧作品及19次释放应答 |
| test_simulation_browser.py | 通过 | 流体、物理、地形、烟花操作与作品恢复 |
| test_shader_browser.py | 通过 | 原Shader编辑器、错误回退及HDR兼容 |
| test_music_browser.py | 通过 | 真实 Web Audio 合成、WAV解码与播放；模拟麦克风流 |

原始日志见 tests/v100rc2-logs/。旧14模块测试在组合编辑器最后输入步长修复前执行，修改只涉及组合代码；组合测试在该修复后重新执行。历史输出测试保留，本轮没有重新执行所有旧模块的实时视频编码。

实际 GLES3 验证使用与项目相同的 GLSL、粒子数据与数学网格，独立测试搭建 FBO、VAO、矩阵与混合通道，不等于运行浏览器 WebGL2 JS 调用链。两张预览是软件绘制测试输出。实际浏览器 WebGL2 探测返回 false；文件协议访问在环境中受限。完整真实浏览器 GPU 渲染、Windows 双击、实体麦克风、设备持续压力、组合视频实际 GPU 帧率仍待验收。当前没有全局共享三维深度、跨层灯光/相机、14模块全动态、组合音轨或插件，不宣称正式稳定版。

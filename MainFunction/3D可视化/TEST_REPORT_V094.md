# V0.9.4 测试报告

## 环境和范围
- Chromium/Playwright 交互测试采用真实浏览器、测试专用 WebGL API 替身。容器 `file://` 被策略阻止，使用实际页面资源内联；尝试 ANGLE SwiftShader 仍无法创建 WebGL2 上下文。不能替代 Windows 双击运行和真实硬件测试。
- Mesa llvmpipe OpenGL ES 3 实际 GLSL 编译、离屏绘制。截图是实际着色器输出或像素实验，并非完整浏览器界面。
- Web Audio、PNG、MediaRecorder 使用真实 Chromium 接口，视频画面为编码测试替身；FFmpeg/ffprobe 验证实际编码和非静音音轨。

| 测试项 | 结果 |
|---|---|
| 14模块注册、bundle、原生 WebGL2、零第三方运行依赖、JS语法 | 通过 |
| 原有数学/图形/动画/文字/音频/模拟单元测试 | 通过 |
| 短边投影、contain 图像边界、滚轮单位、EBO按VAO统计 | 通过 |
| HDR FBO成功/降级/释放；分配失败后尺寸变化重试 | 单元测试通过 |
| 实际 GLES3 抗锯齿 | 通过，960×640测试斜边图中1280个像素变化，均匀区域保持不变 |
| 实际 GLES3 粒子/太极/文字着色器 | 编译链接通过，太极实际绘制通过 |
| 实际 GLES3 RGBA16F + 四道后处理 | 四个Shader预设通过（原始后处理回归，AA另行测试） |
| 实际 GLES3 网格 | 布料、地形、太阳系、地球、数学六场景绘制通过 |
| 原八个非音频模块、Shader及四个模拟模块 | 逻辑回归通过 |
| 音乐解码、播放、频谱、模拟麦克风流释放 | 实际 Web Audio/逻辑回归通过 |
| 八模块切换、19次释放应答、跨模块导入、合成上下文恢复 | 逻辑回归通过 |
| 14个模块指定尺寸 PNG 下载和恢复 | 320×240 实际 PNG编码，使用测试替身场景，通过 |
| 4K PNG | 3840×2160文件尺寸验证通过，使用测试替身 |
| 导演台暂停按需绘制 | 逻辑测试：稳定后250ms无额外绘制 |
| PNG序列 | 320×240、24帧ZIP、CRC、manifest、播放头恢复通过；取消后恢复编辑通过 |
| WebM + Opus、MP4 H.264、实际非静音音轨 | 通过，使用测试替身场景 |
| 暂停、继续、自动停止、切换锁、非法尺寸拒绝 | 逻辑及编码测试通过 |
| 完整真实WebGL2、4K实际渲染、GPU压力/FPS | 未完成 |

全部14模块逻辑回归在最后一次源码修正后重新执行。14个PNG输出流程在导演台按需渲染和最后输入/后处理恢复微调之前测试；导演台PNG序列和视频在按需渲染后重新执行，最后微调后另行执行语法、FBO恢复及核心逻辑回归。没有将测试替身结果等同于实际GPU画面。

## 复现
`python tools/build_modules.py`；`python tests/test_static.py`；对 tests/test_*.js 逐个运行 node；运行 test_native_logic.py、test_simulation_browser.py、test_shader_browser.py、test_music_browser.py、test_export_browser.py；`VIDEO_ONLY=1` 可跳过14个普通PNG验证并运行序列及视频；在支持Mesa的Linux上运行 test_aa_egl.py、test_shader_egl.py、test_simulation_egl.py、test_sandbox_egl.py。原始运行日志保存在 tests/v094-logs/。预览 `previews/v094-edge-aa-gles.png` 为同一测试斜边的8倍最近邻放大对比。

# V1.0 RC1 测试报告

## 本轮实际执行

| 测试 | 结果 | 说明 |
|---|---|---|
| tests/test_static.py | 通过 | 14模块、JavaScript语法、原生渲染入口、本地依赖审计 |
| tests/test_composition.js | 通过 | 工程格式、引用、重复ID、PNG头、参数、时间轴、淡化、撤销重做 |
| tests/test_composition_browser.py | 通过 | Chromium 实际 UI 与 PNG/ZIP 编码；图形使用测试替身。太极与数学两模块捕获、混合参数编辑、撤销重做、场景时长、拖动时间轴、保存与导入、1080p组合PNG、24帧序列ZIP及CRC/清单、返回原实验、更新素材、切换释放、无外部请求与JS异常 |
| tests/test_composition_egl.py | 通过 | Mesa llvmpipe GLES3，实际 GLSL、RGBA8 FBO、正常/加色/滤色、亮度抠图、图层变换与淡化数值像素验证；示例纹理真实合成预览 |
| tests/test_native_logic.py | 通过 | 原8个非音频模块逻辑、编辑、旧作品、模拟上下文恢复与19次释放应答 |
| tests/test_simulation_browser.py | 通过 | 流体、物理、地形、烟花四模块交互、恢复及切换 |
| tests/test_shader_browser.py | 通过 | Shader编辑、错误回滚、HDR兼容分支、草稿恢复 |
| tests/test_music_browser.py | 通过 | 实际 Web Audio 解码/播放/频谱及五种模式逻辑，模拟麦克风流停止 |

日志位于 `tests/v100-logs/`。旧模块完整回归执行在最终组合渲染尺寸与序列超时保护微调之前；新组合相关测试在最终微调后再次通过。V0.9.4 的完整输出编码回归日志继续保留，但本轮未重跑所有14模块的实时视频编码。

## 实际渲染预览

`previews/v100-composition-gles.png`、`previews/v100-crossfade-gles.png`：使用新组合器的实际 GLSL 与示例 PNG 纹理在 Mesa GLES3 中绘制，非浏览器界面截图。样例输入为历史实际渲染图。

## 尚未验收

- Chromium 的原生 WebGL2 上下文探测（含 SwiftShader 参数）仍失败；文件协议受环境策略限制。浏览器交互测试使用内联实际源码及测试专用替身，实际 GLES3 测试与浏览器逻辑测试分开执行。
- 未验证真实浏览器 GPU 的14模块和组合器完整渲染链、Windows本地双击、真实设备峰值性能、长时间GPU稳定性、实体麦克风权限。未宣称正式稳定版。
- 组合工程当前静态画面图层合成与转场，无实时跨模块3D场景组合；新组合序列暂不含声音。取消及超时保护源码已实现，未逐项进行真实 GPU 压力测试。

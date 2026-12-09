# V0.9.2 测试报告

| 测试命令 | 结果 |
|---|---|
| python tests/test_static.py | 14 个实验注册、所有 JavaScript 语法、内嵌 bundle、本地运行时依赖检查通过 |
| node tests/test_simulation.js | 固定步长、布料/链条/摆球有限值及固定点、地形种子/索引/法线、三种烟花粒子生命周期和池上限通过 |
| python tests/test_simulation_browser.py | 四模块控制、非法作品拒绝、参数恢复、切换、释放及零网络请求通过；WebGL API 替身 |
| python tests/test_native_logic.py | 8 个旧非音频模块回归、素材导入、19 次释放应答、上下文模拟恢复、零外网通过；WebGL API 替身 |
| python tests/test_shader_browser.py | 旧 Shader 编译失败模拟回滚、HDR 降级、草稿恢复通过 |
| python tests/test_music_browser.py | 真实 Web Audio 合成、WAV 解码、播放、暂停、定位、频谱；模拟麦克风流停止、五模式、恢复、释放通过 |
| python tests/test_fluid_egl.py | 全部流体 GLSL 编译链接；128² 72 步流体 RGBA16F 与 RGBA8 编码 FBO 实际运行，无 GL error，像素输出非空 |
| python tests/test_simulation_egl.py | 实际布料/地形顶点、索引、材质 GLSL 软件渲染及像素读取通过 |
| python tests/test_fireworks_egl.py | 实际烟花数据及 2280 个绘制点（含历史尾迹）软件渲染通过 |

真实软件渲染环境：Mesa llvmpipe OpenGL ES 3，预览 960×640；流体预览以测试脚本的固定注入序列生成，不含编辑器/HDR 合成。其他三图使用实际 JS 生成的数据。浏览器测试环境限制 file://，采用实际页面内联资源；WebGL 交互使用测试替身，不能视为真实浏览器 GPU 验收。旧模块回归在最后材质微调之前执行，新模块回归在微调之后再次执行；旧材质分支未改动，仅新增可选 seaClip 和地形/水面材质。未测试物理麦克风、硬件长期压力、384² 流体实测性能、真实显卡上下文丢失及恢复。未测量帧率提升。模拟不是科学工程级精度。

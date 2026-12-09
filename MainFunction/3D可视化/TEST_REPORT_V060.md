# V0.6.0 测试报告

## 已执行

| 测试 | 结果 |
|---|---|
| `python tests/test_static.py` | 通过：7个模块注册、所有JS语法、本地依赖、嵌入资源、零第三方三维库引用 |
| `node tests/test_graphics.js` | 通过：矩阵、VAO、资源统计、缓存及释放 |
| `node tests/test_animation.js` | 通过：公共缓动与绝对时间求值 |
| `node tests/test_text_art.js` | 通过：6布局、6动画、4配色、稳定字符编号与有限数值 |
| `DUMP_TEXT=/tmp/v060-text.json python tests/test_native_logic.py` | 通过：7模块实际应用JS+WebGL测试替身；旧诗歌作品、文字编辑、六布局、四材质、六动画、三种相机、进度恢复、FBO切换、非法艺术配置拒绝；模型及图片导入、跨模块恢复、17次释放应答、截图路径及模拟上下文恢复、零外网请求、无JS异常 |
| `python tests/test_egl.py` | 通过：旧模块及新文字 GLSL 编译链接；太极软件绘制 |
| `python tests/test_text_egl.py /tmp/v060-text.json previews/v060-text-gles.png` | 通过：实际UI生成的文字图集、动态几何、着色器，RGBA8 FBO 亮部提取、横纵模糊、合成及读回。Mesa llvmpipe GLES3 软件渲染。 |
| `CHROMIUM_PATH=/usr/bin/chromium python tests/test_webgl_browser.py` | 跳过：当前浏览器无法创建真实WebGL2上下文。 |

## 边界与待验收

- 真实浏览器交互使用明确的 WebGL API 测试替身；FBO 切换等逻辑不代表真实浏览器显存和驱动验收。实际图形验证采用独立 GLES3 软件绘制，不能替代完整 WebGL 浏览器。file:// 访问被环境阻止，测试通过内联实际项目资源完成。
- 本轮真实图形读回验证主要覆盖新文字着色器和 Bloom 通道；其余模块接入通道的真实浏览器图形回归仍待完成。未量化实际GPU性能，不承诺 FPS 或显存提升。
- 待真机检查：七模块开关视觉预设、改变分辨率、长时间切换、FBO 不可用回退、真实上下文恢复、各种系统字体与高DPI。新文字材质不是 PBR，文字不是挤出实体网格。

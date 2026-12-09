# V0.5.5 验收记录

## 已执行测试

| 测试 | 结果 | 证据范围 |
|---|---|---|
| `python tests/test_static.py` | PASS | 七模块、全部 JS 语法、嵌入打包、本地脚本、无旧第三方运行时依赖引用 |
| `node tests/test_animation.js` | PASS | 线性/平滑/正弦/保持、RGB 插值、关键帧替换和区间定位 |
| `node tests/test_graphics.js` | PASS | 列主序矩阵、透视近平面/远平面、相机、颜色、VAO、缓冲扩容、uniform 缓存、纹理和资源幂等回收（API 替身） |
| `DUMP_NATIVE=/tmp/v055- python tests/test_native_logic.py` | PASS | 实际 Chromium 交互 + 测试专用 WebGL API 替身；七模块启动、绘制命令、保存恢复、无 JS 异常和外部网络请求；反复切换恢复作品，17 次释放应答 contexts=0；模拟 context-lost 重建；帧预览、粒子消散、无人机播放、导演关键帧、V0.4 素材、PNG/OBJ/GLB/glTF+BIN、9 种几何、无效素材保留、跨模块旧作品导入、撤销重做、统一操作、PNG 下载路径 |
| `NATIVE_BATCH_PREFIX=/tmp/v055- python tests/test_egl.py previews/v055-taiji-gles.png /tmp/v055-universe.json previews/v055-universe-gles.png` | PASS | 实际 Mesa llvmpipe OpenGL ES 3 shader 编译链接；太极、宇宙、粒子文本、无人机独立软件绘制与像素检查 |
| `python tests/test_egl.py previews/v055-taiji-gles.png /tmp/v055-lab.json previews/v055-lab-gles.png` | PASS | 实际点云着色器及粒子实验室数据独立软件绘制 |
| `python tests/test_egl.py previews/v055-taiji-gles.png /tmp/v055-director.json previews/v055-director-gles.png` | PASS | 实际点云着色器及导演台数据独立软件绘制 |
| `CHROMIUM_PATH=/usr/bin/chromium python tests/test_webgl_browser.py` | SKIP | 当前 Chromium 无法建立真实 WebGL2 上下文 |

软件着色器预览 960×640 来自项目 GLSL 与实际 JS 生成的数据（太极为固定姿态、点云为测试帧，背景参数由测试程序设置），不是完整浏览器 UI。诗歌 shader 已编译链接，实际完整诗歌绘制尚未验证。实际软件绘制没有使用浏览器 WebGL API 替身绘制像素，替身仅用于采集顶点/参数和逻辑测试。源文件 `file://` 被环境策略拦截，浏览器逻辑测试改用内联实际文件。模拟上下文丢失并非真实 GPU 丢失；释放应答证明应用登记表已清空，不等于显卡驱动层面的显存实测。

## 真机验收清单（待执行）

- Chrome/Edge 真实 WebGL2：七模块分别进入，确认画面、字体、拖拽、滚轮、动画和截图。
- 离线断网运行：解压后直接双击入口；如果 file:// 被限制，使用本地静态 HTTP 服务。
- 快速切换模块 50 次，观察实际 GPU 内存与资源计数；验证各参数恢复。
- 使用 `WEBGL_lose_context` 扩展模拟真实上下文丢失与恢复；确认重建按钮保留作品。
- 在流畅/均衡/高清下运行 30 分钟，观察 FPS、卡顿和内存；记录硬件、浏览器版本、视窗尺寸、粒子数量。无实测数据前不报提升比例。
- 验证旧 V0.2–V0.5.1 自有作品与特殊参数、不同中文字体、移动/触控交互。

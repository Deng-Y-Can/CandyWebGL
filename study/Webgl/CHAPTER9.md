# 第九章 · 图形引擎基础架构（Alpha 9）

这不是将已有 89 节重写成一个完整引擎，而是将引擎的关键职责拆成 12 个可独立运行的教学实验。全部新增课程使用原生 WebGL 2，无外部网络资源；m4.js 沿用原许可。

| 节号 | 名称 | 核心实现 | 动手实验 |
| --- | --- | --- | --- |
| 9.1 | 层阁场景 | Node、父子矩阵传播、重挂接、循环检测 | 吊灯挂到屋檐/展台/根节点，比较 world 矩阵位置 |
| 9.2 | 百灵组件 | ECS、组件 Map、查询交集、运动和旋转系统 | 修改激活实体数，关闭系统并查看查询数量 |
| 9.3 | 藏珍资源 | Resources 引用计数、实际 VAO/VBO/纹理复用与释放 | 共享和独占模式切换，比较创建、释放和引用 |
| 9.4 | 金玉材质 | 共享材质对象、参数 uniforms、每物体覆盖 | 粗糙度/金属度参数、右侧独立覆盖；简化 Blinn–Phong 非完整 PBR |
| 9.5 | 墨彩变体 | 宏变体编译、规范化缓存键、缓存清理 | 棋盘、法线两宏的四种组合，查看实际编译次数 |
| 9.6 | 琉璃队列 | 不透明按材质及近到远，透明按中心深度远到近，关闭透明深度写入 | 切换正确/反序/未排序；三张透明面片的混合结果 |
| 9.7 | 城阵合批 | 逐物体、CPU 静态网格合并、GPU 实例属性 | 同一布局 25–400 个建筑，比较建筑 draw calls、数据字节 |
| 9.8 | 映纹渲染图 | 依赖拓扑排序、缺失和循环检测、按输出裁剪、两个 FBO | 原图/边缘/合成，查看执行顺序；未需要的节点不执行 |
| 9.9 | 光时计 | EXT_disjoint_timer_query_webgl2、有限待查询队列、可用性轮询、disjoint 丢弃 | 增减片元循环，观察 CPU 提交与 GPU 执行时间；扩展缺失时只显示 CPU |
| 9.10 | 像素信使 | ID FBO、PIXEL_PACK_BUFFER、Fence、clientWaitSync(0)、getBufferSubData | 点击展品或读中心，对比同步/异步，观察 ID 与等待帧数 |
| 9.11 | 分线程绘馆 | OffscreenCanvas transfer、Worker 消息、共享渲染器、主线程回退 | 切换线程、改速度/数量/视角，观察心跳和实际报告的绘制数 |
| 9.12 | 重生画布 | webglcontextlost preventDefault、webglcontextrestored 重建资源、CPU 状态保留 | 改配色后主动丢失并恢复，查看资源代数和事件计数 |

## 模块
- `assets/lab9.js`: Node、ECS、Resources、ShaderCache、queue、Graph、Timer、PixelReader。
- `assets/engine9-render.js`: 可在窗口及 Worker 中运行的渲染器，CPU 配置与 GPU 资源分离。
- `9.11-分线程绘馆/worker.js`: 消息循环与帧计数。
- 9.7 的实例属性 aInstance = (x,y,z,height)，调试器识别这一教学约定。9.11 的 Worker 内部几何不在主线程，切换主线程模式后可使用已有调试器。9.12 的预期丢失事件不触发全局永久错误提示，调试记录在丢失时清空。

## 边界
- ECS 使用 Map 和全量实体查询，未实现 archetype/chunk；资源管理为同步引用计数，不是异步流式资源加载器。
- 材质为简化教学着色器；透明排序按物体中心，不解决相交透明面或 OIT；批处理只覆盖示例静态网格和同一材质。
- Render Graph 管理执行依赖，但不自动推导资源屏障、复用物理纹理或计算生命周期；两张 FBO 由示例显式创建和尺寸管理。
- GPU 计时扩展可能不可用，CPU 提交时间含 JavaScript 与调试记录开销，不能视为 GPU 时间。PBO 不是零开销，示例每次仅允许一个在途读取。
- OffscreenCanvas 与主动上下文丢失需要实际浏览器；Worker 不支持时尝试主线程渲染；WebGL 2 不可用时显示错误。上下文恢复由浏览器决定，恢复按钮不是恢复成功的保证。
- 软件回放验证了绘制指令、着色器与帧缓冲；9.9 只实际绘制 CPU 回退路径；9.11–9.12 的截图是共享渲染器，不代表真实 Worker 转移或 context lost/restore 成功。9.10 原生 GLES 使用 MapBufferRange 对应 WebGL getBufferSubData 的读取结果。4.12 保留原独立脚本，本轮单独复测了无抗锯齿、MSAA、FXAA 及尺寸变化。

## 参考 API
- https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query_webgl2
- https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/fenceSync
- https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/getBufferSubData
- https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored
- https://registry.khronos.org/webgl/specs/latest/2.0/

## 验收命令
`node tools/check_chapter9.js`（独立逻辑测试）；`python tools/check_browser.py --channel chrome --chapter 9`（主线程绘制 smoke test）；`python tools/check_engine9_browser.py --channel chrome`（GPU 查询、PBO、Worker 和上下文恢复专项测试，需真实 WebGL2）。

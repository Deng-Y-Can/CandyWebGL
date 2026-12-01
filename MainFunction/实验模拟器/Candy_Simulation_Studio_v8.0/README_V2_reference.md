# Candy Simulation Studio V2.0 — P0 场景与物理升级

基于 V1.0 完整项目，保留 17 个物理/化学/机械实验及原始 `.candysim` 配置。新增独立但共享渲染、时间和查询内核的 `editor.html` 通用机械/游戏场景工作站。没有把旧实验动画冒充新增物理能力。开发版，仍需真实浏览器及 Rapier 验收。

## 启动与依赖

1. Node.js 20+：双击 `start.bat` 或在 CandySim 目录运行 `node server.mjs`，访问 http://127.0.0.1:8080 。点击顶部 **P0 场景编辑器** 或直接访问 `/editor.html`。需要 WebGL2 的真实画面；无 WebGL2 时数值/对象操作仍可用。
2. 基础 JS 模式不需要 npm install。要使用成熟 Rapier 3D WASM，双击 `install-physics.bat`，或执行 `npm install` 和 `npm run setup:physics`。安装脚本固定 `@dimforge/rapier3d-compat@0.17.3`，将官方模块及许可证复制到 `vendor/rapier`，以后运行仅使用本机资源。此交付包未包含第三方 WASM 二进制，因为构建环境 npm DNS 不可用。未安装时选 WASM 会明确报错，不偷偷切换 JS。安装后执行 `npm run test:wasm` 进行真实引擎专项验收。
3. STEP B-Rep：双击 `install-cad.bat` 或执行 `python -m pip install -r backend/requirements.txt`，重启 Node 服务。CadQuery/OpenCascade 在本机解析 STEP，0.1 mm 线性离散容差、0.15 rad 角度容差，默认 mm 转 m。可通过 CANDY_PYTHON 环境变量指定 Python 可执行文件。安装需网络；运行不上传第三方。纯 Python 静态服务器不支持 STEP API。

## P0 实际开发情况

| 方向 | 本版能力 | 边界 / 状态 |
|---|---|---|
| 物理内核 | Rapier WASM 适配器；原JS球/OBB刚体；独立GJK凸体距离、EPA穿透、OBB面裁剪/边接触；凸体支持映射；接触事件和CCD开关 | WASM需安装，未实机执行；原JS完整动力学仍只支持球/盒，凸体/胶囊/三角网格动态使用Rapier。任意凹形动态网格未支持；退化EPA可能未收敛，报告明确标记 |
| 机械约束 | 铰链、滑轨、球铰、固定、六自由度锁定轴；铰链/滑轨限位、速度马达；局部锚点 | JS为位置/速度投影近似，非完整约束冲量求解；Rapier为原生关节，泛型仅锁轴，未支持每轴马达/限位和任意不同局部参考帧 |
| 模型 | STEP/STP真实内核、OBJ、STL、PLY、glTF/GLB及外部BIN，文件夹导入；按模型创建盒/凸包/静态三角网格/无碰撞组件 | 以几何仿真为目标，当前不保留纹理/PBR、完整CAD装配语义、蒙皮或动画；glTF节点烘焙；一般凹多边形扇三角化存在限制；点云不伪造三角面；凸包会填充凹部 |
| 场景编辑 | 对象树、父子刚体位姿层级、组件编辑、移动/旋转/缩放拖动手柄、复制删除、屏幕三角面拾取、撤销重做、完整JSON场景保存 | 父级传递平移/旋转，不继承缩放（避免物理剪切），旋转使用轴向拖动而非圆环；静态点云通过对象树选择；不保存Rapier内部缓存、接触历史或完整时序回放 |
| 装配分析 | GJK/EPA凸代理间隙/穿透；全装配对象对；双BVH真实三角面最近距离；采样运动包络、轨迹与首次采样干涉；凸体连续平移扫掠 | 双BVH为离散表面距离，不能识别闭合体完全包含或计算干涉体积；采样包络不是精确连续扫掠实体，旋转可能漏检。未收敛/凹网格跳过有报告 |
| 游戏物理 | WASM角色控制器原生坡度/台阶/地面吸附/动态冲量；离线胶囊角色、静态盒球障碍、跳跃、地面检测、斜坡与台阶近似；独立相对速度凸体连续扫掠；相机射线；保留V1全部Raycast/Linecast/BoxCast/SphereCast/CapsuleCast/Overlap | 原JS CCD仍是动态球对静态球/盒；新增凸体相对速度扫掠是查询而非完整动态CCD求解。Rapier CCD路径需安装验证；离线角色不与动态物体交互 |

## 场景编辑使用

- 左侧导入模型或文件夹，先选择模型比例与碰撞体类型。OBJ/STL/PLY/glTF 坐标保留并按指定比例转换；STEP 默认 mm→m，再乘输入比例。导入对象默认静态。模型的渲染几何和碰撞组件独立，编辑时查看黄色碰撞轮廓；凸包模式显示方向支持点而非伪造网格。右侧设置质量、恢复系数、摩擦、16位碰撞层/掩码、CCD、触发器、线速度和角速度。动态凹三角网格禁止，改凸包或盒。球必须等比缩放，胶囊 X/Z 同比。
- 在对象树中选中物体，Transform 输入局部位姿四元数或用 XYZ 拖动手柄（旋转模式沿局部轴手柄拖动，缩放按本地轴）；左键空白旋转相机，右键/Shift拖动平移，滚轮缩放，F适应。黄色轮廓表示所选碰撞代理；修改几何缩放时物理组件同步比例。
- 关节选择本体及目标对象；锚点、轴均为刚体局部坐标（不自动随渲染缩放）；六自由度掩码锁定 LinX=1、LinY=2、LinZ=4、AngX=8、AngY=16、AngZ=32。例如63全锁，0全自由。转动限位用rad，滑动限位用m。原JS模式的马达系数为速度追踪近似。打开 `examples/joint-gallery.candyscene` 试验全部关节类型。
- 点击运行、单步、暂停；恢复初始场景回到首次运行前快照。编辑操作会释放引擎、暂停并重建物理世界。保存 `.candyscene` 保存当前位姿、速度、组件、关节、模型数组、角色设置和相机；Undo/Redo 记录编辑历史，不记录每个物理步。与原实验 `.candysim` 分开。
- 装配：选择本体和参考对象，点击 GJK/EPA；需要真实三角面间隙则点击“双BVH”。相交表面距离0不能区分接触/重叠体积，报告 converged=false 时不可当作精确结果。运动包络设位移、轴、角度及采样段数；连续平移扫掠使用相同位移向量，时间区间0–1。报告支持完整JSON导出。全装配分析包含静态件，忽略触发器。
- 游戏：点击角色示例，运行，WASD/方向键移动，Space跳跃；角色必须是运动学胶囊体。设置坡角/台阶高度后重新初始化引擎。JS角色示例仅静态球/盒障碍；Rapier模式支持动态交互。碰撞接触点、法线、关节锚点可在视口查看，报告可查看原始/求解接触点和事件。

## 模块结构

- `src/advanced/convex.js` GJK距离、最近点、EPA；`manifold.js` 盒体面裁剪、边接触；`shape-query.js` 固定朝向相对速度连续扫掠。
- `src/advanced/rapier.js` 独立WASM适配器；`legacy-adapter.js` 原世界、投影关节与离线角色；`assembly.js` 凸代理装配查询；`mesh-clearance.js` 双BVH三角面距离。
- `src/editor/scene.js` 组件/层级/存档/历史；`shapes.js` 几何/碰撞转换；`picking.js`、`gizmo.js`、`collider-visual.js` 交互与碰撞调试；`main.js` UI控制。
- `src/models/` 独立几何解析器，glTF/STL与math-gl源自用户提供的模型加载器参考文件并作边界修正；OBJ/PLY独立实现。`backend/step.py`/`step-route.mjs` 本地CAD接口。
- V1 `physics/`、`experiments/`、`mechanics/`、`science/`、`optics/`、`render/` 保留并共享。旧版详细实验说明见 `README_V1_reference.md`。

## 数值预算与验证

- 120Hz固定时间步；JS物理仍为V1迭代冲量 + 增强OBB流形；场景最多200对象/400关节。单文件64MiB、单模型50万顶点/50万面，场景总约150万顶点/150万三角面；双BVH单对象20万面、200万候选三角对；全装配最多5000对，运动包络最多200段。大场景GJK支持扫描及EPA、双BVH仍主线程同步，需进一步优化/迁移Worker。CAD API仅本机，64MiB上传、120秒超时、100MiB输出；临时文件清理。
- `npm test`：65/65 项通过（43项V1回归 + 22项P0），包括实际GJK/EPA、连续扫掠、OBB流形、编辑场景、台阶角色、模型解析、双BVH及原17实验。Node JS模块语法检查通过。
- 真实STEP盒体B-Rep（1000×500×300 mm）经 OpenCascade 本机HTTP接口返回1网格、12面、mm。浏览器模型解析器执行 mm→m。
- 浏览器源码注入（Blob模块）UI测试：对象创建、编辑、两体间隙、撤销/重做、单步、角色控制、OBJ导入，未发生页面异常。Chromium无法创建真实WebGL2；完整WebGL画面/显卡性能未验收。WASM未安装，真实Rapier测试未执行；不要将适配器存在等同成熟引擎已通过集成测试。

## 依赖参考

Rapier 官方文档： https://www.rapier.rs/docs/user_guides/javascript/colliders/ 、https://www.rapier.rs/docs/user_guides/javascript/joints/ 、https://rapier.rs/docs/user_guides/javascript/character_controller/ 、https://rapier.rs/docs/user_guides/javascript/advanced_collision_detection_js/ 。

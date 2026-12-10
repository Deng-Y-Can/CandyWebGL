export const notes={
 performance:{intro:'InstancedMesh 将同几何和材质的对象用实例矩阵批量提交；BatchedMesh 可容纳多个几何体并按材质批处理。合并几何适合静态对象；LOD 根据距离选择网格细节。比较 Draw Calls、三角面、构建耗时和 FPS 时应使用相同对象数量、相机和画质。批量渲染并不保证 GPU 耗时线性下降。',steps:['同一数量和种子切换独立 Mesh 与 InstancedMesh，比较实际 Draw Calls。','选择 BatchedMesh 与合并几何，观察构建耗时及裁剪差异。','选择 LOD，拉近和拉远相机，比较高、中、低模型数和面数。'],code:`const mesh = new THREE.InstancedMesh(geometry, material, count);
mesh.setMatrixAt(0, matrix);
mesh.instanceMatrix.needsUpdate = true;
mesh.computeBoundingSphere();`,example:'performance'},
 dataviz:{intro:'可视化将数据映射到位置、颜色、尺寸与高度。柱状和折线图按采样顺序排列，散点使用三维坐标，热力场以数学函数生成连续强度。所有数据均为教学模拟，可导出 CSV；点击图元查看数值。',steps:['切换图表并保持相同种子。','点击柱状或散点，读取具体数值。','开启动态热力图、拖动视角，导出当前数据 CSV。'],code:`const h = value / 14;
const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), material);
mesh.position.y = h / 2;`,example:'dataviz'},
 projects:{intro:'综合案例使用 Object3D 层级、动画、射线选择和状态驱动渲染。智慧工厂为程序化生产线，装配展示顺序插值，建筑使用简化墙体碰撞与第一人称，数字孪生以模拟温度负载驱动设备状态和告警。未接入真实设备或工业协议。',steps:['开启生产线，点击设备读取模拟状态。','拖动装配进度，观察零件沿路径回到装配位置。','开启建筑漫游，使用 WASD 与鼠标；切换孪生观察告警。'],code:`const temperature = 42 + 12 * Math.sin(time * .55 + id * 1.7);
statusLight.material.color.set(temperature > 53 ? 0xff4747 : 0x22c997);
part.position.copy(exploded).lerp(assembled, progress);`,example:'projects'},
 webgpu:{intro:'WebGPURenderer 需要异步初始化，WebGPU 依赖安全上下文及浏览器 GPU 支持。TSL 用节点表达式构建着色逻辑，可由 Three.js 生成对应后端代码。实验保留 GLSL WebGL 预览，并可明确选择 TSL WebGL 2 后端。读取实际后端状态，不将自动回退误称为 WebGPU。',steps:['选择 WebGPU / TSL，查看后端状态。','如果设备不支持，选择 WebGL 2 / TSL 对比。','调整频率、振幅和颜色，切换 UV 渐变及周期网格。'],code:`import { MeshBasicNodeMaterial } from 'three/webgpu';
import { uniform, uv, sin, mix } from 'three/tsl';
const mat = new MeshBasicNodeMaterial();
const t = uniform(0);
mat.colorNode = mix(colorA, colorB, sin(uv().y.mul(5).add(t)).mul(.5).add(.5));`,example:'webgpu'},
 physics:{intro:'刚体由质量、形状、速度、角速度和碰撞约束决定。Ammo 是 Bullet 的 WASM 移植版，使用真实的盒体和球体碰撞形状。固定步长避免帧率改变物理积分；摩擦降低切向运动，恢复系数影响弹性反弹。布料使用 Verlet 积分与结构、剪切和弯曲距离约束，不含自碰撞。',steps:['选择堆叠与骨牌，观察碰撞如何传递冲量。','改变斜坡摩擦或弹球恢复系数，比较运动。','切换关节与布料，改变风力和固定方式，观察约束伸长。'],code:`const world = new Ammo.btDiscreteDynamicsWorld(dispatcher, broadphase, solver, config);
world.setGravity(new Ammo.btVector3(0, -9.8, 0));
// 先创建碰撞形状、质量和刚体，再加入世界。
world.stepSimulation(1 / 120, 0);
// 同步运动状态到 Mesh；切换场景时释放 WASM 对象。`,example:'physics'},
 terrain:{intro:'高度场将二维坐标映射到高度 h(x,z)，使用带种子的值噪声和多层 fBm 生成连续地形。岛屿由径向衰减形成海岸，沙漠由周期波纹构造，峡谷由非线性函数构造；都属于程序化近似，不是地质侵蚀仿真。高度变化后需重算法线。',steps:['改变种子，比较相同种子能否复现地形。','调整层数与频率，观察山脉细节和沙丘。','切换岛屿并调整海平面，打开线框比较细分。'],code:`let height = 0, amplitude = 0.5;
for (let i = 0; i < octaves; i++) {
  height += amplitude * noise(x, z, seed + i);
  x *= 2; z *= 2; amplitude *= 0.5;
}
geometry.attributes.position.setY(index, height);
geometry.computeVertexNormals();`,example:'terrain'},
 water:{intro:'解析波面通过叠加正弦函数生成海面；涟漪使用二维波动方程的有限差分推进高度场。四邻域离散拉普拉斯算子描述局部曲率；CFL 条件约束传播速度、步长和网格间距。固定边界会反射波，阻尼消耗能量。另一个模式使用线性浅水方程，在交错网格上推进水位和水平速度，封闭边界保持扰动体积。该模型不求解真实三维流体速度、压力或不可压缩 Navier–Stokes。',steps:['单击水面产生波纹，观察波向外传播。','比较阻尼和传播速度，观察反射及衰减。','切换解析海面并调整波幅、频率及线框；再切换浅水流，观察速度箭头和扰动体积。'],code:`const k = (waveSpeed * dt / dx) ** 2;
const lap = h[i-1] + h[i+1] + h[i-n] + h[i+n] - 4*h[i];
next[i] = (2-damping)*h[i] - (1-damping)*previous[i] + k*lap;
// CFL: waveSpeed * dt / dx <= 1 / Math.sqrt(2)
geometry.computeVertexNormals();`,example:'water'},
 environment:{intro:'Sky 使用大气散射近似表现天空颜色。太阳方向决定直射光强度、颜色和阴影；半球光近似环境光。云层是程序化几何，雨雪使用线段或点粒子，雾使用指数衰减。这里的昼夜和天气是视觉教学模型，不是地理天文或气象预报。',steps:['手动拖动时间，从日出到正午再到夜晚。','开启昼夜循环并调整速度，观察阴影与星空。','切换雨雪、云量与雾，比较浑浊度和瑞利散射。'],code:`const angle = (hour - 6) / 24 * Math.PI * 2;
const direction = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.28).normalize();
sky.material.uniforms.sunPosition.value.copy(direction);
sun.position.copy(direction).multiplyScalar(27);
scene.fog = new THREE.FogExp2(0xb5c3cb, 0.075);`,example:'environment'},
 shader:{intro:'Vertex Shader 决定顶点位置，Fragment Shader 决定片元颜色。Uniform 在一次绘制中共享，Attribute 是每顶点输入，varying 在三角形内部插值。ShaderMaterial 提供 position、uv、modelViewMatrix 等内置变量。编辑器使用 WebGL 编译和链接日志，失败时保留上一个可用材质。噪声溶解通过 discard 丢弃片元；顶点变形需要足够的网格细分。',steps:['选择 UV 渐变，改变颜色与频率。','依次比较噪声、扫描、溶解和变形；改变振幅或阈值。','修改片元代码中的颜色表达式，点击编译并应用。','故意加入语法错误观察日志，再恢复内置代码。'],code:`uniform float uTime;
varying vec2 vUv;
// Vertex: vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
// Fragment:
void main() {
  float wave = 0.5 + 0.5 * sin(vUv.y * 20.0 - uTime);
  gl_FragColor = vec4(vec3(wave, vUv.x, 1.0), 1.0);
}`,example:'shader'},
 particles:{intro:'使用 BufferGeometry 存储静态初始位置和随机种子，顶点着色器依据时间计算粒子位置，片元着色器生成点精灵。每帧不重写粒子数组。加法混合适合发光，烟雾用普通透明混合近似；雨雪、火焰、烟花均是视觉特效，不是物理流体仿真。文字由 Canvas 字形采样产生，取决于系统字体。',steps:['选择星空、银河和烟花，改变粒子数量并观察 FPS。','比较火焰、雨、雪和烟雾，改变风力与大小。','切换粒子文字，输入自定义文字后按 Enter 或离开输入框。','降低画质或数量，观察高 DPI 与性能。'],code:`geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
const points = new THREE.Points(geometry, material);
// 每帧仅更新时间，不逐点更新 position
uniforms.uTime.value = elapsed;`,example:'particles'},
 post:{intro:'EffectComposer 顺序执行各通道。SSAO 使用屏幕空间深度与法线近似环境遮蔽；Bokeh 根据景深焦距产生模糊；Outline 对指定对象描边；Bloom 提取亮区并模糊；OutputPass 执行色调映射及色彩转换，FXAA 在输出后做图像边缘抗锯齿。分屏使用同一相机和视野，裁剪原图覆盖左侧，因此没有拉伸或不同时间的画面。',steps:['拖动分屏位置，对比同一场景原图和处理结果。','切换电影、技术轮廓、全部效果预设，单独开关 SSAO 与 Bokeh。','改变焦点与光圈、描边对象、Bloom 阈值。','开关 FXAA 比较边缘，调整 DPR 观察成本。'],code:`composer.addPass(new RenderPass(scene, camera));
composer.addPass(new SSAOPass(scene, camera));
composer.addPass(new BokehPass(scene, camera, { focus: 20 }));
composer.addPass(new UnrealBloomPass());
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass(FXAAShader));
composer.render(deltaTime);`,example:'post'},
 model:{intro:'模型加载器将文件转换为 Object3D 或 BufferGeometry。GLTF 可引用 BIN 与纹理，OBJ 可通过 MTL 引用纹理；选择整个目录可保留相对路径。包围盒用于视角适配，归一化只改变外层 Group，不会重写原始顶点。多个节点可能共享一个材质。',steps:['选择内置 GLB，再导入本地模型与配套文件。','关闭归一化尺寸，观察原始单位和包围盒。','在结构树选中子节点，改变材质颜色、粗糙度和透明度。','选择动画示例，切换动画播放、时间和速度。'],code:`const loader = new GLTFLoader(manager);
const gltf = await loader.parseAsync(await file.arrayBuffer(), '');
const bounds = new THREE.Box3().setFromObject(gltf.scene);
const mixer = new THREE.AnimationMixer(gltf.scene);
if (gltf.animations.length) mixer.clipAction(gltf.animations[0]).play();`,example:'model'},
 editor:{intro:'场景树表示父子层级，物体变换属于局部坐标。编辑器通过命令记录可逆操作：每次添加、删除、复制、属性修改、手柄拖动形成一条历史。JSON 序列化保存场景对象；GLB 导出仅处理支持的可见对象，不含编辑器网格和手柄。',steps:['创建几何体，用 W/E/R 切换变换手柄。','复制对象、修改名称和颜色，使用 Ctrl+Z 和 Ctrl+Y。','导入本地模型，使用场景树查看并聚焦节点。','保存 JSON，重置后打开文件，比较恢复结果；导出 GLB 后可在模型教程中查看。'],code:`const before = object.position.clone();
object.position.x += 1;
const after = object.position.clone();
history.record({ undo: () => object.position.copy(before),
  redo: () => object.position.copy(after) });
root.updateMatrixWorld(true);
const json = root.toJSON();
const loaded = await new THREE.ObjectLoader().parseAsync(json);`,example:'editor'},
 animation:{intro:'关键帧通过轨道保存时间和属性值，AnimationMixer 负责插值与属性绑定。骨骼实验使用真实 SkinnedMesh 和三个 Bone，按互补权重混合两条动画。路径使用 getPointAt 近似等弧长采样。',steps:['暂停时间轴并拖至 1、2、3 秒观察球体位置。','比较四种缓动函数。','骨骼模式下比较 A/B 权重 0、0.5、1。','路径跟随模式下关闭切线定向比较姿态。'],code:`const track = new THREE.VectorKeyframeTrack('.position',
  [0, 1, 2], [0,0,0, 0,2,0, 0,0,0]);
const clip = new THREE.AnimationClip('move', 2, [track]);
const mixer = new THREE.AnimationMixer(mesh);
const action = mixer.clipAction(clip).play();
mixer.update(deltaTime);
// actionA.setEffectiveWeight(1 - w);
// actionB.setEffectiveWeight(w);`,example:'animation'},
 camera:{intro:'透视相机产生近大远小的投影；正交相机的投影尺寸与距离无关。第一人称保持固定眼高，飞行允许三维移动；跟随使用指数平滑。第一人称和飞行是教学级自由导航，不包含碰撞约束。',steps:['切换透视和正交投影比较远近建筑。','第一人称模式点击视口，WASD 移动并拖动观察。','飞行模式 Q/E 改变高度，Shift 加速。','跟随模式调整距离、高度与响应。'],code:`const perspective = new THREE.PerspectiveCamera(50, aspect, .1, 200);
const ortho = new THREE.OrthographicCamera(-h*aspect/2,
  h*aspect/2, h/2, -h/2, .1, 200);
camera.position.lerp(desired, 1 - Math.exp(-response * dt));
camera.lookAt(target);`,example:'camera'},
 interaction:{intro:'Raycaster 根据画布内归一化设备坐标产生射线，返回按距离排序的交点。TransformControls 用于沿轴移动、旋转和缩放；平面拖拽通过射线与水平面相交并保留抓取偏移。',steps:['点击物体观察命中点与世界坐标。','拖动三轴手柄，比较世界/局部坐标。','打开吸附，对比平面拖拽与旋转、缩放。','点击空白取消选择。'],code:`const ndc = new THREE.Vector2(
  (event.clientX - rect.left) / rect.width * 2 - 1,
  -(event.clientY - rect.top) / rect.height * 2 + 1);
raycaster.setFromCamera(ndc, camera);
const hit = raycaster.intersectObjects(objects)[0];
if (hit) transformControls.attach(hit.object);`,example:'interaction'},
 labels:{intro:'TextGeometry 使用本地轮廓字体生成立体网格；Sprite 使用 CanvasTexture 生成始终朝向相机的标签。Box3 计算世界轴对齐包围盒（AABB），旋转物体会改变 AABB 尺寸而非其固有局部尺寸。',steps:['切换立体文字、公告板标签与尺寸。','改变文字厚度。','改变零件比例与旋转，观察世界 AABB。','切换标签遮挡与包围盒显示。'],code:`const font = await new FontLoader().loadAsync(localFontURL);
const geo = new TextGeometry('THREE', {font, size: 1, depth: .15});
const box = new THREE.Box3().setFromObject(mesh);
const size = box.getSize(new THREE.Vector3());
const texture = new THREE.CanvasTexture(canvas);
const label = new THREE.Sprite(new THREE.SpriteMaterial({map: texture}));`,example:'labels'},
 materials:{intro:'Basic 不受光照，Lambert 与 Phong 使用传统光照模型，Standard / Physical 使用基于物理的 BRDF。金属度决定反射和漫反射分配，粗糙度控制高光扩散。颜色纹理使用 sRGB，法线、粗糙度等数据贴图保持线性。HDR 预设为本地数学生成的浮点辐射图，而非实拍 HDRI；PMREM 用于生成环境反射。透射、厚度和 IOR 为实时近似折射，不能替代离线路径追踪。',steps:['比较十种材质球与八种物理材质预设。','观察 PBR 15 球矩阵的粗糙度和金属度变化。','切换纹理通道，调节 UV 重复、旋转、偏移；打开金属度贴图时需提高金属度系数。','切换反射折射模式，调整 IOR、透射率、厚度、色散及 HDR 强度。'],code:`const material = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.06,
  transmission: 1, thickness: 1.2, ior: 1.5
});
const pmrem = new THREE.PMREMGenerator(renderer);
const target = pmrem.fromEquirectangular(hdrTexture);
scene.environment = target.texture;
pmrem.dispose();
// 页面销毁时释放 target 与 hdrTexture`,example:'materials'},
 lighting:{intro:'环境光与半球光提供无直接阴影的整体照明，方向光模拟远处光源，点光源按距离衰减，聚光灯限制光束角度，矩形面光源在 PBR 材质上计算面光照但不直接投射阴影。阴影需启用 renderer.shadowMap、光源 castShadow、物体 castShadow 和接收面 receiveShadow。VSM 是方差过滤，可能出现漏光；点光源仍使用其支持的阴影路径。',steps:['依次选择六种单光源与组合预设，比较阴影和受光面。','调节聚光角度、边缘柔度、点光源衰减和面光源面积。','比较 Basic、PCF、VSM 阴影；调整分辨率和 normalBias，观察锯齿、自阴影和性能。','开启 HDR 环境光，观察环境反射与直接照明叠加。'],code:`renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(5, 8, 5);
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
mesh.castShadow = true;
floor.receiveShadow = true;
scene.add(light);`,example:'lighting'},
 basics:{intro:'绿色物体和黄色子对象共享一个父级 Group。父级的平移、旋转和缩放会改变子对象的世界矩阵，但不会直接改写子对象的局部 position。暂停动画再修改父级旋转，可以逐项验证变换。',steps:['开启局部坐标轴，观察红 X、绿 Y、蓝 Z 与世界轴的区别。','暂停动画，调整父级 Y 旋转与缩放，比较子对象局部和世界坐标。','移动子对象局部 X，观察 worldToLocal 是否能还原原值。'],code:`const parent = new THREE.Group();
scene.add(parent);
parent.add(child);
child.position.set(2, 0.8, 0);
parent.rotation.y = Math.PI / 2;
parent.updateMatrixWorld(true);
const world = child.getWorldPosition(new THREE.Vector3());
const local = parent.worldToLocal(world.clone());`,example:'transforms'},
 geometry:{intro:'BufferGeometry 的 position 保存顶点位置，index 描述三角面使用的顶点编号，normal 保存用于光照计算的法线，uv 保存纹理坐标。顶点数不一定等于空间中的唯一位置数：UV 接缝及硬边通常需要重复顶点。索引几何体可以复用顶点；非索引几何体每连续三个顶点组成一个三角面。',steps:['选择球体，改变细分数，比较顶点和三角面数量。','打开线框、顶点与法线，选择不同三角面观察红色边界。','打开 UV 展开图，比较平面、球体、圆环与参数曲面；UV 不一定无重叠。','选择自定义金字塔，检查 position、index 和 computeVertexNormals；转换为非索引几何体，比较顶点数量。'],code:`const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute([
  -1, 0, 0, 1, 0, 0, 0, 1, 0
], 3));
g.setAttribute('uv', new THREE.Float32BufferAttribute([
  0, 0, 1, 0, 0.5, 1
], 2));
g.setIndex([0, 1, 2]);
g.computeVertexNormals();`,example:'buffer-geometry'},
 math:{intro:'向量点积为标量，叉积为垂直于两个向量的向量，投影为沿目标向量的分量。矩阵 TRS 将局部点先缩放、再旋转、最后平移。Three.js Matrix4.elements 采用列主序存储；工作台按行显示矩阵。单位四元数表示旋转，SLERP 在两个方向之间进行球面插值。',steps:['让 B 与 A 平行或垂直，比较点积和叉积；零向量没有确定夹角。','切到矩阵实验，调整平移、缩放和角度，观察局部点映射。','切到四元数实验，调整 t=0、0.5、1，观察起点、插值和终点。'],code:`const A = new THREE.Vector3(2, 1, 0);
const B = new THREE.Vector3(1, 2, 0);
const dot = A.dot(B);
const cross = A.clone().cross(B);
const q = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0), Math.PI / 2);
const M = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1));
const halfway = new THREE.Quaternion().slerp(q, 0.5);`,example:'math'},
 curves:{intro:'贝塞尔曲线由控制点定义，通常只通过首尾控制点；Catmull–Rom 样条通过输入点。getPoint(t) 是参数采样，getPointAt(t) 是近似等弧长采样。TubeGeometry 沿曲线构建截面。参数曲面用两个参数 u、v 描述位置并将采样网格三角化；非定向或自交曲面并不等同于封闭实体。',steps:['切换二次和三次贝塞尔与 Catmull–Rom，改变控制点高度。','调整弧长比例，观察粉色切线和采样位置；自动往返采用近似等弧长采样。','切换管状体调整半径和细分，再比较五种参数曲面。'],code:`const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
const lineGeometry = new THREE.BufferGeometry()
  .setFromPoints(curve.getSpacedPoints(40));
const point = curve.getPointAt(0.5);
const tangent = curve.getTangentAt(0.5);
const tube = new THREE.TubeGeometry(curve, 64, 0.2, 12, false);`,example:'curves'}
};

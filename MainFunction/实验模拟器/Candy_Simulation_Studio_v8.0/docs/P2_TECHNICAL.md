# V4.0 P2 技术说明

## 有限元数据与算子

mesh = {nodes: Array<[x,y,z]>, tets: Array<[i,j,k,l]>, size:[L,H,W]}。tetraMesh 将同向规则六面体沿体对角线划分为6个四面体，保证相邻面三角划分一致；boundaryFaces 用面索引抵消内部面。tetOperator 用逆雅可比的形函数梯度构造 B（工程剪应变次序 xx, yy, zz, xy, yz, zx）。体积 abs(detJ)/6。D 是3D各向同性线弹性矩阵，Lamé常数由 E,nu 得到。逐元 K_e=V B^T D B；固定自由度从全局系统消元。质量按 rho V/4 分配到节点各方向。端面力以三角面积权重平均至三顶点。Jacobi预条件CG以相对残差终止，默认 tol=1e-9/max=3000，未收敛抛错。应力 D(Bu-e_th)，Von Mises 由六分量计算。热载荷 F_th=V B^T D e_th，e_th=alpha*DeltaT*[1,1,1,0,0,0]。模态通过 K^-1 M 逆迭代和质量正交化，Rayleigh商 f=sqrt(lambda)/(2pi)，显示相对特征残差。当前单元常应变，弯曲粗网格偏硬，数值收敛需网格细化研究。

## 热力 / 电热 / 流固

HeatRod 每单元热容量 rho cp A dx，邻面导热 kA/dx(Tneighbor-T)，端部Dirichlet温度用半单元距离；散热 h dx(T-Tambient)，显式子步限制稳定性。独立累计输入热、边界净通量、散热及热能余额。热结构将温度插值到节点，元素平均温度产生热应变，约0.1s重解准静态结构。ElectroThermal 每单元 R_i=rho_e0*(1+beta(T-Tambient))*dx/A，电阻倍率下限0.05，电流 V/sum(R_i)，热源 I^2 R_i，随温度反馈。

FluidPiston 压力位于单元中心，速度位于单元面。dp/dt=-rho*c^2*dv/dx，dv/dt=-dp/dx/rho；入口正弦压力驱动或封闭边界。末端 p*A 推动 mass*x''+damping*x'+spring*x，末端流体面速度等于活塞速度。以CFL和弹簧-流体等效刚度限制子步。线性声学扰动、固定参考域，不支持空化、湍流、复杂流固网格。封闭无阻尼能量近似守恒，显式离散存在时间误差。

## GPU

CPU参考 Float32 与 WGSL 相同布局；粒子每项8 floats（vec4 position/velocity），热扩散每项1 float；uniform 32字节，4 u32 后4 f32。输入/输出 storage 不同缓冲，逐dispatch交换，每次独立 compute pass，最后 copyBufferToBuffer + MAP_READ。创建 pipeline 前获取 compilationInfo，GPU失败显式提示。设备和缓冲销毁。CPU对照计算不依赖GPU。注意这是独立计算后端，当前前端可视化经CPU读回，非WebGL零拷贝，计算核未做完整GPU硬件测试。WebGPU API参考 MDN https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API 。

## 工作流

executeBatch(spec,{progress,yieldTask}) 在注册表验证参数并独立 create，每个case以固定步长运行，采样 metrics 及可选结构化克隆Frame。spec={experiment,cases:[params,...],duration,interval,record}。返回 CandyBatch v1，results 每项包含 params/rows/frames/assets/truncated。comparison 提取选定指标统计。worker.js 仅接收规范化任务、回传进度和结果；UI worker 错误后显式降级，可取消。解析结果限制数组长度、数值类型、几何索引和回放预算。回放用于查看历史几何而非恢复求解器内部状态；仅保存输出采样。

## 默认数值验证（运行3秒）

- 悬臂梁：176节点，540四面体；最大位移0.2015265 mm，最大Von Mises 0.0288883 MPa，PCG相对残差6.30e-10。
- 模态：12.3273 / 13.4516 / 58.0715 Hz；第一阶相对残差9.78e-6。
- 双端固定热力：平均温度20.09765°C，最大热应力0.0215284 MPa，热量余额约2.47e-9 J。
- 电热：电流11.2811 A，总电阻2.12745 Ω，最高温度35.9434°C，热量余额约-3.69e-13 J。
- 流固：活塞位移1.39009 mm，末端压力761.638 Pa；封闭无阻尼能量误差测试阈值4%。

以上是当前离散模型的数值结果而非实际实验标定值。真实GPU、全浏览器环境、复杂工况、专业CAE精度和外部WASM内核仍需验证。

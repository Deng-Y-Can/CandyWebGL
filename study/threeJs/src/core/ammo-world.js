// The r180 npm package already contains the Bullet/Ammo WASM distribution.
let pending;
export function loadAmmo(){if(!pending)pending=(async()=>{const url=new URL('./three/examples/jsm/libs/ammo.wasm.js',document.baseURI);
 if(!globalThis.Ammo){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url.href;s.onload=resolve;s.onerror=()=>{s.remove();reject(new Error('缺少 three/examples/jsm/libs/ammo.wasm.js'));};document.head.append(s);});}
 if(typeof globalThis.Ammo!=='function')throw new Error('Ammo 工厂不可用');return globalThis.Ammo({locateFile:file=>new URL(file,url).href});})().catch(e=>{pending=null;throw e;});return pending;}
export class RigidWorld {
 constructor(A,gravity=9.8){this.A=A;this.owned=[];this.bodies=[];this.joints=[];const own=x=>this.own(x);this.config=own(new A.btDefaultCollisionConfiguration());this.dispatcher=own(new A.btCollisionDispatcher(this.config));this.broadphase=own(new A.btDbvtBroadphase());this.solver=own(new A.btSequentialImpulseConstraintSolver());this.world=own(new A.btDiscreteDynamicsWorld(this.dispatcher,this.broadphase,this.solver,this.config));this.transform=own(new A.btTransform());this.setGravity(gravity);}
 own(x){this.owned.push(x);return x;}
 vector(x,y,z){return this.own(new this.A.btVector3(x,y,z));}
 setGravity(g){const v=new this.A.btVector3(0,-g,0);this.world.setGravity(v);this.A.destroy(v);for(const b of this.bodies)b.body.activate();}
 add(mesh,{mass=1,half=[.5,.5,.5],radius=0,friction=.55,restitution=.2}={}){const A=this.A,shape=this.own(radius?new A.btSphereShape(radius):new A.btBoxShape(this.vector(...half)));const t=this.own(new A.btTransform());t.setIdentity();t.setOrigin(this.vector(mesh.position.x,mesh.position.y,mesh.position.z));const q=mesh.quaternion;t.setRotation(this.own(new A.btQuaternion(q.x,q.y,q.z,q.w)));const motion=this.own(new A.btDefaultMotionState(t));const inertia=this.vector(0,0,0);if(mass)shape.calculateLocalInertia(mass,inertia);const info=this.own(new A.btRigidBodyConstructionInfo(mass,motion,shape,inertia));const body=this.own(new A.btRigidBody(info));body.setFriction(friction);body.setRestitution(restitution);this.world.addRigidBody(body);this.bodies.push({body,mesh,mass});return body;}
 impulse(body,x,y,z){const v=new this.A.btVector3(x,y,z);body.activate();body.applyCentralImpulse(v);this.A.destroy(v);}
 joint(a,b,pa,pb){const c=this.own(new this.A.btPoint2PointConstraint(a,b,this.vector(...pa),this.vector(...pb)));this.world.addConstraint(c,true);this.joints.push(c);return c;}
 step(dt){this.world.stepSimulation(dt,0);for(const {body,mesh,mass} of this.bodies){if(!mass)continue;body.getMotionState().getWorldTransform(this.transform);const p=this.transform.getOrigin(),q=this.transform.getRotation();mesh.position.set(p.x(),p.y(),p.z());mesh.quaternion.set(q.x(),q.y(),q.z(),q.w());}}
 dispose(){if(!this.world)return;for(const c of this.joints)this.world.removeConstraint(c);for(const {body} of this.bodies)this.world.removeRigidBody(body);for(const x of this.owned.reverse())this.A.destroy(x);this.owned=[];this.bodies=[];this.joints=[];this.world=null;}
}

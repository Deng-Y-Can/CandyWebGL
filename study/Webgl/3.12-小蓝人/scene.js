/* 教学说明 3.12 · 青铜巡游机器人
 * 原理：关节矩阵按父子层级传播，几何缩放与关节变换分离，避免子骨段继承不必要的缩放。
 * 阅读重点：Lab / mat / mul
 * 验证：肩关节运动时肘、手随动；改变肘角只影响下游部件。
 */
/* 关节变换与几何缩放分离：子节点只继承关节矩阵。 */
'use strict';
(() => {
    const L = Lab(), { mat, mul, object, box, ball, tube, jade, gold, dark, red, T, X, Z } = L;
    const speed = L.control('步行速度', 0, 3, .05, 1), amp = L.control('关节摆幅', 0, 1.2, .05, .65), joints = L.toggle('显示关节球', true);
    function part(parent, p, s, c, mesh = box, r = [0, 0, 0]) { object(mesh, mul(parent, mat(p, r, s)), c, cam); }
    let cam;
    L.run(t => {
        cam = L.orbit(7.5, [0, 1.65, 0]);
        L.clear();
        object(L.floor, mat([0, -.03, 0], [0, 0, 0], [12, 1, 12]), dark, cam);
        for (let i = -5; i <= 5; i++) {
            object(box, mat([i, -.012, 0], [0, 0, 0], [.012, .012, 11]), [.27, .40, .39], cam);
            object(box, mat([0, -.011, i], [0, 0, 0], [11, .012, .012]), [.27, .40, .39], cam);
        }
        let phase = t * speed() * 4, swing = Math.sin(phase) * amp(), root = mat([0, 1.68 + .06 * Math.abs(Math.sin(phase)), 0], [0, Math.sin(t * .35) * .3, 0]);
        part(root, [0, .46, 0], [.96, 1, .57], jade);
        part(root, [0, .47, .32], [.56, .38, .09], gold);
        part(root, [0, .47, .38], [.28, .18, .05], dark);
        part(root, [0, -.12, 0], [.78, .34, .53], gold);
        part(root, [0, 1.1, 0], [.22, .28, .22], dark, tube);
        let head = mul(root, mat([0, 1.36, 0], [0, Math.sin(t) * .25, 0]));
        part(head, [0, 0, 0], [.78, .63, .65], jade);
        part(head, [0, .01, .34], [.62, .25, .07], dark);
        for (let x of [-.19, .19])
            part(head, [x, .01, .39], [.11, .1, .045], gold, ball);
        part(head, [0, .45, 0], [.05, .25, .05], gold);
        part(head, [0, .59, 0], [.13, .13, .13], red, ball);
        for (let s of [-1, 1]) {
            let shoulder = mul(root, mat([s * .63, .85, 0], [s * swing, 0, s * .1]));
            if (joints())
                part(shoulder, [0, 0, 0], [.31, .31, .31], gold, ball);
            part(shoulder, [0, -.29, 0], [.31, .56, .31], jade);
            let elbow = mul(shoulder, mul(T(0, -.58, 0), X(-.35 - .28 * Math.sin(phase + s))));
            if (joints())
                part(elbow, [0, 0, 0], [.24, .24, .24], gold, ball);
            part(elbow, [0, -.26, 0], [.27, .49, .27], dark);
            part(elbow, [0, -.58, 0], [.35, .25, .31], gold);
            let hip = mul(root, mat([s * .24, -.22, 0], [-s * swing * .8, 0, 0]));
            if (joints())
                part(hip, [0, 0, 0], [.32, .32, .32], gold, ball);
            part(hip, [0, -.32, 0], [.36, .62, .38], jade);
            let knee = mul(hip, mul(T(0, -.64, 0), X(Math.max(0, s * swing) * 1.05)));
            if (joints())
                part(knee, [0, 0, 0], [.28, .28, .28], gold, ball);
            part(knee, [0, -.32, 0], [.32, .60, .35], dark);
            part(knee, [0, -.68, .13], [.39, .24, .64], gold);
        }
        return '层级动画 · 根节点 → 肩/髋 → 肘/膝 → 末端';
    });
})();

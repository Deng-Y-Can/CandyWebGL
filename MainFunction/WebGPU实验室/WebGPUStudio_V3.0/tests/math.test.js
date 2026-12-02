import test from 'node:test';
import assert from 'node:assert/strict';
import { M4, Q, V3, project, screenRay, DEG } from '../public/engine/math/math.js';
import { Scene, Mesh, Object3D } from '../public/engine/scene/scene.js';
import { OrbitCamera } from '../public/engine/camera/camera.js';
import { cube, sphere, triangle, plane, lines, points, grid } from '../public/engine/geometry/geometry.js';
function close(a, b, e = 1e-5) {
    assert.equal(a.length, b.length);
    a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < e, `${x} != ${b[i]}`));
}
test('column-major TRS and inverse', () => {
    let m = M4.trs([2, 3, 4], Q.fromEuler([0, 0, 90]), [2, 3, 4]);
    close(M4.point(m, [1, 0, 0]), [2, 5, 4]);
    close(M4.mul(m, M4.inverse(m)), M4.identity());
});
test('WebGPU projection depth 0 to 1', () => {
    let p = M4.perspective(45 * DEG, 1, .1, 100);
    close(M4.point(p, [0, 0, -.1]), [0, 0, 0]);
    close(M4.point(p, [0, 0, -100]), [0, 0, 1]);
    let o = M4.ortho(4, 1, .1, 100);
    close(M4.point(o, [0, 0, -.1]), [0, 0, 0]);
    close(M4.point(o, [0, 0, -100]), [0, 0, 1]);
});
test('quaternion Euler roundtrip', () => close(Q.toEuler(Q.fromEuler([15, -30, 70])), [15, -30, 70]));
test('camera project & unproject ray', () => {
    const c = new OrbitCamera();
    c.target = [0, 0, 0];
    const p = project(c.target, c.vp, 800, 800);
    close(p.slice(0, 2), [400, 400]);
    let r = screenRay(400, 400, 800, 800, c.vp);
    assert.ok(V3.dot(r.dir, V3.norm(V3.sub(c.target, r.origin))) > .9999);
});
test('scene hierarchy, bounds, cycle rejection', () => {
    let s = new Scene(), g = new Object3D('g'), m = new Mesh('m', cube(2));
    s.add(g);
    g.add(m);
    g.position = [3, 0, 0];
    m.position = [0, 2, 0];
    close(s.bounds().center, [3, 2, 0]);
    assert.throws(() => m.add(g));
    g.visible = false;
    assert.equal(s.bounds(), null);
});
test('primitive counts and index ranges', () => {
    assert.equal(cube().indices.length, 36);
    for (const g of [sphere(), triangle(), plane(), lines([[0, 0, 0], [1, 0, 0]]), points([[1, 0, 0]]), grid()]) {
        assert.ok(g.count > 0);
        if (g.indices)
            assert.ok(g.indices.every(i => i < g.count));
    }
});
test('camera fit in narrow viewport', () => {
    const c = new OrbitCamera();
    c.aspect = .5;
    c.fit({ center: [0, 0, 0], radius: 2 });
    for (let i = 0; i < 8; i++) {
        const p = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], s = project(p, c.vp, 400, 800);
        assert.ok(s[0] > 0 && s[0] < 400 && s[1] > 0 && s[1] < 800);
    }
});

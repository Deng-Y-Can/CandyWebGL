/* 教学说明 3.20 · 汉字雕刻工坊
 * 原理：将汉字笔画区域分割为互不重叠的三角形，沿深度挤出并为外轮廓生成侧壁。
 * 阅读重点：extrude / gl.TRIANGLES
 * 验证：厚度只改变侧壁深度，内部孔洞应保留。
 */
'use strict';
(() => {
    const L = Lab(), { gl, mat, object, jade, gold, dark } = L;
    const glyph = L.select('汉字', ['王', '山', '中', '田']), depth = L.control('挤出厚度', .04, 1.2, .02, .38), speed = L.control('旋转速度', 0, 2, .05, .4), wire = L.toggle('显示三角线框', false);
    // 设计为正交笔画的矢量汉字（不是字体文件，也不是体素）。
    const strokes = { 王: [[.12, .78, .88, .92], [.22, .43, .78, .57], [.06, .08, .94, .22], [.43, .2, .57, .79]], 山: [[.08, .12, .23, .64], [.42, .12, .57, .92], [.78, .12, .93, .74], [.08, .06, .93, .21]], 中: [[.10, .28, .24, .76], [.76, .28, .90, .76], [.10, .64, .90, .78], [.10, .27, .90, .41], [.43, .06, .57, .95]], 田: [[.08, .10, .22, .90], [.78, .10, .92, .90], [.08, .76, .92, .90], [.08, .10, .92, .24], [.43, .24, .57, .76], [.22, .43, .78, .57]] };
    // 用所有笔画边界切分平面；矩形并集只保留覆盖单元，单元前后面各分成 2 三角形。
    // 仅在相邻单元为空的轮廓边挤出侧面，孔洞边也保留；不生成内部重叠面。
    function extrude(char, d) {
        let r = strokes[char], xs = [...new Set(r.flatMap(v => [v[0], v[2]]))].sort((a, b) => a - b), ys = [...new Set(r.flatMap(v => [v[1], v[3]]))].sort((a, b) => a - b), cells = xs.slice(1).map((x, i) => ys.slice(1).map((y, j) => r.some(v => (xs[i] + x) / 2 > v[0] && (xs[i] + x) / 2 < v[2] && (ys[j] + y) / 2 > v[1] && (ys[j] + y) / 2 < v[3]))), filled = (i, j) => !!cells[i]?.[j], data = [], z = d / 2, edges = 0;
        for (let i = 0; i < xs.length - 1; i++)
            for (let j = 0; j < ys.length - 1; j++)
                if (filled(i, j)) {
                    let x = (xs[i] - .5) * 3.4, X = (xs[i + 1] - .5) * 3.4, y = (ys[j] - .5) * 3.4, Y = (ys[j + 1] - .5) * 3.4;
                    L.quad([x, y, z], [X, y, z], [X, Y, z], [x, Y, z], [0, 0, 1], data);
                    L.quad([X, y, -z], [x, y, -z], [x, Y, -z], [X, Y, -z], [0, 0, -1], data);
                    if (!filled(i - 1, j)) {
                        L.quad([x, y, -z], [x, y, z], [x, Y, z], [x, Y, -z], [-1, 0, 0], data);
                        edges++;
                    }
                    if (!filled(i + 1, j)) {
                        L.quad([X, y, z], [X, y, -z], [X, Y, -z], [X, Y, z], [1, 0, 0], data);
                        edges++;
                    }
                    if (!filled(i, j - 1)) {
                        L.quad([x, y, -z], [X, y, -z], [X, y, z], [x, y, z], [0, -1, 0], data);
                        edges++;
                    }
                    if (!filled(i, j + 1)) {
                        L.quad([x, Y, z], [X, Y, z], [X, Y, -z], [x, Y, -z], [0, 1, 0], data);
                        edges++;
                    }
                }
        let lines = [];
        for (let i = 0; i < data.length; i += 24)
            for (let [a, b] of [[0, 8], [8, 16], [16, 0]])
                lines.push(...data.slice(i + a, i + a + 8), ...data.slice(i + b, i + b + 8));
        return { solid: L.mesh(data), lines: L.mesh(lines, gl.LINES), edges };
    }
    let cached = '', mesh;
    const line = L.program(L.V, `#version 300 es
precision mediump float;out vec4 frag;void main(){frag=vec4(.12,.18,.20,1);}`);
    L.run(t => { let key = glyph() + depth(); if (key !== cached) {
        if (mesh) {
            L.dispose(mesh.solid);
            L.dispose(mesh.lines);
        }
        mesh = extrude(glyph(), depth());
        cached = key;
    } let cam = L.orbit(8, [0, 1.9, 0]), model = mat([0, 2.0, 0], [.08, Math.sin(t * speed()) * .52, 0]); L.clear(); object(L.floor, mat([0, 0, 0], [0, 0, 0], [10, 1, 10]), dark, cam); object(L.tube, mat([0, .17, 0], [0, 0, 0], [3.6, .34, 2.5]), gold, cam); if (wire()) {
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1, 1);
    } object(mesh.solid, model, jade, cam); if (wire()) {
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.depthFunc(gl.LEQUAL);
        object(mesh.lines, model, dark, cam, line);
        gl.depthFunc(gl.LESS);
    } return `「${glyph()}」 · ${mesh.solid.count / 3} 三角形 · ${mesh.edges} 轮廓边段 · 仅轮廓及孔洞边生成侧壁`; });
})();

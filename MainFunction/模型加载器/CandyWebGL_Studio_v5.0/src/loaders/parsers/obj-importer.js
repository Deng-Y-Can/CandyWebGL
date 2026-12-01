// obj-importer.js (ES Module)
// 依赖：math-gl.js
// 用途：OBJ CPU 几何解析；材质及资源解析由外层加载器负责。

import { vec3, vec4, mat3, mat4, mathf } from "./math-gl.js";

export function parseOBJ(objText, options = {}) {
    const opt = {
        mergeByMaterial: options.mergeByMaterial ?? true,
        center: options.center ?? true,
        scaleToUnit: options.scaleToUnit ?? true,
        upAxis: options.upAxis || "y", // 若源是 z-up，用 "z"
        swapYZ: !!options.swapYZ,
        flipX: !!options.flipX,
        flipY: !!options.flipY,
        flipZ: !!options.flipZ,
        flipUVY: options.flipUVY ?? true,
    };

    // raw pools（OBJ 的索引指向这些）
    const V = [];  // positions [x,y,z,...]
    const VN = []; // normals
    const VT = []; // uvs [u,v,...]
    const VC = [];
    let hasVertexColor=false; // 可选 vertex color [r,g,b]（部分 OBJ 扩展会在 v 后跟颜色）

    // materials libs
    const mtllibs = [];

    // submesh 管理
    const submeshes = [];
    const submeshMap = new Map(); // key -> Submesh

    let currentName = "default";
    let currentMtl = "default";

    function getSubmesh(name, mtlName) {
        const key = opt.mergeByMaterial ? (mtlName || "default") : `${name || "default"}|${mtlName || "default"}`;
        let sm = submeshMap.get(key);
        if (!sm) {
            sm = _createSubmesh(name || "default", mtlName || "default");
            submeshMap.set(key, sm);
            submeshes.push(sm);
        }
        return sm;
    }

    let sm = getSubmesh(currentName, currentMtl);

    // fast line iteration
    const lines = objText.replace(/\\\r?\n/g," ").split(/\r?\n/);

    for (let li = 0; li < lines.length; li++) {
        const line = lines[li].replace(/#.*$/,"").trim();
        if (!line || line.startsWith("#")) continue;

        const parts = line.split(/\s+/);
        const tag = parts[0];

        if (tag === "v") {
            const x = parseFloat(parts[1]);
            const y = parseFloat(parts[2]);
            const z = parseFloat(parts[3]);
            V.push(x, y, z);

            // 某些 OBJ 扩展：v x y z r g b
            if (parts.length >= 7) {
                const r = parseFloat(parts[4]);
                const g = parseFloat(parts[5]);
                const b = parseFloat(parts[6]);
                VC.push(r, g, b, 1);hasVertexColor=true;
            } else VC.push(1,1,1,1);
        }
        else if (tag === "vn") {
            VN.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
        }
        else if (tag === "vt") {
            // vt u v [w]
            let u = parseFloat(parts[1]);
            let v = parseFloat(parts[2]);
            if (opt.flipUVY) v = 1 - v;
            VT.push(u, v);
        }
        else if (tag === "f") {
            // face: v, v/vt, v//vn, v/vt/vn
            const verts = parts.slice(1);
            if (verts.length < 3) continue;

            // triangulate fan: (0,i,i+1)
            for (let k = 1; k + 1 < verts.length; k++) {
                const a = _parseObjVert(verts[0], V.length / 3, VT.length / 2, VN.length / 3);
                const b = _parseObjVert(verts[k], V.length / 3, VT.length / 2, VN.length / 3);
                const c = _parseObjVert(verts[k + 1], V.length / 3, VT.length / 2, VN.length / 3);

                sm = getSubmesh(currentName, currentMtl);
                _emitTri(sm, a, b, c, V, VT, VN, VC);
            }
        }
        else if (tag === "usemtl") {
            currentMtl = parts.slice(1).join(" ") || "default";
            sm = getSubmesh(currentName, currentMtl);
        }
        else if (tag === "mtllib") {
            // 可能多个
            const libs = parts.slice(1);
            for (const lib of libs) mtllibs.push(lib);
        }
        else if (tag === "o" || tag === "g") {
            currentName = parts.slice(1).join(" ") || "default";
            sm = getSubmesh(currentName, currentMtl);
        }
        // 其他：s / l 等忽略
    }

    // finalize typed arrays + bbox
    let allPos = null;
    let vertexCount = 0;
    let triangleCount = 0;

    for (const s of submeshes) {
        s.positions = new Float32Array(s._pos);
        s.uvs = s._hasUV ? new Float32Array(s._uv) : null;
        s.colors=hasVertexColor?new Float32Array(s._col):null;
        s.normals = s._nrm.length ? new Float32Array(s._nrm) : null;
        s.indices = _makeBestIndexArray(s._idx);

        vertexCount += (s.positions.length / 3) | 0;
        triangleCount += s.indices ? (s.indices.length / 3) | 0 : 0;

        // collect bbox over all
        if (!allPos) allPos = s.positions;
        else {
            // 仅用于 bbox：简单拼接会耗内存；这里不拼接，只在 bbox 阶段遍历所有 submesh
        }

        // 清理临时
        delete s._pos; delete s._col; delete s._hasUV; delete s._uv; delete s._nrm; delete s._idx; delete s._map;
    }

    // bbox over all submeshes
    const bbox = _computeBBoxFromSubmeshes(submeshes);

    // post transform（对每个 submesh 的 positions）
    _postTransformSubmeshes(submeshes, bbox, opt);

    // 变换后重算 bbox
    const bbox2 = _computeBBoxFromSubmeshes(submeshes);

    return {
        submeshes,
        bbox: bbox2,
        mtllibs,
        vertexCount,
        triangleCount,
    };
}

/* ---------------------------------------------
 * Internal: submesh build
 * --------------------------------------------- */

function _createSubmesh(name, materialName) {
    return {
        name,
        materialName,
        _pos: [],
        _nrm: [],
        _uv: [],
        _col: [],
        _hasUV:false,
        _idx: [],
        _map: new Map(), // key-> newIndex
    };
}

function _parseObjVert(token, vCount, vtCount, vnCount) {
    // token examples:
    //  "1"
    //  "1/2"
    //  "1//3"
    //  "1/2/3"
    const a = token.split("/");
    const vi = _fixIndex(a[0], vCount);
    const vti = a[1] ? _fixIndex(a[1], vtCount) : -1;
    const vni = a[2] ? _fixIndex(a[2], vnCount) : -1;
    return { vi, vti, vni };
}

function _fixIndex(str, count) {
    let i = parseInt(str, 10);
    // OBJ: 1-based; negative means relative to end
    if (i < 0) i = count + i + 1;
    return i - 1; // to 0-based
}

function _emitTri(sm, a, b, c, V, VT, VN, VC) {
    const ia = _emitVertex(sm, a, V, VT, VN, VC);
    const ib = _emitVertex(sm, b, V, VT, VN, VC);
    const ic = _emitVertex(sm, c, V, VT, VN, VC);
    sm._idx.push(ia, ib, ic);
}

function _emitVertex(sm, v, V, VT, VN, VC) {
    const key = `${v.vi}/${v.vti}/${v.vni}`;
    const existed = sm._map.get(key);
    if (existed !== undefined) return existed;

    const idx = (sm._pos.length / 3) | 0;

    // position
    const pi = v.vi * 3;
    if(v.vi<0||v.vi>=V.length/3||!Number.isInteger(v.vi))throw Error("OBJ 顶点索引越界");
    sm._pos.push(V[pi], V[pi + 1], V[pi + 2]);
    const c=VC.slice(v.vi*4,v.vi*4+4),scale=c.slice(0,3).some(x=>x>1)?255:1;sm._col.push(c[0]/scale,c[1]/scale,c[2]/scale,c[3]);

    // uv
    if (v.vti >= 0) {
        if(v.vti>=VT.length/2)throw Error("OBJ UV 索引越界");sm._hasUV=true;
        const ti = v.vti * 2;
        sm._uv.push(VT[ti], VT[ti + 1]);
    } else {
        sm._uv.push(0, 0);
    }

    // normal
    if (v.vni >= 0 && VN.length > 0) {
        if(v.vni>=VN.length/3)throw Error("OBJ 法线索引越界");
        const ni = v.vni * 3;
        sm._nrm.push(VN[ni], VN[ni + 1], VN[ni + 2]);
    } else {
        // 先填 0，后面可 computeNormals
        sm._nrm.push(0, 0, 0);
    }

    sm._map.set(key, idx);
    return idx;
}

/* ---------------------------------------------
 * Internal: transforms / bbox / normals
 * --------------------------------------------- */

function _computeBBoxFromSubmeshes(submeshes) {
    const min = vec3.fromValues(Infinity, Infinity, Infinity);
    const max = vec3.fromValues(-Infinity, -Infinity, -Infinity);

    for (const sm of submeshes) {
        const p = sm.positions;
        if (!p) continue;
        const n = (p.length / 3) | 0;
        for (let i = 0; i < n; i++) {
            const x = p[i * 3 + 0], y = p[i * 3 + 1], z = p[i * 3 + 2];
            if (x < min[0]) min[0] = x;
            if (y < min[1]) min[1] = y;
            if (z < min[2]) min[2] = z;
            if (x > max[0]) max[0] = x;
            if (y > max[1]) max[1] = y;
            if (z > max[2]) max[2] = z;
        }
    }
    return { min, max };
}

function _postTransformSubmeshes(submeshes, bbox, opt) {
    const swapYZ = opt.swapYZ;
    const flipX = opt.flipX;
    const flipY = opt.flipY;
    const flipZ = opt.flipZ;
    const convertZUpToYUp = opt.upAxis === "z";

    // center / scale factor 先按 bbox 计算
    let cx = 0, cy = 0, cz = 0;
    if (opt.center) {
        cx = (bbox.min[0] + bbox.max[0]) * 0.5;
        cy = (bbox.min[1] + bbox.max[1]) * 0.5;
        cz = (bbox.min[2] + bbox.max[2]) * 0.5;
    }

    let scale = 1;
    if (opt.scaleToUnit) {
        const sx = bbox.max[0] - bbox.min[0];
        const sy = bbox.max[1] - bbox.min[1];
        const sz = bbox.max[2] - bbox.min[2];
        const m = Math.max(1e-9, Math.hypot(sx, sy, sz));
        scale = 1 / m;
    }

    // 应用到每个 submesh
    for (const sm of submeshes) {
        const p = sm.positions;
        if (!p) continue;
        const n = (p.length / 3) | 0;

        for (let i = 0; i < n; i++) {
            let x = p[i * 3 + 0];
            let y = p[i * 3 + 1];
            let z = p[i * 3 + 2];

            if (opt.center) { x -= cx; y -= cy; z -= cz; }
            if (opt.scaleToUnit) { x *= scale; y *= scale; z *= scale; }

            if (convertZUpToYUp) {
                const oy = y, oz = z;
                y = oz;
                z = -oy;
            }
            if (swapYZ) {
                const t = y; y = z; z = t;
            }
            if (flipX) x = -x;
            if (flipY) y = -y;
            if (flipZ) z = -z;

            p[i * 3 + 0] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
        }

        // 法线同样需要做轴变换（如果已有法线）
        if (sm.normals) {
            const nn = sm.normals;
            const vn = (nn.length / 3) | 0;
            for (let i = 0; i < vn; i++) {
                let x = nn[i * 3 + 0], y = nn[i * 3 + 1], z = nn[i * 3 + 2];

                if (convertZUpToYUp) {
                    const oy = y, oz = z;
                    y = oz;
                    z = -oy;
                }
                if (swapYZ) { const t = y; y = z; z = t; }
                if (flipX) x = -x;
                if (flipY) y = -y;
                if (flipZ) z = -z;

                // 归一化
                const l = Math.hypot(x, y, z) || 1;
                nn[i * 3 + 0] = x / l; nn[i * 3 + 1] = y / l; nn[i * 3 + 2] = z / l;
            }
        }
    }
}

function _computeVertexNormals(positions, indices) {
    const vCount = (positions.length / 3) | 0;
    const nrm = new Float32Array(vCount * 3);

    const ax = vec3.create(), bx = vec3.create(), cx = vec3.create();
    const ab = vec3.create(), ac = vec3.create(), n = vec3.create();

    for (let i = 0; i < indices.length; i += 3) {
        const i0 = indices[i], i1 = indices[i + 1], i2 = indices[i + 2];

        ax[0] = positions[i0 * 3 + 0]; ax[1] = positions[i0 * 3 + 1]; ax[2] = positions[i0 * 3 + 2];
        bx[0] = positions[i1 * 3 + 0]; bx[1] = positions[i1 * 3 + 1]; bx[2] = positions[i1 * 3 + 2];
        cx[0] = positions[i2 * 3 + 0]; cx[1] = positions[i2 * 3 + 1]; cx[2] = positions[i2 * 3 + 2];

        vec3.sub(ab, bx, ax);
        vec3.sub(ac, cx, ax);
        vec3.cross(n, ab, ac);

        nrm[i0 * 3 + 0] += n[0]; nrm[i0 * 3 + 1] += n[1]; nrm[i0 * 3 + 2] += n[2];
        nrm[i1 * 3 + 0] += n[0]; nrm[i1 * 3 + 1] += n[1]; nrm[i1 * 3 + 2] += n[2];
        nrm[i2 * 3 + 0] += n[0]; nrm[i2 * 3 + 1] += n[1]; nrm[i2 * 3 + 2] += n[2];
    }

    for (let i = 0; i < vCount; i++) {
        const x = nrm[i * 3 + 0], y = nrm[i * 3 + 1], z = nrm[i * 3 + 2];
        const l = Math.hypot(x, y, z);
        if (l > 1e-8) {
            nrm[i * 3 + 0] = x / l;
            nrm[i * 3 + 1] = y / l;
            nrm[i * 3 + 2] = z / l;
        } else {
            nrm[i * 3 + 0] = 0; nrm[i * 3 + 1] = 1; nrm[i * 3 + 2] = 0;
        }
    }
    return nrm;
}

function _makeBestIndexArray(jsArray) {
    let max = 0;
    for (let i = 0; i < jsArray.length; i++) if (jsArray[i] > max) max = jsArray[i];
    if (max <= 65535) return new Uint16Array(jsArray);
    return new Uint32Array(jsArray);
}


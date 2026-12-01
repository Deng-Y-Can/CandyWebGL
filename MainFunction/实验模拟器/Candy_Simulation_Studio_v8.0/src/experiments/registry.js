import {v8Experiments} from './v8/index.js';
import {v7Experiments} from './v7/index.js';
import {v5Experiments} from './v5/index.js';
import {p2Experiments} from './p2/index.js';
import {p1Experiments} from './p1/index.js';
import {advancedExperiments} from './advanced.js';
import {rigidExperiments} from './rigid.js';import {gears} from './gears.js';import {optics} from './optics.js';import {queries} from './queries.js';import {scienceExperiments} from './science.js';
export const experiments=[...rigidExperiments,gears,optics,queries,...scienceExperiments,...advancedExperiments,...p1Experiments,...p2Experiments,...v5Experiments,...v7Experiments,...v8Experiments];
export function validate(d,p){const out={};for(const f of d.params){let v=p[f.id]??f.value;if(f.type==='number'){if(typeof v==='string'&&!v.trim())throw Error(`${f.label} 不能为空`);v=Number(v);if(!Number.isFinite(v)||v<f.min||v>f.max)throw Error(`${f.label} 超出范围 ${f.min}–${f.max}`);if(f.step===1&&Number.isInteger(f.min)&&!Number.isInteger(v))throw Error(`${f.label} 需要整数`);}else if(!f.options.some(([k])=>k===v))throw Error(`${f.label} 选项无效`);out[f.id]=v;}return out;}

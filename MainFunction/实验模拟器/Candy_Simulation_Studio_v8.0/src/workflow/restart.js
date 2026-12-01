import {experiments,validate} from '../experiments/registry.js';
// Deterministic reconstruction from batch initial parameters, not a solver snapshot.
export function resumeSpec(data){if(!data||!Number.isFinite(data.time)||data.time<0||data.time>30)throw Error('历史时刻无效（0–30秒）');const def=experiments.find(d=>d.id===data.experiment);if(!def)throw Error('历史实验不存在');return {def,params:validate(def,data.params??{}),steps:Math.round(data.time*120)};}

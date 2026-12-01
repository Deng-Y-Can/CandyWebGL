import {ComponentGraph} from '../components/graph.js';
export const MAX_STEPS=36000;
export function checkpointTask({graph,state,steps=120}){if(!Number.isInteger(steps)||steps<0||steps>MAX_STEPS)throw Error('续算步数0–36000');const g=state?ComponentGraph.restore(state):new ComponentGraph(graph);const rows=[{time:g.time,...g.values}];for(let i=0;i<steps;i++){g.step();if((i+1)%12===0||i+1===steps)rows.push({time:g.time,...g.values});}return {state:g.snapshot(),rows};}

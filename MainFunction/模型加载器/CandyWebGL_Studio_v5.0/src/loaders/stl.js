import {parseSTL} from './parsers/stl-importer.js';
export async function load(file){return [{...await parseSTL(file,{readColor:true,center:false,scaleToUnit:false}),mode:'triangles'}];}

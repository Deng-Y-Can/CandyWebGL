// Folder-scoped asset resolution, no external requests. Exact relative path first, unique basename fallback.
export function pathOf(f){return f.webkitRelativePath||f.path||f.name;}
export function normalize(path){const result=[];for(const part of path.replaceAll('\\','/').split('/')){if(!part||part==='.')continue;if(part==='..')result.pop();else result.push(part);}return result.join('/');}
export class FileResolver{
 constructor(files){this.files=Array.from(files);this.paths=new Map(this.files.map(f=>[normalize(pathOf(f)),f]));}
 find(uri,base){let clean=uri;try{clean=decodeURIComponent(uri);}catch{} if(/^(https?:|file:|\/\/)/i.test(clean))return null;clean=clean.replaceAll('\\','/');const folder=pathOf(base).split('/').slice(0,-1).join('/');const candidates=[normalize(folder+'/'+clean),normalize(clean)];for(const p of candidates){if(this.paths.has(p))return this.paths.get(p);}for(const p of candidates){const matches=[...this.paths].filter(([k])=>k.toLowerCase()===p.toLowerCase());if(matches.length===1)return matches[0][1];}const name=clean.split('/').pop().toLowerCase();const matches=this.files.filter(f=>f.name.toLowerCase()===name);return matches.length===1?matches[0]:null;}
 async blob(uri,base){if(uri.startsWith('data:'))return (await fetch(uri)).blob();const file=this.find(uri,base);if(!file)throw Error('缺失或重名资源: '+uri);return file;}
 async buffer(uri,base){return (await this.blob(uri,base)).arrayBuffer();}
}

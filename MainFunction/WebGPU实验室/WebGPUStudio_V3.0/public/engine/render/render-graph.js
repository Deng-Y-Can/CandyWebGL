// Explicit pass ordering and resource hazards; all callbacks encode synchronously.
export class RenderGraph {
    constructor(){this.nodes=new Map();this.last=[];}
    add(name,{after=[],reads=[],writes=[],run,enabled=true}={}){
        if(this.nodes.has(name)||typeof run!=='function')throw Error('Invalid or duplicate pass: '+name);
        this.nodes.set(name,{name,after:[...after],reads:[...reads],writes:[...writes],run,enabled});return this;
    }
    compile(){
        const edges=new Map(),writers=new Map(),readers=new Map();
        for(const n of this.nodes.values()){
            const deps=new Set(n.after);edges.set(n.name,deps);
            for(const k of n.reads){if(writers.has(k))deps.add(writers.get(k));if(!readers.has(k))readers.set(k,new Set());readers.get(k).add(n.name);}
            for(const k of n.writes){if(writers.has(k))deps.add(writers.get(k));for(const r of readers.get(k)??[])if(r!==n.name)deps.add(r);readers.delete(k);writers.set(k,n.name);}
        }
        const order=[],visiting=new Set(),done=new Set();
        const visit=name=>{if(done.has(name))return;if(visiting.has(name))throw Error('Render Graph cycle: '+name);if(!edges.has(name))throw Error('Missing pass: '+name);visiting.add(name);for(const d of edges.get(name))visit(d);visiting.delete(name);done.add(name);order.push(this.nodes.get(name));};
        for(const name of edges.keys())visit(name);return order;
    }
    execute(context={}){this.last=[];for(const n of this.compile()){if(typeof n.enabled==='function'?!n.enabled(context):!n.enabled)continue;const t=performance.now();n.run(context);this.last.push({name:n.name,cpuMs:performance.now()-t});}return this.last;}
}

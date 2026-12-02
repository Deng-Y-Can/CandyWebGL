// Trusted JavaScript modules only. Plugins run with the same privileges as the host application.
export class PluginManager {
    constructor(engine){this.engine=engine;this.entries=new Map();this.commands=new Map();this.disposed=false;}
    register(plugin){if(this.disposed||!plugin||!(/^[a-z][a-z0-9.-]{0,63}$/i.test(plugin.id))||typeof plugin.install!=='function'||this.entries.has(plugin.id))throw Error('Invalid or duplicate plugin');this.entries.set(plugin.id,{plugin,active:false,cleanup:null,controller:null});return plugin.id;}
    async enable(id){const e=this.entries.get(id);if(!e||this.disposed)throw Error('Unknown plugin');if(e.disabling){await e.disabling;return this.enable(id);}if(e.active)return;if(e.installing)return e.installing;
        const controller=new AbortController();e.controller=controller;
        const api={engine:this.engine,signal:controller.signal,on:(name,fn)=>this.engine.addEventListener(name,fn,{signal:controller.signal}),command:(name,fn)=>{if(controller.signal.aborted||typeof fn!=='function'||!name||this.commands.has(`${id}:${name}`))throw Error('Duplicate or invalid command');this.commands.set(`${id}:${name}`,{id,name,fn});}};
        e.installing=Promise.resolve().then(async()=>{try{const cleanup=await e.plugin.install(api);if(controller.signal.aborted){if(typeof cleanup==='function')await cleanup();return;}e.cleanup=typeof cleanup==='function'?cleanup:null;e.active=true;}catch(err){controller.abort();for(const [k,v] of this.commands)if(v.id===id)this.commands.delete(k);throw err;}finally{e.installing=null;}});return e.installing;
    }
    async disable(id){const e=this.entries.get(id);if(!e)return;if(e.disabling)return e.disabling;e.controller?.abort();for(const [k,v] of this.commands)if(v.id===id)this.commands.delete(k);e.active=false;const cleanup=e.cleanup;e.cleanup=null;e.disabling=Promise.resolve().then(async()=>{try{if(cleanup)await cleanup();if(e.installing)await e.installing;}finally{e.disabling=null;}});return e.disabling;}
    async unregister(id){await this.disable(id);return this.entries.delete(id);}
    listCommands(id){return [...this.commands.entries()].filter(([,v])=>(!id||v.id===id)&&this.entries.get(v.id)?.active).map(([key,v])=>({key,id:v.id,name:v.name}));}
    async run(key,...args){const c=this.commands.get(key);if(!c||!this.entries.get(c.id)?.active)throw Error('Plugin command unavailable');return c.fn(...args);}
    list(){return [...this.entries.values()].map(e=>({id:e.plugin.id,name:e.plugin.name??e.plugin.id,version:e.plugin.version??'1.0',active:e.active}));}
    async dispose(){this.disposed=true;await Promise.allSettled([...this.entries.keys()].map(id=>this.disable(id)));this.entries.clear();this.commands.clear();}
}

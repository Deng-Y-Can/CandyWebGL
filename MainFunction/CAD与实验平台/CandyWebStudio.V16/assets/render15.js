'use strict';
window.Render15=(()=>{const LIMIT=32*1024*1024,COUNT=160;class View extends Render14.View{
 constructor(id){super(id);this.caches=new Map();this.cacheBytes=0;this.cacheHits=0;this.cacheMisses=0;this.cacheEvictions=0}
 meshCached(f,c){if(this.lost||!f.length)return;let bytes=f.length*72;if(bytes>LIMIT){this.mesh(f,c);return}let entry=this.caches.get(f);if(entry){this.cacheHits++;this.caches.delete(f);this.caches.set(f,entry)}else{this.cacheMisses++;while(this.caches.size>=COUNT||this.cacheBytes+bytes>LIMIT){let [key,q]=this.caches.entries().next().value;this.dispose(q);this.cacheBytes-=q.bytes;this.caches.delete(key);this.cacheEvictions++}entry={bytes};this.caches.set(f,entry);this.cacheBytes+=bytes}try{super.meshCached(f,c,entry)}catch(e){this.dispose(entry);this.caches.delete(f);this.cacheBytes-=entry.bytes;throw e}}
 clear(){for(let q of this.caches.values())this.dispose(q);this.caches.clear();this.cacheBytes=0}
 diagnostics(){return {entries:this.caches.size,bytes:this.cacheBytes,hits:this.cacheHits,misses:this.cacheMisses,evictions:this.cacheEvictions}}
 destroy(){this.clear();super.destroy()}
 }return {View,LIMIT,COUNT}})();

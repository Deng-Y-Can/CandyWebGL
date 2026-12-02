import {createService} from './server/service.js';
import http from 'node:http';
import https from 'node:https';
import { createReadStream, readFileSync } from 'node:fs';
import { stat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = await realpath(fileURLToPath(new URL('./public/', import.meta.url)));
const entry = await realpath(fileURLToPath(new URL('./index.html', import.meta.url)));
const port = Number(process.env.PORT || 8080), host = process.env.HOST || '127.0.0.1';
const token=process.env.STUDIO_TOKEN||'';
if(token.length>512)throw Error('STUDIO_TOKEN is too long');
if(!['127.0.0.1','::1','localhost'].includes(host)&&token.length<16)throw Error('Remote binding requires STUDIO_TOKEN (at least 16 characters)');
const service=await createService({dir:path.resolve(process.env.STUDIO_STORAGE||fileURLToPath(new URL('./storage/',import.meta.url))),token});
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wgsl': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.gltf':'model/gltf+json', '.glb':'model/gltf-binary', '.bin':'application/octet-stream', '.ply':'application/octet-stream', '.obj':'text/plain; charset=utf-8', '.mtl':'text/plain; charset=utf-8', '.stl':'model/stl', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp' };
const within = p => p === root || p.startsWith(root + path.sep);
async function handler(req, res) {
    try {
        const url = new URL(req.url, 'http://localhost');
        if(await service(req,res,url))return;
        if (!['GET', 'HEAD'].includes(req.method)) {
            res.writeHead(405, { 'Allow': 'GET, HEAD' }).end();
            return;
        }
        if (url.pathname === '/api/status') {
            res.writeHead(200, { 'Content-Type': mime['.json'] });
            res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ name: 'WebGPU Studio', version: '3.0.0', status: 'running' }));
            return;
        }
        const decoded = decodeURIComponent(url.pathname);
        const isEntry = decoded === '/' || decoded === '/index.html';
        const relative = decoded.startsWith('/public/') ? decoded.slice(7) : decoded;
        let file = isEntry ? entry : path.resolve(root, '.' + relative);
        if (!isEntry && !within(file)) {
            res.writeHead(403).end();
            return;
        }
        let info = await stat(file);
        if (info.isDirectory()) {
            file = path.join(file, 'index.html');
            info = await stat(file);
        }
        file = await realpath(file);
        if ((!isEntry && !within(file)) || !info.isFile()) {
            res.writeHead(403).end();
            return;
        }
        const etag=`"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`;
        const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes',ETag:etag};
        let start=0,end=info.size-1,status=200;
        if(req.headers.range&&(!req.headers['if-range']||req.headers['if-range']===etag)){
            const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
            if(m&&(m[1]||m[2])){if(m[1]){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;}else{start=Math.max(0,info.size-Number(m[2]));}}else start=info.size;
            if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=info.size){res.writeHead(416,{'Content-Range':`bytes */${info.size}`,'Accept-Ranges':'bytes'}).end();return;}
            status=206;headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;headers['Content-Length']=end-start+1;
        }
        res.writeHead(status,headers);
        if(req.method==='HEAD'||!info.size){res.end();return;}
        const stream=createReadStream(file,{start,end});res.on('close',()=>stream.destroy());
        stream.on('error', () => res.destroy());
        stream.pipe(res);
    }
    catch (e) {
        if (!res.headersSent)
            res.writeHead(e instanceof URIError ? 400 : 404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Resource unavailable');
    }
}
const tls = process.env.TLS_KEY && process.env.TLS_CERT;
const server = tls ? https.createServer({ key: readFileSync(process.env.TLS_KEY), cert: readFileSync(process.env.TLS_CERT) }, handler) : http.createServer(handler);
server.listen(port, host, () => console.log(`WebGPU Studio V3.0: ${tls ? 'https' : 'http'}://localhost:${server.address().port}`));

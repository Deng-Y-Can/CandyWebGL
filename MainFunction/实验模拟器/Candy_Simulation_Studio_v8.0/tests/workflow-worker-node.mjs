// Bridge browser worker entry point to Node worker_threads for transport regression.
import {parentPort} from 'node:worker_threads';
globalThis.self={postMessage:d=>parentPort.postMessage(d)};
await import('../src/workflow/worker.js');parentPort.on('message',data=>self.onmessage({data}));

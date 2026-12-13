import http from "node:http";import w from "./courses-worker.js";
const kv=new Map(),md=new Map();
const env={COURSES:{get:async k=>kv.get(k)??null,put:async(k,v,o)=>{kv.set(k,v);if(o&&o.metadata)md.set(k,o.metadata)},
 getWithMetadata:async(k)=>({value:kv.get(k)??null,metadata:md.get(k)??null}),delete:async k=>{kv.delete(k);md.delete(k)},
 list:async({prefix})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name,metadata:md.get(name)})),list_complete:true})},ADMIN_PASSWORD:"pw123"};
http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);
 const r=await w.fetch(new Request("http://x"+q.url,{method:q.method,headers:q.headers,body:["GET","HEAD","OPTIONS"].includes(q.method)?undefined:Buffer.concat(ch)}),env);
 const h={};r.headers.forEach((v,k)=>h[k]=v);s.writeHead(r.status,h);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8787);

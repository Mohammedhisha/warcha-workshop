import w from "./courses-worker.js";
const kv=new Map(),md=new Map();
const env={COURSES:{get:async k=>kv.get(k)??null,put:async(k,v,o)=>{kv.set(k,v);if(o&&o.metadata)md.set(k,o.metadata)},
 getWithMetadata:async(k)=>({value:kv.get(k)??null,metadata:md.get(k)??null}),delete:async k=>{kv.delete(k);md.delete(k)},
 list:async({prefix})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name,metadata:md.get(name)})),list_complete:true})},ADMIN_PASSWORD:"pw123"};
const f=(p,o={})=>w.fetch(new Request("https://x"+p,o),env);
const H={authorization:"Bearer pw123"};
let r=await f("/testimonials");console.log("public empty",r.status,await r.json());
r=await f("/admin/media",{method:"POST",body:"x",headers:{"content-type":"audio/mpeg"}});console.log("noauth upload",r.status);
r=await f("/admin/media",{method:"POST",body:"x",headers:{...H,"content-type":"text/html"}});console.log("bad type",r.status);
r=await f("/admin/media",{method:"POST",body:new Uint8Array(1.6e6),headers:{...H,"content-type":"image/jpeg"}});console.log("big image",r.status);
r=await f("/admin/media",{method:"POST",body:new Uint8Array(100).fill(7),headers:{...H,"content-type":"audio/x-m4a"}});const a=await r.json();console.log("audio",r.status,a);
r=await f("/admin/media",{method:"POST",body:new Uint8Array(50).fill(1),headers:{...H,"content-type":"image/jpeg"}});const im=await r.json();console.log("image",r.status,im.type);
r=await f("/media/"+a.id);console.log("get media",r.status,r.headers.get("content-type"),r.headers.get("content-length"),r.headers.get("accept-ranges"));
r=await f("/media/"+a.id,{headers:{range:"bytes=0-9"}});console.log("range",r.status,r.headers.get("content-range"),(await r.arrayBuffer()).byteLength);
r=await f("/media/"+a.id,{headers:{range:"bytes=90-"}});console.log("range tail",r.status,r.headers.get("content-range"));
r=await f("/media/"+a.id,{headers:{range:"bytes=-10"}});console.log("range suffix",r.status,r.headers.get("content-range"));
r=await f("/media/"+a.id,{headers:{range:"bytes=500-"}});console.log("range bad",r.status);
r=await f("/media/..%2Fcourses");console.log("traversal",r.status);
const list=[{id:"T One!",name:"Sara",role:{en:"Student"},quote:{en:"<b>Great</b>"},image:im.id,audio:a.id,status:"shown"},{name:"Hidden",status:"hidden",audio:"../x"}];
r=await f("/admin/testimonials",{method:"PUT",headers:H,body:JSON.stringify(list)});const o=await r.json();console.log("put",r.status,o.map(t=>[t.id,t.status,!!t.image,!!t.audio].join(":")));
r=await f("/testimonials");console.log("public",(await r.json()).length);
// orphan sweep: old unreferenced media removed, fresh kept
kv.set("m:oldorphan1",new Uint8Array(1));md.set("m:oldorphan1",{type:"audio/mpeg",t:Date.now()-2*36e5});
kv.set("m:freshorph1",new Uint8Array(1));md.set("m:freshorph1",{type:"audio/mpeg",t:Date.now()});
await f("/admin/testimonials",{method:"PUT",headers:H,body:JSON.stringify(o)});console.log("kept",[...kv.keys()].filter(k=>k.startsWith("m:")).length,"old gone",!kv.has("m:oldorphan1"),"fresh kept",kv.has("m:freshorph1"));
r=await f("/courses");console.log("courses still ok",r.status);
r=await f("/admin/testimonials",{method:"PUT",headers:H,body:"{"});console.log("badjson",r.status);

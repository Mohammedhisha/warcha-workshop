// Warcha courses and testimonials API. KV binding: COURSES. Secret: ADMIN_PASSWORD.
// KV keys: "courses", "testimonials" (JSON lists) and "m:<id>" (photo or voice note bytes, with {type,t} metadata).
const SEED=[
 {id:"english",lang:"en",status:"open",level:"all",sessions:8,minutes:60,
  title:{ar:"الإنجليزية",fr:"Anglais",en:"English"},
  desc:{ar:"تدرّب على المحادثة مع أستاذ يستمع ويصحّح.",fr:"Pratiquez la conversation avec un enseignant qui écoute et corrige.",en:"Practise conversation with a teacher who listens and corrects."},
  schedule:{ar:"",fr:"",en:""},image:""},
 {id:"french",lang:"fr",status:"open",level:"all",sessions:8,minutes:60,
  title:{ar:"الفرنسية",fr:"Français",en:"French"},
  desc:{ar:"تكلّم بالفرنسية في مواقف من الحياة اليومية.",fr:"Parlez dans des situations de la vie quotidienne.",en:"Speak in everyday situations."},
  schedule:{ar:"",fr:"",en:""},image:""},
 {id:"arabic",lang:"ar",status:"open",level:"all",sessions:8,minutes:60,
  title:{ar:"العربية",fr:"Arabe",en:"Arabic"},
  desc:{ar:"حسّن نطقك وطلاقتك في التعبير.",fr:"Améliorez votre prononciation et votre aisance.",en:"Improve your pronunciation and fluency."},
  schedule:{ar:"",fr:"",en:""},image:""}];
const H={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,PUT,POST,OPTIONS"};
const J=(o,s=200,x={})=>new Response(JSON.stringify(o),{status:s,headers:{...H,"content-type":"application/json;charset=utf-8","cache-control":"no-store",...x}});
const str=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const tri=(o,n)=>({ar:str(o&&o.ar,n),fr:str(o&&o.fr,n),en:str(o&&o.en,n)});
function clean(c){
 const id=str(c.id,40).toLowerCase().replace(/[^a-z0-9-]/g,"")||("c"+Math.random().toString(36).slice(2,8));
 const img=typeof c.image==="string"?c.image:"";
 const okImg=(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)&&img.length<250000)||/^https:\/\/[^\s"'<>]{1,500}$/.test(img);
 return{id,lang:["en","fr","ar"].includes(c.lang)?c.lang:"en",
  status:["open","full","hidden"].includes(c.status)?c.status:"open",
  level:["beginner","intermediate","advanced","all"].includes(c.level)?c.level:"all",
  sessions:Math.min(200,Math.max(1,parseInt(c.sessions)||8)),minutes:Math.min(600,Math.max(10,parseInt(c.minutes)||60)),
  title:tri(c.title,80),desc:tri(c.desc,400),schedule:tri(c.schedule,160),image:okImg?img:""};
}
async function load(env){const raw=await env.COURSES.get("courses");if(!raw)return SEED;try{return JSON.parse(raw)}catch(e){return SEED}}
function authed(req,env){
 const a=req.headers.get("authorization")||"",p=a.startsWith("Bearer ")?a.slice(7):"";
 const w=env.ADMIN_PASSWORD||"";if(!w||p.length!==w.length)return false;
 let d=0;for(let i=0;i<w.length;i++)d|=w.charCodeAt(i)^p.charCodeAt(i);return d===0}

// ---- Testimonials: text, one photo and one voice note each. Media bytes live in KV under "m:<id>". ----
const IMG_T=["image/jpeg","image/png","image/webp"],AUD_T=["audio/mpeg","audio/mp4","audio/aac","audio/ogg","audio/webm","audio/wav"];
const NORM={"image/jpg":"image/jpeg","audio/x-m4a":"audio/mp4","audio/m4a":"audio/mp4","audio/mp3":"audio/mpeg","audio/x-wav":"audio/wav","audio/wave":"audio/wav","audio/x-aac":"audio/aac"};
const ID=/^[a-z0-9]{8,24}$/,MAXI=1.5e6,MAXA=8e6;
const mid=()=>{const a=new Uint8Array(10);crypto.getRandomValues(a);return Array.from(a,b=>(b%36).toString(36)).join("")};
function cleanT(t){
 const id=str(t.id,40).toLowerCase().replace(/[^a-z0-9-]/g,"")||("t"+mid());
 return{id,status:t.status==="hidden"?"hidden":"shown",name:str(t.name,80),role:tri(t.role,80),quote:tri(t.quote,600),
  image:ID.test(t.image||"")?t.image:"",audio:ID.test(t.audio||"")?t.audio:""};
}
async function loadT(env){const raw=await env.COURSES.get("testimonials");if(!raw)return[];try{return JSON.parse(raw)}catch(e){return[]}}
async function media(req,env,id){
 if(!ID.test(id))return J({error:"not_found"},404);
 const r=await env.COURSES.getWithMetadata("m:"+id,"arrayBuffer");
 if(!r||!r.value)return J({error:"not_found"},404);
 const b=r.value,n=b.byteLength,type=(r.metadata&&r.metadata.type)||"application/octet-stream";
 const h={...H,"content-type":type,"accept-ranges":"bytes","cache-control":"public,max-age=86400","x-content-type-options":"nosniff","content-disposition":"inline"};
 const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range")||"");
 if(m&&(m[1]||m[2])){
  let a=m[1]===""?Math.max(0,n-parseInt(m[2])):parseInt(m[1]),z=m[1]===""||m[2]===""?n-1:Math.min(parseInt(m[2]),n-1);
  if(a>z||a>=n)return new Response(null,{status:416,headers:{...h,"content-range":"bytes */"+n}});
  return new Response(b.slice(a,z+1),{status:206,headers:{...h,"content-range":`bytes ${a}-${z}/${n}`,"content-length":String(z-a+1)}})}
 return new Response(b,{status:200,headers:{...h,"content-length":String(n)}});
}
async function sweep(env,list){
 const used=new Set();for(const t of list){if(t.image)used.add(t.image);if(t.audio)used.add(t.audio)}
 let cur;do{const l=await env.COURSES.list({prefix:"m:",cursor:cur});
  for(const k of l.keys){const id=k.name.slice(2),age=Date.now()-((k.metadata&&k.metadata.t)||0);
   if(!used.has(id)&&age>36e5)await env.COURSES.delete(k.name)}
  cur=l.list_complete?undefined:l.cursor}while(cur);
}
export default{async fetch(req,env){
 const u=new URL(req.url);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:H});

 if(u.pathname==="/testimonials"&&req.method==="GET"){
  const l=(await loadT(env)).filter(t=>t.status!=="hidden");
  return J(l,200,{"cache-control":"public,max-age=30"})}
 if(u.pathname.startsWith("/media/")&&req.method==="GET")return media(req,env,u.pathname.slice(7));
 if(u.pathname==="/admin/testimonials"){
  if(!authed(req,env)){await new Promise(r=>setTimeout(r,600));return J({error:"unauthorized"},401)}
  if(req.method==="GET")return J(await loadT(env));
  if(req.method==="PUT"){
   const t=await req.text();if(t.length>2e5)return J({error:"too_large"},413);
   let b;try{b=JSON.parse(t)}catch(e){return J({error:"bad_json"},400)}
   if(!Array.isArray(b)||b.length>80)return J({error:"bad_list"},400);
   const seen=new Set(),out=[];
   for(const c of b){const k=cleanT(c||{});let id=k.id,n=2;while(seen.has(id))id=k.id+"-"+n++;k.id=id;seen.add(id);out.push(k)}
   await env.COURSES.put("testimonials",JSON.stringify(out));await sweep(env,out);return J(out)}
 }
 if(u.pathname==="/admin/media"&&req.method==="POST"){
  if(!authed(req,env)){await new Promise(r=>setTimeout(r,600));return J({error:"unauthorized"},401)}
  let type=(req.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();type=NORM[type]||type;
  const isI=IMG_T.includes(type),isA=AUD_T.includes(type);
  if(!isI&&!isA)return J({error:"bad_type"},415);
  const buf=await req.arrayBuffer();
  if(!buf.byteLength)return J({error:"empty"},400);
  if(buf.byteLength>(isI?MAXI:MAXA))return J({error:"too_large"},413);
  const id=mid();await env.COURSES.put("m:"+id,buf,{metadata:{type,t:Date.now()}});
  return J({id,type,bytes:buf.byteLength})}
 if(u.pathname==="/courses"&&req.method==="GET"){
  const l=(await load(env)).filter(c=>c.status!=="hidden");
  return J(l,200,{"cache-control":"public,max-age=30"})}
 if(u.pathname==="/admin/courses"){
  if(!authed(req,env)){await new Promise(r=>setTimeout(r,600));return J({error:"unauthorized"},401)}
  if(req.method==="GET")return J(await load(env));
  if(req.method==="PUT"){
   const t=await req.text();if(t.length>3e6)return J({error:"too_large"},413);
   let b;try{b=JSON.parse(t)}catch(e){return J({error:"bad_json"},400)}
   if(!Array.isArray(b)||b.length>60)return J({error:"bad_list"},400);
   const seen=new Set(),out=[];
   for(const c of b){const k=clean(c||{});let id=k.id,n=2;while(seen.has(id))id=k.id+"-"+n++;k.id=id;seen.add(id);out.push(k)}
   await env.COURSES.put("courses",JSON.stringify(out));return J(out)}
 }
 return J({error:"not_found"},404)}};

// Warcha classroom (Cloudflare Worker + Jitsi as a Service)
// Secrets to add in Cloudflare: JAAS_APP_ID, JAAS_KEY_ID, JAAS_PRIVATE_KEY, ROOMS
// ROOMS example (choose your own long codes):
// {"english-a":{"learner":"CHANGE-ME-1","teacher":"CHANGE-ME-2"}}

const PAGE = (appId) => `<!DOCTYPE html>
<html lang="ar" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#1f1b16"><title>Warcha Classroom</title>
<style>
/* Same paper, ink and plum as the website. The layout reads left to right in every language, like the site.
   Everything visible sits inside the form, so when the lesson opens (the form is hidden) the call has the whole screen. */
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,"Segoe UI",Roboto,"Noto Sans Arabic",Tahoma,sans-serif;color:#1f1b16;background:#f7f4ee;-webkit-font-smoothing:antialiased}
form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:100vh;min-height:100dvh}
.side{display:flex;flex-direction:column;justify-content:space-between;gap:48px;padding:48px 64px 56px;background:#1f1b16;color:#fdfbf7}
.brand{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:500}
.brand i{display:grid;place-items:center;width:36px;height:36px;border-radius:8px;background:#873B94}
.brand img{width:22px;height:22px;object-fit:contain}
h1{font-size:clamp(40px,4.4vw,60px);font-weight:500;line-height:1.25;direction:rtl;text-align:left}
small{display:block;margin-top:12px;font-size:20px;color:rgba(253,251,247,.7)}
/* what is behind the door: a live class, one person speaking */
.call{display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:360px;height:180px}
.call i{position:relative;border-radius:12px;background:rgba(253,251,247,.07)}
.call i::after{content:"";position:absolute;left:50%;top:50%;width:28px;height:28px;translate:-50% -50%;border-radius:50%;background:rgba(253,251,247,.14)}
.call .sp{box-shadow:inset 0 0 0 2px #b77fc0}.call .sp::after{background:#873B94}
.fields{display:grid;align-content:center;justify-items:center;padding:48px 32px}
.box{display:grid;gap:20px;width:100%;max-width:400px}
label{display:grid;gap:8px}
label>span{display:flex;justify-content:space-between;gap:12px;font-size:15px;color:#5e554a}
label b{font-weight:500;color:#1f1b16}
input{width:100%;height:52px;padding:0 16px;font:inherit;font-size:17px;color:#1f1b16;background:#fdfbf7;border:1px solid rgba(31,27,22,.16);border-radius:12px;transition:border-color .15s}
input:hover{border-color:rgba(31,27,22,.3)}
input:focus{outline:2px solid #873B94;outline-offset:1px;border-color:#873B94}
button{height:52px;margin-top:8px;font:inherit;font-size:17px;font-weight:500;color:#fff;background:#873B94;border:0;border-radius:12px;cursor:pointer;transition:background-color .15s,transform .15s}
button:hover{background:#6E2F79}button:active{transform:scale(.98)}
button:focus-visible{outline:2px solid #1f1b16;outline-offset:3px}
#msg{min-height:1.5em;font-size:15px;font-weight:500;color:#a32a1d}
#room{height:100vh;height:100dvh;display:none}
@media(max-width:860px){
 form{grid-template-columns:1fr;grid-template-rows:auto 1fr}
 .side{gap:24px;padding:20px 20px 32px}
 h1{font-size:36px}small{margin-top:4px;font-size:16px}
 .call{display:none}
 .fields{align-content:start;padding:32px 20px 40px}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body>
<form id="f"><div class="side"><div class="brand"><i><img src="https://warcha.touidjinemohamed13.workers.dev/logo.png" alt=""></i>Warcha Workshop</div>
<div><h1>القسم الافتراضي</h1><small>Classroom · Salle de classe</small></div>
<div class="call" aria-hidden="true"><i></i><i class="sp"></i><i></i><i></i></div></div>
<div class="fields"><div class="box">
<label><span><b>Name · Nom</b><b dir="rtl">الاسم</b></span><input name="name" dir="auto" autocomplete="name" required maxlength="40"></label>
<label><span><b>Class · Classe</b><b dir="rtl">القسم</b></span><input name="room" dir="auto" autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="40"></label>
<label><span><b>Code</b><b dir="rtl">الرمز</b></span><input name="code" type="password" autocomplete="current-password" required maxlength="64"></label>
<button>دخول · Join · Entrer</button><div id="msg" role="alert"></div></div></div></form>
<div id="room"></div>
<script src="https://8x8.vc/${appId}/external_api.js"></script>
<script>
const f=document.getElementById("f"),msg=document.getElementById("msg");
f.onsubmit=async e=>{e.preventDefault();msg.textContent="...";
 try{
  const r=await fetch("/token",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(f)))});
  if(!r.ok){msg.textContent=r.status===403?"اسم القسم أو الرمز غير صحيح · Wrong class or code":"خطأ في الإعداد · Setup error";return}
  const d=await r.json();f.style.display="none";const box=document.getElementById("room");box.style.display="block";
  new JitsiMeetExternalAPI("8x8.vc",{roomName:d.roomName,jwt:d.jwt,parentNode:box,width:"100%",height:"100%"});
 }catch(err){f.style.display="";msg.textContent="تعذّر الاتصال · Connection failed"}
};
</script></body></html>`;

const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (obj) => b64u(new TextEncoder().encode(JSON.stringify(obj)));

async function sign(env, payload) {
  const body = env.JAAS_PRIVATE_KEY.replace(/-----[^-]+-----|\\n|\s/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const data = enc({ alg: "RS256", kid: env.JAAS_KEY_ID, typ: "JWT" }) + "." + enc(payload);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(data));
  return data + "." + b64u(sig);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(PAGE(env.JAAS_APP_ID || ""), { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (request.method !== "POST" || url.pathname !== "/token") return new Response("Not found", { status: 404 });
    try {
      const input = await request.json();
      const name = String(input.name || "").trim().slice(0, 40);
      const room = String(input.room || "").trim().toLowerCase();
      const code = String(input.code || "");
      const rooms = JSON.parse(env.ROOMS);
      const entry = Object.hasOwn(rooms, room) ? rooms[room] : null;
      const teacher = !!entry && code === entry.teacher;
      if (!name || !entry || (!teacher && code !== entry.learner)) return new Response("Forbidden", { status: 403 });
      const now = Math.floor(Date.now() / 1000);
      // Same person in the same class keeps the same id, so monthly users are not counted twice
      const id = b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(room + "|" + name.toLowerCase()))).slice(0, 24);
      const jwt = await sign(env, {
        aud: "jitsi", iss: "chat", sub: env.JAAS_APP_ID, room, nbf: now - 10, exp: now + 3 * 3600,
        context: {
          user: { id, name, moderator: teacher },
          features: { recording: false, livestreaming: false, transcription: false, "outbound-call": false },
        },
      });
      return Response.json({ roomName: env.JAAS_APP_ID + "/" + room, jwt }, { headers: { "cache-control": "no-store" } });
    } catch {
      return new Response("Setup error", { status: 500 });
    }
  },
};

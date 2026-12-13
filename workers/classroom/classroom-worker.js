// Warcha classroom (Cloudflare Worker + Jitsi as a Service)
// Secrets to add in Cloudflare: JAAS_APP_ID, JAAS_KEY_ID, JAAS_PRIVATE_KEY, ROOMS
// ROOMS example (choose your own long codes):
// {"english-a":{"learner":"CHANGE-ME-1","teacher":"CHANGE-ME-2"}}

const PAGE = (appId) => `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Warcha Classroom</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"Segoe UI",Tahoma,system-ui,sans-serif;color:#f6f0ff;background:radial-gradient(circle at 20% 10%,#5b2a86,transparent 50%),#170a29;min-height:100vh}
form{max-width:380px;margin:8vh auto;padding:28px;background:#ffffff14;border:1px solid #ffffff2b;border-radius:22px;display:grid;gap:14px;text-align:center}
input,button{font:inherit;padding:12px 14px;border-radius:12px;border:1px solid #ffffff40;width:100%}
input{background:#ffffff12;color:#fff}input::placeholder{color:#c9b6e6}
button{background:#fff;color:#3b1466;font-weight:700;cursor:pointer}
#msg{color:#ffd27a;min-height:1.4em}#room{height:100vh;height:100dvh;display:none}
</style></head><body>
<form id="f"><h1>القسم الافتراضي</h1><small>Classroom · Salle de classe</small>
<input name="name" placeholder="الاسم · Name · Nom" required maxlength="40">
<input name="room" placeholder="القسم · Class · Classe" required maxlength="40">
<input name="code" type="password" placeholder="الرمز · Code" required maxlength="64">
<button>دخول · Join · Entrer</button><div id="msg"></div></form>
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

import { mkdirSync, copyFileSync, readdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const base = process.env.ARENA_BASE || "/";
if (!/^\/(?:[\w-]+\/)*$/.test(base))
  throw Error("Use / or /folder/ for ARENA_BASE");
for (const route of ["admin", "leaderboard"]) {
  mkdirSync("dist/" + route, { recursive: true });
  copyFileSync("dist/index.html", "dist/" + route + "/index.html");
}
const assets = readdirSync("dist", { recursive: true })
  .filter((path) => path.includes(".") && path !== "sw.js")
  .map((path) => base + path);
writeFileSync(
  "dist/sw.js",
  `
const base=${JSON.stringify(base)}
const prefix="reflex-31:"+base+":"
const cache=prefix+"${randomUUID()}"
const assets=${JSON.stringify(assets)}
self.addEventListener("install",event=>event.waitUntil(caches.open(cache).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:"reload"}))))))
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){
 if(key===cache)continue
 if(key.startsWith(prefix))await caches.delete(key)
 else if(base==="/"&&/^reflex-(?:v3-)?[a-f0-9-]{36}$/.test(key)){
 const old=await caches.open(key)
 if(await old.match("/icons/logo.svg")&&await old.match("/index.html")&&await old.match("/manifest.webmanifest"))await caches.delete(key)
 }
 }
 await self.clients.claim()
})()))
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=="GET"||url.origin!==location.origin)return
 let path=url.pathname
 if(request.mode==="navigate"&&["","admin","admin/","leaderboard","leaderboard/"].some(r=>path===base+r))path=base+"index.html"
 if(!assets.includes(path))return
 event.respondWith(caches.open(cache).then(c=>c.match(path,{ignoreVary:true})).then(r=>r||fetch(request)))
})
`,
);

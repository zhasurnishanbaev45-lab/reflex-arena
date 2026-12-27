import { readdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const urls = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name !== "sw.js")
  .map(
    (d) =>
      d.parentPath.slice(d.parentPath.lastIndexOf("dist") + 4) + "/" + d.name,
  );
writeFileSync(
  "dist/sw.js",
  `
const cache='reflex-${randomUUID()}'
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(c=>c.addAll(${JSON.stringify(urls)})).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('reflex-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
if(event.request.method==='GET'&&new URL(event.request.url).origin===location.origin)event.respondWith(caches.open(cache).then(c=>c.match(event.request.mode==='navigate'?'/index.html':event.request,{ignoreVary:true})).then(r=>r||fetch(event.request)))
})
`,
);

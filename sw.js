// Guarda o app para abrir offline. O modelo da IA é guardado pelo próprio WebLLM.
const CACHE = "minha-ia-v1";
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // Apaga só as versões antigas deste app, nunca o cache dos modelos
  e.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n.startsWith("minha-ia-") && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const doApp = url.origin === location.origin;
  const biblioteca = url.hostname === "cdn.jsdelivr.net";
  if (!doApp && !biblioteca) return;

  const daRede = () => fetch(e.request).then(resposta => {
    if (resposta.ok) {
      const copia = resposta.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia)));
    }
    return resposta;
  });

  // App: tenta a internet primeiro (pega atualizações). Biblioteca: usa o que já tem.
  e.respondWith(
    biblioteca
      ? caches.match(e.request).then(salvo => salvo || daRede())
      : daRede().catch(() => caches.match(e.request))
  );
});

// Recebe arquivos do "Compartilhar" do Android (Web Share Target, ver manifest).
// Guarda o arquivo num cache e abre o app em ?compartilhado, que mostra a prévia da importação.
self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url)
  if (evento.request.method !== 'POST' || !url.pathname.endsWith('/compartilhar')) return
  evento.respondWith(
    (async () => {
      const dados = await evento.request.formData()
      const arquivo = dados.get('arquivo')
      if (arquivo) await (await caches.open('compartilhado')).put('__compartilhado', new Response(arquivo))
      return Response.redirect('./?compartilhado', 303)
    })(),
  )
})

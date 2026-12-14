import { useEffect, useState } from 'preact/hooks'

export function App() {
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    navigator.storage?.persist?.().then(setPersisted, () => setPersisted(false))
  }, [])

  return (
    <main>
      <p class="eyebrow">Academia das Maravilhas</p>
      <h1>Em construção</h1>
      <p class="muted">
        Armazenamento persistente: {persisted === null ? '…' : persisted ? 'sim' : 'não'}
      </p>
    </main>
  )
}

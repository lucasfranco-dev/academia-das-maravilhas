import { useEffect, useState } from 'preact/hooks'
import './abertura.css'

const DURACAO = 3600 // ms; um toque pula

/** Abertura ao abrir o app: a anilha do ícone rebolando, no espírito da Academia das Maravilhas. */
export function Abertura({ fim }: { fim: () => void }) {
  const [saindo, setSaindo] = useState(false)
  const sair = () => setSaindo(true)

  useEffect(() => {
    const t = setTimeout(sair, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : DURACAO)
    return () => clearTimeout(t)
  }, [])

  return (
    <div class={`abertura${saindo ? ' saindo' : ''}`} aria-hidden="true" onClick={sair} onAnimationEnd={(e) => e.animationName === 'abertura-sai' && fim()}>
      <div class="palco">
        <svg class="anilha" viewBox="0 0 512 512">
          <circle cx="256" cy="256" r="138" fill="none" stroke="#EEF0EE" stroke-width="52" />
          <circle cx="256" cy="256" r="30" style={{ fill: 'var(--acento-abertura)' }} />
        </svg>
        <span class="chao" />
      </div>
      <p class="titulo">
        <span>Academia</span>
        <span>das</span>
        <span>Maravilhas</span>
      </p>
      <p class="refrao">alonga… e rebola</p>
    </div>
  )
}

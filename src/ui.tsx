// Peças de interface compartilhadas: ícones e folha inferior.
import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'

const svg = (d: string) => () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export const Icone = {
  // prato e talheres
  dieta: svg('M4 3v7a2 2 0 0 0 2 2v9M8 3v7a2 2 0 0 1-2 2M6 3v6M18 21V3c-2 1-3 4-3 8h3'),
  // halter
  treino: svg('M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12'),
  // linha de tendência
  progresso: svg('M3 20h18M4 16l5-5 4 3 7-8'),
  ajustes: svg('M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4'),
  trocar: svg('M7 8h12l-3-3M17 16H5l3 3'),
}

export function Folha(props: { aberta: boolean; fechar: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current!
    if (props.aberta && !d.open) d.showModal()
    if (!props.aberta && d.open) d.close()
  }, [props.aberta])

  return (
    <dialog
      ref={ref}
      class="folha"
      onClose={props.fechar}
      onClick={(e) => e.target === ref.current && props.fechar()} // toque fora fecha
    >
      <div class="alca" />
      {props.aberta && props.children}
    </dialog>
  )
}

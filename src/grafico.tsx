// Gráfico de linha mínimo em SVG: pontos claros (valores brutos) + linha forte (tendência).
import { dataCurta, diasEntre, kg } from './progresso'

type P = { data: string; y: number }

const L = 340
const A = 150
const M = { t: 10, r: 44, b: 22, l: 4 } // margens: números à direita, datas embaixo

export function Grafico({ pontos = [], linha = [], unidade = 'kg' }: { pontos?: P[]; linha?: P[]; unidade?: string }) {
  const todos = [...pontos, ...linha]
  if (todos.length < 2) return null

  const datas = todos.map((p) => p.data).sort()
  const ini = datas[0]
  const dias = Math.max(1, diasEntre(ini, datas.at(-1)!))
  const ys = todos.map((p) => p.y)
  let min = Math.min(...ys)
  let max = Math.max(...ys)
  const folga = Math.max((max - min) * 0.15, 0.5)
  min -= folga
  max += folga

  const x = (d: string) => M.l + (diasEntre(ini, d) / dias) * (L - M.l - M.r)
  const y = (v: number) => M.t + (1 - (v - min) / (max - min)) * (A - M.t - M.b)
  const caminho = (ps: P[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.data).toFixed(1)},${y(p.y).toFixed(1)}`).join('')
  const marcas = [max - folga, (max + min) / 2, min + folga]

  return (
    <svg class="grafico" viewBox={`0 0 ${L} ${A}`} role="img"
      aria-label={`Gráfico de ${dataCurta(ini)} a ${dataCurta(datas.at(-1)!)}, entre ${kg(min + folga)} e ${kg(max - folga)} ${unidade}`}>
      {marcas.map((v) => (
        <g key={v}>
          <line x1={M.l} x2={L - M.r} y1={y(v)} y2={y(v)} class="grade" />
          <text x={L - M.r + 6} y={y(v) + 4} class="eixo">{kg(v)}</text>
        </g>
      ))}
      <text x={M.l} y={A - 4} class="eixo">{dataCurta(ini)}</text>
      <text x={L - M.r} y={A - 4} class="eixo" text-anchor="end">{dataCurta(datas.at(-1)!)}</text>
      {pontos.map((p) => (
        <circle key={p.data} cx={x(p.data)} cy={y(p.y)} r="2.5" class="ponto" />
      ))}
      {linha.length > 1 && <path d={caminho(linha)} class="linha" />}
      {linha.map((p) => (
        <circle key={'l' + p.data} cx={x(p.data)} cy={y(p.y)} r="3.5" class="ponto-linha" />
      ))}
    </svg>
  )
}

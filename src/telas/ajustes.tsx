import { useEffect, useRef, useState } from 'preact/hooks'
import { aplicarArquivo, gerarBackup, usarAnterior } from '../estado'
import { DIAS, lerArquivo, type Estado, type Resultado } from '../formatos'
import { dataCurta, diasEntre } from '../progresso'
import { ErroSync, EVENTO_SYNC, lerConfig, listarPerfis, salvarConfig, type ConfigSync } from '../sync'
import { CHAVE_RASCUNHO, hojeISO, NOME_DIA, type Rascunho } from '../treino'
import { Folha } from '../ui'
import './ajustes.css'

export const CHAVE_BACKUP = 'academia:ultimoBackup'
const LEMBRAR_BACKUP_DIAS = 14

/** Há dados registrados e nenhum backup recente? (o iPhone pode limpar web apps parados) */
export function backupAtrasado(e: Estado) {
  if (!e.sessoes.length && !e.pesagens.length) return false
  const ultimo = localStorage.getItem(CHAVE_BACKUP)
  return !ultimo || diasEntre(ultimo, hojeISO()) >= LEMBRAR_BACKUP_DIAS
}

type Props = {
  estado: Estado
  atualizar: (f: (e: Estado) => Estado) => void
  pendente: string | null // arquivo recebido pelo "Compartilhar" (Android)
  limparPendente: () => void
  verificarPlanos: (manual?: boolean) => Promise<string>
}

export function Ajustes({ estado, atualizar, pendente, limparPendente, verificarPlanos }: Props) {
  const entrada = useRef<HTMLInputElement>(null)
  const [previa, setPrevia] = useState<Resultado | null>(null)
  const [aviso, setAviso] = useState('')
  const [ultimoBackup, setUltimoBackup] = useState(() => localStorage.getItem(CHAVE_BACKUP))
  const [persistente, setPersistente] = useState<boolean | null>(null)

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersistente)
  }, [])

  useEffect(() => {
    if (!pendente) return
    setPrevia(lerArquivo(pendente))
    limparPendente()
  }, [pendente])

  const escolherArquivo = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const arquivo = input.files?.[0]
    input.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    if (arquivo.size > 5_000_000) return setPrevia({ ok: false, erros: ['O arquivo é grande demais (mais de 5 MB).'] })
    setPrevia(lerArquivo(await arquivo.text()))
  }

  const confirmar = () => {
    if (!previa?.ok) return
    const a = previa.arquivo
    const rascunho = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') as Rascunho | null
    atualizar((e) => aplicarArquivo(e, a, rascunho))
    if (a.tipo !== 'dieta') localStorage.removeItem(CHAVE_RASCUNHO)
    setAviso({ dieta: 'Dieta atualizada.', treino: 'Treino atualizado.', backup: 'Backup restaurado.' }[a.tipo])
    setPrevia(null)
  }

  const exportar = async () => {
    const nome = `academia-backup-${hojeISO()}.json`
    const arquivo = new File([JSON.stringify(gerarBackup(estado), null, 1)], nome, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], title: nome })
      else baixar(arquivo)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // a pessoa cancelou
      baixar(arquivo)
    }
    localStorage.setItem(CHAVE_BACKUP, hojeISO())
    setUltimoBackup(hojeISO())
    setAviso('Backup exportado.')
  }

  const voltar = (tipo: 'dieta' | 'treino', i: number, nome: string) => {
    if (!confirm(`Voltar a usar "${nome}"? O plano atual vai para os anteriores.`)) return
    const rascunho = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') as Rascunho | null
    atualizar((e) => usarAnterior(e, tipo, i, rascunho)) // treino em andamento é salvo antes de trocar
    if (tipo === 'treino') localStorage.removeItem(CHAVE_RASCUNHO)
    setAviso(`Voltou a usar "${nome}".`)
  }

  const anteriores = [
    ...estado.anteriores.dietas.map((d, i) => ({ tipo: 'dieta' as const, i, nome: d.nome, data: d.criadaEm })),
    ...estado.anteriores.treinos.map((t, i) => ({ tipo: 'treino' as const, i, nome: t.nome, data: t.criadoEm })),
  ]

  return (
    <main class="tela ajustes">
      <header class="topo">
        <h1>Ajustes</h1>
      </header>

      <p class="aviso" role="status">{aviso}</p>

      <section>
        <h2>Planos atuais</h2>
        <dl class="planos">
          <div>
            <dt>Dieta</dt>
            <dd>{estado.dieta ? estado.dieta.nome : <span class="mudo">Nenhuma</span>}</dd>
          </div>
          <div>
            <dt>Treino</dt>
            <dd>{estado.treino ? estado.treino.nome : <span class="mudo">Nenhum</span>}</dd>
          </div>
        </dl>
        <input ref={entrada} type="file" class="oculto" tabIndex={-1} aria-label="Arquivo para importar" onChange={escolherArquivo} />
        <button class="botao primario" onClick={() => entrada.current?.click()}>Importar arquivo</button>
        <p class="nota mudo">Dieta, treino ou backup, no arquivo .json gerado pelo agente. Antes de trocar, o app mostra o que tem no arquivo.</p>
      </section>

      <Recebimento verificarPlanos={verificarPlanos} />

      <section>
        <h2>Backup</h2>
        <p>
          {ultimoBackup ? <>Último backup em {dataCurta(ultimoBackup)}.</> : 'Nenhum backup feito ainda.'}
          {backupAtrasado(estado) && <span class="lembrete"> Vale fazer um agora.</span>}
        </p>
        <p class="nota mudo">
          O backup guarda planos, treinos e pesagens num arquivo. Salve em Arquivos, Drive ou numa conversa. Para recuperar, é só importar esse arquivo.
        </p>
        <button class="botao" onClick={exportar}>Exportar backup</button>
      </section>

      {anteriores.length > 0 && (
        <section>
          <h2>Planos anteriores</h2>
          <ul class="anteriores">
            {anteriores.map((p) => (
              <li key={p.tipo + p.i}>
                <div>
                  <span>{p.nome}</span>
                  <span class="mudo">{p.tipo === 'dieta' ? 'Dieta' : 'Treino'} de {dataCurta(p.data)}</span>
                </div>
                <button onClick={() => voltar(p.tipo, p.i, p.nome)}>Usar de novo</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Dados neste celular</h2>
        <p class="mudo">
          {estado.sessoes.length} treinos e {estado.pesagens.length} pesagens registrados.
          {persistente === true && ' O armazenamento está protegido contra limpeza automática.'}
          {persistente === false && ' O sistema pode limpar estes dados se o app ficar muito tempo sem uso: mantenha o backup em dia.'}
        </p>
      </section>

      <Folha aberta={!!previa} fechar={() => setPrevia(null)}>
        {previa && <Previa previa={previa} estado={estado} confirmar={confirmar} cancelar={() => setPrevia(null)} />}
      </Folha>
    </main>
  )
}

function Previa({ previa, estado, confirmar, cancelar }: { previa: Resultado; estado: Estado; confirmar: () => void; cancelar: () => void }) {
  const [copiado, setCopiado] = useState(false)

  if (!previa.ok)
    return (
      <div class="previa">
        <h2>O arquivo tem problemas</h2>
        <p class="mudo">Nada foi alterado. Envie estes erros ao agente para ele corrigir o arquivo.</p>
        <ul class="erros">
          {previa.erros.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}
          {previa.erros.length > 8 && <li class="mudo">e mais {previa.erros.length - 8} erros</li>}
        </ul>
        <button class="botao" onClick={() => navigator.clipboard?.writeText(previa.erros.join('\n')).then(() => setCopiado(true))}>
          {copiado ? 'Erros copiados' : 'Copiar erros'}
        </button>
        <button class="botao secundario" onClick={cancelar}>Fechar</button>
      </div>
    )

  const a = previa.arquivo
  if (a.tipo === 'dieta') {
    const d = a.dados
    return (
      <div class="previa">
        <h2>Nova dieta</h2>
        <p class="nome">{d.nome}</p>
        <p class="mudo">
          {d.refeicoes.length} refeições, {Object.keys(d.trocas ?? {}).length} trocas, {d.orientacoes?.length ?? 0} orientações
        </p>
        <ul class="resumo">
          {d.refeicoes.map((r, i) => (
            <li key={i}><span class="num">{r.inicio}</span> {r.nome}</li>
          ))}
        </ul>
        {estado.dieta && <p class="nota mudo">Substitui "{estado.dieta.nome}", que fica em Planos anteriores.</p>}
        <button class="botao primario" onClick={confirmar}>Usar esta dieta</button>
        <button class="botao secundario" onClick={cancelar}>Cancelar</button>
      </div>
    )
  }

  if (a.tipo === 'treino') {
    const t = a.dados
    return (
      <div class="previa">
        <h2>Novo treino</h2>
        <p class="nome">{t.nome}</p>
        <ul class="resumo">
          {DIAS.map((dia) => {
            const p = t.dias[dia]
            return (
              <li key={dia}>
                <span class="dia">{NOME_DIA[dia]}</span>{' '}
                {p && 'exercicios' in p ? <>{p.titulo} <span class="mudo">({p.exercicios.length} exercícios)</span></> : <span class="mudo">Descanso</span>}
              </li>
            )
          })}
        </ul>
        {estado.treino && <p class="nota mudo">Substitui "{estado.treino.nome}", que fica em Planos anteriores. O histórico de cargas continua.</p>}
        <button class="botao primario" onClick={confirmar}>Usar este treino</button>
        <button class="botao secundario" onClick={cancelar}>Cancelar</button>
      </div>
    )
  }

  const e = a.dados.estado
  return (
    <div class="previa">
      <h2>Restaurar backup</h2>
      <p class="mudo">Feito em {dataCurta(a.dados.exportadoEm.slice(0, 10))}</p>
      <ul class="resumo">
        <li>Dieta: {e.dieta?.nome ?? 'nenhuma'}</li>
        <li>Treino: {e.treino?.nome ?? 'nenhum'}</li>
        <li>{e.sessoes.length} treinos e {e.pesagens.length} pesagens</li>
      </ul>
      <p class="nota alerta">Isto substitui todos os dados deste celular, incluindo o histórico atual.</p>
      <button class="botao primario" onClick={confirmar}>Restaurar backup</button>
      <button class="botao secundario" onClick={cancelar}>Cancelar</button>
    </div>
  )
}

function baixar(arquivo: File) {
  const url = URL.createObjectURL(arquivo)
  const a = Object.assign(document.createElement('a'), { href: url, download: arquivo.name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const quando = (iso: string) =>
  `${dataCurta(hojeISO(new Date(iso)))}, ${new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`

const nomePerfil = (p: string) => p.charAt(0).toUpperCase() + p.slice(1)

/** Receber dieta e treino automaticamente do repositório privado. */
function Recebimento({ verificarPlanos }: { verificarPlanos: (manual?: boolean) => Promise<string> }) {
  const [config, setConfig] = useState<ConfigSync | null>(lerConfig)
  const [token, setToken] = useState('')
  const [perfis, setPerfis] = useState<string[] | null>(null)
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    const atualizar = () => setConfig(lerConfig())
    addEventListener(EVENTO_SYNC, atualizar)
    return () => removeEventListener(EVENTO_SYNC, atualizar)
  }, [])

  const conectar = async () => {
    setOcupado(true)
    setMsg('')
    try {
      const p = await listarPerfis(token.trim())
      if (!p.length) setMsg('O repositório ainda não tem nenhuma pasta de pessoa.')
      setPerfis(p)
    } catch (e) {
      setMsg(e instanceof ErroSync ? e.message : 'Sem conexão com o GitHub agora.')
    }
    setOcupado(false)
  }

  const escolher = async (perfil: string) => {
    salvarConfig({ token: token.trim(), perfil, shas: {} })
    setConfig(lerConfig())
    setPerfis(null)
    setToken('')
    await verificar()
  }

  const verificar = async () => {
    setOcupado(true)
    setMsg(await verificarPlanos(true))
    setConfig(lerConfig())
    setOcupado(false)
  }

  const desconectar = () => {
    if (!confirm('Desconectar da nuvem? Os planos e o progresso continuam neste celular, mas param de sincronizar.')) return
    salvarConfig(null)
    setConfig(null)
    setMsg('')
  }

  return (
    <section>
      <h2>Planos e progresso na nuvem</h2>
      {config ? (
        <>
          <p>
            Conectado como <b>{nomePerfil(config.perfil)}</b>. A dieta e o treino novos chegam sozinhos, e o progresso (cargas, pesagens e histórico) é salvo na nuvem.
          </p>
          {config.backup?.erro ? (
            <p class="nota alerta">O progresso não foi salvo: {config.backup.erro}</p>
          ) : (
            config.backup?.em && <p class="nota mudo">Progresso salvo na nuvem: {quando(config.backup.em)}.</p>
          )}
          {config.verificadoEm && (
            <p class="nota mudo">
              Planos conferidos: {quando(config.verificadoEm)}.
            </p>
          )}
          {msg && <p class="nota" role="status">{msg}</p>}
          <button class="botao" disabled={ocupado} onClick={verificar}>{ocupado ? 'Verificando…' : 'Verificar agora'}</button>
          <button class="botao secundario" onClick={desconectar}>Desconectar</button>
        </>
      ) : perfis ? (
        <>
          <p>De quem é este celular?</p>
          <div class="perfis">
            {perfis.map((p) => (
              <button key={p} class="botao" onClick={() => escolher(p)}>{nomePerfil(p)}</button>
            ))}
          </div>
          {msg && <p class="nota alerta" role="status">{msg}</p>}
        </>
      ) : (
        <>
          <p class="nota mudo">
            Com a chave de acesso do repositório de planos, a dieta e o treino novos chegam sozinhos e o progresso fica salvo na nuvem. Num celular novo, o progresso volta sozinho. A chave fica guardada só neste celular.
          </p>
          <input
            class="campo"
            type="password"
            autocomplete="off"
            spellcheck={false}
            aria-label="Chave de acesso do GitHub"
            placeholder="Chave de acesso (github_pat_…)"
            value={token}
            onInput={(e) => setToken(e.currentTarget.value)}
          />
          {msg && <p class="nota alerta" role="status">{msg}</p>}
          <button class="botao primario" disabled={!token.trim() || ocupado} onClick={conectar}>{ocupado ? 'Conectando…' : 'Conectar'}</button>
        </>
      )}
    </section>
  )
}

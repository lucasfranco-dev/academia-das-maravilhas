import { render } from 'preact'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-semi-condensed/500.css'
import './index.css'
import { App } from './app.tsx'
import { EVENTO_SYNC, lerConfig } from './sync'

// cor do perfil (a Anny usa rosa): marcada antes do primeiro desenho, e de novo ao conectar/desconectar
const marcarPerfil = () => {
  const perfil = lerConfig()?.perfil
  if (perfil) document.documentElement.dataset.perfil = perfil
  else delete document.documentElement.dataset.perfil
}
marcarPerfil()
addEventListener(EVENTO_SYNC, marcarPerfil)

render(<App />, document.getElementById('app')!)

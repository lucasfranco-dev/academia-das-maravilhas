import { render } from 'preact'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-semi-condensed/500.css'
import './index.css'
import { App } from './app.tsx'

render(<App />, document.getElementById('app')!)

import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { startAppUpdates } from './lib/appUpdate'
import { watchConnection } from './lib/connection'
import { trackTyping } from './lib/safeReload'
import './index.css'

trackTyping()
watchConnection()
startAppUpdates()

createRoot(document.getElementById("root")!).render(<App />);

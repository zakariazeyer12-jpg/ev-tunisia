import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import EVApp from './EVApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <EVApp />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
// Only the two icon families the site uses. all.min.css additionally pulls the
// regular and v4-compatibility webfonts (~24 kB) that nothing here references.
import '@fortawesome/fontawesome-free/css/fontawesome.min.css'
import '@fortawesome/fontawesome-free/css/solid.min.css'
import '@fortawesome/fontawesome-free/css/brands.min.css'
import './index.css'
import App from './App.jsx'
import { CmsProvider } from './data/CmsContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CmsProvider>
      <App />
    </CmsProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Installation still works in browsers that do not allow service workers.
    });
  });
}

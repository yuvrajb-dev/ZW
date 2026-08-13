
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { acquireVideo, releaseVideo } from './utils/videoCache'
import { pickHomeVideo } from './utils/homeVideos'
import App from './App.jsx'

if (window.location.pathname === '/') {
  const homeVideo = pickHomeVideo()
  acquireVideo(homeVideo).then(() => releaseVideo(homeVideo)).catch(() => {})
}

createRoot(document.getElementById('root')).render(
  <HelmetProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </HelmetProvider>
)

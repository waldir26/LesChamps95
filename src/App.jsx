import { Routes, Route, Navigate } from 'react-router-dom'
import { ScrollToTop } from './components/common/ScrollToTop'
import { PublicLayout } from './layouts/PublicLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { Home } from './pages/public/Home'
import { Events } from './pages/public/Events'
import { Merch } from './pages/public/Merch'
import { Music } from './pages/public/Music'
import { Crew } from './pages/public/Crew'
import { Login } from './pages/admin/Login'
import { Dashboard } from './pages/admin/Dashboard'
import { AdminCrew } from './pages/admin/AdminCrew'
import { AdminEvents } from './pages/admin/AdminEvents'
import { AdminMerch } from './pages/admin/AdminMerch'
import { AdminMusic } from './pages/admin/AdminMusic'
import { AdminPosts } from './pages/admin/AdminPosts'
import { AdminSettings } from './pages/admin/AdminSettings'

export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Rutas públicas */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/eventos" element={<Events />} />
          <Route path="/merch" element={<Merch />} />
          <Route path="/musica" element={<Music />} />
          <Route path="/crew" element={<Crew />} />
        </Route>

        {/* Login de Admin (fuera del layout privado) */}
        <Route path="/lc95-panel/login" element={<Login />} />

        {/* Rutas privadas del Panel Admin */}
        <Route path="/lc95-panel" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="crew" element={<AdminCrew />} />
          <Route path="eventos" element={<AdminEvents />} />
          <Route path="merch" element={<AdminMerch />} />
          <Route path="musica" element={<AdminMusic />} />
          <Route path="publicaciones" element={<AdminPosts />} />
          <Route path="configuracion" element={<AdminSettings />} />
        </Route>

        {/* Cualquier otra ruta (incluyendo /admin) redirige a Inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
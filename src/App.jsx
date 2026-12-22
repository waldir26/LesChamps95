import { Routes, Route, Navigate } from 'react-router-dom'
import { ScrollToTop } from './components/common/ScrollToTop'
import { PublicLayout } from './layouts/PublicLayout'
import { AdminLayout } from './layouts/AdminLayout'

function Placeholder({ title, subtitle }) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <h1 className="text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
        {title}
      </h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        {subtitle}
      </p>
    </section>
  )
}

export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Rutas públicas */}
        <Route element={<PublicLayout />}>
          <Route
            path="/"
            element={
              <Placeholder
                title="LesChamps95"
                subtitle="Inicio en construcción — próximo lanzamiento, countdown y destacados."
              />
            }
          />
          <Route
            path="/crew"
            element={
              <Placeholder
                title="La Crew"
                subtitle="Integrantes, bios y redes sociales."
              />
            }
          />
          <Route
            path="/musica"
            element={
              <Placeholder
                title="Música & Lanzamientos"
                subtitle="Próximos estrenos, countdown y playlist oficial."
              />
            }
          />
          <Route
            path="/eventos"
            element={
              <Placeholder
                title="Eventos & Trayectoria"
                subtitle="Calendario, eventos propios/invitados y eventos destacados."
              />
            }
          />
          <Route
            path="/merch"
            element={
              <Placeholder
                title="Merch"
                subtitle="Catálogo con galería de fotos y compra por WhatsApp."
              />
            }
          />
        </Route>

        {/* Login de Admin (fuera del layout privado) */}
        <Route
          path="/admin/login"
          element={
            <div className="flex min-h-screen items-center justify-center p-4">
              <Placeholder
                title="Admin Login"
                subtitle="Próximo paso: formulario de acceso con Supabase Auth."
              />
            </div>
          }
        />

        {/* Rutas privadas del Panel Admin */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route
            index
            element={
              <Placeholder
                title="Resumen Admin"
                subtitle="Vista general del contenido de LesChamps95."
              />
            }
          />
          <Route
            path="crew"
            element={<Placeholder title="Gestionar Crew" subtitle="CRUD de integrantes." />}
          />
          <Route
            path="eventos"
            element={<Placeholder title="Gestionar Eventos" subtitle="CRUD de eventos y destacados." />}
          />
          <Route
            path="musica"
            element={<Placeholder title="Gestionar Música" subtitle="CRUD de lanzamientos." />}
          />
          <Route
            path="merch"
            element={<Placeholder title="Gestionar Merch" subtitle="CRUD de productos." />}
          />
          <Route
            path="configuracion"
            element={<Placeholder title="Ajustes" subtitle="Datos generales de la crew." />}
          />
        </Route>

        {/* Cualquier otra ruta redirige a Inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
import { NavLink, Outlet, Navigate, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Calendar,
  Disc3,
  ShoppingBag,
  MessageSquare,
  Settings,
  LogOut,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { ThemeToggle } from '../components/common/ThemeToggle'

const ADMIN_LINKS = [
  { to: '/lc95-panel', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/lc95-panel/crew', label: 'Crew', icon: Users },
  { to: '/lc95-panel/eventos', label: 'Eventos', icon: Calendar },
  { to: '/lc95-panel/musica', label: 'Música', icon: Disc3 },
  { to: '/lc95-panel/merch', label: 'Merch', icon: ShoppingBag },
  { to: '/lc95-panel/publicaciones', label: 'Publicaciones', icon: MessageSquare },
  { to: '/lc95-panel/configuracion', label: 'Ajustes', icon: Settings },
]

export function AdminLayout() {
  const { isAuthenticated, loading, signOut, user } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
        <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          Verificando sesión...
        </p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/lc95-panel/login" replace />
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50 md:flex">
      {/* Barra lateral en PC */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-neutral-200 px-5 dark:border-neutral-800">
          <img
            src="/logo-leschamps95.jpg"
            alt="LesChamps95"
            className="h-8 w-8 rounded-lg object-cover"
          />
          <div>
            <p className="text-sm font-black leading-none">LesChamps95</p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Panel Admin</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {ADMIN_LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2 border-t border-neutral-200 p-3 dark:border-neutral-800">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver web pública
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white/90 px-4 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/90 md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <img
              src="/logo-leschamps95.jpg"
              alt="LesChamps95"
              className="h-7 w-7 rounded object-cover"
            />
            <span className="text-sm font-black">Admin</span>
          </div>

          <p className="hidden truncate text-xs text-neutral-500 dark:text-neutral-400 md:block">
            {user?.email}
          </p>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={signOut}
              className="rounded-full border border-neutral-200 p-2 text-red-600 dark:border-neutral-700 dark:text-red-400 md:hidden"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Menú horizontal deslizable en móvil */}
        <nav className="no-scrollbar flex gap-2 overflow-x-auto border-b border-neutral-200 bg-white px-4 py-2 dark:border-neutral-800 dark:bg-neutral-900 md:hidden">
          {ADMIN_LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
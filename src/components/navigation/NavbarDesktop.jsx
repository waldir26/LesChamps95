import { NavLink, Link } from 'react-router-dom'
import { ThemeToggle } from '../common/ThemeToggle'

const NAV_LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/crew', label: 'Crew' },
  { to: '/musica', label: 'Música' },
  { to: '/eventos', label: 'Eventos' },
  { to: '/merch', label: 'Merch' },
]

export function NavbarDesktop() {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo + Nombre */}
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/logo-leschamps95.jpg"
            alt="LesChamps95"
            className="h-9 w-9 rounded-lg border border-neutral-200 object-cover dark:border-neutral-800"
          />
          <span className="text-base font-black tracking-tight text-neutral-950 dark:text-white">
            LesChamps95
          </span>
        </Link>

        {/* Navegación solo visible en PC/Tablet grande */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Acción derecha: Tema Claro/Oscuro */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
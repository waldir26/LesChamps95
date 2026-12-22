import { NavLink, Link } from 'react-router-dom'
import { ThemeToggle } from '../common/ThemeToggle'

const NAV_LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/eventos', label: 'Eventos' },
  { to: '/merch', label: 'Merch' },
  { to: '/musica', label: 'Música' },
  { to: '/crew', label: '95' },
]

export function NavbarDesktop() {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/85">
      <div className="mx-auto grid h-20 max-w-6xl grid-cols-3 items-center px-4 sm:px-6 md:flex md:h-16 md:justify-between">
        {/* Espaciador izquierdo solo en móvil para centrar el logo */}
        <div className="md:hidden" aria-hidden="true" />

        {/* Logo + Nombre (texto solo en PC) */}
        <Link
          to="/"
          className="flex items-center justify-center gap-2.5 md:justify-start"
        >
          {/* Logo oscuro (modo claro) */}
          <img
            src="/logo-oscuro.png"
            alt="LesChamps95"
            className="h-14 w-14 rounded-xl border border-neutral-200 object-cover dark:hidden md:h-9 md:w-9 md:rounded-lg"
          />
          {/* Logo blanco (modo oscuro) */}
          <img
            src="/logo-blanco.png"
            alt="LesChamps95"
            className="hidden h-14 w-14 rounded-xl border border-neutral-800 object-cover dark:block md:h-9 md:w-9 md:rounded-lg"
          />
          <span className="hidden text-base font-black tracking-tight text-neutral-950 dark:text-white md:inline">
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
        <div className="flex items-center justify-end gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
import { NavLink } from 'react-router-dom'
import { Home, Calendar, ShoppingBag, Disc3, Users } from 'lucide-react'

const MOBILE_TABS = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/eventos', label: 'Eventos', icon: Calendar },
  { to: '/merch', label: 'Merch', icon: ShoppingBag },
  { to: '/musica', label: 'Música', icon: Disc3 },
  { to: '/crew', label: 'Crew', icon: Users },
]

export function BottomNavMobile() {
  return (
    <nav
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-neutral-200/90 bg-white/95 backdrop-blur-md dark:border-neutral-800/90 dark:bg-neutral-950/95 md:hidden"
      aria-label="Navegación móvil"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid h-16 grid-cols-5 items-center">
        {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-neutral-950 dark:text-white'
                  : 'text-neutral-400 hover:text-neutral-700 dark:text-neutral-500 dark:hover:text-neutral-300'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    isActive
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : ''
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={isActive ? 2.4 : 2} />
                </span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
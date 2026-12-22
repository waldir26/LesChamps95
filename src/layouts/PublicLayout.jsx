import { Outlet, Link } from 'react-router-dom'
import { NavbarDesktop } from '../components/navigation/NavbarDesktop'
import { BottomNavMobile } from '../components/navigation/BottomNavMobile'

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      <NavbarDesktop />

      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden border-t border-neutral-200 dark:border-neutral-800 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-sm text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo-leschamps95.jpg"
              alt="LesChamps95"
              className="h-6 w-6 rounded object-cover"
            />
            <span>LesChamps95 · Crew de Rap</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/eventos" className="hover:text-neutral-950 dark:hover:text-white">
              Eventos &amp; Trayectoria
            </Link>
            <Link to="/merch" className="hover:text-neutral-950 dark:hover:text-white">
              Merch
            </Link>
            <Link to="/admin" className="hover:text-neutral-950 dark:hover:text-white">
              Admin
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavMobile />
    </div>
  )
}
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, Calendar, Disc3, ShoppingBag, ArrowRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const MODULES = [
  { key: 'artists', table: 'artists', label: 'Crew', to: '/admin/crew', icon: Users },
  { key: 'events', table: 'events', label: 'Eventos', to: '/admin/eventos', icon: Calendar },
  { key: 'releases', table: 'releases', label: 'Música', to: '/admin/musica', icon: Disc3 },
  { key: 'merch', table: 'merch', label: 'Merch', to: '/admin/merch', icon: ShoppingBag },
]

export function Dashboard() {
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function fetchCounts() {
      const results = await Promise.all(
        MODULES.map(async (mod) => {
          const { count, error } = await supabase
            .from(mod.table)
            .select('*', { count: 'exact', head: true })
          return [mod.key, error ? 0 : (count ?? 0)]
        })
      )

      if (active) {
        setCounts(Object.fromEntries(results))
        setLoading(false)
      }
    }

    fetchCounts()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
          Resumen
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Estado actual del contenido de LesChamps95.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {MODULES.map(({ key, label, to, icon: Icon }) => (
          <Link
            key={key}
            to={to}
            className="group rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-xl bg-neutral-100 p-2 text-neutral-950 dark:bg-neutral-800 dark:text-white">
                <Icon className="h-4 w-4" />
              </span>
              <ArrowRight className="h-4 w-4 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-neutral-950 dark:group-hover:text-white" />
            </div>

            <p className="mt-4 text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
              {loading ? '—' : (counts[key] ?? 0)}
            </p>
            <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              {label}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Disc3, ShoppingBag, Users, Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'

function useCountdown(targetDate) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!targetDate) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  return useMemo(() => {
    if (!targetDate) return null
    const end = new Date(`${targetDate}T00:00:00`).getTime()
    const diff = end - now
    if (Number.isNaN(end) || diff <= 0) return null

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
    const minutes = Math.floor((diff / (1000 * 60)) % 60)
    const seconds = Math.floor((diff / 1000) % 60)

    return { days, hours, minutes, seconds }
  }, [targetDate, now])
}

export function Home() {
  const [upcomingRelease, setUpcomingRelease] = useState(null)
  const [featuredEvents, setFeaturedEvents] = useState([])
  const [merchItems, setMerchItems] = useState([])
  const [crew, setCrew] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase
        .from('releases')
        .select('*')
        .order('is_upcoming', { ascending: false })
        .order('release_date', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('events')
        .select('*')
        .eq('is_featured', true)
        .order('date', { ascending: false })
        .limit(6),
      supabase
        .from('merch')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(4),
      supabase
        .from('artists')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(6),
      supabase.from('site_settings').select('*').limit(1).maybeSingle(),
    ]).then(([relRes, evRes, merchRes, crewRes, setRes]) => {
      if (!active) return
      setUpcomingRelease(relRes.data || null)
      setFeaturedEvents(evRes.data || [])
      setMerchItems(merchRes.data || [])
      setCrew(crewRes.data || [])
      setSettings(setRes.data || null)
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  const countdown = useCountdown(
    upcomingRelease?.is_upcoming ? upcomingRelease.release_date : null
  )

  return (
    <div className="space-y-10 pb-6">
      {/* Hero / Próximo Lanzamiento */}
      <section className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 text-white dark:border-neutral-800">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-12 md:items-center">
          <div className="space-y-4 md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              {upcomingRelease?.is_upcoming ? 'Próximo estreno' : 'LesChamps95'}
            </div>

            <h1 className="font-display text-3xl font-black tracking-tight sm:text-5xl">
              {upcomingRelease?.title || settings?.crew_name || 'LesChamps95'}
            </h1>

            <p className="max-w-xl text-sm text-neutral-300 sm:text-base">
              {upcomingRelease?.description ||
                settings?.tagline ||
                'Colectivo underground: sonido crudo, eventos en vivo, lanzamientos y merch oficial.'}
            </p>

            {countdown && (
              <div className="grid max-w-sm grid-cols-4 gap-2 pt-1">
                {[
                  ['Días', countdown.days],
                  ['Hrs', countdown.hours],
                  ['Min', countdown.minutes],
                  ['Seg', countdown.seconds],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-center"
                  >
                    <p className="font-mono-num text-xl font-bold sm:text-2xl">
                      {String(value).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/musica"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-neutral-950 transition hover:bg-neutral-200"
              >
                <Disc3 className="h-4 w-4" />
                Escuchar lanzamientos
              </Link>
              <Link
                to="/eventos"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Ver eventos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            {upcomingRelease?.cover_url ? (
              <img
                src={upcomingRelease.cover_url}
                alt={upcomingRelease.title}
                className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-white/10 bg-neutral-900 p-6 text-center">
                <img
                  src="/logo-leschamps95.jpg"
                  alt="LesChamps95"
                  className="mb-3 h-24 w-24 rounded-2xl object-cover"
                />
                <span className="font-display text-sm font-bold text-neutral-300">
                  {loading ? 'Cargando...' : 'Edición Oficial'}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Eventos Destacados */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            <h2 className="font-display text-xl font-black sm:text-2xl">Eventos destacados</h2>
          </div>
          <Link
            to="/eventos"
            className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Cargando eventos...</p>
        ) : featuredEvents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-800">
            No hay eventos destacados por ahora.
          </p>
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
            {featuredEvents.map((ev) => (
              <Link
                key={ev.id}
                to="/eventos"
                className="w-72 shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white md:w-auto"
              >
                {ev.flyer_url ? (
                  <img
                    src={ev.flyer_url}
                    alt={ev.title}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                    <Calendar className="h-8 w-8" />
                  </div>
                )}
                <div className="p-4">
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase dark:bg-neutral-800">
                    {ev.type === 'invitado' ? 'Invitado' : 'Propio'}
                  </span>
                  <h3 className="mt-2 truncate text-base font-bold">{ev.title}</h3>
                  <p className="font-mono-num mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {ev.date || 'Fecha por confirmar'} {ev.location ? `· ${ev.location}` : ''}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Merch */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="font-display text-xl font-black sm:text-2xl">Merch</h2>
          </div>
          <Link
            to="/merch"
            className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
          >
            Catálogo completo
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {merchItems.map((item) => (
            <Link
              key={item.id}
              to="/merch"
              className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
            >
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="aspect-square w-full object-cover transition group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                  <ShoppingBag className="h-7 w-7" />
                </div>
              )}
              <div className="p-3">
                <h3 className="truncate text-sm font-bold">{item.name}</h3>
                <p className="font-mono-num mt-0.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {item.price !== null && item.price !== undefined
                    ? `$${Number(item.price).toFixed(2)}`
                    : 'Consultar'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* La Crew */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            <h2 className="font-display text-xl font-black sm:text-2xl">La Crew</h2>
          </div>
          <Link
            to="/crew"
            className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
          >
            Ver integrantes
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6">
          {crew.map((member) => (
            <Link
              key={member.id}
              to="/crew"
              className="flex w-32 shrink-0 flex-col items-center rounded-2xl border border-neutral-200 bg-white p-3 text-center transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white sm:w-auto"
            >
              {member.photo_url ? (
                <img
                  src={member.photo_url}
                  alt={member.name}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                  <Users className="h-6 w-6" />
                </div>
              )}
              <p className="mt-2 w-full truncate text-xs font-bold">{member.name}</p>
              {member.role && (
                <p className="w-full truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                  {member.role}
                </p>
              )}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
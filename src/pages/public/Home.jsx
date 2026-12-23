import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Disc3, ShoppingBag, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const DEFAULT_HERO_IMAGE = '/logo-leschamps95.jpg'

function getTodayStr() {
  const today = new Date()
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

export function Home() {
  const [featuredEvents, setFeaturedEvents] = useState([])
  const [merchItems, setMerchItems] = useState([])
  const [crew, setCrew] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const todayStr = getTodayStr()

    Promise.all([
      supabase
        .from('events')
        .select('*')
        .eq('is_featured', true)
        .gte('date', todayStr)
        .order('date', { ascending: true })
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
    ]).then(([evRes, merchRes, crewRes, setRes]) => {
      if (!active) return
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

  const crewName = settings?.crew_name || 'Les Champs 95'
  const heroImage =
    settings?.hero_image_url ||
    settings?.hero_url ||
    settings?.banner_url ||
    DEFAULT_HERO_IMAGE
  const tagline =
    settings?.tagline ||
    'Colectivo de hip-hop / rap de El Salvador: sonido crudo, eventos en vivo, lanzamientos y merch oficial.'

  return (
    <div className="space-y-10 pb-6">
      {/* Hero del Colectivo */}
      <section className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 text-white dark:border-neutral-800">
        <img
          src={heroImage}
          alt={`${crewName} — colectivo de hip-hop / rap de El Salvador`}
          className="h-[420px] w-full object-cover object-center sm:h-[500px]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-neutral-950/20"
        />

        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <div className="max-w-2xl space-y-4">
            <h1 className="sr-only">{crewName}</h1>

            <p className="max-w-xl text-sm leading-relaxed text-neutral-100 sm:text-base">
              {tagline}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/musica"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-neutral-950 transition hover:bg-neutral-200"
              >
                <Disc3 className="h-4 w-4" />
                Escuchar lanzamientos
              </Link>
              <Link
                to="/eventos"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-neutral-950/60 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                Ver eventos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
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
            No hay próximos eventos destacados por ahora.
          </p>
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
            {featuredEvents.map((ev) => {
              const eventType = ev.type || ev.event_type || 'propio'
              const eventDate = ev.date || ev.event_date || ''
              return (
                <Link
                  key={ev.id}
                  to="/eventos"
                  className="group flex w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white md:w-auto"
                >
                  {ev.flyer_url ? (
                    <div className="bg-neutral-950">
                      <img
                        src={ev.flyer_url}
                        alt={ev.title}
                        className="block h-auto w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                      <Calendar className="h-8 w-8" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <span className="w-fit rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase dark:bg-neutral-800">
                      {eventType === 'invitado' ? 'Invitado' : 'Propio'}
                    </span>
                    <h3 className="mt-2 truncate text-base font-bold">{ev.title}</h3>
                    <p className="font-mono-num mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {eventDate ? String(eventDate).slice(0, 10) : 'Fecha por confirmar'}{' '}
                      {ev.location ? `· ${ev.location}` : ''}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-bold text-neutral-950 dark:text-white">
                      Ver más información
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              )
            })}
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
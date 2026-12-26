import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  CalendarOff,
  Disc3,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { PostsFeed } from '../../components/home/PostsFeed'

const DEFAULT_HERO_IMAGE = '/logo-leschamps95.jpg'

function getTodayStr() {
  const today = new Date()
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

function formatEventDate(dateStr) {
  if (!dateStr) return 'Fecha por confirmar'
  const parsed = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return String(dateStr).slice(0, 10)
  return parsed.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function Home() {
  const [upcomingEvents, setUpcomingEvents] = useState([])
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
      setUpcomingEvents(evRes.data || [])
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
          decoding="async"
          fetchPriority="high"
          className="block h-auto w-full object-contain sm:h-[500px] sm:object-cover sm:object-center"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block sm:absolute sm:inset-0 sm:bg-gradient-to-t sm:from-neutral-950 sm:via-neutral-950/60 sm:to-neutral-950/20"
        />

        <div className="p-5 sm:absolute sm:inset-x-0 sm:bottom-0 sm:p-10">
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

      {/* Próximas Fechas (resumen automático) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            <h2 className="font-display text-xl font-black sm:text-2xl">Próximas fechas</h2>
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
          <p className="text-sm text-neutral-500">Cargando próximas fechas...</p>
        ) : upcomingEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 px-6 py-10 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
              <CalendarOff className="h-6 w-6" />
            </div>
            <div className="max-w-md space-y-1">
              <p className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Por ahora no hay fechas anunciadas en agenda
              </p>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-sm">
                El estudio sigue encendido. Mientras anunciamos el próximo show, date una vuelta
                por nuestra trayectoria e hitos.
              </p>
            </div>
            <Link
              to="/eventos"
              className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-neutral-950 px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
            >
              Ver trayectoria e hitos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
            {upcomingEvents.map((ev) => {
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
                        loading="lazy"
                        decoding="async"
                        className="block h-auto w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                      <Calendar className="h-8 w-8" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="w-fit rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase dark:bg-neutral-800">
                        {eventType === 'invitado' ? 'Invitado' : 'Propio'}
                      </span>
                      {ev.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          <Star className="h-3 w-3 fill-current" />
                          Destacado
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 truncate text-base font-bold">{ev.title}</h3>
                    <p className="font-mono-num mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {formatEventDate(eventDate)}
                      {ev.location ? ` · ${ev.location}` : ''}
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
                  loading="lazy"
                  decoding="async"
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
                  loading="lazy"
                  decoding="async"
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

      {/* Publicaciones (al final, estilo IG) */}
      <PostsFeed />
    </div>
  )
}
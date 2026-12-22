import { useEffect, useMemo, useState } from 'react'
import { Calendar, MapPin, Star, Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

const TYPE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'propio', label: 'Propios' },
  { id: 'invitado', label: 'Invitados' },
]

function formatEventDate(dateStr) {
  if (!dateStr) return 'Fecha por confirmar'
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function Events() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)

  useEffect(() => {
    let active = true

    supabase
      .from('events')
      .select('*')
      .order('date', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError('No se pudieron cargar los eventos.')
        } else {
          setError('')
          setEvents(data || [])
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const { upcoming, past } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const filtered = events.filter((ev) => {
      const matchesType = typeFilter === 'all' || ev.type === typeFilter
      const matchesFeatured = !onlyFeatured || Boolean(ev.is_featured)
      return matchesType && matchesFeatured
    })

    const next = []
    const prev = []

    filtered.forEach((ev) => {
      if (!ev.date) {
        next.push(ev)
        return
      }
      const evDate = new Date(`${ev.date}T00:00:00`)
      if (!Number.isNaN(evDate.getTime()) && evDate >= today) {
        next.push(ev)
      } else {
        prev.push(ev)
      }
    })

    // Los próximos van del más cercano al más lejano
    next.sort((a, b) => {
      if (!a.date) return 1
      if (!b.date) return -1
      return a.date.localeCompare(b.date)
    })

    return { upcoming: next, past: prev }
  }, [events, typeFilter, onlyFeatured])

  function renderCard(ev) {
    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => setSelectedEvent(ev)}
        className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
      >
        <div className="relative h-48 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
          {ev.flyer_url ? (
            <img
              src={ev.flyer_url}
              alt={ev.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-neutral-400">
              <Calendar className="h-10 w-10" />
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              {ev.type === 'invitado' ? 'Invitado' : 'Propio'}
            </span>
            {ev.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-950">
                <Star className="h-3 w-3 fill-current" />
                Destacado
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
            {ev.title}
          </h3>

          <p className="font-mono-num mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatEventDate(ev.date)}
          </p>

          {ev.location && (
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {ev.location}
            </p>
          )}

          {ev.description && (
            <p className="mt-2.5 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-400">
              {ev.description}
            </p>
          )}
        </div>
      </button>
    )
  }

  return (
    <div className="space-y-8 pb-6">
      {/* Encabezado */}
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Eventos &amp; Trayectoria
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Shows propios, invitaciones y fechas que marcan el recorrido de LesChamps95.
          </p>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-800 dark:bg-neutral-900">
            {TYPE_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setTypeFilter(filter.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  typeFilter === filter.id
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFeatured((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              onlyFeatured
                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${onlyFeatured ? 'fill-current' : ''}`} />
            Solo destacados
          </button>
        </div>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando eventos...</p>
      ) : upcoming.length === 0 && past.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            No hay eventos que coincidan con este filtro.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Próximos eventos */}
          {upcoming.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                <h2 className="font-display text-xl font-black sm:text-2xl">Próximas fechas</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map(renderCard)}
              </div>
            </section>
          )}

          {/* Historial / Trayectoria */}
          {past.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                <h2 className="font-display text-xl font-black sm:text-2xl">Trayectoria</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {past.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal de detalle del evento */}
      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Detalle del evento'}
      >
        {selectedEvent && (
          <div className="space-y-4">
            {selectedEvent.flyer_url && (
              <img
                src={selectedEvent.flyer_url}
                alt={selectedEvent.title}
                className="max-h-96 w-full rounded-xl object-contain bg-neutral-100 dark:bg-neutral-950"
              />
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {selectedEvent.type === 'invitado' ? 'Invitado' : 'Propio'}
              </span>
              {selectedEvent.is_featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-current" />
                  Destacado
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-sm text-neutral-600 dark:text-neutral-300">
              <p className="font-mono-num flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0" />
                {formatEventDate(selectedEvent.date)}
              </p>
              {selectedEvent.location && (
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {selectedEvent.location}
                </p>
              )}
            </div>

            {selectedEvent.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {selectedEvent.description}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
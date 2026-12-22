import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Images,
  MapPin,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

const TYPE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'propio', label: 'Propios' },
  { id: 'invitado', label: 'Invitados' },
]

function getEventDate(ev) {
  const raw = ev?.date || ev?.event_date || ''
  return raw ? String(raw).slice(0, 10) : ''
}

function getEventType(ev) {
  return ev?.type || ev?.event_type || 'propio'
}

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

function normalizeGuestItems(raw) {
  if (!raw) return []

  let list = raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      list = JSON.parse(raw)
    } catch {
      list = raw
        .split(/[\n,]+/)
        .map((u) => u.trim())
        .filter((u) => /^https?:\/\//i.test(u))
    }
  }

  if (!Array.isArray(list)) return []

  const seen = new Set()
  const items = []

  list.forEach((entry, idx) => {
    if (typeof entry === 'string') {
      const url = entry.trim()
      if (!url || seen.has(url)) return
      seen.add(url)
      items.push({ name: `Artista ${idx + 1}`, url })
    } else if (entry && typeof entry === 'object') {
      const url = String(entry.url || entry.image_url || '').trim()
      if (!url || seen.has(url)) return
      seen.add(url)
      items.push({
        name: String(entry.name || entry.title || `Artista ${idx + 1}`).trim(),
        url,
      })
    }
  })

  return items
}

export function Events() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [lightboxIndex, setLightboxIndex] = useState(null)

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

  const selectedGuestImages = useMemo(
    () => (selectedEvent ? normalizeGuestItems(selectedEvent.guest_images) : []),
    [selectedEvent]
  )

  useEffect(() => {
    if (lightboxIndex === null) return

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setLightboxIndex(null)
      } else if (e.key === 'ArrowRight' && selectedGuestImages.length > 1) {
        setLightboxIndex((prev) => (prev + 1) % selectedGuestImages.length)
      } else if (e.key === 'ArrowLeft' && selectedGuestImages.length > 1) {
        setLightboxIndex(
          (prev) => (prev - 1 + selectedGuestImages.length) % selectedGuestImages.length
        )
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxIndex, selectedGuestImages.length])

  const { upcoming, past } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const filtered = events.filter((ev) => {
      const matchesType = typeFilter === 'all' || getEventType(ev) === typeFilter
      const matchesFeatured = !onlyFeatured || Boolean(ev.is_featured)
      return matchesType && matchesFeatured
    })

    const next = []
    const prev = []

    filtered.forEach((ev) => {
      const dateStr = getEventDate(ev)
      if (!dateStr) {
        next.push(ev)
        return
      }
      const evDate = new Date(`${dateStr}T00:00:00`)
      if (!Number.isNaN(evDate.getTime()) && evDate >= today) {
        next.push(ev)
      } else {
        prev.push(ev)
      }
    })

    next.sort((a, b) => {
      const dateA = getEventDate(a)
      const dateB = getEventDate(b)
      if (!dateA) return 1
      if (!dateB) return -1
      return dateA.localeCompare(dateB)
    })

    return { upcoming: next, past: prev }
  }, [events, typeFilter, onlyFeatured])

  function renderCard(ev) {
    const dateStr = getEventDate(ev)
    const eventType = getEventType(ev)
    const timeLabel = ev.time_label || ev.event_time || ''
    const guestPhotos = normalizeGuestItems(ev.guest_images)

    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => {
          setSelectedEvent(ev)
          setLightboxIndex(null)
        }}
        className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
      >
        <div className="relative w-full overflow-hidden bg-neutral-950">
          {ev.flyer_url ? (
            <img
              src={ev.flyer_url}
              alt={ev.title}
              className="block h-auto w-full object-contain transition duration-300 group-hover:scale-[1.01]"
            />
          ) : (
            <div className="flex h-48 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
              <Calendar className="h-10 w-10" />
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              {eventType === 'invitado' ? 'Invitado' : 'Propio'}
            </span>
            {ev.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-950">
                <Star className="h-3 w-3 fill-current" />
                Destacado
              </span>
            )}
          </div>

          {guestPhotos.length > 0 && (
            <span className="font-mono-num absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              <Images className="h-3 w-3" />
              {guestPhotos.length}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
            {ev.title}
          </h3>

          <p className="font-mono-num mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatEventDate(dateStr)}
          </p>

          {timeLabel && (
            <p className="font-mono-num mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {timeLabel}
            </p>
          )}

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

          <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-3 mt-4 dark:border-neutral-800">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-950 dark:text-white">
              Ver más información
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </span>

            {guestPhotos.length > 0 && (
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                +{guestPhotos.length} {guestPhotos.length === 1 ? 'invitado' : 'invitados'}
              </span>
            )}
          </div>
        </div>
      </button>
    )
  }

  const selectedTime = selectedEvent?.time_label || selectedEvent?.event_time || ''
  const selectedType = selectedEvent ? getEventType(selectedEvent) : 'propio'
  const activeGuest = lightboxIndex !== null ? selectedGuestImages[lightboxIndex] : null

  return (
    <div className="space-y-8 pb-6">
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Eventos &amp; Trayectoria
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Shows propios, invitaciones y fechas que marcan el recorrido de LesChamps95.
          </p>
        </div>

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

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => {
          setSelectedEvent(null)
          setLightboxIndex(null)
        }}
        title={selectedEvent?.title || 'Detalle del evento'}
      >
        {selectedEvent && (
          <div className="space-y-4">
            {selectedEvent.flyer_url && (
              <div className="overflow-hidden rounded-xl">
                <img
                  src={selectedEvent.flyer_url}
                  alt={selectedEvent.title}
                  className="mx-auto block h-auto max-h-[75vh] w-full object-contain"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {selectedType === 'invitado' ? 'Invitado' : 'Propio'}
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
                {formatEventDate(getEventDate(selectedEvent))}
              </p>

              {selectedTime && (
                <p className="font-mono-num flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" />
                  {selectedTime}
                </p>
              )}

              {selectedEvent.location && (
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {selectedEvent.location}
                </p>
              )}
            </div>

            {selectedEvent.maps_url && (
              <a
                href={selectedEvent.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs font-bold text-neutral-900 transition hover:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:border-white"
              >
                <MapPin className="h-3.5 w-3.5" />
                Ver ubicación en Google Maps
                <ExternalLink className="h-3 w-3" />
              </a>
            )}

            {selectedEvent.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {selectedEvent.description}
              </p>
            )}

            {selectedGuestImages.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  <Images className="h-3.5 w-3.5" />
                  Artistas invitados
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedGuestImages.map((guest, idx) => (
                    <button
                      key={`${guest.url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
                    >
                      <div className="overflow-hidden bg-neutral-950">
                        <img
                          src={guest.url}
                          alt={guest.name}
                          className="block h-auto w-full object-contain transition duration-200 group-hover:scale-[1.03]"
                        />
                      </div>
                      <p className="truncate px-2.5 py-2 text-xs font-bold text-neutral-900 dark:text-white">
                        {guest.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {activeGuest && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Cerrar imagen"
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>

          {selectedGuestImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex(
                    (prev) => (prev - 1 + selectedGuestImages.length) % selectedGuestImages.length
                  )
                }}
                aria-label="Imagen anterior"
                className="absolute left-3 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/25 sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex((prev) => (prev + 1) % selectedGuestImages.length)
                }}
                aria-label="Siguiente imagen"
                className="absolute right-3 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/25 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <img
            src={activeGuest.url}
            alt={activeGuest.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-[92vw] rounded-xl object-contain"
          />

          <p
            onClick={(e) => e.stopPropagation()}
            className="font-display text-base font-bold text-white"
          >
            {activeGuest.name}
          </p>
        </div>
      )}
    </div>
  )
}
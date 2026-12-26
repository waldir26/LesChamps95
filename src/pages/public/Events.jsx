import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  GalleryHorizontalEnd,
  Images,
  MapPin,
  MessageCircle,
  Mic2,
  Sparkles,
  Star,
  Ticket,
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

function normalizeScopeLabel(raw) {
  if (raw === 'local') return 'El Salvador'
  if (raw === 'internacional') return 'Internacional'
  return (raw || '').trim()
}

function isPastEvent(ev, today) {
  const dateStr = getEventDate(ev)
  if (!dateStr) return false
  const evDate = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(evDate.getTime())) return false
  return evDate < today
}

function isMilestoneEvent(ev) {
  return Boolean(ev?.is_milestone)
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

function getTicketHref(ev, whatsappNumber) {
  const cleanUrl = (ev?.ticket_url || '').trim()
  if (cleanUrl) {
    return { href: cleanUrl, isExternal: true }
  }
  const msg = encodeURIComponent(
    `Hola, quiero comprar entrada / más información sobre el evento "${ev?.title || ''}".`
  )
  const phone = whatsappNumber ? whatsappNumber.replace(/\D/g, '') : ''
  const href = phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`
  return { href, isExternal: false }
}

function normalizeGalleryUrls(raw) {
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
  const urls = []
  list.forEach((entry) => {
    const url =
      typeof entry === 'string'
        ? entry.trim()
        : String(entry?.url || entry?.image_url || '').trim()
    if (!url || seen.has(url)) return
    seen.add(url)
    urls.push(url)
  })
  return urls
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

function EventGalleryCarousel({ urls, title, onOpenLightbox }) {
  const [slideIndex, setSlideIndex] = useState(0)

  if (!urls.length) return null

  const safeIndex = slideIndex % urls.length
  const goPrev = () => setSlideIndex((prev) => (prev - 1 + urls.length) % urls.length)
  const goNext = () => setSlideIndex((prev) => (prev + 1) % urls.length)

  return (
    <div className="space-y-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-600 dark:text-neutral-300">
          <GalleryHorizontalEnd className="h-3.5 w-3.5 text-indigo-500" />
          Galería del evento
        </p>
        <span className="font-mono-num text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {safeIndex + 1} / {urls.length}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-neutral-950">
        <button
          type="button"
          onClick={() => onOpenLightbox(safeIndex)}
          className="block w-full text-left"
          aria-label={`Ampliar foto ${safeIndex + 1} de ${title}`}
        >
          <img
            src={urls[safeIndex]}
            alt={`${title} — foto ${safeIndex + 1}`}
            className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-[1.02]"
          />
        </button>

        {urls.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto anterior de la galería"
              className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded-full bg-neutral-950/75 p-2 text-white backdrop-blur-sm transition hover:bg-neutral-950"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto siguiente de la galería"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-neutral-950/75 p-2 text-white backdrop-blur-sm transition hover:bg-neutral-950"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {urls.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {urls.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Ir a foto ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? 'w-5 bg-neutral-950 dark:bg-white'
                  : 'w-1.5 bg-neutral-300 hover:bg-neutral-400 dark:bg-neutral-700 dark:hover:bg-neutral-600'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function Events() {
  const [events, setEvents] = useState([])
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [onlyMilestones, setOnlyMilestones] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase.from('events').select('*').order('date', { ascending: false }),
      supabase.from('site_settings').select('whatsapp, phone').limit(1).maybeSingle(),
    ]).then(([evRes, setRes]) => {
      if (!active) return
      if (evRes.error) {
        setError('No se pudieron cargar los eventos.')
      } else {
        setError('')
        setEvents(evRes.data || [])
      }
      const rawPhone = setRes.data?.whatsapp || setRes.data?.phone || ''
      setWhatsappNumber(String(rawPhone).replace(/\D/g, ''))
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

  const selectedGalleryUrls = useMemo(
    () => (selectedEvent ? normalizeGalleryUrls(selectedEvent.gallery_urls) : []),
    [selectedEvent]
  )

  const lightboxItems = useMemo(() => {
    if (!lightbox) return []
    if (lightbox.source === 'gallery') {
      return selectedGalleryUrls.map((url, idx) => ({
        url,
        label: `${selectedEvent?.title || 'Evento'} — Foto ${idx + 1}`,
      }))
    }
    return selectedGuestImages.map((guest) => ({
      url: guest.url,
      label: guest.name,
    }))
  }, [lightbox, selectedGalleryUrls, selectedGuestImages, selectedEvent?.title])

  useEffect(() => {
    if (!lightbox || lightboxItems.length === 0) return

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setLightbox(null)
      } else if (e.key === 'ArrowRight' && lightboxItems.length > 1) {
        setLightbox((prev) => ({
          ...prev,
          index: (prev.index + 1) % lightboxItems.length,
        }))
      } else if (e.key === 'ArrowLeft' && lightboxItems.length > 1) {
        setLightbox((prev) => ({
          ...prev,
          index: (prev.index - 1 + lightboxItems.length) % lightboxItems.length,
        }))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightbox, lightboxItems.length])

  const { upcoming, milestones, past } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const filtered = events.filter((ev) => {
      const matchesType = typeFilter === 'all' || getEventType(ev) === typeFilter
      const matchesFeatured = !onlyFeatured || Boolean(ev.is_featured)
      const matchesMilestone = !onlyMilestones || isMilestoneEvent(ev)
      return matchesType && matchesFeatured && matchesMilestone
    })

    const next = []
    const pastMilestones = []
    const prev = []

    filtered.forEach((ev) => {
      if (!isPastEvent(ev, today)) {
        next.push(ev)
      } else if (isMilestoneEvent(ev)) {
        pastMilestones.push(ev)
      } else if (ev.is_featured) {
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

    return { upcoming: next, milestones: pastMilestones, past: prev }
  }, [events, typeFilter, onlyFeatured, onlyMilestones])

  function renderCard(ev, isMilestoneCard = false) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const evIsPast = isPastEvent(ev, today)
    const dateStr = getEventDate(ev)
    const eventType = getEventType(ev)
    const timeLabel = ev.time_label || ev.event_time || ''
    const guestPhotos = normalizeGuestItems(ev.guest_images)
    const galleryPhotos = normalizeGalleryUrls(ev.gallery_urls)
    const openerArtist = (ev.opener_artist || '').trim()
    const formatLabel =
      ev.opener_format === 'individual'
        ? ev.opener_member
          ? `Individual · ${ev.opener_member}`
          : 'Individual'
        : 'Colectivo'
    const scopeLabel = normalizeScopeLabel(ev.opener_scope)

    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => {
          setSelectedEvent(ev)
          setLightbox(null)
        }}
        className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition dark:bg-neutral-900 ${
          isMilestoneCard
            ? 'border-amber-300/90 hover:border-amber-500 dark:border-amber-500/40 dark:hover:border-amber-400'
            : 'border-neutral-200 hover:border-neutral-950 dark:border-neutral-800 dark:hover:border-white'
        }`}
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
            {ev.is_milestone && (
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-950/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
                <Award className="h-3 w-3 text-amber-400" />
                Hito
              </span>
            )}
            {ev.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-950">
                <Star className="h-3 w-3 fill-current" />
                Destacado
              </span>
            )}
          </div>

          {(guestPhotos.length > 0 || galleryPhotos.length > 0) && (
            <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
              {galleryPhotos.length > 0 && (
                <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  <GalleryHorizontalEnd className="h-3 w-3 text-indigo-300" />
                  {galleryPhotos.length}
                </span>
              )}
              {guestPhotos.length > 0 && (
                <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  <Images className="h-3 w-3" />
                  {guestPhotos.length}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
            {ev.title}
          </h3>

          {openerArtist && (
            <div className="mt-1.5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Mic2 className="h-3.5 w-3.5 shrink-0" />
                Apertura para {openerArtist}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  {formatLabel}
                </span>
                {scopeLabel && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                    {scopeLabel}
                  </span>
                )}
              </div>
            </div>
          )}

          <p className="font-mono-num mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatEventDate(dateStr)}
          </p>

          {!evIsPast && timeLabel && (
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

          <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-3 dark:border-neutral-800">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-950 dark:text-white">
              Ver más información
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </span>

            {galleryPhotos.length > 0 ? (
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                Galería ({galleryPhotos.length})
              </span>
            ) : (
              guestPhotos.length > 0 && (
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  +{guestPhotos.length} {guestPhotos.length === 1 ? 'invitado' : 'invitados'}
                </span>
              )
            )}
          </div>
        </div>
      </button>
    )
  }

  const todayForModal = new Date()
  todayForModal.setHours(0, 0, 0, 0)
  const selectedIsPast = selectedEvent ? isPastEvent(selectedEvent, todayForModal) : false
  const selectedTime = selectedEvent?.time_label || selectedEvent?.event_time || ''
  const selectedType = selectedEvent ? getEventType(selectedEvent) : 'propio'
  const selectedOpener = (selectedEvent?.opener_artist || '').trim()
  const selectedScope = selectedEvent ? normalizeScopeLabel(selectedEvent.opener_scope) : ''
  const activeLightboxItem =
    lightbox && lightboxItems.length > 0
      ? lightboxItems[lightbox.index % lightboxItems.length]
      : null

  return (
    <div className="space-y-8 pb-6">
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Eventos &amp; Trayectoria
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Shows propios, aperturas históricas, invitaciones y fechas que marcan el recorrido de
            LesChamps95.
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

          <button
            type="button"
            onClick={() => setOnlyMilestones((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              onlyMilestones
                ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Aperturas / Hitos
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
      ) : upcoming.length === 0 && milestones.length === 0 && past.length === 0 ? (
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
                {upcoming.map((ev) => renderCard(ev, false))}
              </div>
            </section>
          )}

          {milestones.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-amber-500" />
                  <h2 className="font-display text-xl font-black sm:text-2xl">
                    Aperturas &amp; Hitos
                  </h2>
                </div>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Shows pasados marcados como hito o apertura clave
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {milestones.map((ev) => renderCard(ev, true))}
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
                {past.map((ev) => renderCard(ev, false))}
              </div>
            </section>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => {
          setSelectedEvent(null)
          setLightbox(null)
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
              {selectedEvent.is_milestone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:bg-white dark:text-neutral-950">
                  <Award className="h-3 w-3" />
                  Hito
                </span>
              )}
              {selectedEvent.is_featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-current" />
                  Destacado
                </span>
              )}
              {selectedOpener && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  <Mic2 className="h-3 w-3" />
                  {selectedEvent.opener_format === 'individual'
                    ? selectedEvent.opener_member
                      ? `Individual (${selectedEvent.opener_member})`
                      : 'Individual'
                    : 'Colectivo'}
                  {selectedScope ? ` · ${selectedScope}` : ''}
                </span>
              )}
            </div>

            {selectedOpener && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                Apertura para {selectedOpener}
              </p>
            )}

            <div className="space-y-1.5 text-sm text-neutral-600 dark:text-neutral-300">
              <p className="font-mono-num flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0" />
                {formatEventDate(getEventDate(selectedEvent))}
              </p>

              {!selectedIsPast && selectedTime && (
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

            {(() => {
              const ticket = getTicketHref(selectedEvent, whatsappNumber)
              if (selectedIsPast && !selectedEvent.maps_url) return null

              return (
                <div className="flex flex-wrap gap-2">
                  {!selectedIsPast && (
                    <a
                      href={ticket.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:opacity-90 ${
                        ticket.isExternal
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {ticket.isExternal ? (
                        <Ticket className="h-4 w-4" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                      {ticket.isExternal ? 'Comprar entrada' : 'Comprar entrada por WhatsApp'}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {selectedEvent.maps_url && (
                    <a
                      href={selectedEvent.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs font-bold text-neutral-900 transition hover:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:border-white"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Ver ubicación en Google Maps
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )
            })()}

            {selectedEvent.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {selectedEvent.description}
              </p>
            )}

            <EventGalleryCarousel
              key={selectedEvent.id}
              urls={selectedGalleryUrls}
              title={selectedEvent.title}
              onOpenLightbox={(index) => setLightbox({ source: 'gallery', index })}
            />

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
                      onClick={() => setLightbox({ source: 'guests', index: idx })}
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

      {activeLightboxItem && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Cerrar imagen"
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>

          {lightboxItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightbox((prev) => ({
                    ...prev,
                    index: (prev.index - 1 + lightboxItems.length) % lightboxItems.length,
                  }))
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
                  setLightbox((prev) => ({
                    ...prev,
                    index: (prev.index + 1) % lightboxItems.length,
                  }))
                }}
                aria-label="Siguiente imagen"
                className="absolute right-3 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/25 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <img
            src={activeLightboxItem.url}
            alt={activeLightboxItem.label}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-[92vw] rounded-xl object-contain"
          />

          <p
            onClick={(e) => e.stopPropagation()}
            className="font-display text-base font-bold text-white"
          >
            {activeLightboxItem.label}
          </p>
        </div>
      )}
    </div>
  )
}
import { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  Star,
  Award,
  ExternalLink,
  Images,
  Ticket,
  Mic2,
  X,
  GalleryHorizontalEnd,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { ImageUploadField } from '../../components/admin/ImageUploadField'

const EMPTY_FORM = {
  title: '',
  date: '',
  time_hour: '',
  time_period: 'PM',
  location: '',
  maps_url: '',
  ticket_url: '',
  guest_images: [],
  gallery_urls: [],
  type: 'propio',
  description: '',
  flyer_url: '',
  is_featured: false,
  is_milestone: false,
  opener_artist: '',
  opener_format: 'colectivo',
  opener_member: '',
  opener_scope: '',
}

function isPastDate(dateStr) {
  if (!dateStr) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const evDate = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(evDate.getTime())) return false
  return evDate < today
}

function parseTimeLabel(raw) {
  if (!raw || typeof raw !== 'string') {
    return { time_hour: '', time_period: 'PM' }
  }
  const match = raw.trim().match(/^(\d{1,2}(?::\d{2})?)\s*(AM|PM)?$/i)
  if (!match) {
    return { time_hour: raw.trim(), time_period: 'PM' }
  }
  return {
    time_hour: match[1],
    time_period: (match[2] || 'PM').toUpperCase(),
  }
}

function formatTimeLabel(hour, period) {
  const cleanHour = (hour || '').trim()
  if (!cleanHour) return null
  return `${cleanHour} ${period === 'AM' ? 'AM' : 'PM'}`
}

function normalizeScopeLabel(raw) {
  if (raw === 'local') return 'El Salvador'
  if (raw === 'internacional') return 'Internacional'
  return (raw || '').trim()
}

function normalizeUrlList(raw) {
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

function collectEventMediaUrls(eventItem) {
  if (!eventItem) return []
  const urls = []
  if (eventItem.flyer_url) urls.push(eventItem.flyer_url)
  for (const item of normalizeGuestItems(eventItem.guest_images)) {
    if (item.url) urls.push(item.url)
  }
  for (const url of normalizeUrlList(eventItem.gallery_urls)) {
    urls.push(url)
  }
  return urls
}

function parseStorageRef(url) {
  if (!url || typeof url !== 'string') return null

  try {
    const parsed = new URL(url)
    const markers = [
      '/storage/v1/object/public/',
      '/storage/v1/object/sign/',
      '/storage/v1/render/image/public/',
    ]

    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker)
      if (idx !== -1) {
        const rest = parsed.pathname.slice(idx + marker.length)
        const slashIdx = rest.indexOf('/')
        if (slashIdx > 0) {
          return {
            bucket: rest.slice(0, slashIdx),
            path: decodeURIComponent(rest.slice(slashIdx + 1)),
          }
        }
      }
    }
  } catch {
    return null
  }

  return null
}

async function removeStorageUrls(urls = [], protectedUrls = new Set()) {
  const byBucket = new Map()

  for (const url of urls) {
    if (!url || protectedUrls.has(url)) continue
    const ref = parseStorageRef(url)
    if (!ref?.bucket || !ref?.path) continue
    if (!byBucket.has(ref.bucket)) byBucket.set(ref.bucket, new Set())
    byBucket.get(ref.bucket).add(ref.path)
  }

  for (const [bucket, pathsSet] of byBucket.entries()) {
    const paths = Array.from(pathsSet)
    if (paths.length > 0) {
      await supabase.storage.from(bucket).remove(paths)
    }
  }
}

export function AdminEvents() {
  const [events, setEvents] = useState([])
  const [crewMembers, setCrewMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [originalMediaUrls, setOriginalMediaUrls] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const isFormPast = isPastDate(form.date)
  const showOpenerFields = Boolean(form.is_milestone || form.is_featured)

  const fetchEvents = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: false })

    if (fetchError) {
      setError(`No se pudo cargar la lista de eventos: ${fetchError.message}`)
    } else {
      setError('')
      setEvents(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    Promise.all([
      supabase.from('events').select('*').order('date', { ascending: false }),
      supabase.from('artists').select('id, name').order('name', { ascending: true }),
    ]).then(([evRes, crewRes]) => {
      if (!active) return
      if (evRes.error) {
        setError(`No se pudo cargar la lista de eventos: ${evRes.error.message}`)
      } else {
        setError('')
        setEvents(evRes.data || [])
      }
      if (!crewRes.error && crewRes.data) {
        setCrewMembers(crewRes.data)
      }
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  function openCreate() {
    setEditingId(null)
    setOriginalMediaUrls([])
    setForm(EMPTY_FORM)
    setIsFormOpen(true)
  }

  function openEdit(eventItem) {
    setEditingId(eventItem.id)
    setOriginalMediaUrls(collectEventMediaUrls(eventItem))
    const rawDate = eventItem.date || eventItem.event_date || ''
    const parsedTime = parseTimeLabel(eventItem.time_label || eventItem.event_time || '')
    setForm({
      title: eventItem.title || '',
      date: rawDate ? String(rawDate).slice(0, 10) : '',
      time_hour: parsedTime.time_hour,
      time_period: parsedTime.time_period,
      location: eventItem.location || '',
      maps_url: eventItem.maps_url || '',
      ticket_url: eventItem.ticket_url || '',
      guest_images: normalizeGuestItems(eventItem.guest_images),
      gallery_urls: normalizeUrlList(eventItem.gallery_urls),
      type: eventItem.type || eventItem.event_type || 'propio',
      description: eventItem.description || '',
      flyer_url: eventItem.flyer_url || '',
      is_featured: Boolean(eventItem.is_featured),
      is_milestone: Boolean(eventItem.is_milestone),
      opener_artist: eventItem.opener_artist || '',
      opener_format: eventItem.opener_format === 'individual' ? 'individual' : 'colectivo',
      opener_member: eventItem.opener_member || '',
      opener_scope: normalizeScopeLabel(eventItem.opener_scope),
    })
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setOriginalMediaUrls([])
    setForm(EMPTY_FORM)
  }

  function handleGuestImagesChange(nextUrls) {
    setForm((prev) => {
      const prevMap = new Map(prev.guest_images.map((item) => [item.url, item.name]))
      const cleanUrls = normalizeUrlList(nextUrls)
      const merged = cleanUrls.map((url, idx) => ({
        url,
        name: prevMap.get(url) || `Artista ${idx + 1}`,
      }))
      return { ...prev, guest_images: merged }
    })
  }

  function handleGuestNameChange(index, name) {
    setForm((prev) => {
      const next = [...prev.guest_images]
      next[index] = { ...next[index], name }
      return { ...prev, guest_images: next }
    })
  }

  function handleRemoveGuest(index) {
    setForm((prev) => ({
      ...prev,
      guest_images: prev.guest_images.filter((_, idx) => idx !== index),
    }))
  }

  function handleGalleryChange(nextUrls) {
    setForm((prev) => ({
      ...prev,
      gallery_urls: normalizeUrlList(nextUrls),
    }))
  }

  function handleRemoveGalleryPhoto(index) {
    setForm((prev) => ({
      ...prev,
      gallery_urls: prev.gallery_urls.filter((_, idx) => idx !== index),
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const eventType = form.type || 'propio'
    const eventDate = form.date || null
    const isPast = isPastDate(eventDate)
    const timeLabel = isPast ? null : formatTimeLabel(form.time_hour, form.time_period)
    const ticketUrl = isPast ? null : form.ticket_url.trim() || null
    const guestImages = normalizeGuestItems(form.guest_images).map((item, idx) => ({
      url: item.url,
      name: item.name.trim() || `Artista ${idx + 1}`,
    }))
    const galleryUrls = normalizeUrlList(form.gallery_urls)
    const flyerUrl = form.flyer_url.trim() || null
    const isMilestone = Boolean(form.is_milestone)
    const isFeatured = Boolean(form.is_featured)
    const openerArtist =
      isMilestone || isFeatured ? form.opener_artist.trim() || null : null

    const payload = {
      title: form.title.trim(),
      date: eventDate,
      event_date: eventDate,
      time_label: timeLabel,
      location: form.location.trim() || null,
      maps_url: form.maps_url.trim() || null,
      ticket_url: ticketUrl,
      guest_images: guestImages,
      gallery_urls: galleryUrls,
      type: eventType,
      event_type: eventType,
      description: form.description.trim() || null,
      flyer_url: flyerUrl,
      is_featured: isFeatured,
      is_milestone: isMilestone,
      opener_artist: openerArtist,
      opener_format: openerArtist ? form.opener_format : 'colectivo',
      opener_member:
        openerArtist && form.opener_format === 'individual'
          ? form.opener_member.trim() || null
          : null,
      opener_scope: openerArtist ? form.opener_scope.trim() || null : null,
    }

    const { error: saveError } = editingId
      ? await supabase.from('events').update(payload).eq('id', editingId)
      : await supabase.from('events').insert([payload])

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar el evento.')
      return
    }

    if (editingId) {
      const keepUrls = new Set(collectEventMediaUrls(payload))
      for (const ev of events) {
        if (ev.id === editingId) continue
        for (const url of collectEventMediaUrls(ev)) {
          keepUrls.add(url)
        }
      }
      await removeStorageUrls(originalMediaUrls, keepUrls)
    }

    closeForm()
    await fetchEvents()
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const target = deleteTarget
    const { error: delError } = await supabase
      .from('events')
      .delete()
      .eq('id', target.id)

    setDeleting(false)

    if (delError) {
      setError(delError.message || 'Error al eliminar el evento.')
      return
    }

    const keepUrls = new Set()
    for (const ev of events) {
      if (ev.id === target.id) continue
      for (const url of collectEventMediaUrls(ev)) {
        keepUrls.add(url)
      }
    }
    await removeStorageUrls(collectEventMediaUrls(target), keepUrls)

    setDeleteTarget(null)
    await fetchEvents()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
            Eventos
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Administra shows, hitos históricos, curaduría destacada, carrusel y ubicación.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
        >
          <Plus className="h-4 w-4" />
          Nuevo evento
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando eventos...</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Aún no hay eventos registrados.
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Toca &ldquo;Nuevo evento&rdquo; para agregar el primero.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => {
            const kind = eventItem.type || eventItem.event_type || 'propio'
            const displayDate = eventItem.date || eventItem.event_date || ''
            const displayTime = eventItem.time_label || eventItem.event_time || ''
            const guestPhotos = normalizeGuestItems(eventItem.guest_images)
            const galleryPhotos = normalizeUrlList(eventItem.gallery_urls)
            const hasOpener = Boolean((eventItem.opener_artist || '').trim())
            const scopeText = normalizeScopeLabel(eventItem.opener_scope)
            const eventIsPast = isPastDate(displayDate)
            const formatText =
              eventItem.opener_format === 'individual'
                ? eventItem.opener_member
                  ? `Solo · ${eventItem.opener_member}`
                  : 'Solo'
                : 'Crew'

            return (
              <div
                key={eventItem.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="space-y-3">
                  {eventItem.flyer_url ? (
                    <div className="bg-neutral-950">
                      <img
                        src={eventItem.flyer_url}
                        alt={eventItem.title}
                        className="h-auto w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                      <Calendar className="h-8 w-8" />
                    </div>
                  )}

                  <div className="px-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                        {kind === 'invitado' ? 'Invitado' : 'Propio'}
                      </span>
                      {eventItem.is_milestone && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:bg-white dark:text-neutral-950">
                          <Award className="h-3 w-3" />
                          Hito
                        </span>
                      )}
                      {eventItem.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          <Star className="h-3 w-3 fill-current" />
                          Destacado
                        </span>
                      )}
                      {hasOpener && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                          <Mic2 className="h-3 w-3" />
                          {formatText}
                          {scopeText ? ` · ${scopeText}` : ''}
                        </span>
                      )}
                      {guestPhotos.length > 0 && (
                        <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                          <Images className="h-3 w-3" />
                          {guestPhotos.length} invitados
                        </span>
                      )}
                      {galleryPhotos.length > 0 && (
                        <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          <GalleryHorizontalEnd className="h-3 w-3" />
                          {galleryPhotos.length} fotos
                        </span>
                      )}
                    </div>

                    <h2 className="truncate text-base font-bold text-neutral-950 dark:text-white">
                      {eventItem.title}
                    </h2>

                    {hasOpener && (
                      <p className="mt-1 truncate text-xs font-semibold text-amber-800 dark:text-amber-300">
                        Abrió para {eventItem.opener_artist}
                      </p>
                    )}

                    {displayDate && (
                      <p className="font-mono-num mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {String(displayDate).slice(0, 10)}
                      </p>
                    )}

                    {!eventIsPast && displayTime && (
                      <p className="font-mono-num mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <Clock className="h-3.5 w-3.5" />
                        {displayTime}
                      </p>
                    )}

                    {eventItem.location && (
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {eventItem.location}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      {eventItem.maps_url && (
                        <a
                          href={eventItem.maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 underline underline-offset-2 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white"
                        >
                          Google Maps
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {!eventIsPast && eventItem.ticket_url && (
                        <a
                          href={eventItem.ticket_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
                        >
                          <Ticket className="h-3 w-3" />
                          Entradas
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mx-4 mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 py-3 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => openEdit(eventItem)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(eventItem)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Crear / Editar */}
      <Modal
        isOpen={isFormOpen}
        onClose={closeForm}
        title={editingId ? 'Editar evento' : 'Nuevo evento'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Título del evento *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ej. Noche Underground Vol. 1"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Fecha *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Tipo
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              >
                <option value="propio">Evento propio</option>
                <option value="invitado">Invitado</option>
              </select>
            </div>
          </div>

          {!isFormPast && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Hora (opcional)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={form.time_hour}
                  onChange={(e) => setForm({ ...form, time_hour: e.target.value })}
                  placeholder="Ej. 7:00 o 20:00"
                  className="font-mono-num col-span-2 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                />
                <select
                  value={form.time_period}
                  onChange={(e) => setForm({ ...form, time_period: e.target.value })}
                  aria-label="AM o PM"
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Lugar
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Ej. Simmer Down, San Benito"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Enlace de Google Maps (opcional)
            </label>
            <input
              type="url"
              value={form.maps_url}
              onChange={(e) => setForm({ ...form, maps_url: e.target.value })}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          {!isFormPast && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Enlace para comprar entrada (opcional)
              </label>
              <input
                type="url"
                value={form.ticket_url}
                onChange={(e) => setForm({ ...form, ticket_url: e.target.value })}
                placeholder="https://... (si lo dejas vacío, abrirá WhatsApp)"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                Si no agregas un enlace, el botón enviará al usuario por WhatsApp.
              </p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Descripción
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Detalles, invitados, entrada..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <ImageUploadField
            label="Flyer / imagen del evento"
            folder="events"
            value={form.flyer_url}
            onChange={(url) => setForm({ ...form, flyer_url: url })}
          />

          <ImageUploadField
            label="Imágenes de artistas invitados (opcional)"
            folder="events/guests"
            multiple
            values={form.guest_images.map((item) => item.url)}
            onChangeMultiple={handleGuestImagesChange}
          />

          {form.guest_images.length > 0 && (
            <div className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
              <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Nombre de cada artista invitado
              </p>
              <div className="space-y-2">
                {form.guest_images.map((item, idx) => (
                  <div key={`${item.url}-${idx}`} className="flex items-center gap-2.5">
                    <img
                      src={item.url}
                      alt={item.name || `Artista ${idx + 1}`}
                      className="h-11 w-11 shrink-0 rounded-lg bg-neutral-950 object-cover"
                    />
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleGuestNameChange(idx, e.target.value)}
                      placeholder={`Nombre del artista ${idx + 1}`}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGuest(idx)}
                      aria-label={`Quitar invitado ${idx + 1}`}
                      className="rounded-lg p-2 text-neutral-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Galería en carrusel (independiente de artistas invitados) */}
          <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <GalleryHorizontalEnd className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold text-neutral-900 dark:text-white">
                  Galería carrusel del evento (recap / fotos)
                </span>
              </div>
              {form.gallery_urls.length > 0 && (
                <span className="font-mono-num rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                  {form.gallery_urls.length} fotos
                </span>
              )}
            </div>

            <ImageUploadField
              label="Subir fotos al carrusel (opcional)"
              folder="events/gallery"
              multiple
              values={form.gallery_urls}
              onChangeMultiple={handleGalleryChange}
            />

            {form.gallery_urls.length > 0 && (
              <div className="flex snap-x gap-2.5 overflow-x-auto pb-2">
                {form.gallery_urls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative h-28 w-44 shrink-0 snap-start overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 dark:border-neutral-700"
                  >
                    <img
                      src={url}
                      alt={`Slide ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="font-mono-num absolute bottom-1.5 left-1.5 rounded bg-neutral-950/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {idx + 1}/{form.gallery_urls.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryPhoto(idx)}
                      aria-label={`Quitar foto ${idx + 1} del carrusel`}
                      className="absolute top-1.5 right-1.5 rounded-full bg-red-600 p-1 text-white shadow transition hover:bg-red-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clasificación independiente: Hito/apertura vs Destacado */}
          <div className="space-y-3 rounded-xl border border-neutral-200 p-3.5 dark:border-neutral-800">
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={form.is_milestone}
                  onChange={(e) => setForm({ ...form, is_milestone: e.target.checked })}
                  className="h-4 w-4 rounded accent-neutral-950 dark:accent-white"
                />
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Marcar como hito / apertura histórica
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="h-4 w-4 rounded accent-neutral-950 dark:accent-white"
                />
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Destacar (curaduría especial)
                </span>
              </label>
            </div>

            {showOpenerFields && (
              <div className="space-y-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Artista o show abierto (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.opener_artist}
                    onChange={(e) => setForm({ ...form, opener_artist: e.target.value })}
                    placeholder="Ej. Lil Supa, Dano, MDE Click..."
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Participación
                    </label>
                    <select
                      value={form.opener_format}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          opener_format: e.target.value,
                          opener_member:
                            e.target.value === 'individual' ? form.opener_member : '',
                        })
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                    >
                      <option value="colectivo">Colectivo (LesChamps95)</option>
                      <option value="individual">Individual (miembro)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      País
                    </label>
                    <input
                      type="text"
                      value={form.opener_scope}
                      onChange={(e) => setForm({ ...form, opener_scope: e.target.value })}
                      placeholder="Ej. El Salvador, Guatemala, México..."
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                    />
                  </div>
                </div>

                {form.opener_format === 'individual' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Selecciona el miembro
                    </label>
                    {crewMembers.length > 0 ? (
                      <select
                        value={form.opener_member}
                        onChange={(e) => setForm({ ...form, opener_member: e.target.value })}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                      >
                        <option value="">Selecciona un miembro...</option>
                        {crewMembers.map((member) => (
                          <option key={member.id} value={member.name}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={form.opener_member}
                        onChange={(e) => setForm({ ...form, opener_member: e.target.value })}
                        placeholder="Escribe el nombre del miembro..."
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-neutral-950"
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Confirmar Eliminación */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar evento"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          ¿Seguro que quieres eliminar{' '}
          <strong className="text-neutral-950 dark:text-white">{deleteTarget?.title}</strong>? Esta
          acción no se puede deshacer.
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? 'Eliminando...' : 'Sí, eliminar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Calendar, MapPin, Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

const EMPTY_FORM = {
  title: '',
  date: '',
  location: '',
  type: 'propio',
  description: '',
  flyer_url: '',
  is_featured: false,
}

export function AdminEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Estado del modal de crear/editar
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  // Estado del modal de confirmación para borrar
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchEvents = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: false })

    if (fetchError) {
      setError('No se pudo cargar la lista de eventos.')
    } else {
      setError('')
      setEvents(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    supabase
      .from('events')
      .select('*')
      .order('date', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError('No se pudo cargar la lista de eventos.')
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

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setIsFormOpen(true)
  }

  function openEdit(eventItem) {
    setEditingId(eventItem.id)
    setForm({
      title: eventItem.title || '',
      date: eventItem.date || '',
      location: eventItem.location || '',
      type: eventItem.type || 'propio',
      description: eventItem.description || '',
      flyer_url: eventItem.flyer_url || '',
      is_featured: Boolean(eventItem.is_featured),
    })
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      title: form.title.trim(),
      date: form.date || null,
      location: form.location.trim() || null,
      type: form.type,
      description: form.description.trim() || null,
      flyer_url: form.flyer_url.trim() || null,
      is_featured: form.is_featured,
    }

    const { error: saveError } = editingId
      ? await supabase.from('events').update(payload).eq('id', editingId)
      : await supabase.from('events').insert([payload])

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar el evento.')
      return
    }

    closeForm()
    await fetchEvents()
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const { error: delError } = await supabase
      .from('events')
      .delete()
      .eq('id', deleteTarget.id)

    setDeleting(false)

    if (delError) {
      setError(delError.message || 'Error al eliminar el evento.')
      return
    }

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
            Administra shows, eventos propios/invitados y destacados.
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
          {events.map((eventItem) => (
            <div
              key={eventItem.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="space-y-3">
                {eventItem.flyer_url ? (
                  <img
                    src={eventItem.flyer_url}
                    alt={eventItem.title}
                    className="h-36 w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                    <Calendar className="h-8 w-8" />
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                      {eventItem.type === 'invitado' ? 'Invitado' : 'Propio'}
                    </span>
                    {eventItem.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" />
                        Destacado
                      </span>
                    )}
                  </div>

                  <h2 className="truncate text-base font-bold text-neutral-950 dark:text-white">
                    {eventItem.title}
                  </h2>

                  {eventItem.date && (
                    <p className="font-mono-num mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {eventItem.date}
                    </p>
                  )}

                  {eventItem.location && (
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {eventItem.location}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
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
          ))}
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

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Lugar
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Ej. Centro Cultural, San Miguel"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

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

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              URL del flyer
            </label>
            <input
              type="url"
              value={form.flyer_url}
              onChange={(e) => setForm({ ...form, flyer_url: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 px-3.5 py-2.5 dark:border-neutral-800">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              className="h-4 w-4 rounded accent-neutral-950 dark:accent-white"
            />
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Marcar como evento destacado
            </span>
          </label>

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
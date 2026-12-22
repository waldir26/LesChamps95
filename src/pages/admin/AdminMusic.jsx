import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Disc3, Calendar, Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

const EMPTY_FORM = {
  title: '',
  artist: '',
  type: 'single',
  release_date: '',
  cover_url: '',
  spotify_url: '',
  youtube_url: '',
  description: '',
  is_upcoming: false,
}

export function AdminMusic() {
  const [releases, setReleases] = useState([])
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

  const fetchReleases = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('releases')
      .select('*')
      .order('release_date', { ascending: false })

    if (fetchError) {
      setError('No se pudo cargar la lista de lanzamientos.')
    } else {
      setError('')
      setReleases(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    supabase
      .from('releases')
      .select('*')
      .order('release_date', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError('No se pudo cargar la lista de lanzamientos.')
        } else {
          setError('')
          setReleases(data || [])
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

  function openEdit(release) {
    setEditingId(release.id)
    setForm({
      title: release.title || '',
      artist: release.artist || '',
      type: release.type || 'single',
      release_date: release.release_date || '',
      cover_url: release.cover_url || '',
      spotify_url: release.spotify_url || '',
      youtube_url: release.youtube_url || '',
      description: release.description || '',
      is_upcoming: Boolean(release.is_upcoming),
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
      artist: form.artist.trim() || null,
      type: form.type,
      release_date: form.release_date || null,
      cover_url: form.cover_url.trim() || null,
      spotify_url: form.spotify_url.trim() || null,
      youtube_url: form.youtube_url.trim() || null,
      description: form.description.trim() || null,
      is_upcoming: form.is_upcoming,
    }

    const { error: saveError } = editingId
      ? await supabase.from('releases').update(payload).eq('id', editingId)
      : await supabase.from('releases').insert([payload])

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar el lanzamiento.')
      return
    }

    closeForm()
    await fetchReleases()
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const { error: delError } = await supabase
      .from('releases')
      .delete()
      .eq('id', deleteTarget.id)

    setDeleting(false)

    if (delError) {
      setError(delError.message || 'Error al eliminar el lanzamiento.')
      return
    }

    setDeleteTarget(null)
    await fetchReleases()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
            Música
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Administra singles, EPs, álbumes y próximos estrenos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
        >
          <Plus className="h-4 w-4" />
          Nuevo lanzamiento
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando lanzamientos...</p>
      ) : releases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Aún no hay lanzamientos registrados.
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Toca &ldquo;Nuevo lanzamiento&rdquo; para agregar el primero.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {releases.map((release) => (
            <div
              key={release.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="space-y-3">
                {release.cover_url ? (
                  <img
                    src={release.cover_url}
                    alt={release.title}
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                    <Disc3 className="h-10 w-10" />
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                      {release.type || 'single'}
                    </span>
                    {release.is_upcoming && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" />
                        Próximo
                      </span>
                    )}
                  </div>

                  <h2 className="truncate text-base font-bold text-neutral-950 dark:text-white">
                    {release.title}
                  </h2>

                  {release.artist && (
                    <p className="truncate text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      {release.artist}
                    </p>
                  )}

                  {release.release_date && (
                    <p className="font-mono-num mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {release.release_date}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => openEdit(release)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(release)}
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
        title={editingId ? 'Editar lanzamiento' : 'Nuevo lanzamiento'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Título *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ej. Noche de Boom Bap"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Artista(s)
              </label>
              <input
                type="text"
                value={form.artist}
                onChange={(e) => setForm({ ...form, artist: e.target.value })}
                placeholder="Ej. LesChamps95, WalDealer"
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
                <option value="single">Single</option>
                <option value="ep">EP</option>
                <option value="album">Álbum</option>
                <option value="beat-tape">Beat Tape</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Fecha de estreno
              </label>
              <input
                type="date"
                value={form.release_date}
                onChange={(e) => setForm({ ...form, release_date: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                URL de portada
              </label>
              <input
                type="url"
                value={form.cover_url}
                onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Spotify (URL)
              </label>
              <input
                type="url"
                value={form.spotify_url}
                onChange={(e) => setForm({ ...form, spotify_url: e.target.value })}
                placeholder="https://open.spotify.com/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                YouTube (URL)
              </label>
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                placeholder="https://youtube.com/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Descripción / créditos
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Producción, mezcla, colaboraciones..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 px-3.5 py-2.5 dark:border-neutral-800">
            <input
              type="checkbox"
              checked={form.is_upcoming}
              onChange={(e) => setForm({ ...form, is_upcoming: e.target.checked })}
              className="h-4 w-4 rounded accent-neutral-950 dark:accent-white"
            />
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Marcar como próximo estreno (countdown)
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
        title="Eliminar lanzamiento"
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
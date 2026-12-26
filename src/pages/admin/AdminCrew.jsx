import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, User, Disc3 } from 'lucide-react'
import { YoutubeIcon } from '../../components/common/BrandIcons'

function FacebookIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.5v3.2h2.8V22h3.2z" />
    </svg>
  )
}

import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { ImageUploadField } from '../../components/admin/ImageUploadField'

const EMPTY_FORM = {
  name: '',
  role: '',
  bio: '',
  photo_url: '',
  detail_photo_url: '',
  instagram: '',
  spotify: '',
  youtube_url: '',
  facebook_url: '',
  featured_track_title: '',
  featured_track_url: '',
  featured_track_type: 'audio',
}

function cleanMediaValue(value) {
  const trimmed = (value || '').trim()
  return trimmed || null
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

export function AdminCrew() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Estado del modal de crear/editar
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [originalPhotos, setOriginalPhotos] = useState({ photo_url: '', detail_photo_url: '' })
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  // Estado del modal de confirmación para borrar
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchMembers = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('artists')
      .select('*')
      .order('created_at', { ascending: true })

    if (fetchError) {
      setError('No se pudo cargar la lista de integrantes.')
    } else {
      setError('')
      setMembers(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    supabase
      .from('artists')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError('No se pudo cargar la lista de integrantes.')
        } else {
          setError('')
          setMembers(data || [])
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function openCreate() {
    setEditingId(null)
    setOriginalPhotos({ photo_url: '', detail_photo_url: '' })
    setForm(EMPTY_FORM)
    setIsFormOpen(true)
  }

  function openEdit(member) {
    const photoUrl = member.photo_url || ''
    const detailPhotoUrl = member.detail_photo_url || ''
    setEditingId(member.id)
    setOriginalPhotos({ photo_url: photoUrl, detail_photo_url: detailPhotoUrl })
    setForm({
      name: member.name || '',
      role: member.role || '',
      bio: member.bio || '',
      photo_url: photoUrl,
      detail_photo_url: detailPhotoUrl,
      instagram: member.instagram || '',
      spotify: member.spotify || '',
      youtube_url: member.youtube_url || '',
      facebook_url: member.facebook_url || '',
      featured_track_title: member.featured_track_title || '',
      featured_track_url: member.featured_track_url || '',
      featured_track_type: member.featured_track_type === 'spotify' ? 'spotify' : 'audio',
    })
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setOriginalPhotos({ photo_url: '', detail_photo_url: '' })
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('El nombre artístico es obligatorio.')
      return
    }

    setSaving(true)
    setError('')

    const trackUrl = cleanMediaValue(form.featured_track_url)
    const nextPhotoUrl = form.photo_url.trim() || null
    const nextDetailPhotoUrl = cleanMediaValue(form.detail_photo_url)

    const payload = {
      name: form.name.trim(),
      role: form.role.trim() || null,
      bio: form.bio.trim() || null,
      photo_url: nextPhotoUrl,
      detail_photo_url: nextDetailPhotoUrl,
      instagram: cleanMediaValue(form.instagram),
      spotify: cleanMediaValue(form.spotify),
      youtube_url: cleanMediaValue(form.youtube_url),
      facebook_url: cleanMediaValue(form.facebook_url),
      featured_track_title: trackUrl ? cleanMediaValue(form.featured_track_title) : null,
      featured_track_url: trackUrl,
      featured_track_type: trackUrl ? form.featured_track_type : 'audio',
    }

    const { error: saveError } = editingId
      ? await supabase.from('artists').update(payload).eq('id', editingId)
      : await supabase.from('artists').insert([payload])

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar el integrante.')
      return
    }

    if (editingId) {
      const keepUrls = new Set([nextPhotoUrl, nextDetailPhotoUrl].filter(Boolean))
      for (const m of members) {
        if (m.id === editingId) continue
        if (m.photo_url) keepUrls.add(m.photo_url)
        if (m.detail_photo_url) keepUrls.add(m.detail_photo_url)
      }
      await removeStorageUrls(
        [originalPhotos.photo_url, originalPhotos.detail_photo_url],
        keepUrls,
      )
    }

    closeForm()
    await fetchMembers()
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const target = deleteTarget
    const { error: delError } = await supabase
      .from('artists')
      .delete()
      .eq('id', target.id)

    setDeleting(false)

    if (delError) {
      setError(delError.message || 'Error al eliminar el integrante.')
      return
    }

    const keepUrls = new Set()
    for (const m of members) {
      if (m.id === target.id) continue
      if (m.photo_url) keepUrls.add(m.photo_url)
      if (m.detail_photo_url) keepUrls.add(m.detail_photo_url)
    }
    await removeStorageUrls([target.photo_url, target.detail_photo_url], keepUrls)

    setDeleteTarget(null)
    await fetchMembers()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
            Crew
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Administra los integrantes, sus bios, redes y tema anclado.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
        >
          <Plus className="h-4 w-4" />
          Nuevo integrante
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando integrantes...</p>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Aún no hay integrantes registrados.
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Toca &ldquo;Nuevo integrante&rdquo; para agregar el primero.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex items-start gap-3">
                {member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                    <User className="h-6 w-6" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-bold text-neutral-950 dark:text-white">
                    {member.name}
                  </h2>
                  {member.role && (
                    <p className="truncate text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      {member.role}
                    </p>
                  )}
                  {member.bio && (
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-400">
                      {member.bio}
                    </p>
                  )}

                  {(member.youtube_url || member.facebook_url || member.featured_track_url) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {member.youtube_url && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                          <YoutubeIcon className="h-3 w-3" />
                          YT
                        </span>
                      )}
                      {member.facebook_url && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                          <FacebookIcon className="h-3 w-3" />
                          FB
                        </span>
                      )}
                      {member.featured_track_url && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                          <Disc3 className="h-3 w-3" />
                          {member.featured_track_title || 'Track'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => openEdit(member)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(member)}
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
        title={editingId ? 'Editar integrante' : 'Nuevo integrante'}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Nombre artístico *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onInvalid={(e) => e.preventDefault()}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej. WalDealer"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Rol
            </label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              placeholder="Ej. MC, Beatmaker, DJ..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Bio
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Breve historia o estilo..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <ImageUploadField
            label="Foto de portada (PNG sin fondo)"
            folder="crew"
            value={form.photo_url}
            onChange={(url) => setForm({ ...form, photo_url: url })}
          />

          <ImageUploadField
            label="Foto del modal / detalle (opcional)"
            folder="crew"
            value={form.detail_photo_url}
            onChange={(url) => setForm({ ...form, detail_photo_url: url })}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Instagram (URL o &lt;iframe&gt;)
              </label>
              <input
                type="text"
                value={form.instagram}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="https://instagram.com/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Spotify (URL o &lt;iframe&gt;)
              </label>
              <input
                type="text"
                value={form.spotify}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, spotify: e.target.value })}
                placeholder="https://open.spotify.com/... o <iframe ...>"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <YoutubeIcon className="h-3.5 w-3.5 text-red-600" />
                YouTube (canal)
              </label>
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                placeholder="https://www.youtube.com/@..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <FacebookIcon className="h-3.5 w-3.5 text-blue-600" />
                Facebook (página)
              </label>
              <input
                type="url"
                value={form.facebook_url}
                onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
                placeholder="https://www.facebook.com/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-neutral-200 p-3.5 dark:border-neutral-800">
            <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-300">
              <Disc3 className="h-3.5 w-3.5" />
              Canción destacada anclada (opcional)
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Título / EP / Álbum
                </label>
                <input
                  type="text"
                  value={form.featured_track_title}
                  onChange={(e) => setForm({ ...form, featured_track_title: e.target.value })}
                  placeholder="Ej. Verso 95 — EP Vol. 1"
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Tipo de reproductor
                </label>
                <select
                  value={form.featured_track_type}
                  onChange={(e) => setForm({ ...form, featured_track_type: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
                >
                  <option value="audio">Audio MP3 / Preview</option>
                  <option value="spotify">Enlace de Spotify</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                URL del audio (.mp3) o track de Spotify
              </label>
              <input
                type="url"
                value={form.featured_track_url}
                onChange={(e) => setForm({ ...form, featured_track_url: e.target.value })}
                placeholder="https://.../preview.mp3 o https://open.spotify.com/track/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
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
        title="Eliminar integrante"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          ¿Seguro que quieres eliminar a{' '}
          <strong className="text-neutral-950 dark:text-white">{deleteTarget?.name}</strong>? Esta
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
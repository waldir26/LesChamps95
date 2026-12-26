import { useCallback, useEffect, useState } from 'react'
import {
  Film,
  Image as ImageIcon,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const STORAGE_BUCKET = 'post-media'

function formatPostDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function extractStoragePath(url, bucket = STORAGE_BUCKET) {
  if (!url || typeof url !== 'string') return null

  try {
    const parsed = new URL(url)
    const markers = [
      `/storage/v1/object/public/${bucket}/`,
      `/storage/v1/object/sign/${bucket}/`,
      `/storage/v1/render/image/public/${bucket}/`,
    ]

    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker)
      if (idx !== -1) {
        return decodeURIComponent(parsed.pathname.slice(idx + marker.length))
      }
    }
  } catch {
    const fallbackMarker = `${bucket}/`
    const idx = url.indexOf(fallbackMarker)
    if (idx !== -1) {
      return url.slice(idx + fallbackMarker.length).split('?')[0]
    }
  }

  return null
}

async function removeStorageFiles(mediaItems = []) {
  const paths = Array.from(
    new Set(
      (Array.isArray(mediaItems) ? mediaItems : [])
        .map((item) => extractStoragePath(item?.url, STORAGE_BUCKET))
        .filter(Boolean),
    ),
  )

  if (paths.length === 0) return { removed: 0, error: null }

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(paths)
  return { removed: paths.length, error }
}

export function AdminPosts() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [originalMedia, setOriginalMedia] = useState([])
  const [title, setTitle] = useState('')
  const [authorLabel, setAuthorLabel] = useState('LesChamps95')
  const [body, setBody] = useState('')
  const [existingMedia, setExistingMedia] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])

  const fetchPosts = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message || 'No se pudieron cargar las publicaciones.')
    } else {
      setError('')
      setPosts(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError(fetchError.message || 'No se pudieron cargar las publicaciones.')
        } else {
          setError('')
          setPosts(data || [])
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function resetForm() {
    setEditingId(null)
    setOriginalMedia([])
    setTitle('')
    setAuthorLabel('LesChamps95')
    setBody('')
    setExistingMedia([])
    setSelectedFiles([])
  }

  function handleStartEdit(post) {
    const mediaList = Array.isArray(post.media) ? post.media : []
    setError('')
    setSuccess('')
    setEditingId(post.id)
    setOriginalMedia(mediaList)
    setTitle(post.title || '')
    setAuthorLabel(post.author_label || 'LesChamps95')
    setBody(post.body || '')
    setExistingMedia(mediaList)
    setSelectedFiles([])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleFileChange(event) {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return

    setSelectedFiles((prev) => [...prev, ...files])
    event.target.value = ''
  }

  function removeSelectedFile(indexToRemove) {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove))
  }

  function removeExistingMedia(indexToRemove) {
    setExistingMedia((prev) => prev.filter((_, idx) => idx !== indexToRemove))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setError('Agrega un título para la publicación.')
      return
    }

    setSaving(true)
    const uploadedPaths = []

    try {
      const uploadedMedia = []

      for (const file of selectedFiles) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
        const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        const filePath = `posts/${safeName}`

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
          })

        if (uploadError) {
          throw new Error(`Error al subir ${file.name}: ${uploadError.message}`)
        }

        uploadedPaths.push(filePath)

        const { data: publicUrlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(filePath)

        uploadedMedia.push({
          type: file.type.startsWith('video/') ? 'video' : 'image',
          url: publicUrlData.publicUrl,
        })
      }

      const finalMedia = [...existingMedia, ...uploadedMedia]
      const payload = {
        title: cleanTitle,
        author_label: authorLabel.trim() || 'LesChamps95',
        body: body.trim() || null,
        media: finalMedia,
      }

      if (editingId) {
        const { error: updateError } = await supabase
          .from('posts')
          .update(payload)
          .eq('id', editingId)

        if (updateError) {
          throw new Error(updateError.message)
        }

        const keptUrls = new Set(existingMedia.map((item) => item?.url).filter(Boolean))
        const removedMedia = originalMedia.filter(
          (item) => item?.url && !keptUrls.has(item.url),
        )
        const { error: cleanupError } = await removeStorageFiles(removedMedia)

        setSuccess(
          cleanupError
            ? 'Publicación actualizada (no se pudieron borrar algunos archivos viejos).'
            : 'Publicación actualizada y archivos viejos limpiados.',
        )
      } else {
        const { error: insertError } = await supabase.from('posts').insert(payload)

        if (insertError) {
          throw new Error(insertError.message)
        }
        setSuccess('Publicación creada.')
      }

      resetForm()
      await fetchPosts()
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(uploadedPaths)
      }
      setError(err.message || 'No se pudo guardar la publicación.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(post) {
    const confirmed = window.confirm('¿Eliminar esta publicación?')
    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('posts')
      .delete()
      .eq('id', post.id)

    if (deleteError) {
      setError('No se pudo eliminar la publicación.')
      return
    }

    const { error: cleanupError } = await removeStorageFiles(post.media)

    if (editingId === post.id) {
      resetForm()
    }

    setPosts((prev) => prev.filter((p) => p.id !== post.id))
    setSuccess(
      cleanupError
        ? 'Publicación eliminada (quedó algún archivo pendiente en Storage).'
        : 'Publicación y archivos eliminados.',
    )
  }

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-1">
        <h1 className="font-display text-2xl font-black tracking-tight text-neutral-950 sm:text-3xl dark:text-white">
          Publicaciones
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Crea o edita posts con una o varias imágenes y videos para el inicio.
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          {success}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900"
      >
        {editingId && (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <span>Editando publicación</span>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-amber-100 dark:hover:bg-amber-900/60"
            >
              <X className="h-3.5 w-3.5" />
              Cancelar
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="post-title"
              className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
            >
              Título
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Sesiones en el estudio"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:focus:border-white"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="post-author"
              className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
            >
              Autor
            </label>
            <input
              id="post-author"
              type="text"
              value={authorLabel}
              onChange={(e) => setAuthorLabel(e.target.value)}
              placeholder="LesChamps95"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:focus:border-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="post-body"
            className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
          >
            Descripción (opcional)
          </label>
          <textarea
            id="post-body"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Escribe el texto de la publicación..."
            className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:focus:border-white"
          />
        </div>

        {existingMedia.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
              Archivos actuales
            </p>
            <ul className="flex flex-wrap gap-2">
              {existingMedia.map((item, idx) => (
                <li
                  key={`${item.url}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                >
                  {item.type === 'video' ? (
                    <Film className="h-3.5 w-3.5 text-sky-500" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                  <span>Archivo {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeExistingMedia(idx)}
                    aria-label={`Quitar archivo ${idx + 1}`}
                    className="ml-0.5 rounded-full p-0.5 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-neutral-700 dark:hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-2.5 text-xs font-bold text-neutral-800 transition hover:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-white">
            <Upload className="h-4 w-4" />
            Agregar fotos o videos
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {selectedFiles.length > 0 && (
            <ul className="flex flex-wrap gap-2 pt-1">
              {selectedFiles.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                >
                  {file.type.startsWith('video/') ? (
                    <Film className="h-3.5 w-3.5 text-sky-500" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                  <span className="max-w-[160px] truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeSelectedFile(idx)}
                    aria-label={`Quitar ${file.name}`}
                    className="ml-0.5 rounded-full p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-700 dark:hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-neutral-950"
          >
            {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {saving
              ? editingId
                ? 'Guardando...'
                : 'Publicando...'
              : editingId
                ? 'Guardar cambios'
                : 'Publicar'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          <h2 className="font-display text-lg font-black">Publicaciones recientes</h2>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Cargando...</p>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
            Aún no hay publicaciones.
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => {
              const mediaCount = Array.isArray(post.media) ? post.media.length : 0
              return (
                <article
                  key={post.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-neutral-950 dark:text-white">
                      {post.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {post.author_label || 'LesChamps95'} · {formatPostDate(post.created_at)} ·{' '}
                      {mediaCount} {mediaCount === 1 ? 'archivo' : 'archivos'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(post)}
                      aria-label={`Editar ${post.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      aria-label={`Eliminar ${post.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
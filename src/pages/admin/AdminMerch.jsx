import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, ShoppingBag, Tag, Images, Disc3 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { ImageUploadField } from '../../components/admin/ImageUploadField'

const EMPTY_FORM = {
  name: '',
  category: '',
  variant_mode: 'none', // 'none' | 'sizes' | 'dimensions'
  price: '',
  sizes: '',
  description: '',
  image_url: '',
  images: [],
  in_stock: true,
  cd_3d_enabled: false,
  cd_cover_url: '',
  cd_back_url: '',
  cd_disc_url: '',
  cd_tray_url: '',
}

function getProductImages(item) {
  if (!item) return []
  const urls = []

  if (Array.isArray(item.images)) {
    item.images.forEach((u) => {
      if (typeof u === 'string' && u.trim()) urls.push(u.trim())
    })
  } else if (typeof item.images === 'string' && item.images.trim()) {
    try {
      const parsed = JSON.parse(item.images)
      if (Array.isArray(parsed)) {
        parsed.forEach((u) => {
          if (typeof u === 'string' && u.trim()) urls.push(u.trim())
        })
      }
    } catch {
      item.images
        .split(/[\n,]+/)
        .map((u) => u.trim())
        .filter(Boolean)
        .forEach((u) => urls.push(u))
    }
  }

  if (typeof item.image_url === 'string' && item.image_url.trim()) {
    const cover = item.image_url.trim()
    if (!urls.includes(cover)) urls.unshift(cover)
  }

  return Array.from(new Set(urls))
}

function collectMerchMediaUrls(item) {
  if (!item) return []
  const urls = [...getProductImages(item)]
  for (const field of ['cd_cover_url', 'cd_back_url', 'cd_disc_url', 'cd_tray_url']) {
    const val = typeof item[field] === 'string' ? item[field].trim() : ''
    if (val) urls.push(val)
  }
  return Array.from(new Set(urls))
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

function normalizeSizesForInput(sizes) {
  if (Array.isArray(sizes)) {
    return sizes.map((s) => String(s).trim()).filter(Boolean).join(', ')
  }
  return typeof sizes === 'string' ? sizes : ''
}

function serializeSizes(sizesInput) {
  const list = String(sizesInput || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return list.length > 0 ? list.join(', ') : null
}

function inferVariantMode(category, sizesValue) {
  const cat = String(category || '').toLowerCase()
  const val = String(sizesValue || '').toLowerCase()

  if (
    /\b(sticker|stickers|poster|póster|posters|print|l[aá]mina|parche|banner|medida|medidas)\b/.test(
      cat
    ) ||
    /\d+\s*(x|×)\s*\d+|\b(cm|mm|in|pulg)\b/.test(val)
  ) {
    return 'dimensions'
  }

  if (
    /\b(camisa|camiseta|remera|hoodie|sudadera|gorra|cap|jersey|short|pantal[oó]n|ropa|talla|tallas)\b/.test(
      cat
    )
  ) {
    return 'sizes'
  }

  if (val.trim()) return 'sizes'
  return 'none'
}

export function AdminMerch() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [originalMediaUrls, setOriginalMediaUrls] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const existingCategories = useMemo(() => {
    const map = new Map()
    items.forEach((it) => {
      const raw = String(it?.category || '').trim()
      if (!raw) return
      const key = raw.toLowerCase()
      if (!map.has(key)) map.set(key, raw)
    })
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'es'))
  }, [items])

  const fetchItems = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('merch')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(`No se pudo cargar el catálogo de merch: ${fetchError.message}`)
    } else {
      setError('')
      setItems(data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    supabase
      .from('merch')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError(`No se pudo cargar el catálogo de merch: ${fetchError.message}`)
        } else {
          setError('')
          setItems(data || [])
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

  function openEdit(item) {
    const existingGallery = getProductImages(item)
    const cover = item.image_url || existingGallery[0] || ''
    const extraImages = existingGallery.filter((u) => u !== cover)
    const sizesText = normalizeSizesForInput(item.sizes)
    const categoryText = item.category || ''

    setEditingId(item.id)
    setOriginalMediaUrls(collectMerchMediaUrls(item))
    setForm({
      name: item.name || '',
      category: categoryText,
      variant_mode: inferVariantMode(categoryText, sizesText),
      price: item.price !== null && item.price !== undefined ? String(item.price) : '',
      sizes: sizesText,
      description: item.description || '',
      image_url: cover,
      images: extraImages,
      in_stock: item.in_stock !== false,
      cd_3d_enabled: Boolean(item.cd_3d_enabled),
      cd_cover_url: item.cd_cover_url || cover || '',
      cd_back_url: item.cd_back_url || '',
      cd_disc_url: item.cd_disc_url || '',
      cd_tray_url: item.cd_tray_url || '',
    })
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setOriginalMediaUrls([])
    setForm(EMPTY_FORM)
  }

  function handleCategoryChange(nextCategory) {
    setForm((prev) => {
      const normalized = nextCategory.trim().toLowerCase()
      const matchedItem = items.find(
        (it) => String(it?.category || '').trim().toLowerCase() === normalized
      )
      const nextMode = matchedItem
        ? inferVariantMode(matchedItem.category, matchedItem.sizes)
        : inferVariantMode(nextCategory, prev.sizes)

      return {
        ...prev,
        category: nextCategory,
        variant_mode: nextMode,
        sizes: nextMode === 'none' ? '' : prev.sizes,
      }
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const cleanCategory = (form.category || '').trim()
    if (!cleanCategory) {
      setSaving(false)
      setError('Escribe o selecciona una categoría para el producto.')
      return
    }

    const rawUrls = [(form.image_url || '').trim(), ...(form.images || [])]
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean)
    const galleryUrls = Array.from(new Set(rawUrls))
    const parsedPrice = form.price !== '' ? Number(form.price) : null
    const finalSizes = form.variant_mode === 'none' ? null : serializeSizes(form.sizes)

    const cdEnabled = form.variant_mode === 'none' && Boolean(form.cd_3d_enabled)

    const payload = {
      name: form.name.trim(),
      category: cleanCategory,
      price: parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
      sizes: finalSizes,
      description: (form.description || '').trim() || null,
      image_url: galleryUrls[0] || null,
      images: galleryUrls.length > 0 ? galleryUrls : [],
      in_stock: Boolean(form.in_stock),
      cd_3d_enabled: cdEnabled,
      cd_cover_url: (form.cd_cover_url || '').trim() || galleryUrls[0] || null,
      cd_back_url: (form.cd_back_url || '').trim() || null,
      cd_disc_url: (form.cd_disc_url || '').trim() || null,
      cd_tray_url: (form.cd_tray_url || '').trim() || null,
    }

    const { error: saveError } = editingId
      ? await supabase.from('merch').update(payload).eq('id', editingId)
      : await supabase.from('merch').insert([payload])

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar el producto.')
      return
    }

    if (editingId) {
      const keepUrls = new Set(collectMerchMediaUrls(payload))
      for (const it of items) {
        if (it.id === editingId) continue
        for (const url of collectMerchMediaUrls(it)) {
          keepUrls.add(url)
        }
      }
      await removeStorageUrls(originalMediaUrls, keepUrls)
    }

    closeForm()
    await fetchItems()
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const target = deleteTarget
    const { error: delError } = await supabase
      .from('merch')
      .delete()
      .eq('id', target.id)

    setDeleting(false)

    if (delError) {
      setError(delError.message || 'Error al eliminar el producto.')
      return
    }

    const keepUrls = new Set()
    for (const it of items) {
      if (it.id === target.id) continue
      for (const url of collectMerchMediaUrls(it)) {
        keepUrls.add(url)
      }
    }
    await removeStorageUrls(collectMerchMediaUrls(target), keepUrls)

    setDeleteTarget(null)
    await fetchItems()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
            Merch
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Crea categorías al vuelo y define si cada producto lleva tallas, medidas o ninguna.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
        >
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando productos...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Aún no hay productos registrados.
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Toca &ldquo;Nuevo producto&rdquo; para agregar el primero.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const gallery = getProductImages(item)
            const cover = gallery[0] || item.image_url
            const sizesLabel = normalizeSizesForInput(item.sizes)
            const mode = inferVariantMode(item.category, sizesLabel)

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="space-y-3">
                  <div className="relative">
                    {cover ? (
                      <img
                        src={cover}
                        alt={item.name}
                        className="block h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-44 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                        <ShoppingBag className="h-8 w-8" />
                      </div>
                    )}

                    <div className="absolute right-2 bottom-2 flex items-center gap-1.5">
                      {item.cd_3d_enabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-bold text-neutral-950">
                          <Disc3 className="h-3 w-3" />
                          3D
                        </span>
                      )}
                      {gallery.length > 1 && (
                        <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-neutral-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                          <Images className="h-3 w-3" />
                          {gallery.length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-4">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                        <Tag className="h-3 w-3" />
                        {item.category || 'Sin categoría'}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          item.in_stock !== false
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        }`}
                      >
                        {item.in_stock !== false ? 'Disponible' : 'Agotado'}
                      </span>
                    </div>

                    <h2 className="truncate text-base font-bold text-neutral-950 dark:text-white">
                      {item.name}
                    </h2>

                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono-num font-bold text-neutral-950 dark:text-white">
                        {item.price !== null && item.price !== undefined
                          ? `$${Number(item.price).toFixed(2)}`
                          : 'Precio por definir'}
                      </span>
                      {sizesLabel && (
                        <span className="truncate">
                          {mode === 'dimensions' ? 'Medidas' : 'Tallas'}: {sizesLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mx-4 mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 py-3 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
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
        title={editingId ? 'Editar producto' : 'Nuevo producto'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Nombre del producto *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej. Bienes Y Raíces CD o Hoodie LesChamps95"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Categoría *
              </label>
              <input
                type="text"
                required
                list="merch-categories-list"
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                placeholder="Escribe o crea: CD, Camisa, Sticker..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
              <datalist id="merch-categories-list">
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Precio (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="25.00"
                className="font-mono-num w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Tipo de variación
            </label>
            <select
              value={form.variant_mode}
              onChange={(e) => {
                const nextMode = e.target.value
                setForm((prev) => ({
                  ...prev,
                  variant_mode: nextMode,
                  sizes: nextMode === 'none' ? '' : prev.sizes,
                  cd_3d_enabled: nextMode === 'none' ? prev.cd_3d_enabled : false,
                }))
              }}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            >
              <option value="none">Sin talla ni medida (ej. CD, Vinilo)</option>
              <option value="sizes">Con tallas (ej. Camisa, Hoodie, Gorra)</option>
              <option value="dimensions">Con medidas (ej. Sticker, Póster)</option>
            </select>
          </div>

          {form.variant_mode !== 'none' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {form.variant_mode === 'dimensions'
                  ? 'Medidas disponibles'
                  : 'Tallas disponibles'}
              </label>
              <input
                type="text"
                value={form.sizes}
                onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                placeholder={
                  form.variant_mode === 'dimensions'
                    ? 'Ej. 10x10 cm, 15x15 cm, 45x60 cm'
                    : 'Ej. S, M, L, XL o Ajustable'
                }
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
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
              placeholder="Material, estampado, tracklist, detalles..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <ImageUploadField
            label="Imagen principal (portada)"
            folder="merch"
            value={form.image_url}
            onChange={(url) =>
              setForm((prev) => ({
                ...prev,
                image_url: url,
                cd_cover_url: prev.cd_cover_url || url,
              }))
            }
          />

          <ImageUploadField
            label="Galería adicional (opcional)"
            folder="merch"
            multiple
            values={form.images}
            onChangeMultiple={(imgs) => setForm({ ...form, images: imgs })}
          />

          {form.variant_mode === 'none' && (
            <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/50 p-3.5 dark:border-amber-500/40 dark:bg-amber-950/20">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={form.cd_3d_enabled}
                  onChange={(e) => setForm({ ...form, cd_3d_enabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-neutral-950 dark:accent-amber-400"
                />
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-amber-200">
                  <Disc3 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Activar vista 3D del CD / estuche
                </span>
              </label>

              {form.cd_3d_enabled && (
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <div className="space-y-1">
                    <ImageUploadField
                      label="Portada (Frente)"
                      folder="merch/cd"
                      value={form.cd_cover_url}
                      onChange={(url) => setForm({ ...form, cd_cover_url: url })}
                    />
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Exterior del folleto
                    </p>
                  </div>

                  <div className="space-y-1">
                    <ImageUploadField
                      label="Contraportada"
                      folder="merch/cd"
                      value={form.cd_back_url}
                      onChange={(url) => setForm({ ...form, cd_back_url: url })}
                    />
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Interior izquierdo al abrir
                    </p>
                  </div>

                  <div className="space-y-1">
                    <ImageUploadField
                      label="Disco CD"
                      folder="merch/cd"
                      value={form.cd_disc_url}
                      onChange={(url) => setForm({ ...form, cd_disc_url: url })}
                    />
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Etiqueta circular del disco
                    </p>
                  </div>

                  <div className="space-y-1">
                    <ImageUploadField
                      label="Portada Trasera"
                      folder="merch/cd"
                      value={form.cd_tray_url}
                      onChange={(url) => setForm({ ...form, cd_tray_url: url })}
                    />
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Lista de canciones (atrás)
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 px-3.5 py-2.5 dark:border-neutral-800">
            <input
              type="checkbox"
              checked={form.in_stock}
              onChange={(e) => setForm({ ...form, in_stock: e.target.checked })}
              className="h-4 w-4 rounded accent-neutral-950 dark:accent-white"
            />
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Disponible en stock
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
        title="Eliminar producto"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          ¿Seguro que quieres eliminar{' '}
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
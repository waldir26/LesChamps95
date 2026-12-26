import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import {
  ShoppingBag,
  Tag,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Images,
  Disc3,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

const CdJewelCase3D = lazy(() =>
  import('../../components/merch/CdJewelCase3D').then((m) => ({
    default: m.CdJewelCase3D,
  }))
)

const PAGE_SIZE = 8

function normalizeCategory(value) {
  return (value || '').trim().toLowerCase()
}

function formatCategoryLabel(value) {
  const clean = (value || '').trim()
  if (!clean) return 'General'
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

function parseSizes(sizesText) {
  if (!sizesText) return []
  if (Array.isArray(sizesText)) {
    return sizesText.map((s) => String(s).trim()).filter(Boolean)
  }
  return String(sizesText)
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function isDimensionsVariant(category, sizesList) {
  const cat = normalizeCategory(category)
  const joined = (sizesList || []).join(' ').toLowerCase()
  return (
    /\b(sticker|stickers|poster|póster|posters|print|l[aá]mina|parche|banner|medida|medidas)\b/.test(
      cat
    ) || /\d+\s*(x|×)\s*\d+|\b(cm|mm|in|pulg)\b/.test(joined)
  )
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

function buildWhatsAppUrl(phone, item, selectedSize, usesDimensions) {
  const cleanPhone = (phone || '').replace(/\D/g, '')
  const priceText =
    item.price !== null && item.price !== undefined
      ? ` ($${Number(item.price).toFixed(2)})`
      : ''
  const variantLabel = usesDimensions ? 'Medida' : 'Talla'
  const sizeText = selectedSize ? ` - ${variantLabel} ${selectedSize}` : ''
  const message = `Hola LesChamps95, quiero pedir: ${item.name}${sizeText}${priceText}.`

  if (!cleanPhone) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
}

export function Merch() {
  const [items, setItems] = useState([])
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [category, setCategory] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [page, setPage] = useState(1)

  const [selectedItem, setSelectedItem] = useState(null)
  const [selectedSize, setSelectedSize] = useState('')
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [viewMode, setViewMode] = useState('gallery') // 'gallery' | '3d'
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase.from('merch').select('*').order('created_at', { ascending: false }),
      supabase.from('site_settings').select('whatsapp').limit(1).maybeSingle(),
    ]).then(([merchRes, settingsRes]) => {
      if (!active) return
      if (merchRes.error) {
        setError('No se pudo cargar el catálogo de merch.')
      } else {
        setError('')
        setItems(merchRes.data || [])
      }
      setWhatsappNumber(settingsRes.data?.whatsapp || '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  const modalImages = useMemo(() => getProductImages(selectedItem), [selectedItem])

  useEffect(() => {
    if (!lightboxOpen) return

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setLightboxOpen(false)
      } else if (e.key === 'ArrowLeft' && modalImages.length > 1) {
        setActiveImageIndex((prev) => (prev - 1 + modalImages.length) % modalImages.length)
      } else if (e.key === 'ArrowRight' && modalImages.length > 1) {
        setActiveImageIndex((prev) => (prev + 1) % modalImages.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxOpen, modalImages.length])

  const categories = useMemo(() => {
    const map = new Map()
    items.forEach((item) => {
      const key = normalizeCategory(item.category)
      if (!key) return
      if (!map.has(key)) {
        map.set(key, formatCategoryLabel(item.category))
      }
    })
    return [
      { id: 'all', label: 'Todos' },
      ...Array.from(map.entries()).map(([id, label]) => ({ id, label })),
    ]
  }, [items])

  const activeCategory = useMemo(() => {
    if (category === 'all') return 'all'
    return categories.some((c) => c.id === category) ? category : 'all'
  }, [categories, category])

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCat =
        activeCategory === 'all' || normalizeCategory(item.category) === activeCategory
      const matchesStock = !onlyInStock || item.in_stock !== false
      return matchesCat && matchesStock
    })
  }, [items, activeCategory, onlyInStock])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredItems.slice(start, start + PAGE_SIZE)
  }, [filteredItems, currentPage])

  const pageNumbers = useMemo(() => {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }, [totalPages])

  function handleCategoryChange(catId) {
    setCategory(catId)
    setPage(1)
  }

  function handleToggleStock() {
    setOnlyInStock((prev) => !prev)
    setPage(1)
  }

  function handlePageChange(nextPage) {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openProduct(item) {
    const sizes = parseSizes(item.sizes)
    setSelectedItem(item)
    setSelectedSize(sizes[0] || '')
    setActiveImageIndex(0)
    setViewMode('gallery')
    setLightboxOpen(false)
  }

  function closeProductModal() {
    setLightboxOpen(false)
    setViewMode('gallery')
    setSelectedItem(null)
    setActiveImageIndex(0)
  }

  function prevImage() {
    if (modalImages.length <= 1) return
    setActiveImageIndex((prev) => (prev - 1 + modalImages.length) % modalImages.length)
  }

  function nextImage() {
    if (modalImages.length <= 1) return
    setActiveImageIndex((prev) => (prev + 1) % modalImages.length)
  }

  const modalSizes = selectedItem ? parseSizes(selectedItem.sizes) : []
  const modalUsesDimensions = selectedItem
    ? isDimensionsVariant(selectedItem.category, modalSizes)
    : false
  const hasCd3D = Boolean(selectedItem?.cd_3d_enabled)
  const safeImageIndex =
    modalImages.length > 0 ? Math.min(activeImageIndex, modalImages.length - 1) : 0
  const currentImageUrl = modalImages[safeImageIndex] || ''

  return (
    <div className="space-y-8 pb-6">
      {/* Encabezado */}
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Merch
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Prendas, ediciones físicas y accesorios de LesChamps95. Pedidos directos por WhatsApp.
          </p>
        </div>

        {/* Filtros dinámicos según lo creado en el panel admin */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {categories.length > 1 && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      activeCategory === cat.id
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleStock}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                onlyInStock
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
              }`}
            >
              Solo disponibles
            </button>
          </div>
        )}
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando catálogo...</p>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            No hay productos en esta selección.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Grid 2x2 en móvil, 4 columnas en PC */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {paginatedItems.map((item) => {
              const available = item.in_stock !== false
              const gallery = getProductImages(item)
              const galleryCount = gallery.length
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openProduct(item)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                    {galleryCount > 0 ? (
                      <img
                        src={gallery[0]}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-neutral-400">
                        <ShoppingBag className="h-9 w-9" />
                      </div>
                    )}

                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        available
                          ? 'bg-emerald-500/95 text-white'
                          : 'bg-neutral-950/85 text-neutral-200'
                      }`}
                    >
                      {available ? 'Disponible' : 'Agotado'}
                    </span>

                    {(item.cd_3d_enabled || galleryCount > 1) && (
                      <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                        {item.cd_3d_enabled && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-bold text-neutral-950 backdrop-blur-sm">
                            <Disc3 className="h-2.5 w-2.5" />
                            3D
                          </span>
                        )}

                        {galleryCount > 1 && (
                          <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-neutral-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                            <Images className="h-2.5 w-2.5" />
                            {galleryCount}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      {item.category && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                          <Tag className="h-3 w-3" />
                          {formatCategoryLabel(item.category)}
                        </span>
                      )}
                      <h2 className="mt-0.5 truncate text-sm font-bold text-neutral-950 dark:text-white">
                        {item.name}
                      </h2>
                    </div>

                    <p className="font-mono-num mt-2 text-sm font-bold text-neutral-950 dark:text-white">
                      {item.price !== null && item.price !== undefined
                        ? `$${Number(item.price).toFixed(2)}`
                        : 'Consultar'}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Paginación numérica */}
          {totalPages > 1 && (
            <nav
              className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
              aria-label="Paginación de productos"
            >
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-white"
                aria-label="Página anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {pageNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePageChange(num)}
                  className={`font-mono-num inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-xs font-bold transition ${
                    num === currentPage
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-white'
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-white"
                aria-label="Página siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      )}

      {/* Modal de detalle + visor 3D opcional + galería + compra por WhatsApp */}
      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={closeProductModal}
        title={selectedItem?.name || 'Detalle del producto'}
      >
        {selectedItem && (
          <div className="space-y-4">
            {hasCd3D && (
              <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-800 dark:bg-neutral-950">
                <button
                  type="button"
                  onClick={() => setViewMode('gallery')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === 'gallery'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <Images className="h-3.5 w-3.5" />
                  Galería
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false)
                    setViewMode('3d')
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === '3d'
                      ? 'bg-amber-400 text-neutral-950'
                      : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <Disc3 className="h-3.5 w-3.5" />
                  Vista 3D
                </button>
              </div>
            )}

            {hasCd3D && viewMode === '3d' ? (
              <Suspense
                fallback={
                  <div className="flex h-72 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-950 text-xs font-semibold text-neutral-400">
                    Cargando estuche 3D...
                  </div>
                }
              >
                <CdJewelCase3D
                  coverUrl={selectedItem.cd_cover_url || selectedItem.image_url}
                  backUrl={selectedItem.cd_back_url}
                  discUrl={selectedItem.cd_disc_url}
                  trayUrl={selectedItem.cd_tray_url}
                  title={selectedItem.name}
                />
              </Suspense>
            ) : currentImageUrl ? (
              <div className="space-y-2.5">
                <div className="group relative -mx-4 aspect-square max-h-96 w-[calc(100%+2rem)] overflow-hidden bg-neutral-100 sm:-mx-6 sm:w-[calc(100%+3rem)] dark:bg-neutral-950">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="block h-full w-full cursor-zoom-in"
                    aria-label="Ver imagen completa"
                  >
                    <img
                      src={currentImageUrl}
                      alt={`${selectedItem.name} - foto ${safeImageIndex + 1}`}
                      className="block h-full w-full object-cover"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-neutral-950/80 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm transition hover:bg-neutral-950"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Ver completa
                  </button>

                  {modalImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevImage}
                        className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded-full bg-neutral-950/75 p-1.5 text-white backdrop-blur-sm transition hover:bg-neutral-950"
                        aria-label="Foto anterior"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={nextImage}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-neutral-950/75 p-1.5 text-white backdrop-blur-sm transition hover:bg-neutral-950"
                        aria-label="Foto siguiente"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <span className="font-mono-num absolute top-3 left-3 rounded-full bg-neutral-950/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        {safeImageIndex + 1} / {modalImages.length}
                      </span>
                    </>
                  )}
                </div>

                {modalImages.length > 1 && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {modalImages.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                          idx === safeImageIndex
                            ? 'border-neutral-950 dark:border-white'
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${selectedItem.name} miniatura ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-xl font-bold text-neutral-950 dark:text-white">
                {selectedItem.price !== null && selectedItem.price !== undefined
                  ? `$${Number(selectedItem.price).toFixed(2)}`
                  : 'Precio por consultar'}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                  selectedItem.in_stock !== false
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                }`}
              >
                {selectedItem.in_stock !== false ? 'Disponible' : 'Agotado'}
              </span>
            </div>

            {selectedItem.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {selectedItem.description}
              </p>
            )}

            {modalSizes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  {modalUsesDimensions ? 'Selecciona medida' : 'Selecciona talla'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {modalSizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                        selectedSize === size
                          ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                          : 'border-neutral-200 text-neutral-700 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2">
              <a
                href={buildWhatsAppUrl(whatsappNumber, selectedItem, selectedSize, modalUsesDimensions)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Pedir por WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Lightbox a pantalla completa con todas las fotos */}
      {lightboxOpen && currentImageUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Galería completa de ${selectedItem?.name || 'producto'}`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-num text-xs font-bold text-neutral-300">
              {selectedItem?.name} · {safeImageIndex + 1} / {modalImages.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
              aria-label="Cerrar visor"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden py-4">
            <img
              src={currentImageUrl}
              alt={`${selectedItem?.name} - vista completa ${safeImageIndex + 1}`}
              className="max-h-full max-w-full object-contain"
            />

            {modalImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  className="absolute left-2 rounded-full bg-white/15 p-3 text-white transition hover:bg-white/25"
                  aria-label="Imagen anterior"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-2 rounded-full bg-white/15 p-3 text-white transition hover:bg-white/25"
                  aria-label="Imagen siguiente"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {modalImages.length > 1 && (
            <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto pb-1">
              {modalImages.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    idx === safeImageIndex
                      ? 'border-white'
                      : 'border-transparent opacity-50 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`Miniatura ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
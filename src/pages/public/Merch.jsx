import { useEffect, useMemo, useState } from 'react'
import { ShoppingBag, Tag, MessageCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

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
  return sizesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function buildWhatsAppUrl(phone, item, selectedSize) {
  const cleanPhone = (phone || '').replace(/\D/g, '')
  const priceText =
    item.price !== null && item.price !== undefined
      ? ` ($${Number(item.price).toFixed(2)})`
      : ''
  const sizeText = selectedSize ? ` - Talla ${selectedSize}` : ''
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

  const [selectedItem, setSelectedItem] = useState(null)
  const [selectedSize, setSelectedSize] = useState('')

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

  function openProduct(item) {
    const sizes = parseSizes(item.sizes)
    setSelectedItem(item)
    setSelectedSize(sizes[0] || '')
  }

  const modalSizes = selectedItem ? parseSizes(selectedItem.sizes) : []

  return (
    <div className="space-y-8 pb-6">
      {/* Encabezado */}
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Merch
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Prendas y accesorios oficiales de LesChamps95. Pedidos directos por WhatsApp.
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
                    onClick={() => setCategory(cat.id)}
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
              onClick={() => setOnlyInStock((prev) => !prev)}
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const available = item.in_stock !== false
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openProduct(item)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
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
      )}

      {/* Modal de detalle + compra por WhatsApp */}
      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name || 'Detalle del producto'}
      >
        {selectedItem && (
          <div className="space-y-4">
            {selectedItem.image_url && (
              <img
                src={selectedItem.image_url}
                alt={selectedItem.name}
                className="aspect-square max-h-80 w-full rounded-xl object-cover bg-neutral-100 dark:bg-neutral-950"
              />
            )}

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
                  Selecciona talla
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
                href={buildWhatsAppUrl(whatsappNumber, selectedItem, selectedSize)}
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
    </div>
  )
}
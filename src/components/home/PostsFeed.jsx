import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Film, Newspaper, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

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

function CrewLogoMark({ className = 'h-9 w-9' }) {
  const [lightIdx, setLightIdx] = useState(0)
  const [darkIdx, setDarkIdx] = useState(0)
  const [hideAll, setHideAll] = useState(false)

  const lightCandidates = ['/logo-oscuro.png', '/logo-oscruo.png', '/logo-leschamps95.jpg']
  const darkCandidates = ['/logo-blanco.png', '/logo-leschamps95.jpg']

  if (hideAll) return null

  return (
    <span className={`relative inline-flex shrink-0 overflow-hidden rounded-full ${className}`}>
      <img
        src={lightCandidates[lightIdx]}
        alt="LesChamps95"
        onError={() => {
          if (lightIdx + 1 < lightCandidates.length) {
            setLightIdx((i) => i + 1)
          } else if (darkIdx + 1 >= darkCandidates.length) {
            setHideAll(true)
          }
        }}
        className="block h-full w-full object-cover dark:hidden"
      />
      <img
        src={darkCandidates[darkIdx]}
        alt="LesChamps95"
        onError={() => {
          if (darkIdx + 1 < darkCandidates.length) {
            setDarkIdx((i) => i + 1)
          } else if (lightIdx + 1 >= lightCandidates.length) {
            setHideAll(true)
          }
        }}
        className="hidden h-full w-full object-cover dark:block"
      />
    </span>
  )
}

function MediaTile({ item, title, mode = 'cover', className = '', overlay = null, onClick }) {
  if (!item) return null
  const isVideo = item.type === 'video'
  const fitClass = mode === 'contain' ? 'object-contain' : 'object-cover'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative block h-full w-full overflow-hidden bg-neutral-950 focus:outline-none ${className}`}
    >
      {isVideo ? (
        <video
          src={item.url}
          playsInline
          preload="metadata"
          muted
          className={`h-full w-full ${fitClass} transition duration-300 group-hover:scale-[1.01]`}
        />
      ) : (
        <img
          src={item.url}
          alt={title || 'Publicación'}
          loading="lazy"
          decoding="async"
          className={`h-full w-full ${fitClass} transition duration-300 group-hover:scale-[1.01]`}
        />
      )}

      {isVideo && (
        <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
          <Film className="h-3 w-3" />
          Video
        </span>
      )}

      {overlay}
    </button>
  )
}

function PostMediaCollage({ items = [], title, onOpenLightbox }) {
  if (!Array.isArray(items) || items.length === 0) return null

  if (items.length === 1) {
    return (
      <div className="flex max-h-[540px] w-full items-center justify-center bg-neutral-950">
        <MediaTile
          item={items[0]}
          title={title}
          mode="contain"
          className="max-h-[540px]"
          onClick={() => onOpenLightbox(0)}
        />
      </div>
    )
  }

  if (items.length === 2) {
    return (
      <div className="grid h-[260px] w-full grid-cols-2 gap-0.5 bg-neutral-900 sm:h-[300px]">
        <MediaTile item={items[0]} title={title} onClick={() => onOpenLightbox(0)} />
        <MediaTile item={items[1]} title={title} onClick={() => onOpenLightbox(1)} />
      </div>
    )
  }

  const extraCount = items.length - 3

  return (
    <div className="grid h-[300px] w-full grid-cols-2 grid-rows-2 gap-0.5 bg-neutral-900 sm:h-[340px]">
      <MediaTile
        item={items[0]}
        title={title}
        className="row-span-2"
        onClick={() => onOpenLightbox(0)}
      />
      <MediaTile item={items[1]} title={title} onClick={() => onOpenLightbox(1)} />
      <MediaTile
        item={items[2]}
        title={title}
        onClick={() => onOpenLightbox(2)}
        overlay={
          items.length === 3 ? null : (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 text-xl font-black text-white">
              +{extraCount}
            </div>
          )
        }
      />
    </div>
  )
}

function LightboxModal({ post, initialIndex, onClose }) {
  const items = Array.isArray(post?.media) ? post.media : []
  const [index, setIndex] = useState(initialIndex || 0)

  if (!post || items.length === 0) return null
  const current = items[index] || items[0]
  const formattedDate = formatPostDate(post.created_at)

  function prev() {
    setIndex((i) => (i === 0 ? items.length - 1 : i - 1))
  }

  function next() {
    setIndex((i) => (i === items.length - 1 ? 0 : i + 1))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b0e14] text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <CrewLogoMark className="h-8 w-8 border border-white/15" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{post.title}</p>
              <p className="text-[11px] text-neutral-400">
                {post.author_label || 'LesChamps95'}
                {formattedDate ? ` · ${formattedDate}` : ''} · {index + 1} / {items.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            className="rounded-xl p-1.5 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-black">
          {current.type === 'video' ? (
            <video
              key={current.url}
              src={current.url}
              controls
              autoPlay
              playsInline
              className="max-h-[70vh] w-full object-contain"
            />
          ) : (
            <img
              src={current.url}
              alt={post.title}
              className="max-h-[70vh] w-full object-contain"
            />
          )}

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Anterior"
                className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Siguiente"
                className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {post.body && (
          <p className="border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">
            {post.body}
          </p>
        )}
      </div>
    </div>
  )
}

export function PostsFeed() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    let active = true

    supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12)
      .then(({ data, error }) => {
        if (!active) return
        if (!error) setPosts(data || [])
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <section className="space-y-2">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5" />
          <h2 className="font-display text-xl font-black sm:text-2xl">Publicaciones</h2>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Aquí cae lo que subimos al tiro: fotos, clips y avisos del colectivo.
        </p>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando...</p>
      </section>
    )
  }

  if (posts.length === 0) return null

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5" />
          <h2 className="font-display text-xl font-black sm:text-2xl">Publicaciones</h2>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 sm:text-sm">
          Aquí cae lo que subimos al tiro: fotos, clips y avisos del colectivo.
        </p>
      </div>

      <div className="mx-auto w-full max-w-[580px] space-y-5">
        {posts.map((post) => {
          const formattedDate = formatPostDate(post.created_at)
          return (
            <article
              key={post.id}
              style={{ contentVisibility: 'auto', containIntrinsicSize: '420px' }}
              className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm dark:border-white/10 dark:bg-[#0d1018]"
            >
              <div className="flex items-center gap-3 px-4 py-3">
                <CrewLogoMark className="h-9 w-9 border border-neutral-200 dark:border-white/15" />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-black text-neutral-950 dark:text-white">
                    {post.title}
                  </h3>
                  <p className="truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {post.author_label || 'LesChamps95'}
                    {formattedDate ? ` · ${formattedDate}` : ''}
                  </p>
                </div>
              </div>

              {post.body && (
                <p className="whitespace-pre-line px-4 pb-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {post.body}
                </p>
              )}

              <PostMediaCollage
                items={post.media}
                title={post.title}
                onOpenLightbox={(idx) => setLightbox({ post, index: idx })}
              />
            </article>
          )
        })}
      </div>

      {lightbox && (
        <LightboxModal
          key={`${lightbox.post.id}-${lightbox.index}`}
          post={lightbox.post}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  )
}
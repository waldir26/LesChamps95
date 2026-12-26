import { useEffect, useMemo, useRef, useState } from 'react'
import { Disc3, Calendar, ListMusic, Sparkles, User } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { SpotifyIcon, YoutubeIcon } from '../../components/common/BrandIcons'

function parseDateOnly(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    const [, y, m, d] = match
    const date = new Date(Number(y), Number(m) - 1, Number(d))
    return Number.isNaN(date.getTime()) ? null : date
  }
  const fallback = new Date(dateStr)
  return Number.isNaN(fallback.getTime()) ? null : fallback
}

function useCountdown(targetDate) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!targetDate) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  return useMemo(() => {
    if (!targetDate) return null
    const parsed = parseDateOnly(targetDate)
    if (!parsed) return null
    const end = parsed.getTime()
    const diff = end - now
    if (diff <= 0) return null

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
    const minutes = Math.floor((diff / (1000 * 60)) % 60)
    const seconds = Math.floor((diff / 1000) % 60)

    return { days, hours, minutes, seconds }
  }, [targetDate, now])
}

function parseIframeAttributes(input) {
  if (!input || typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!/<iframe/i.test(trimmed)) return null

  const srcMatch = trimmed.match(/\ssrc=["']([^"']+)["']/i)
  if (!srcMatch) return null

  const heightMatch = trimmed.match(/\sheight=["']?(\d+)["']?/i)
  const allowMatch = trimmed.match(/\sallow=["']([^"']+)["']/i)

  return {
    src: srcMatch[1].trim(),
    height: heightMatch ? Number(heightMatch[1]) : 352,
    allow:
      allowMatch?.[1] ||
      'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',
  }
}

function extractInputValue(input) {
  if (!input || typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null

  const iframeAttrs = parseIframeAttributes(trimmed)
  return iframeAttrs ? iframeAttrs.src : trimmed
}

function getSpotifyEmbedUrl(input) {
  const raw = extractInputValue(input)
  if (!raw || !raw.includes('open.spotify.com')) return null
  try {
    const parsed = new URL(raw)
    if (parsed.pathname.includes('/embed/')) return raw
    const normalizedPath = parsed.pathname
      .replace(/^\/intl-[a-z]{2}(-[a-z]{2})?\//i, '/')
      .replace(/\/+$/, '')
    const match = normalizedPath.match(
      /^\/(playlist|album|track|episode|show|artist)\/([a-zA-Z0-9]+)$/
    )
    if (!match) return raw
    const [, kind, id] = match
    const si = parsed.searchParams.get('si')
    const siParam = si ? `&si=${encodeURIComponent(si)}` : ''
    return `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0${siParam}`
  } catch {
    return raw
  }
}

function getSpotifySectionHeading(embedUrl, youtubeUrl) {
  if (embedUrl) {
    if (embedUrl.includes('/embed/playlist/')) return 'Playlist'
    if (embedUrl.includes('/embed/album/')) return 'Álbum'
    if (embedUrl.includes('/embed/track/')) return 'Track'
    if (embedUrl.includes('/embed/artist/')) return 'Top tracks'
    return 'Spotify'
  }
  if (youtubeUrl) return 'YouTube'
  return 'Catálogo'
}

function getYouTubeEmbedUrl(input) {
  const raw = extractInputValue(input)
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '')
      return id ? `https://www.youtube.com/embed/${id}` : null
    }
    const listId = parsed.searchParams.get('list')
    if (listId) {
      return `https://www.youtube.com/embed/videoseries?list=${listId}`
    }
    const videoId = parsed.searchParams.get('v')
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return raw
    }
    return null
  } catch {
    return null
  }
}

function normalizeType(value) {
  return (value || '').trim().toLowerCase()
}

function formatTypeLabel(value) {
  const clean = (value || '').trim()
  if (!clean) return 'Single'
  return clean.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDate(dateStr) {
  if (!dateStr) return 'Fecha por confirmar'
  const parsed = parseDateOnly(dateStr)
  if (!parsed) return dateStr
  return parsed.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getReleaseGallery(release) {
  if (!release) return []
  const items = []

  if (release.cover_url) {
    items.push({ label: 'Portada', url: release.cover_url })
  }

  const backCandidate =
    release.back_cover_url ||
    release.back_url ||
    release.rear_cover_url ||
    release.cover_back_url ||
    null

  if (backCandidate && backCandidate !== release.cover_url) {
    items.push({ label: 'Trasera', url: backCandidate })
  }

  const extraArrays = [release.gallery_urls, release.images]
  extraArrays.forEach((arr) => {
    if (!Array.isArray(arr)) return
    arr.forEach((url, idx) => {
      if (typeof url !== 'string' || !url.trim()) return
      const clean = url.trim()
      if (items.some((i) => i.url === clean)) return
      items.push({ label: `Foto ${idx + 1}`, url: clean })
    })
  })

  return items
}

function SpotifyArtistFrame({ src, height, allow }) {
  const DESIGN_WIDTH = 520
  const wrapRef = useRef(null)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  )
  const [mobileScale, setMobileScale] = useState(1)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640)
    }
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    if (!isMobile) return
    const el = wrapRef.current
    if (!el) return

    const update = () => {
      const w = el.clientWidth
      if (w > 0) {
        setMobileScale(Math.min(1, w / DESIGN_WIDTH))
      }
    }

    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update)
    const rafId = requestAnimationFrame(update)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [isMobile])

  const scale = isMobile ? mobileScale : 1

  if (!isMobile) {
    return (
      <div className="w-full">
        <iframe
          key={src}
          data-testid="embed-iframe"
          title="Spotify"
          src={src}
          width="100%"
          height={height}
          frameBorder="0"
          allowFullScreen
          allow={
            allow ||
            'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
          }
          loading="lazy"
          style={{
            width: '100%',
            height: `${height}px`,
            border: 0,
            borderRadius: '12px',
            display: 'block',
          }}
        />
      </div>
    )
  }

  const scaledHeight = height * scale

  return (
    <div
      ref={wrapRef}
      className="w-full overflow-hidden rounded-xl"
      style={{ height: `${scaledHeight}px` }}
    >
      <iframe
        key={src}
        data-testid="embed-iframe"
        title="Spotify"
        src={src}
        width={DESIGN_WIDTH}
        height={height}
        frameBorder="0"
        allowFullScreen
        allow={
          allow ||
          'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
        }
        loading="lazy"
        style={{
          width: `${DESIGN_WIDTH}px`,
          height: `${height}px`,
          border: 0,
          borderRadius: '12px',
          display: 'block',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      />
    </div>
  )
}

export function Music() {
  const [releases, setReleases] = useState([])
  const [artists, setArtists] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [typeFilter, setTypeFilter] = useState('all')
  const [activePlaylistId, setActivePlaylistId] = useState('crew')
  const [selectedRelease, setSelectedRelease] = useState(null)
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase
        .from('releases')
        .select('*')
        .order('is_upcoming', { ascending: false })
        .order('release_date', { ascending: false }),
      supabase.from('artists').select('*').order('created_at', { ascending: true }),
      supabase.from('site_settings').select('*').limit(1).maybeSingle(),
    ]).then(([relRes, artRes, setRes]) => {
      if (!active) return
      if (relRes.error) {
        setError('No se pudieron cargar los lanzamientos.')
      } else {
        setError('')
        setReleases(relRes.data || [])
      }
      setArtists(artRes.data || [])
      setSettings(setRes.data || null)
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  const featuredRelease = useMemo(
    () => releases.find((r) => r.is_upcoming) || releases[0] || null,
    [releases]
  )
  const countdown = useCountdown(
    featuredRelease?.is_upcoming ? featuredRelease.release_date : null
  )

  const playlistTabs = useMemo(() => {
    const tabs = []

    const crewPlaylist = settings?.playlist_url || settings?.spotify || null
    const crewYoutube = settings?.youtube_playlist_url || settings?.youtube || null
    if (crewPlaylist || crewYoutube) {
      tabs.push({
        id: 'crew',
        label: settings?.crew_name || 'LesChamps95',
        isCrew: true,
        spotify: crewPlaylist,
        youtube: crewYoutube,
      })
    }

    artists.forEach((artist) => {
      const spotify = artist.playlist_url || artist.spotify_url || artist.spotify || null
      const youtube = artist.youtube_playlist_url || artist.youtube_url || artist.youtube || null
      if (!spotify && !youtube) return
      tabs.push({
        id: `artist-${artist.id}`,
        label: artist.name,
        isCrew: false,
        photo_url: artist.photo_url || null,
        spotify,
        youtube,
      })
    })

    return tabs
  }, [settings, artists])

  const currentTab = useMemo(() => {
    if (playlistTabs.length === 0) return null
    return playlistTabs.find((t) => t.id === activePlaylistId) || playlistTabs[0]
  }, [playlistTabs, activePlaylistId])

  const currentIframeAttrs = parseIframeAttributes(currentTab?.spotify)
  const currentSpotifyEmbed =
    currentIframeAttrs?.src || getSpotifyEmbedUrl(currentTab?.spotify)
  const currentYouTubeEmbed = getYouTubeEmbedUrl(currentTab?.youtube)
  const currentSpotifyHeight = currentIframeAttrs?.height || 352
  const sectionHeading = getSpotifySectionHeading(
    currentSpotifyEmbed,
    currentYouTubeEmbed
  )

  const releaseTypes = useMemo(() => {
    const map = new Map()
    releases.forEach((r) => {
      const key = normalizeType(r.type)
      if (!key) return
      if (!map.has(key)) map.set(key, formatTypeLabel(r.type))
    })
    return [
      { id: 'all', label: 'Todos' },
      ...Array.from(map.entries()).map(([id, label]) => ({ id, label })),
    ]
  }, [releases])

  const activeTypeFilter = useMemo(() => {
    if (typeFilter === 'all') return 'all'
    return releaseTypes.some((t) => t.id === typeFilter) ? typeFilter : 'all'
  }, [releaseTypes, typeFilter])

  const filteredReleases = useMemo(() => {
    if (activeTypeFilter === 'all') return releases
    return releases.filter((r) => normalizeType(r.type) === activeTypeFilter)
  }, [releases, activeTypeFilter])

  const modalGallery = useMemo(
    () => getReleaseGallery(selectedRelease),
    [selectedRelease]
  )
  const activeGalleryItem = modalGallery[activeGalleryIdx] || modalGallery[0] || null

  const modalSpotifyExternalUrl = extractInputValue(selectedRelease?.spotify_url)
  const modalYouTubeExternalUrl = extractInputValue(selectedRelease?.youtube_url)

  function openReleaseModal(release) {
    setSelectedRelease(release)
    setActiveGalleryIdx(0)
  }

  return (
    <div className="w-full space-y-11 pb-8">
      <section className="flex flex-col gap-1 border-b border-neutral-200/80 pb-5 dark:border-white/10">
        <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
          Música &amp; Catálogo
        </h1>
        <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Lanzamientos oficiales y selección de la crew y cada integrante.
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {featuredRelease && (
        <section className="relative overflow-hidden rounded-[28px] border border-white/12 bg-gradient-to-br from-[#10141f] via-[#090b10] to-[#050608] text-white shadow-[0_26px_70px_rgba(0,0,0,0.5)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-12 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
          />

          <div className="relative z-10 grid gap-7 p-6 sm:p-8 md:grid-cols-12 md:items-center">
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-200">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                {featuredRelease.is_upcoming ? 'Próximo estreno' : 'Último lanzamiento'}
              </div>

              <div>
                <h2 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
                  {featuredRelease.title}
                </h2>
                {featuredRelease.artist && (
                  <p className="mt-1.5 text-sm font-semibold text-zinc-300">
                    {featuredRelease.artist}
                  </p>
                )}
              </div>

              {featuredRelease.description && (
                <p className="max-w-xl text-sm leading-relaxed text-zinc-400">
                  {featuredRelease.description}
                </p>
              )}

              {featuredRelease.is_upcoming && countdown && (
                <div className="grid max-w-sm grid-cols-4 gap-2 pt-1">
                  {[
                    ['Días', countdown.days],
                    ['Hrs', countdown.hours],
                    ['Min', countdown.minutes],
                    ['Seg', countdown.seconds],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-center"
                    >
                      <p className="font-mono-num text-xl font-bold sm:text-2xl">
                        {String(value).padStart(2, '0')}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-2">
                {featuredRelease.spotify_url && (
                  <a
                    href={extractInputValue(featuredRelease.spotify_url) || featuredRelease.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2.5 text-sm font-bold text-neutral-950 transition hover:bg-[#1ed760] active:scale-[0.98]"
                  >
                    <SpotifyIcon className="h-4 w-4 text-neutral-950" />
                    Spotify
                  </a>
                )}
                {featuredRelease.youtube_url && (
                  <a
                    href={extractInputValue(featuredRelease.youtube_url) || featuredRelease.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-red-500/60 hover:bg-red-500/15 active:scale-[0.98]"
                  >
                    <YoutubeIcon className="h-4 w-4 text-[#FF0000]" />
                    YouTube
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="relative mx-auto max-w-sm">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-2 rounded-[26px] border border-white/10 bg-white/[0.03]"
                />
                {featuredRelease.cover_url ? (
                  <img
                    src={featuredRelease.cover_url}
                    alt={featuredRelease.title}
                    className="relative aspect-square w-full rounded-2xl border border-white/15 object-cover shadow-[0_22px_50px_rgba(0,0,0,0.7)]"
                  />
                ) : (
                  <div className="relative flex aspect-square w-full items-center justify-center rounded-2xl border border-white/10 bg-neutral-900">
                    <Disc3 className="h-14 w-14 text-neutral-600" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {playlistTabs.length > 0 && currentTab && (
        <section className="w-full space-y-4">
          <div className="flex items-center gap-2">
            <ListMusic className="h-5 w-5 text-neutral-800 dark:text-neutral-200" />
            <h2 className="font-display text-xl font-black sm:text-2xl">{sectionHeading}</h2>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {playlistTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePlaylistId(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  currentTab.id === tab.id
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                }`}
              >
                {tab.photo_url ? (
                  <img
                    src={tab.photo_url}
                    alt={tab.label}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : tab.isCrew ? (
                  <ListMusic className="h-3.5 w-3.5" />
                ) : (
                  <User className="h-3.5 w-3.5" />
                )}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-full">
            {currentSpotifyEmbed ? (
              <SpotifyArtistFrame
                src={currentSpotifyEmbed}
                height={currentSpotifyHeight}
                allow={currentIframeAttrs?.allow}
              />
            ) : currentYouTubeEmbed ? (
              <iframe
                key={currentYouTubeEmbed}
                title={`YouTube - ${currentTab.label}`}
                src={currentYouTubeEmbed}
                width="100%"
                height="315"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{
                  width: '100%',
                  aspectRatio: '16 / 9',
                  height: 'auto',
                  border: 0,
                  borderRadius: '12px',
                  display: 'block',
                }}
              />
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                El enlace guardado no permite reproductor incrustado.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Disc3 className="h-5 w-5 text-neutral-800 dark:text-neutral-200" />
            <h2 className="font-display text-xl font-black sm:text-2xl">Lanzamientos</h2>
          </div>

          {releaseTypes.length > 1 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {releaseTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setTypeFilter(type.id)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    activeTypeFilter === type.id
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando música...</p>
        ) : filteredReleases.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <Disc3 className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
            <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Aún no hay lanzamientos en esta selección.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredReleases.map((release, idx) => (
              <button
                key={release.id}
                type="button"
                onClick={() => openReleaseModal(release)}
                style={{
                  contentVisibility: 'auto',
                  containIntrinsicSize: '260px',
                }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-neutral-200/90 bg-white text-left shadow-[0_10px_28px_rgba(0,0,0,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-neutral-950 hover:shadow-[0_18px_38px_rgba(0,0,0,0.16)] dark:border-white/10 dark:bg-[#0d1018] dark:shadow-[0_14px_32px_rgba(0,0,0,0.45)] dark:hover:border-white/30"
              >
                <span
                  aria-hidden="true"
                  className="h-[2px] w-full bg-gradient-to-r from-transparent via-neutral-900/40 to-transparent dark:via-white/35"
                />

                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                  {release.cover_url ? (
                    <img
                      src={release.cover_url}
                      alt={release.title}
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-neutral-400">
                      <Disc3 className="h-10 w-10" />
                    </div>
                  )}

                  <span className="absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-[#090b0f]/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
                    {formatTypeLabel(release.type)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="truncate text-sm font-black tracking-tight text-neutral-950 dark:text-white">
                      {release.title}
                    </h3>
                    {release.artist && (
                      <p className="mt-0.5 truncate text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        {release.artist}
                      </p>
                    )}
                  </div>

                  <p className="font-mono-num mt-3 flex items-center gap-1.5 border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                    <Calendar className="h-3 w-3 shrink-0" />
                    {formatDate(release.release_date)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(selectedRelease)}
        onClose={() => setSelectedRelease(null)}
        title={selectedRelease?.title || 'Detalle del lanzamiento'}
      >
        {selectedRelease && (
          <div className="space-y-4">
            {modalGallery.length > 0 ? (
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
                  <img
                    src={activeGalleryItem?.url}
                    alt={`${selectedRelease.title} - ${activeGalleryItem?.label || 'Arte'}`}
                    decoding="async"
                    className="aspect-square max-h-96 w-full object-cover"
                  />
                </div>

                {modalGallery.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {modalGallery.map((item, idx) => (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => setActiveGalleryIdx(idx)}
                        className={`group relative flex items-center gap-2 overflow-hidden rounded-xl border p-1 pr-2.5 text-xs font-bold transition ${
                          idx === activeGalleryIdx
                            ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                            : 'border-neutral-200 bg-white text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        <img
                          src={item.url}
                          alt={item.label}
                          decoding="async"
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex aspect-square max-h-72 w-full items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                <Disc3 className="h-12 w-12" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-bold uppercase text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {formatTypeLabel(selectedRelease.type)}
              </span>
              {selectedRelease.release_date && (
                <span className="font-mono-num text-neutral-500 dark:text-neutral-400">
                  {formatDate(selectedRelease.release_date)}
                </span>
              )}
            </div>

            {selectedRelease.artist && (
              <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                {selectedRelease.artist}
              </p>
            )}

            {selectedRelease.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {selectedRelease.description}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {modalSpotifyExternalUrl && (
                <a
                  href={modalSpotifyExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2 text-xs font-bold text-neutral-950 transition hover:bg-[#1ed760]"
                >
                  <SpotifyIcon className="h-4 w-4 text-neutral-950" />
                  Escuchar en Spotify
                </a>
              )}
              {modalYouTubeExternalUrl && (
                <a
                  href={modalYouTubeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-900 transition hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
                >
                  <YoutubeIcon className="h-4 w-4 text-[#FF0000]" />
                  Ver en YouTube
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
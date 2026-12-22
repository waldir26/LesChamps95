import { useEffect, useMemo, useState } from 'react'
import { Disc3, Calendar, ExternalLink, ListMusic, Sparkles, User } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'

function useCountdown(targetDate) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!targetDate) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  return useMemo(() => {
    if (!targetDate) return null
    const end = new Date(`${targetDate}T00:00:00`).getTime()
    const diff = end - now
    if (Number.isNaN(end) || diff <= 0) return null

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
    const minutes = Math.floor((diff / (1000 * 60)) % 60)
    const seconds = Math.floor((diff / 1000) % 60)

    return { days, hours, minutes, seconds }
  }, [targetDate, now])
}

function getSpotifyEmbedUrl(url) {
  if (!url || !url.includes('open.spotify.com')) return null
  try {
    const parsed = new URL(url)
    const cleanPath = parsed.pathname.replace(/^\/embed/, '')
    return `https://open.spotify.com/embed${cleanPath}?utm_source=generator&theme=0`
  } catch {
    return null
  }
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null
  try {
    const parsed = new URL(url)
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
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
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

  // Próximo estreno (o el más reciente)
  const featuredRelease = releases[0] || null
  const countdown = useCountdown(
    featuredRelease?.is_upcoming ? featuredRelease.release_date : null
  )

  // Pestañas de playlists: Crew + solo artistas que tengan link de Spotify o YouTube
  const playlistTabs = useMemo(() => {
    const tabs = []

    if (settings?.spotify || settings?.youtube) {
      tabs.push({
        id: 'crew',
        label: settings?.crew_name || 'LesChamps95',
        isCrew: true,
        spotify: settings?.spotify || null,
        youtube: settings?.youtube || null,
      })
    }

    artists.forEach((artist) => {
      const spotify = artist.spotify_url || artist.spotify || null
      const youtube = artist.youtube_url || artist.youtube || null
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

  const currentSpotifyEmbed = getSpotifyEmbedUrl(currentTab?.spotify)
  const currentYouTubeEmbed = getYouTubeEmbedUrl(currentTab?.youtube)

  // Filtros dinámicos de lanzamientos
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

  const modalSpotifyEmbed = getSpotifyEmbedUrl(selectedRelease?.spotify_url)
  const modalYouTubeEmbed = getYouTubeEmbedUrl(selectedRelease?.youtube_url)

  return (
    <div className="space-y-10 pb-6">
      {/* Encabezado */}
      <section>
        <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
          Música &amp; Playlists
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Lanzamientos oficiales y playlists de la crew y cada integrante.
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Próximo estreno / Countdown */}
      {featuredRelease && (
        <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 text-white dark:border-neutral-800">
          <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-12 md:items-center">
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                {featuredRelease.is_upcoming ? 'Próximo estreno' : 'Último lanzamiento'}
              </div>

              <div>
                <h2 className="font-display text-2xl font-black tracking-tight sm:text-4xl">
                  {featuredRelease.title}
                </h2>
                {featuredRelease.artist && (
                  <p className="mt-1 text-sm font-semibold text-neutral-300">
                    {featuredRelease.artist}
                  </p>
                )}
              </div>

              {featuredRelease.description && (
                <p className="max-w-xl text-sm text-neutral-300">
                  {featuredRelease.description}
                </p>
              )}

              {countdown && (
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

              <div className="flex flex-wrap gap-2.5 pt-1">
                {featuredRelease.spotify_url && (
                  <a
                    href={featuredRelease.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-neutral-950 transition hover:bg-emerald-400"
                  >
                    Spotify
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {featuredRelease.youtube_url && (
                  <a
                    href={featuredRelease.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    YouTube
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-5">
              {featuredRelease.cover_url ? (
                <img
                  src={featuredRelease.cover_url}
                  alt={featuredRelease.title}
                  className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-white/10 bg-neutral-900">
                  <Disc3 className="h-14 w-14 text-neutral-600" />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Playlists por pestañas (Crew + Artistas con enlace) */}
      {playlistTabs.length > 0 && currentTab && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <ListMusic className="h-5 w-5" />
            <h2 className="font-display text-xl font-black sm:text-2xl">Playlists</h2>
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

          <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            {currentSpotifyEmbed ? (
              <iframe
                title={`Spotify - ${currentTab.label}`}
                src={currentSpotifyEmbed}
                width="100%"
                height="352"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-xl border-0"
              />
            ) : currentYouTubeEmbed ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl">
                <iframe
                  title={`YouTube - ${currentTab.label}`}
                  src={currentYouTubeEmbed}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Abre la playlist directamente en la plataforma:
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {currentTab.spotify && (
                <a
                  href={currentTab.spotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  Abrir en Spotify
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {currentTab.youtube && (
                <a
                  href={currentTab.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  Abrir en YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Catálogo de lanzamientos */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Disc3 className="h-5 w-5" />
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filteredReleases.map((release) => (
              <button
                key={release.id}
                type="button"
                onClick={() => setSelectedRelease(release)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                  {release.cover_url ? (
                    <img
                      src={release.cover_url}
                      alt={release.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-neutral-400">
                      <Disc3 className="h-10 w-10" />
                    </div>
                  )}

                  <span className="absolute top-2.5 left-2.5 rounded-full bg-neutral-950/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
                    {formatTypeLabel(release.type)}
                  </span>
                </div>

                <div className="p-3.5">
                  <h3 className="truncate text-sm font-bold text-neutral-950 dark:text-white">
                    {release.title}
                  </h3>
                  {release.artist && (
                    <p className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {release.artist}
                    </p>
                  )}
                  <p className="font-mono-num mt-1.5 flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <Calendar className="h-3 w-3 shrink-0" />
                    {formatDate(release.release_date)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Modal de detalle del lanzamiento */}
      <Modal
        isOpen={Boolean(selectedRelease)}
        onClose={() => setSelectedRelease(null)}
        title={selectedRelease?.title || 'Detalle del lanzamiento'}
      >
        {selectedRelease && (
          <div className="space-y-4">
            {modalSpotifyEmbed ? (
              <iframe
                title={`Spotify - ${selectedRelease.title}`}
                src={modalSpotifyEmbed}
                width="100%"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-xl border-0"
              />
            ) : modalYouTubeEmbed ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl">
                <iframe
                  title={`YouTube - ${selectedRelease.title}`}
                  src={modalYouTubeEmbed}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              selectedRelease.cover_url && (
                <img
                  src={selectedRelease.cover_url}
                  alt={selectedRelease.title}
                  className="aspect-square max-h-72 w-full rounded-xl object-cover"
                />
              )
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
              {selectedRelease.spotify_url && (
                <a
                  href={selectedRelease.spotify_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  Escuchar en Spotify
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {selectedRelease.youtube_url && (
                <a
                  href={selectedRelease.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  Ver en YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
import { useEffect, useState } from 'react'
import { Users, ExternalLink, Disc3 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { InstagramIcon, SpotifyIcon, YoutubeIcon } from '../../components/common/BrandIcons'

function FacebookIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.5v3.2h2.8V22h3.2z" />
    </svg>
  );
}


function normalizeUrl(value, type) {
  if (!value || typeof value !== 'string') return null
  const clean = value.trim()
  if (!clean) return null
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean
  const handle = clean.replace(/^@/, '')
  if (type === 'instagram') return `https://instagram.com/${handle}`
  if (type === 'facebook') return `https://facebook.com/${handle}`
  return `https://${clean}`
}

function getSpotifyEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const clean = rawUrl.trim()
  if (!clean) return null

  const match = clean.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i)
  if (match) {
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`
  }

  if (clean.includes('open.spotify.com/embed/')) {
    return clean
  }

  return null
}

export function Crew() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMember, setSelectedMember] = useState(null)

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

  const selectedInstagram = normalizeUrl(selectedMember?.instagram, 'instagram')
  const selectedSpotify = normalizeUrl(
    selectedMember?.spotify_url || selectedMember?.spotify,
    'spotify'
  )
  const selectedYoutube = normalizeUrl(
    selectedMember?.youtube_url || selectedMember?.youtube,
    'youtube'
  )
  const selectedFacebook = normalizeUrl(
    selectedMember?.facebook_url || selectedMember?.facebook,
    'facebook'
  )

  const selectedTrackUrl = (selectedMember?.featured_track_url || '').trim()
  const selectedTrackTitle = (selectedMember?.featured_track_title || '').trim()
  const selectedTrackType =
    selectedMember?.featured_track_type === 'spotify' ? 'spotify' : 'audio'
  const spotifyEmbedUrl =
    selectedTrackType === 'spotify' ? getSpotifyEmbedUrl(selectedTrackUrl) : null

  return (
    <div className="space-y-8 pb-6">
      {/* Encabezado */}
      <section>
        <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
          La Crew
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          MCs, productores, visuales y mente detrás de LesChamps95.
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando integrantes...</p>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <Users className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Aún no hay integrantes registrados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {members.map((member) => {
            const ig = normalizeUrl(member.instagram, 'instagram')
            const sp = normalizeUrl(member.spotify_url || member.spotify, 'spotify')
            const yt = normalizeUrl(member.youtube_url || member.youtube, 'youtube')
            const fb = normalizeUrl(member.facebook_url || member.facebook, 'facebook')
            const hasTrack = Boolean((member.featured_track_url || '').trim())

            return (
              <div
                key={member.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white"
              >
                <button
                  type="button"
                  onClick={() => setSelectedMember(member)}
                  className="group flex flex-1 flex-col items-center text-center"
                >
                  <div className="relative w-full">
                    {member.photo_url ? (
                      <img
                        src={member.photo_url}
                        alt={member.name}
                        className="aspect-square w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                        <Users className="h-10 w-10" />
                      </div>
                    )}

                    {hasTrack && (
                      <span
                        title={member.featured_track_title || 'Tema destacado'}
                        className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-neutral-950/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm"
                      >
                        <Disc3 className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <h2 className="font-display mt-3 w-full truncate text-base font-bold text-neutral-950 dark:text-white">
                    {member.name}
                  </h2>

                  {member.role && (
                    <p className="w-full truncate text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      {member.role}
                    </p>
                  )}

                  {member.bio && (
                    <p className="mt-2 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-400">
                      {member.bio}
                    </p>
                  )}
                </button>

                {(ig || sp || yt || fb) && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                    {ig && (
                      <a
                        href={ig}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Instagram de ${member.name}`}
                        className="rounded-lg border border-neutral-200 p-2 text-pink-600 transition hover:border-pink-600 hover:bg-pink-50 dark:border-neutral-700 dark:text-pink-400 dark:hover:border-pink-400 dark:hover:bg-pink-950/40"
                      >
                        <InstagramIcon className="h-4 w-4" />
                      </a>
                    )}
                    {sp && (
                      <a
                        href={sp}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Spotify de ${member.name}`}
                        className="rounded-lg border border-neutral-200 p-2 text-emerald-600 transition hover:border-emerald-600 hover:bg-emerald-50 dark:border-neutral-700 dark:text-emerald-400 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/40"
                      >
                        <SpotifyIcon className="h-4 w-4" />
                      </a>
                    )}
                    {yt && (
                      <a
                        href={yt}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`YouTube de ${member.name}`}
                        className="rounded-lg border border-neutral-200 p-2 text-red-600 transition hover:border-red-600 hover:bg-red-50 dark:border-neutral-700 dark:text-red-400 dark:hover:border-red-400 dark:hover:bg-red-950/40"
                      >
                        <YoutubeIcon className="h-4 w-4" />
                      </a>
                    )}
                    {fb && (
                      <a
                        href={fb}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Facebook de ${member.name}`}
                        className="rounded-lg border border-neutral-200 p-2 text-blue-600 transition hover:border-blue-600 hover:bg-blue-50 dark:border-neutral-700 dark:text-blue-400 dark:hover:border-blue-400 dark:hover:bg-blue-950/40"
                      >
                        <FacebookIcon className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal de detalle del integrante */}
      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.name || 'Integrante'}
      >
        {selectedMember && (
          <div className="space-y-4">
            {selectedMember.photo_url && (
              <img
                src={selectedMember.photo_url}
                alt={selectedMember.name}
                className="aspect-square max-h-80 w-full rounded-xl bg-neutral-100 object-cover dark:bg-neutral-950"
              />
            )}

            {selectedMember.role && (
              <span className="inline-block rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {selectedMember.role}
              </span>
            )}

            {selectedMember.bio && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {selectedMember.bio}
              </p>
            )}

            {/* Canción destacada anclada */}
            {selectedTrackUrl && (
              <div className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
                <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  <Disc3 className="h-3.5 w-3.5 text-amber-500" />
                  {selectedTrackTitle || 'Tema destacado'}
                </p>

                {selectedTrackType === 'spotify' && spotifyEmbedUrl ? (
                  <iframe
                    src={spotifyEmbedUrl}
                    title={selectedTrackTitle || `Tema de ${selectedMember.name}`}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="rounded-lg border-0"
                  />
                ) : (
                  <audio controls preload="none" src={selectedTrackUrl} className="w-full" />
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {selectedInstagram && (
                <a
                  href={selectedInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-950 px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-950"
                >
                  <InstagramIcon className="h-3.5 w-3.5" />
                  Instagram
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {selectedSpotify && (
                <a
                  href={selectedSpotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <SpotifyIcon className="h-3.5 w-3.5" />
                  Spotify
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {selectedYoutube && (
                <a
                  href={selectedYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <YoutubeIcon className="h-3.5 w-3.5" />
                  YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {selectedFacebook && (
                <a
                  href={selectedFacebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 px-4 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50 dark:border-blue-900/60 dark:text-blue-400 dark:hover:bg-blue-950/40"
                >
                  <FacebookIcon className="h-3.5 w-3.5" />
                  Facebook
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
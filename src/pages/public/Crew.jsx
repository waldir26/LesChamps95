import { useEffect, useState } from 'react'
import { Users, ExternalLink, Disc3 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Modal } from '../../components/common/Modal'
import { InstagramIcon, SpotifyIcon, YoutubeIcon } from '../../components/common/BrandIcons'

function FacebookOutlineIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M14 9h3V5h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V9a1 1 0 0 1 1-1Z" />
    </svg>
  )
}

function InstagramOutlineIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function SpotifyOutlineIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 10.2c2.8-.8 5.9-.6 8.4.7" />
      <path d="M8.8 13.1c2.2-.6 4.7-.5 6.7.6" />
      <path d="M9.6 15.8c1.6-.4 3.4-.3 4.8.4" />
    </svg>
  )
}

function YoutubeOutlineIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9.5 5 2.5-5 2.5v-5Z" />
    </svg>
  )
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

  const match = clean.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i
  )
  if (match) {
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`
  }

  if (clean.includes('open.spotify.com/embed/')) {
    return clean
  }

  return null
}

function CrewCard({ member, onSelect, ig, sp, yt, fb }) {
  return (
    <article className="group relative flex h-48 min-w-0 items-stretch overflow-hidden rounded-[26px] border border-white/15 bg-[#090b0f] text-white shadow-[0_24px_50px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-1 hover:border-white/30 hover:shadow-[0_28px_60px_rgba(0,0,0,0.85)] sm:h-52">
      <style>{`
        @keyframes crewSilverSweep {
          0% {
            transform: translateY(-140%);
          }
          55%, 100% {
            transform: translateY(260%);
          }
        }
        @keyframes crewCardGloss {
          0% {
            transform: translateX(-180%) skewX(-22deg);
            opacity: 0;
          }
          18% {
            opacity: 0.9;
          }
          55% {
            transform: translateX(310%) skewX(-22deg);
            opacity: 0.9;
          }
          70%, 100% {
            transform: translateX(310%) skewX(-22deg);
            opacity: 0;
          }
        }
      `}</style>

      {/* Reflejo diagonal automático continuo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-30 w-28 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent"
        style={{ animation: 'crewCardGloss 5.2s ease-in-out infinite' }}
      />

      {/* Columna izquierda: retrato limpio a sangre con fusión suave hacia el panel */}
      <button
        type="button"
        onClick={() => onSelect(member)}
        className="relative z-10 h-full w-40 shrink-0 overflow-hidden bg-neutral-950 focus:outline-none sm:w-44"
        aria-label={`Ver perfil de ${member.name}`}
      >
        {member.photo_url ? (
          <img
            src={member.photo_url}
            alt={member.name}
            decoding="async"
            className="h-full w-full object-cover object-top [image-rendering:auto]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-neutral-500">
            <Users className="h-9 w-9" />
          </div>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0b0e14] via-[#0b0e14]/45 to-transparent"
        />
      </button>

      {/* Separador arquitectónico: doble trazo metálico + destello + rombo central */}
      <div
        aria-hidden="true"
        className="relative z-20 flex w-6 shrink-0 items-center justify-center"
      >
        <div className="relative flex h-[84%] items-center gap-[3px]">
          <span className="h-full w-[1px] bg-gradient-to-b from-transparent via-white/35 to-transparent" />
          <span className="relative h-full w-[1.5px] overflow-hidden bg-gradient-to-b from-transparent via-zinc-200/75 to-transparent">
            <span
              className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-white to-transparent"
              style={{ animation: 'crewSilverSweep 4.2s ease-in-out infinite' }}
            />
          </span>
          <span className="h-full w-[1px] bg-gradient-to-b from-transparent via-white/20 to-transparent" />
        </div>

        <span className="absolute h-2.5 w-2.5 rotate-45 border border-white/75 bg-[#090b0f] shadow-[0_0_12px_rgba(255,255,255,0.45)] transition-transform duration-300 group-hover:scale-125 group-hover:border-white" />
      </div>

      {/* Columna derecha: identidad editorial + barra inferior integrada */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between bg-gradient-to-b from-[#11151d] via-[#0d1017] to-[#080a0e] pt-4 pr-4 pb-3 pl-2 sm:pt-5 sm:pr-5 sm:pb-3.5">
        <button
          type="button"
          onClick={() => onSelect(member)}
          className="min-w-0 text-left focus:outline-none"
        >
          {member.role && (
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-300">
              {member.role}
            </span>
          )}

          <h2
            className="mt-2 truncate text-2xl leading-none tracking-tight text-white sm:text-[26px]"
            style={{ fontFamily: '"Yatra One", var(--font-display, sans-serif)' }}
          >
            {member.name}
          </h2>

          {member.bio && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {member.bio}
            </p>
          )}
        </button>

        {(ig || sp || yt || fb) && (
          <div className="mt-3 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5 backdrop-blur-md">
            {ig && (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram de ${member.name}`}
                className="flex h-8 flex-1 items-center justify-center rounded-xl text-[#ff5c93] transition hover:bg-white/[0.08] active:scale-95"
              >
                <InstagramOutlineIcon className="h-4 w-4" />
              </a>
            )}
            {sp && (
              <a
                href={sp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Spotify de ${member.name}`}
                className="flex h-8 flex-1 items-center justify-center rounded-xl text-[#1ed760] transition hover:bg-white/[0.08] active:scale-95"
              >
                <SpotifyOutlineIcon className="h-4 w-4" />
              </a>
            )}
            {yt && (
              <a
                href={yt}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`YouTube de ${member.name}`}
                className="flex h-8 flex-1 items-center justify-center rounded-xl text-[#ff5252] transition hover:bg-white/[0.08] active:scale-95"
              >
                <YoutubeOutlineIcon className="h-4 w-4" />
              </a>
            )}
            {fb && (
              <a
                href={fb}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Facebook de ${member.name}`}
                className="flex h-8 flex-1 items-center justify-center rounded-xl text-[#4ea2ff] transition hover:bg-white/[0.08] active:scale-95"
              >
                <FacebookOutlineIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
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

  const selectedDetailPhoto =
    selectedMember?.detail_photo_url || selectedMember?.photo_url || ''
  const selectedTrackUrl = (selectedMember?.featured_track_url || '').trim()
  const selectedTrackTitle = (selectedMember?.featured_track_title || '').trim()
  const selectedTrackType =
    selectedMember?.featured_track_type === 'spotify' ? 'spotify' : 'audio'
  const spotifyEmbedUrl =
    selectedTrackType === 'spotify' ? getSpotifyEmbedUrl(selectedTrackUrl) : null

  return (
    <div className="space-y-6 pb-20">
      <section className="space-y-1">
        <h1
          className="text-3xl tracking-tight text-neutral-950 sm:text-4xl dark:text-white"
          style={{ fontFamily: '"Yatra One", var(--font-display, sans-serif)' }}
        >
          La Crew
        </h1>
        <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {members.map((member) => {
            const ig = normalizeUrl(member.instagram, 'instagram')
            const sp = normalizeUrl(member.spotify_url || member.spotify, 'spotify')
            const yt = normalizeUrl(member.youtube_url || member.youtube, 'youtube')
            const fb = normalizeUrl(member.facebook_url || member.facebook, 'facebook')

            return (
              <CrewCard
                key={member.id}
                member={member}
                onSelect={setSelectedMember}
                ig={ig}
                sp={sp}
                yt={yt}
                fb={fb}
              />
            )
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.name || 'Integrante'}
      >
        {selectedMember && (
          <div className="space-y-4">
            {selectedDetailPhoto && (
              <img
                src={selectedDetailPhoto}
                alt={selectedMember.name}
                decoding="async"
                className="aspect-square max-h-80 w-full rounded-xl bg-neutral-100 object-cover object-top dark:bg-neutral-950"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E1306C] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1DB954] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF0000] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  <FacebookOutlineIcon className="h-3.5 w-3.5" />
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
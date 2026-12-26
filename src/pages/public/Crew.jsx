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

function CrewCard({ member, onSelect, ig, sp, yt, fb, hasTrack }) {
  return (
    <article className="relative flex h-44 min-w-0 items-center overflow-visible rounded-3xl border border-white/10 bg-gradient-to-br from-neutral-950 via-neutral-900 to-zinc-900 pr-4 pl-36 text-white shadow-[0_14px_30px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-[0.99] sm:h-48 sm:pl-44">
      <style>{`
        @keyframes crewReflectionShift {
          0% {
            background-position: 0% 20%, 100% 80%;
          }
          50% {
            background-position: 100% 75%, 0% 25%;
          }
          100% {
            background-position: 0% 20%, 100% 80%;
          }
        }
      `}</style>

      {/* Reflejo continuo sin huecos ni bordes (animado por background-position) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl"
        style={{
          backgroundImage: [
            'radial-gradient(360px circle at var(--gx, 25%) var(--gy, 25%), rgba(125, 211, 252, 0.24), transparent 62%)',
            'linear-gradient(125deg, transparent 28%, rgba(186, 230, 253, 0.11) 46%, rgba(167, 139, 250, 0.08) 54%, transparent 72%)',
          ].join(', '),
          backgroundSize: '180% 180%, 240% 240%',
          animation: 'crewReflectionShift 10s ease-in-out infinite',
        }}
      />

      {/* Marco uniforme: anclado abajo y sobresaliendo arriba por defecto */}
      <button
        type="button"
        onClick={() => onSelect(member)}
        className="pointer-events-auto absolute bottom-0 left-2 z-10 h-[138%] w-32 overflow-visible focus:outline-none sm:left-3 sm:h-[144%] sm:w-40"
        aria-label={`Ver perfil de ${member.name}`}
      >
        {member.photo_url ? (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 bottom-0 h-14 rounded-full bg-sky-400/15 blur-2xl"
            />
            <img
              src={member.photo_url}
              alt={member.name}
              className="h-full w-full origin-bottom scale-[1.12] object-contain object-bottom drop-shadow-[0_14px_20px_rgba(0,0,0,0.8)]"
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-2xl bg-neutral-800 text-neutral-400">
            <Users className="h-9 w-9" />
          </div>
        )}
      </button>

      {/* Info + siluetas sociales */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between">
        <button
          type="button"
          onClick={() => onSelect(member)}
          className="text-left focus:outline-none"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {member.role && (
              <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-neutral-200">
                {member.role}
              </span>
            )}
            {hasTrack && (
              <span
                title={member.featured_track_title || 'Tema destacado'}
                className="inline-flex items-center gap-1 rounded-full border border-sky-300/25 bg-sky-400/15 px-2 py-0.5 text-[10px] font-bold text-sky-200"
              >
                <Disc3 className="h-3 w-3" />
                Track
              </span>
            )}
          </div>

          <h2 className="font-display mt-2 truncate text-xl font-black tracking-tight text-white">
            {member.name}
          </h2>

          {member.bio && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-300">
              {member.bio}
            </p>
          )}
        </button>

        {(ig || sp || yt || fb) && (
          <div className="mt-3 flex items-center gap-2">
            {ig && (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram de ${member.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E1306C]/70 bg-black/45 text-[#ff5c93] transition active:scale-90"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1DB954]/70 bg-black/45 text-[#1ed760] transition active:scale-90"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#FF0000]/70 bg-black/45 text-[#ff5252] transition active:scale-90"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1877F2]/70 bg-black/45 text-[#4ea2ff] transition active:scale-90"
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
    <div className="space-y-6 overflow-visible pb-28">
      {/* Encabezado limpio sin conteo */}
      <section className="space-y-1">
        <h1 className="font-display text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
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
        <div className="grid grid-cols-1 gap-y-12 overflow-visible pt-14 md:grid-cols-2 md:gap-x-8 md:gap-y-16 md:pt-16 lg:grid-cols-3">
          {members.map((member) => {
            const ig = normalizeUrl(member.instagram, 'instagram')
            const sp = normalizeUrl(member.spotify_url || member.spotify, 'spotify')
            const yt = normalizeUrl(member.youtube_url || member.youtube, 'youtube')
            const fb = normalizeUrl(member.facebook_url || member.facebook, 'facebook')
            const hasTrack = Boolean((member.featured_track_url || '').trim())

            return (
              <CrewCard
                key={member.id}
                member={member}
                onSelect={setSelectedMember}
                ig={ig}
                sp={sp}
                yt={yt}
                fb={fb}
                hasTrack={hasTrack}
              />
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
            {selectedDetailPhoto && (
              <img
                src={selectedDetailPhoto}
                alt={selectedMember.name}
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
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
  const [fx, setFx] = useState({ x: 50, y: 50, pressed: false })

  function updateSpot(clientX, clientY, el, pressed = true) {
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100))
    setFx({ x: Math.round(x), y: Math.round(y), pressed })
  }

  function handleTouchMove(e) {
    const touch = e.touches?.[0]
    if (!touch) return
    updateSpot(touch.clientX, touch.clientY, e.currentTarget, true)
  }

  function handlePointerMove(e) {
    if (e.pointerType === 'touch') return
    updateSpot(e.clientX, e.clientY, e.currentTarget, true)
  }

  function clearFx() {
    setFx((prev) => ({ ...prev, pressed: false }))
  }

  return (
    <article
      onPointerDown={(e) => updateSpot(e.clientX, e.clientY, e.currentTarget, true)}
      onPointerMove={handlePointerMove}
      onPointerUp={clearFx}
      onPointerCancel={clearFx}
      onPointerLeave={clearFx}
      onTouchStart={(e) => {
        const touch = e.touches?.[0]
        if (touch) updateSpot(touch.clientX, touch.clientY, e.currentTarget, true)
      }}
      onTouchMove={handleTouchMove}
      onTouchEnd={clearFx}
      onTouchCancel={clearFx}
      style={{
        transform: fx.pressed ? 'translateY(-4px) scale(1.01)' : undefined,
      }}
      className={`group relative flex h-44 min-w-0 items-center overflow-visible rounded-3xl border bg-neutral-800/95 pr-4 pl-36 text-white transition-all duration-200 ease-out sm:h-48 sm:pl-44 ${
        fx.pressed
          ? 'border-amber-400 shadow-[0_18px_40px_rgba(251,191,36,0.28)]'
          : 'border-neutral-700/80 shadow-md hover:-translate-y-1 hover:border-amber-400/70 hover:shadow-xl'
      }`}
    >
      <style>{`
        @keyframes crewSweep {
          0%, 100% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
          45% { opacity: 0.25; }
          70% { transform: translateX(220%) skewX(-18deg); opacity: 0; }
        }
      `}</style>

      {/* Fondo de resplandor táctil recortado al borde de la card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      >
        <div
          className="h-full w-1/2 bg-gradient-to-r from-transparent via-amber-300/30 to-transparent"
          style={{ animation: 'crewSweep 4.5s ease-in-out infinite' }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-200 ${
            fx.pressed ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          style={{
            background: `radial-gradient(260px circle at ${fx.x}% ${fx.y}%, rgba(251, 191, 36, 0.32), transparent 65%)`,
          }}
        />
      </div>

      {/* Marco uniforme: anclado abajo y sobresaliendo lo justo por arriba */}
      <button
        type="button"
        onClick={() => onSelect(member)}
        className="pointer-events-auto absolute bottom-0 left-2 z-10 h-[116%] w-32 overflow-visible focus:outline-none sm:left-3 sm:h-[120%] sm:w-40"
        aria-label={`Ver perfil de ${member.name}`}
      >
        {member.photo_url ? (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 bottom-0 h-14 rounded-full bg-amber-400/20 blur-2xl transition duration-300 group-hover:bg-amber-400/35"
            />
            <img
              src={member.photo_url}
              alt={member.name}
              className="h-full w-full origin-bottom object-contain object-bottom drop-shadow-[0_12px_16px_rgba(0,0,0,0.65)] transition duration-300 group-hover:scale-[1.04]"
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-2xl bg-neutral-700 text-neutral-400">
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
              <span className="rounded-full bg-neutral-900/70 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-neutral-200">
                {member.role}
              </span>
            )}
            {hasTrack && (
              <span
                title={member.featured_track_title || 'Tema destacado'}
                className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300"
              >
                <Disc3 className="h-3 w-3 animate-spin [animation-duration:6s]" />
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E1306C]/70 bg-neutral-950/55 text-[#ff5c93] transition active:scale-90 hover:bg-[#E1306C]/20"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1DB954]/70 bg-neutral-950/55 text-[#1ed760] transition active:scale-90 hover:bg-[#1DB954]/20"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#FF0000]/70 bg-neutral-950/55 text-[#ff5252] transition active:scale-90 hover:bg-[#FF0000]/20"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1877F2]/70 bg-neutral-950/55 text-[#4ea2ff] transition active:scale-90 hover:bg-[#1877F2]/20"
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
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 overflow-visible pt-12 md:grid-cols-2 lg:grid-cols-3">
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
            {selectedMember.photo_url && (
              <img
                src={selectedMember.photo_url}
                alt={selectedMember.name}
                className="aspect-square max-h-80 w-full rounded-xl bg-neutral-100 object-contain object-bottom dark:bg-neutral-950"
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
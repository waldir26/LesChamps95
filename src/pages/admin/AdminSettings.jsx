import { useEffect, useState } from 'react'
import { Save, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { ImageUploadField } from '../../components/admin/ImageUploadField'

const EMPTY_FORM = {
  crew_name: 'LesChamps95',
  tagline: '',
  bio: '',
  hero_image_url: '',
  whatsapp: '',
  instagram: '',
  spotify: '',
  youtube: '',
  email: '',
}

function cleanMediaValue(value) {
  const trimmed = (value || '').trim()
  return trimmed || null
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

export function AdminSettings() {
  const [settingsId, setSettingsId] = useState(null)
  const [originalHeroUrl, setOriginalHeroUrl] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true

    supabase
      .from('site_settings')
      .select('*')
      .limit(1)
      .maybeSingle()
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError(`No se pudieron cargar los ajustes: ${fetchError.message}`)
        } else if (data) {
          const heroUrl =
            data.hero_image_url || data.hero_url || data.banner_url || ''
          setSettingsId(data.id)
          setOriginalHeroUrl(heroUrl)
          setForm({
            crew_name: data.crew_name || 'LesChamps95',
            tagline: data.tagline || '',
            bio: data.bio || '',
            hero_image_url: heroUrl,
            whatsapp: data.whatsapp || '',
            instagram: data.instagram || '',
            spotify: data.spotify || '',
            youtube: data.youtube || '',
            email: data.email || '',
          })
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)

    const nextHeroUrl = form.hero_image_url.trim() || null

    const payload = {
      crew_name: form.crew_name.trim() || 'LesChamps95',
      tagline: form.tagline.trim() || null,
      bio: form.bio.trim() || null,
      hero_image_url: nextHeroUrl,
      whatsapp: form.whatsapp.trim() || null,
      instagram: cleanMediaValue(form.instagram),
      spotify: cleanMediaValue(form.spotify),
      youtube: cleanMediaValue(form.youtube),
      email: form.email.trim() || null,
    }

    let targetId = settingsId

    if (!targetId) {
      const { data: existing, error: lookupError } = await supabase
        .from('site_settings')
        .select('id')
        .limit(1)
        .maybeSingle()

      if (lookupError) {
        setSaving(false)
        setError(lookupError.message || 'Error al verificar los ajustes existentes.')
        return
      }
      targetId = existing?.id ?? null
    }

    const query = targetId
      ? supabase
          .from('site_settings')
          .update(payload)
          .eq('id', targetId)
          .select()
          .single()
      : supabase
          .from('site_settings')
          .insert([payload])
          .select()
          .single()

    const { data, error: saveError } = await query

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar los ajustes.')
      return
    }

    if (data?.id) {
      setSettingsId(data.id)
    }

    const keepUrls = new Set([nextHeroUrl].filter(Boolean))
    await removeStorageUrls([originalHeroUrl], keepUrls)
    setOriginalHeroUrl(nextHeroUrl || '')

    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-black tracking-tight text-neutral-950 dark:text-white">
          Ajustes
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Información general, foto del colectivo, redes sociales y WhatsApp para pedidos de merch.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {saved && (
        <p className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Ajustes guardados correctamente.
        </p>
      )}

      {loading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Cargando ajustes...</p>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="max-w-2xl space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Nombre de la crew
              </label>
              <input
                type="text"
                value={form.crew_name}
                onChange={(e) => setForm({ ...form, crew_name: e.target.value })}
                placeholder="LesChamps95"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Frase corta / Tagline
              </label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Ej. Colectivo de hip-hop / rap desde El Salvador"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <ImageUploadField
            label="Foto del colectivo (Hero de Inicio)"
            folder="settings"
            value={form.hero_image_url}
            onChange={(url) => setForm({ ...form, hero_image_url: url })}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Descripción / Bio general
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Historia breve del colectivo..."
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                WhatsApp (con código de país, sin +)
              </label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="Ej. 50370000000"
                className="font-mono-num w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Correo de contacto
              </label>
              <input
                type="email"
                value={form.email}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="contacto@leschamps95.com"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Instagram (URL o &lt;iframe&gt;)
              </label>
              <input
                type="text"
                value={form.instagram}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="https://instagram.com/..."
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Spotify (URL o &lt;iframe&gt;)
              </label>
              <input
                type="text"
                value={form.spotify}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, spotify: e.target.value })}
                placeholder="https://open.spotify.com/... o <iframe ...>"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                YouTube (URL o &lt;iframe&gt;)
              </label>
              <input
                type="text"
                value={form.youtube}
                onInvalid={(e) => e.preventDefault()}
                onChange={(e) => setForm({ ...form, youtube: e.target.value })}
                placeholder="https://youtube.com/... o <iframe ...>"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-neutral-950"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar ajustes'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
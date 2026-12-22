import { useEffect, useState } from 'react'
import { Save, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const EMPTY_FORM = {
  crew_name: 'LesChamps95',
  tagline: '',
  bio: '',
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

export function AdminSettings() {
  const [settingsId, setSettingsId] = useState(null)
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
          setError('No se pudieron cargar los ajustes. Verifica que exista la tabla site_settings.')
        } else if (data) {
          setSettingsId(data.id)
          setForm({
            crew_name: data.crew_name || 'LesChamps95',
            tagline: data.tagline || '',
            bio: data.bio || '',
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

    const payload = {
      crew_name: form.crew_name.trim() || 'LesChamps95',
      tagline: form.tagline.trim() || null,
      bio: form.bio.trim() || null,
      whatsapp: form.whatsapp.trim() || null,
      instagram: cleanMediaValue(form.instagram),
      spotify: cleanMediaValue(form.spotify),
      youtube: cleanMediaValue(form.youtube),
      email: form.email.trim() || null,
    }

    const query = settingsId
      ? supabase.from('site_settings').update(payload).eq('id', settingsId).select().single()
      : supabase.from('site_settings').insert([payload]).select().single()

    const { data, error: saveError } = await query

    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Error al guardar los ajustes.')
      return
    }

    if (data?.id) {
      setSettingsId(data.id)
    }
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
          Información general, redes sociales y WhatsApp para pedidos de merch.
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
                placeholder="Ej. Underground desde El Salvador"
                className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-white"
              />
            </div>
          </div>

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
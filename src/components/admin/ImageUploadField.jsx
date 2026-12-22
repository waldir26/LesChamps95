import { useRef, useState } from 'react'
import { Upload, X, Loader2 } from 'lucide-react'
import { uploadImage } from '../../lib/uploadImage'

export function ImageUploadField({
  label = 'Imagen',
  folder = 'general',
  value = '',
  onChange,
  multiple = false,
  values = [],
  onChangeMultiple,
}) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    setError('')
    setUploading(true)

    try {
      if (multiple && onChangeMultiple) {
        const uploadedUrls = []
        for (const file of files) {
          const url = await uploadImage(file, folder)
          uploadedUrls.push(url)
        }
        onChangeMultiple([...(values || []), ...uploadedUrls])
      } else {
        const url = await uploadImage(files[0], folder)
        onChange?.(url)
      }
    } catch (err) {
      setError(err.message || 'No se pudo subir la imagen.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const removeFromMultiple = (idx) => {
    if (!onChangeMultiple) return
    onChangeMultiple(values.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
        {label}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleFiles}
        className="hidden"
      />

      {!multiple && value && (
        <div className="relative inline-block">
          <img
            src={value}
            alt={label}
            className="h-28 w-28 rounded-xl border border-neutral-200 object-cover dark:border-neutral-700"
          />
          <button
            type="button"
            onClick={() => onChange?.('')}
            aria-label="Quitar imagen"
            className="absolute -top-2 -right-2 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {multiple && values?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {values.map((imgUrl, idx) => (
            <div key={`${imgUrl}-${idx}`} className="relative">
              <img
                src={imgUrl}
                alt={`${label} ${idx + 1}`}
                className="h-20 w-20 rounded-xl border border-neutral-200 object-cover dark:border-neutral-700"
              />
              <button
                type="button"
                onClick={() => removeFromMultiple(idx)}
                aria-label="Quitar imagen"
                className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 p-0.5 text-white shadow hover:bg-red-700"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-2.5 text-xs font-bold text-neutral-800 transition hover:border-neutral-950 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-200 dark:hover:border-white"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Subiendo...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              {multiple ? 'Subir imágenes' : value ? 'Cambiar imagen' : 'Subir imagen'}
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  )
}
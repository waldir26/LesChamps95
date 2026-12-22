import { supabase } from './supabase'

const BUCKET = 'media'

export async function uploadImage(file, folder = 'general') {
    if (!file) throw new Error('No se seleccionó ningún archivo.')

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const filePath = `${folder}/${fileName}`

    const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type || 'image/jpeg',
        })

    if (uploadError) {
        throw new Error(`Error al subir imagen: ${uploadError.message}`)
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath)
    return data.publicUrl
}
import { supabase } from './supabase'

export const pad = n => String(n).padStart(3, '0')

export async function resize(file, maxSide, quality) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close?.()
  const toBlob = t => new Promise(r => canvas.toBlob(r, t, quality))
  let blob = await toBlob('image/webp')
  let ext = 'webp'
  if (!blob || blob.type !== 'image/webp') { blob = await toBlob('image/jpeg'); ext = 'jpg' }
  if (!blob) throw new Error('Nie udało się przetworzyć obrazu')
  return { blob, ext }
}

export async function upload(path, blob, contentType) {
  const { error } = await supabase.storage.from('cards')
    .upload(path, blob, { upsert: true, contentType, cacheControl: '3600' })
  if (error) throw new Error('Magazyn: ' + error.message)
}

// Oryginał + wersja pełna + miniatura dla karty o numerze n
export async function storeImages(file, n, ext) {
  const id = pad(n)
  const full = await resize(file, 1600, 0.85)
  const thumb = await resize(file, 400, 0.8)
  const imagePath = `full/${id}.${full.ext}`
  const thumbPath = `thumb/${id}.${thumb.ext}`
  const origPath = `original/${id}.${ext}`
  await upload(origPath, file, file.type || `image/${ext}`)
  await upload(imagePath, full.blob, full.blob.type)
  await upload(thumbPath, thumb.blob, thumb.blob.type)
  return { imagePath, thumbPath, origPath }
}

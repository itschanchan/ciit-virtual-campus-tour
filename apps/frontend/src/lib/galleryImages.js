const MAX_IMAGE_WIDTH = 1280
const MAX_IMAGE_HEIGHT = 1280
const JPEG_QUALITY = 0.82

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('The photo could not be read.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The photo could not be loaded.'))
    image.src = src
  })
}

function getScaledSize(width, height) {
  const ratio = Math.min(1, MAX_IMAGE_WIDTH / width, MAX_IMAGE_HEIGHT / height)

  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
  }
}

async function shrinkImage(dataUrl) {
  const image = await loadImage(dataUrl)
  const size = getScaledSize(image.width, image.height)

  if (size.width === image.width && size.height === image.height) {
    return dataUrl
  }

  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height

  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0, size.width, size.height)

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

export async function readGalleryPhoto(file) {
  const dataUrl = await readFileAsDataUrl(file)

  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return dataUrl
  }

  try {
    return await shrinkImage(dataUrl)
  } catch {
    return dataUrl
  }
}

export function getPhotoLabel(fileName) {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
}

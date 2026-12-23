import { useEffect, useState, useRef } from 'react'
import { campaigns, makeWorld } from './world'
const key = 'rain-world-atlas-v1/'
const cache = new Map()
function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key + k)) ?? fallback
  } catch {
    return fallback
  }
}
export function useStored(k, fallback) {
  const [value, set] = useState(() => read(k, fallback))
  useEffect(() => {
    try {
      localStorage.setItem(key + k, JSON.stringify(value))
    } catch {
      window.dispatchEvent(new Event('save-error'))
    }
  }, [k, value])
  return [value, set]
}
async function readMap(file) {
  const embedded = window.atlasData?.[file]
  if (embedded) {
    const bytes = Uint8Array.from(atob(embedded), (c) => c.charCodeAt(0))
    const data = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(data).json()
  }
  const res = await fetch('./maps/' + file + '.json')
  if (!res.ok) throw Error(file)
  return res.json()
}
function getFile(file) {
  if (!cache.has(file))
    cache.set(
      file,
      readMap(file).catch((e) => {
        cache.delete(file)
        throw e
      }),
    )
  return cache.get(file)
}
export function useWorld(cat) {
  const [world, set] = useState(null),
    [error, setError] = useState(false)
  const [rev, refresh] = useState(0)
  useEffect(() => {
    let live = true
    async function load() {
      const files = campaigns[cat].files
      const data = await Promise.all(
        Object.entries(files).map(async ([id, file]) => [id, await getFile(file)]),
      )
      if (!live) return
      const next = makeWorld(cat, Object.fromEntries(data))
      set(next)
      await Promise.all(
        next.regions.map(async (r) => {
          const geometry = await getFile(r.file + '.geo')
          if (!live) return
          geometry.forEach((d, i) => {
            r.rooms[i].shape = new Path2D(d)
            r.rooms[i].outline = d
          })
          refresh((n) => n + 1)
        }),
      )
    }
    load().catch(() => {
      if (live) setError(true)
    })
    document.fonts.ready.then(() => {
      if (live) refresh((n) => n + 1)
    })
    return () => {
      live = false
    }
  }, [cat])
  return { world, error, rev }
}
export function useTiles() {
  const [tick, paint] = useState(0)
  const tiles = useRef(new Map()),
    frame = useRef()
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      for (const img of tiles.current.values()) img.onload = null
    },
    [],
  )
  function tile(file, level, id) {
    const k = file + '/' + level + '/' + id
    const images = tiles.current
    if (!images.has(k)) {
      const [slug, reg] = file.split('-'),
        repo = ['white', 'yellow', 'red'].includes(slug) ? 'vanilla' : 'msc'
      const image = new Image()
      image.onload = () => {
        if (!frame.current)
          frame.current = requestAnimationFrame(() => {
            frame.current = 0
            paint((n) => n + 1)
          })
      }
      image.src =
        'https://raw.githubusercontent.com/NobleCat57/' +
        repo +
        '-1.9.07b/v1.9.07b/' +
        slug +
        '/' +
        reg.toLowerCase() +
        '/' +
        level +
        '/' +
        id +
        '.png'
      if (images.size > 360) images.delete(images.keys().next().value)
      images.set(k, image)
    }
    const item = images.get(k)
    return item.complete && item.naturalWidth ? item : null
  }
  return { tile, tick }
}

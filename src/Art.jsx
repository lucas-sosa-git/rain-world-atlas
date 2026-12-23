import React, { useEffect, useRef } from 'react'
import { color } from './world'

export function Cat({ ink = '#fff', size = 34, hero = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill={ink}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M5 3h4v2h2v5h9V6h2V3h4v2h1v9h2v10h-2v3h-4v2H10v-2H6v-3H4v-3H3v-7h2z" />
      <path opacity=".2" fill="#604c86" d="M3 14h2v6h2v3h3v2h4v2h9v2H10v-2H6v-3H4v-3H3z" />
      <path d="M10 15h4v6h-4zm12 0h4v6h-4z" fill="#0c0c18" />
      {hero && <path d="M11 15h1v2h-1zm12 0h1v2h-1z" fill="white" />}
    </svg>
  )
}
function rng(seed) {
  let state = seed
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
// Small procedurally drawn regional postcards. Work at pixel resolution.
export function Postcard({ id }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current.getContext('2d'),
      ink = color(id)
    const rand = rng(id.charCodeAt(0) * 13 + id.charCodeAt(1) * 100)
    const rect = (x, y, w, h, col) => {
      c.fillStyle = col
      c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h))
    }
    const bg = c.createLinearGradient(0, 0, 0, 30)
    bg.addColorStop(0, '#262337')
    bg.addColorStop(0.64, ink)
    bg.addColorStop(1, ink + '76')
    rect(0, 0, 52, 32, bg)
    for (let i = 0; i < 45; i++)
      rect(rand() * 52, rand() * 16, rand() * 10, 1, rand() > 0.5 ? '#ffffff1e' : '#08061216')
    const dark = '#10111c',
      sub = '#10111cbb'
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 17; i++) {
        const x = rand() * 52,
          y = 10 + rand() * 13 + j * 5
        rect(x, y, rand() * 6 + 1, 27, '#15152655')
        rect(x + 1, y - 3, 1, 5, '#15152655')
      }
    function wire(a, b, sag, y) {
      for (let x = a; x <= b; x++) rect(x, y + sag * Math.sin(((x - a) / (b - a)) * Math.PI), 1, 1, dark)
    }
    function tower(x, y, w) {
      rect(x, y, w, 32, dark)
      rect(x - 1, y + 2, w + 2, 2, dark)
      rect(x + 1, y - 5, 1, 5, dark)
      rect(x + 1, y - 5, 1, 1, ink)
      for (let i = 0; i < 10; i++) rect(x + rand() * w, y + rand() * 20, 1, 1, ink + '66')
    }
    if (['DS', 'VS', 'RM', 'SB', 'CL', 'MS', 'SH', 'UG'].includes(id)) {
      for (let j = 0; j < 6; j++) {
        const x = rand() * 52,
          w = rand() * 4
        rect(x, 0, w, 32, sub)
        rect(x - 1, rand() * 26, w + 2, 2, dark)
      }
      for (let j = 0; j < 4; j++) rect(0, j * 2, rand() * 52, 1, dark)
      rect(0, 23, 52, 2, dark)
      rect(20, 21, 32, 1, dark)
      wire(6, 34, 9, 3)
    } else if (['SU', 'LF', 'OE', 'GW', 'SI', 'SL'].includes(id)) {
      tower(3, 11, 7)
      tower(41, rand() * 14 + 3, 5)
      wire(7, 44, 6, 10)
      for (let x = 0; x < 52; x++) {
        rect(x, 22 + Math.sin(x * 0.19) * 3 + rand() * 2, 1, 14, dark)
        if (rand() > 0.3) rect(x, 20 + rand() * 7, 1, 9, sub)
      }
      if (id === 'SL' || id === 'GW')
        for (let i = 0; i < 20; i++) rect(rand() * 52, 24 + rand() * 8, rand() * 10, 1, ink + '90')
    } else {
      tower(9, 12, 5)
      tower(16, 5, 6)
      tower(36, 9, 5)
      tower(43, 18, 8)
      wire(20, 37, 5, 10)
      rect(0, 21, 52, 2, dark)
      rect(0, 25, 52, 8, dark)
      for (let x = 0; x < 52; x += 6) rect(x, 22, 1, 6, dark)
    }
    for (let i = 0; i < 14; i++) rect(rand() * 52, rand() * 25, 1, 1, ink + '88')
  }, [id])
  return <canvas className="postcard" ref={ref} width="52" height="32" />
}
export function Backdrop() {
  const ref = useRef(null)
  useEffect(() => {
    function draw() {
      const el = ref.current,
        w = (el.width = Math.round(el.clientWidth / 2)),
        h = (el.height = Math.round(el.clientHeight / 2))
      const c = el.getContext('2d'),
        r = rng(434)
      const box = (x, y, a, b, fill) => {
        c.fillStyle = fill
        c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b))
      }
      const skyline = c.createLinearGradient(0, h * 0.46, 0, h)
      skyline.addColorStop(0, '#090a1000')
      skyline.addColorStop(0.83, '#332b4d')
      skyline.addColorStop(1, '#5a4a68')
      box(0, 0, w, h, skyline)
      for (let i = 0; i < 300; i++)
        box(r() * w, h * 0.72 + r() * h * 0.28, 6 + r() * 65, 1 + r() * 2, '#9583ca09')
      for (let j = 0; j < 3; j++) {
        const ink = ['#211f32', '#161524', '#0d0e18'][j]
        for (let i = 0; i < w / (5 + j * 5); i++) {
          const x = r() * w,
            y = h * (1 - r() * 0.19 + 0.034 * j),
            a = 2 + r() * (6 + j * 6)
          box(x, y, a, h, ink)
          box(x + 1, y - r() * 10, a * 0.6, 14, ink)
          if (r() > 0.4) box(x + 1, y - r() * 21, 1, 24, ink)
          for (let p = 0; p < 6; p++) box(x + r() * a, y + r() * 36, 1, 1, '#9480ab44')
        }
      }
      for (const [x, base, span] of [
        [w * 0.08, h * 0.81, 10],
        [w * 0.18, h * 0.9, 6],
        [w * 0.75, h * 0.86, 8],
        [w * 0.96, h * 0.72, 12],
      ]) {
        const ink = '#0c0d17'
        box(x, base, span, h, ink)
        box(x - 2, base + 3, span + 4, 3, ink)
        for (let i = 0; i < 6; i++) box(x + r() * span, base - r() * 17, 1, 22, ink)
        for (let i = 0; i < 9; i++) box(x - 1, base + 8 + i * 7, span + 2, 2, ink)
        box(x + 3, base - 15, 1, 15, ink)
        box(x + 3, base - 15, 1, 1, '#d28489')
        for (let t = 0; t < 2; t++)
          for (let k = -75; k < 75; k++)
            box(x + k, base + 4 + t * 4 + Math.abs(Math.sin(k * 0.021)) * (32 + t * 6), 1, 2, ink)
      }
      for (let i = 0; i < (w * h) / 520; i++) {
        const x = r() * w,
          y = r() * h
        if (i % 2) box(x, y, 0.5, 3 + 6 * r(), '#aea3ff10')
        else box(x, y, 1, 1, 'rgba(210,201,255,' + r() * 0.32 + ')')
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <canvas ref={ref} className="atmosphere" />
}

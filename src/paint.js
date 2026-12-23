import { bounds } from './world.js'
import { brokenShelter } from './karma.js'

export const pngBox = { x: 0, y: 0, w: 9227 * 28, h: 3977 * 28 }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const fit = (r, w, h, pad = 1) => ({
  x: r.x,
  y: r.y,
  z: clamp(Math.min(w / r.w, h / r.h) * pad, 0.00055, 0.85),
})
export const home = (w, h) => ({
  x: w < 550 ? 15800 : 17900,
  y: -3700,
  z: Math.max(0.0063, Math.min(w / 83000, h / 74600)),
})
export function canvasContext(el, w, h) {
  const dpr = Math.min(devicePixelRatio, 2)
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
  }
  const c = el.getContext('2d')
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  return c
}
export function screen(pt, view, w, h) {
  return { x: (pt.x - view.x) * view.z + w / 2, y: (pt.y - view.y) * view.z + h / 2 }
}
export function unproject(x, y, view, w, h) {
  return { x: view.x + (x - w / 2) / view.z, y: view.y + (y - h / 2) / view.z }
}
function visible(room, v, w, h, p = 0) {
  return (
    (Math.abs(room.x - v.x) - room.w / 2) * v.z < w / 2 + p &&
    (Math.abs(room.y - v.y) - room.h / 2) * v.z < h / 2 + p
  )
}
function path(c, ps) {
  c.beginPath()
  c.moveTo(ps[0], ps[1])
  for (let i = 2; i < ps.length; i += 2) c.lineTo(ps[i], ps[i + 1])
}
function stroke(c, ink, width) {
  c.strokeStyle = ink
  c.lineWidth = width
  c.stroke()
}
function dot(c, x, y, r, ink) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = ink
  c.fill()
}
function text(c, s, x, y, ink, style, halo = 5) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = style
  c.lineJoin = 'round'
  c.lineWidth = halo
  c.strokeStyle = '#090b12'
  c.strokeText(s, x, y)
  c.fillStyle = ink
  c.fillText(s, x, y)
}
function connection(c, g, v, w, h, selected = false) {
  const ps = g.line.map((p, i) => (i % 2 ? (p - v.y) * v.z + h / 2 : (p - v.x) * v.z + w / 2))
  const ink = selected ? '#ffd782' : '#d6d0e5'
  path(c, ps)
  stroke(c, '#090a13ce', selected ? 6 : 3.4)
  if (g.oneWay) c.setLineDash([5, 4])
  stroke(c, selected ? ink : '#bbb9cbb0', selected ? 3 : 1.35)
  c.setLineDash([])
  if (g.oneWay) {
    let best = 0,
      idx = 2
    for (let i = 2; i < ps.length; i += 2) {
      const len = Math.hypot(ps[i] - ps[i - 2], ps[i + 1] - ps[i - 1])
      if (len > best) {
        best = len
        idx = i
      }
    }
    c.save()
    const i = idx
    c.translate((ps[i] + ps[i - 2]) / 2, (ps[i + 1] + ps[i - 1]) / 2)
    c.rotate(Math.atan2(ps[i + 1] - ps[i - 1], ps[i] - ps[i - 2]))
    path(c, [-5, -5, 3, 0, -5, 5])
    stroke(c, ink, 2)
    c.restore()
  }
}
// Cache the detailed line work for the overview. At close range use the paths directly.
const previews = new WeakMap()
// Use the exported vertical edges to shade the playable area in the overview.
export function silhouette(path) {
  const rows = new Map(),
    result = new Path2D()
  for (const [, x, y, end] of path.matchAll(/M(-?\d+) (-?\d+)V(-?\d+)/g)) {
    for (let top = +y; top < +end; top += 20) {
      let interval = rows.get(top)
      if (!interval) rows.set(top, (interval = [+x, +x]))
      interval[0] = Math.min(interval[0], +x)
      interval[1] = Math.max(interval[1], +x)
    }
  }
  for (const [y, [left, right]] of rows) result.rect(left, y, right - left, 21)
  return result
}
function contents(c, r, scale, view, w, h) {
  const ink = r.ink
  for (const room of r.rooms) {
    if (view && !visible(room, view, w, h)) continue
    const x = room.x - room.w / 2,
      y = room.y - room.h / 2
    c.fillStyle = ink + '24'
    c.fillRect(x, y, room.w, room.h)
    c.strokeStyle = ink + '80'
    c.lineWidth = 1 / scale
    c.strokeRect(x, y, room.w, room.h)
    if (room.shape) {
      c.save()
      c.translate(r.dx, r.dy)
      if (!room.fill && room.outline) room.fill = silhouette(room.outline)
      if (room.fill) {
        c.fillStyle = ink + (view ? '61' : '96')
        c.fill(room.fill)
      }
      c.strokeStyle = ink + '60'
      c.lineWidth = Math.max(28, 2.5 / scale)
      c.stroke(room.shape)
      c.lineWidth = Math.max(8, 1.25 / scale)
      c.strokeStyle = ink
      c.stroke(room.shape)
      c.restore()
    }
  }
}
function preview(r) {
  if (previews.has(r)) return previews.get(r)
  const el = document.createElement('canvas'),
    s = 0.04
  el.width = Math.ceil(r.w * s) + 4
  el.height = Math.ceil(r.h * s) + 4
  const c = el.getContext('2d')
  c.setTransform(s, 0, 0, s, 2 - (r.x - r.w / 2) * s, 2 - (r.y - r.h / 2) * s)
  contents(c, r, s)
  if (r.rooms[0].shape) previews.set(r, el)
  return el
}
function drawRegion(c, r, v, w, h, tiles) {
  const z = v.z
  c.save()
  c.translate(w / 2 - v.x * z, h / 2 - v.y * z)
  c.scale(z, z)
  for (const { line } of r.links) {
    c.beginPath()
    c.moveTo(line[0], line[1])
    c.bezierCurveTo(...line.slice(2))
    stroke(c, r.ink + 'd4', Math.max(1.1 / z, 6))
  }
  if (z < 0.034) {
    const el = preview(r)
    c.imageSmoothingEnabled = true
    c.drawImage(el, r.x - r.w / 2 - 50, r.y - r.h / 2 - 50, el.width * 25, el.height * 25)
  } else contents(c, r, z, v, w, h)
  if (tiles && z > 0.063) {
    const level = clamp(Math.ceil(Math.log2(z)), -3, 0),
      size = 256 * 2 ** -level
    const x0 = v.x - w / 2 / z,
      x1 = v.x + w / 2 / z,
      y0 = v.y - h / 2 / z,
      y1 = v.y + h / 2 / z
    const seen = new Set()
    c.beginPath()
    for (const room of r.rooms)
      if (visible(room, v, w, h)) {
        const l = room.x - room.w / 2,
          t = room.y - room.h / 2
        c.rect(l, t, room.w, room.h)
        for (
          let i = Math.floor((Math.max(x0, l) - r.dx) / size);
          i <= Math.floor((Math.min(x1, l + room.w) - r.dx) / size);
          i++
        )
          for (
            let j = Math.floor((Math.max(y0, t) - r.dy) / size);
            j <= Math.floor((Math.min(y1, t + room.h) - r.dy) / size);
            j++
          )
            seen.add(i + '_' + j)
      }
    c.clip()
    for (const key of seen) {
      const [i, j] = key.split('_').map(Number),
        img = tiles(r.file, level, key)
      if (img) c.drawImage(img, i * size + r.dx, j * size + r.dy, size + 1, size + 1)
    }
  }
  c.restore()
}

// Place labels in screen space and use those same hit areas for clicks and touches.
export function markersFor(regions, layers, v, w, h, table, cat) {
  const result = []
  for (const r of regions) {
    if (!visible(r, v, w, h, 45)) continue
    const candidates = r.rooms.filter(
      (room) =>
        visible(room, v, w, h, 35) && ((room.cross && layers.gates) || (room.shelter && layers.shelters)),
    )
    candidates.sort((a, b) => Number(!!b.cross) - Number(!!a.cross))
    for (const room of candidates) {
      const { x: ox, y: oy } = screen(room, v, w, h)
      const entry = table[room.key]
      const radius =
        v.z <= 0.0055 ? clamp(v.z * 900, 1.4, 4.5) : clamp(v.z * 650 + 4, 7, 14) + (entry ? 1 : 0)
      let x = ox,
        y = oy
      for (let n = 0; n < 5 && radius > 5; n++) {
        const obstacle = result.find((m) => Math.hypot(m.x - x, m.y - y) < m.radius + radius + 2)
        if (!obstacle) break
        const angle = Math.atan2(y - obstacle.y, x - obstacle.x)
        x = obstacle.x + Math.cos(angle) * (obstacle.radius + radius + 4)
        y = obstacle.y + Math.sin(angle) * (obstacle.radius + radius + 4)
      }
      result.push({ room, entry, radius, x, y, ox, oy, broken: brokenShelter(cat, room) })
    }
  }
  return result
}
function symbol(c, m, sprites, active, v) {
  const { room, entry, x, y, ox, oy, radius: r, broken } = m
  const tint = broken ? '#ff9c90' : entry ? (entry.ok ? '#70efbf' : '#ff8e89') : '#ffdf98'
  c.save()
  if (Math.hypot(x - ox, y - oy) > r) {
    path(c, [ox, oy, x, y])
    stroke(c, '#100f19', 3)
    stroke(c, tint, 1.2)
  }
  c.translate(Math.round(x), Math.round(y))
  if (r <= 5 && !active) {
    if (!entry) {
      c.fillStyle = '#101018'
      c.fillRect(-r, -r, r * 2, r * 2)
      c.fillStyle = tint
      c.fillRect(1 - r, 1 - r, 2 * r - 2, 2 * r - 2)
    } else {
      dot(c, 0, 0, r + 0.6, '#101018')
      dot(c, 0, 0, r - 0.6, tint)
    }
    c.restore()
    return
  }
  if (active) {
    const zoom = Math.max(1.13, 10 / r)
    c.scale(zoom, zoom)
  }
  c.shadowColor = tint + '88'
  c.shadowBlur = active ? 12 : 6
  dot(c, 0, 0, r + 1.6, '#0b0914')
  c.shadowBlur = 0
  dot(c, 0, 0, r, '#11121e')
  stroke(c, active ? 'white' : tint, 1.65)
  const img = entry
    ? sprites.Gate
    : room.tags.includes('ANCIENTSHELTER')
      ? sprites.AncientShelter
      : sprites.Shelter
  if (img.complete && img.naturalWidth) {
    const size = 1.54 * r
    c.drawImage(img, 13, 12, 24, 26, -size / 2, -size / 2, size, size)
  }
  if (broken) {
    path(c, [-r * 0.76, r * 0.76, r * 0.76, -r * 0.76])
    stroke(c, '#191423', 4)
    stroke(c, tint, 2)
  }
  if (entry && v.z > 0.0075) {
    const locked = entry.lock
    if (v.z > 0.047 && !locked && Number.isInteger(entry.need)) {
      const glyph = sprites['Karma' + entry.need]
      if (glyph.complete && glyph.naturalWidth) {
        dot(c, 29, 0, 12, '#10101b')
        stroke(c, tint, 1.35)
        const size = entry.need === 10 ? 30 : 38
        c.drawImage(glyph, 29 - size / 2, -size / 2, size, size)
      }
    }
    const bx = r * 0.83,
      by = r * 0.65,
      rad = clamp(r * 0.6, 6.6, 8.5)
    dot(c, bx, by, rad + 1.35, '#10101b')
    dot(c, bx, by, rad, tint)
    c.fillStyle = '#141220'
    if (locked) {
      c.beginPath()
      c.arc(bx, by - 1.5, 2.2, Math.PI, Math.PI * 2)
      stroke(c, '#141220', 1.5)
      c.fillRect(bx - 3.5, by - 1.5, 7, 5.4)
    } else {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold ' + (r > 11 ? 12 : 10) + 'px sans-serif'
      c.fillText(entry.need === 'id' ? '✓' : entry.need, bx, by + 0.6)
    }
  }
  c.restore()
}
function label(c, r, v, w, h) {
  let { x, y } = screen({ x: r.x, y: r.y - r.h / 2 }, v, w, h)
  if (r.id === 'CC' && v.z > 0.007 && y < 103 && y > (-r.h * v.z) / 2) {
    x += r.w * 0.68 * v.z
    y += r.h * 0.46 * v.z
  }
  if (r.id === 'SI' && y < 98 && v.z > 0.007 && y > 0) {
    x -= r.w * 0.17 * v.z
    y += 13
  }
  const small = v.z < 0.0058,
    tiny = v.z < 0.00235
  const size = small ? clamp(Math.round(v.z * 4000), 10, 14) : clamp(Math.round(15 + v.z * 195), 13, 22)
  const str = tiny ? r.id : r.name.toUpperCase(),
    style = '600 ' + size + 'px "Barlow Condensed"'
  c.save()
  c.font = style
  c.letterSpacing = small ? '.6px' : '1.7px'
  const len = c.measureText(str).width
  const yy = y - (v.z < 0.006 ? 9 : 19)
  const labelX = small && x > 0 && x < w ? clamp(x, len / 2 + 4, w - len / 2 - 4) : x
  text(c, str, labelX, yy, small ? r.ink : '#fffcf5', style, small ? 3 : 6)
  if (small) {
    c.restore()
    return
  }
  for (const sign of [-1, 1]) {
    const ax = x + sign * (len / 2 + 11)
    path(c, [ax, yy - 3.5, ax + 3.5, yy, ax, yy + 3.5, ax - 3.5, yy])
    c.fillStyle = r.ink
    c.fill()
  }
  c.restore()
}
function drawRoutes(c, state) {
  const { routes, world, v, w, h } = state
  const project = (p) => screen(p, v, w, h)
  for (const route of routes) {
    const data = route.keys ? route.keys.map((k) => world.byKey[k]).filter(Boolean) : route.points
    if (!data?.length) continue
    const points = data.map(project)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const ps = []
    points.forEach(({ x, y }, i) => {
      if (i && route.keys && data[i].id === data[i - 1].id) {
        const link = world.regions
          .find((r) => r.id === data[i].id)
          .links.find(
            (g) => (g.a === data[i] && g.b === data[i - 1]) || (g.b === data[i] && g.a === data[i - 1]),
          )
        if (link) {
          const [ax, ay, bx, by, cx, cy, dx, dy] = link.line
          const samples = []
          for (let step = 0; step <= 8; step++) {
            const t = step / 8,
              u = 1 - t
            samples.push(
              project({
                x: u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t ** 3 * dx,
                y: u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t ** 3 * dy,
              }),
            )
          }
          if (link.a === data[i]) samples.reverse()
          samples.forEach((p) => ps.push(p.x, p.y))
        }
      } else if (i && route.keys) {
        const g = world.gates.find(
          (g) => (g.a === data[i] && g.b === data[i - 1]) || (g.b === data[i] && g.a === data[i - 1]),
        )
        if (g) {
          const sub = []
          for (let j = 0; j < g.line.length; j += 2) sub.push(project({ x: g.line[j], y: g.line[j + 1] }))
          if (g.a === data[i]) sub.reverse()
          sub.forEach((p) => ps.push(p.x, p.y))
        }
      }
      ps.push(x, y)
    })
    path(c, ps)
    stroke(c, '#14101a', 5.5)
    stroke(c, route.ink, 3)
    if (route.kind !== 'draw' || points.length === 1) {
      for (const p of [points[0], points.at(-1)]) {
        dot(c, p.x, p.y, 5, '#11111c')
        stroke(c, route.ink, 2.5)
      }
    }
  }
}
export function draw(el, state) {
  const { world, v, w, h, ids, layers, png, img, hover, tiles, focus } = state
  const c = canvasContext(el, w, h)
  if (png) {
    const { x, y } = screen({ x: 0, y: 0 }, v, w, h)
    if (img)
      c.drawImage(img, x - (pngBox.w * v.z) / 2, y - (pngBox.h * v.z) / 2, pngBox.w * v.z, pngBox.h * v.z)
  } else {
    const regions = world.regions.filter((r) => ids.includes(r.id) && visible(r, v, w, h, 80))
    if (layers.links)
      for (const g of world.gates)
        if (ids.includes(g.a.id) && ids.includes(g.b.id))
          connection(c, g, v, w, h, hover === g.a || hover === g.b || focus === g.a || focus === g.b)
    for (const r of regions) drawRegion(c, r, v, w, h, layers.art && tiles)
    for (const r of regions) {
      for (const room of r.rooms) {
        if (!visible(room, v, w, h, 12)) continue
        const { x, y } = screen(room, v, w, h)
        if (room === hover || room === focus) {
          const width = room.w * v.z,
            height = room.h * v.z
          c.fillStyle = '#ffffef17'
          c.fillRect(x - width / 2, y - height / 2, width, height)
          c.strokeStyle = '#fffdeb'
          c.lineWidth = 2
          c.strokeRect(x - width / 2 - 1, y - height / 2 - 1, width + 2, height + 2)
        }
        if (layers.tolls && room.tags.includes('SCAVOUTPOST'))
          text(c, '◆', x, y, '#ff9253', 'bold 17px sans-serif')
        if (layers.rooms && v.z > 0.041 && (v.z > 0.072 || !room.gate))
          text(c, room.name, x, y - (room.h * v.z) / 2 - 8, '#e2e1f1', '11px monospace', 3)
      }
      if (layers.labels && v.z > 0.0055) label(c, r, v, w, h)
    }
  }
  drawRoutes(c, state)
  if (!png) {
    for (const m of state.markers) symbol(c, m, state.sprites, m.room === hover || m.room === focus, v)
    if (v.z <= 0.0055 && layers.labels)
      for (const r of world.regions) if (ids.includes(r.id) && visible(r, v, w, h, 80)) label(c, r, v, w, h)
  }
}
export function minimap(el, state) {
  const { world, v, w, h, ids, png, img, pin } = state
  const cw = el.clientWidth,
    ch = el.clientHeight
  const c = canvasContext(el, cw, ch)
  const regions = world.regions
  const m = fit(png ? pngBox : bounds(regions), cw, ch, 0.92)
  if (png && img)
    c.drawImage(
      img,
      cw / 2 - (pngBox.w * m.z) / 2,
      ch / 2 - (pngBox.h * m.z) / 2,
      pngBox.w * m.z,
      pngBox.h * m.z,
    )
  if (!png)
    for (const r of regions) {
      c.fillStyle = ids.includes(r.id) ? r.ink + 'd0' : '#383643'
      for (const room of r.rooms) {
        const p = screen(room, m, cw, ch)
        c.fillRect(
          p.x - (room.w * m.z) / 2,
          p.y - (room.h * m.z) / 2,
          Math.max(1.2, room.w * m.z),
          Math.max(1.2, room.h * m.z),
        )
      }
    }
  if (pin) {
    const p = screen(pin, m, cw, ch)
    dot(c, p.x, p.y, 2.6, 'white')
  }
  const p = screen(v, m, cw, ch),
    a = (w * m.z) / v.z,
    b = (h * m.z) / v.z
  c.fillStyle = '#dbccfe19'
  c.fillRect(p.x - a / 2, p.y - b / 2, a, b)
  c.lineWidth = 1.2
  c.strokeStyle = '#eee5fc'
  c.strokeRect(p.x - a / 2, p.y - b / 2, a, b)
  return m
}

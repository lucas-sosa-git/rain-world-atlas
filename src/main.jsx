import React, { useState, useRef, useLayoutEffect, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ListOrdered,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  Search,
  Hand,
  Route,
  MapPin,
  Plus,
  Minus,
  Maximize,
  Minimize,
  LocateFixed,
  Scan,
  Undo2,
  Trash2,
  X,
  Menu,
  CircleHelp,
  Image as Picture,
  Map as MapIcon,
  Pencil,
  Waypoints,
  Flag,
  ExternalLink,
  MousePointer2,
  ArrowRight,
  MapPinned,
  RotateCcw,
} from 'lucide-react'
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import { Cat, Postcard, Backdrop } from './Art'
import { campaigns, cats, codes, color, spanish, title, shortest, bounds, notes } from './world'
import { home, fit, screen, unproject, clamp, pngBox, draw, minimap, markersFor } from './paint'
import { useWorld, useStored, useTiles } from './data'
import pngUrl from '../MAPA RAINWORLD.png'
import './style.css'
import { initialKarma, gateTable, blockage, brokenShelter, effective } from './karma'
import { sprites, readySprites, KarmaBar, KarmaOptions, GateStatus, Glyph, Opened } from './KarmaControls'

const defaultLayers = {
  labels: true,
  links: true,
  gates: true,
  shelters: true,
  rooms: true,
  tolls: false,
  art: true,
  mini: true,
}
const modes = [
  ['pan', Hand, 'Explorar'],
  ['route', Route, 'Trazar ruta'],
  ['pin', MapPin, 'Estoy aquí'],
]
const palette = ['#ffcf65', '#ff799b', '#64eecc', '#d0b3ff', '#ffffff']
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
function Button({ label, children, className = '', ...other }) {
  return (
    <button type="button" title={label} aria-label={label} className={'icon ' + className} {...other}>
      {children}
    </button>
  )
}
function App() {
  const [cat, change] = useStored('cat', 'white')
  const [layers, setLayers] = useStored('layers', defaultLayers)
  const [png, setPng] = useState(false)
  const [open, setOpen] = useState(() => innerWidth > 820)
  return <Atlas key={cat + png} {...{ cat, change, layers, setLayers, png, setPng, open, setOpen }} />
}
function Atlas({ cat, change, layers, setLayers, png, setPng, open, setOpen }) {
  const { world, error, rev } = useWorld(cat)
  const store = png ? 'png' : cat
  const [ids, setIds] = useStored('visible/' + cat, codes(cat))
  const [routes, setRoutes] = useStored('routes/' + store, [])
  const [settings, setSettings] = useStored('karma/' + cat, initialKarma(cat))
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    readySprites.then(() => setLoaded(true))
  }, [])
  const table = useMemo(() => (world ? gateTable(world, settings) : {}), [world, settings])
  const reviewed = useMemo(
    () =>
      world
        ? routes.map((route) => {
            if (!route.keys || png) return route
            const from = route.keys[0],
              to = route.keys.at(-1)
            const keys = shortest(world, from, to, ids, table)
            if (keys) return { ...route, keys }
            return {
              ...route,
              blocked: blockage(world, route.keys, table) || 'Hay regiones ocultas en este recorrido',
            }
          })
        : [],
    [routes, world, table, ids, png],
  )
  const [pin, setPin] = useStored('pin/' + store, null)
  const [view, setView] = useState(null)
  const [mode, setMode] = useState('pan'),
    [kind, kindSet] = useState(png ? 'line' : 'auto')
  const [ink, setInk] = useState(palette[0]),
    [draft, setDraft] = useState(null)
  const [popup, setPopup] = useState(null),
    [info, setInfo] = useState(null)
  const [hover, setHover] = useState(null),
    [cursor, setCursor] = useState(null)
  const [message, setMessage] = useState(''),
    [q, setQ] = useState('')
  const [img, setImg] = useState(null),
    [full, setFull] = useState(!!document.fullscreenElement)
  const [size, resize] = useState({ w: 1, h: 1 }),
    { w, h } = size
  const { tick, tile } = useTiles()
  const canvas = useRef(),
    mini = useRef(),
    miniView = useRef(),
    touch = useRef(new Map()),
    gesture = useRef(null),
    timer = useRef()
  const shown = world?.regions.filter((r) => ids.includes(r.id)) || []
  const defaultView = home(w, h)
  if (!png && world?.start && !['white', 'yellow'].includes(cat)) {
    defaultView.x = world.start.x
    defaultView.y = world.start.y
  }
  const v =
    view ||
    (png
      ? fit(pngBox, w, h, 0.93)
      : shown.length && ids.length < world.regions.length
        ? fit(bounds(shown), w, h, 0.84)
        : defaultView)
  const markers = useMemo(
    () => (png ? [] : markersFor(shown, layers, v, w, h, table, cat)),
    [world, ids, layers, view, w, h, table, png],
  )
  function update(patch) {
    const next = { ...settings, ...patch }
    if (cat === 'saint' && next.level === 10 && patch.level === 10) next.attuned = true
    setSettings(next)
    if (!world) return
    const changed = gateTable(world, next)
    setMessage('')
    if (draft?.pending) {
      const keys = shortest(world, draft.keys[0], draft.pending, ids, changed)
      if (keys) {
        setRoutes((rs) => rs.concat({ keys, ink, kind: 'auto' }))
        setDraft(null)
        setView(fit(bounds(keys.map((k) => world.byKey[k])), w, h, 0.65))
        say('Ruta disponible · ' + keys.length + ' salas')
        return
      }
      say(explain(draft.keys[0], draft.pending, ids, next))
      return
    }
    const blocked = routes.filter(
      (r) =>
        r.keys &&
        r.keys.every((k) => ids.includes(world.byKey[k].id)) &&
        !shortest(world, r.keys[0], r.keys.at(-1), ids, changed),
    )
    if (blocked.length) say('Rutas sin paso con este karma · ' + blocked.length + ' · Revisá Mis rutas')
    else if (routes.some((r) => r.keys)) say('Rutas actualizadas · Karma ' + effective(cat, next))
  }
  function explain(start, end, allowed, config) {
    const raw = shortest(world, start, end, allowed)
    if (!raw) return 'Sin conexión por las regiones visibles en este sentido.'
    for (let level = config.level + 1; level <= 10; level++) {
      if (shortest(world, start, end, allowed, gateTable(world, { ...config, level })))
        return (
          'Paso bloqueado · Necesitás karma ' + level + ' para esta ruta. Ajustá el nivel para reintentar.'
        )
    }
    const atMax = gateTable(world, { ...config, level: 10 })
    return blockage(world, raw, atMax) || 'No se puede pasar con los desbloqueos actuales.'
  }
  const project = (p) => screen(p, v, w, h)
  const pointer = (x, y) => unproject(x, y, v, w, h)
  const origin = !png && world?.start
  const marker = pin || origin
  const mPos = marker && project(marker),
    scale = clamp(v.z * 155, 0.36, 1)
  const markerVisible = marker && (png || ids.length > 0) && (!marker.id || ids.includes(marker.id))
  const isMobile = () => innerWidth <= 820
  function hideMobile() {
    if (isMobile()) setOpen(false)
  }
  function say(s) {
    clearTimeout(timer.current)
    setMessage(s)
    timer.current = setTimeout(() => setMessage(''), 3800)
  }
  function dismiss() {
    setPopup(null)
    setInfo(null)
    setHover(null)
  }
  function chooseMode(next) {
    if (draft) {
      if (kind === 'line' && draft.points.length > 1) setRoutes((a) => a.concat(draft))
      setDraft(null)
    }
    setMode(next)
    dismiss()
    setMessage('')
  }
  function setKind(k) {
    kindSet(k)
    setDraft(null)
    setMessage('')
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) => {
      resize({ w: e.contentRect.width, h: e.contentRect.height })
    })
    observer.observe(canvas.current)
    if (png) {
      const image = new Image()
      image.onload = () => setImg(image)
      image.src = pngUrl
    }
    const fs = () => setFull(!!document.fullscreenElement)
    const fail = () => say('El navegador no pudo guardar los cambios.')
    document.addEventListener('fullscreenchange', fs)
    window.addEventListener('save-error', fail)
    return () => {
      observer.disconnect()
      clearTimeout(timer.current)
      document.removeEventListener('fullscreenchange', fs)
      window.removeEventListener('save-error', fail)
    }
  }, [])
  function currentRoutes() {
    if (!png && !ids.length) return []
    const visible = reviewed.filter((r) => !r.blocked)
    return draft ? [...visible, draft] : visible
  }
  useLayoutEffect(() => {
    if (!world || !w || !h) return
    const state = {
      world,
      ids,
      layers,
      png,
      img,
      v,
      w,
      h,
      hover,
      focus: info,
      markers,
      sprites,
      pin: markerVisible ? marker : null,
      routes: currentRoutes(),
      tiles: tile,
    }
    draw(canvas.current, state)
    if (mini.current) miniView.current = minimap(mini.current, state)
  }, [
    world,
    ids,
    layers,
    img,
    view,
    w,
    h,
    hover,
    info,
    pin,
    draft,
    routes,
    rev,
    tick,
    markers,
    loaded,
    reviewed,
  ])
  function fitAll(list = ids) {
    if (!world) return
    const rs = world.regions.filter((r) => list.includes(r.id))
    if (!png && !rs.length) return
    setView(fit(png ? pngBox : bounds(rs), w, h, isMobile() ? 0.85 : 0.87))
    dismiss()
  }
  function zoom(f, x = w / 2, y = h / 2) {
    const p = pointer(x, y),
      z = clamp(v.z * f, 0.00055, png ? 0.22 : 0.85)
    setView({ x: p.x - (x - w / 2) / z, y: p.y - (y - h / 2) / z, z })
    setHover(null)
  }
  function center(r, room = false) {
    const allowed = ids.includes(r.id) ? ids : [...ids, r.id]
    if (allowed !== ids) setIds(allowed)
    const width = isMobile() && open ? innerWidth : w
    setView(room ? { x: r.x, y: r.y, z: Math.max(v.z, 0.083) } : fit(r, width, h, 0.74))
    if (room && mode === 'route' && kind === 'auto') connect(r, allowed, true)
    else if (room && mode === 'pin') setLocation(r)
    else setInfo(room ? r : null)
    setHover(null)
    setPopup(null)
    hideMobile()
  }
  function locate() {
    if (!marker) {
      chooseMode('pin')
      return
    }
    if (marker.id && !ids.includes(marker.id)) setIds([...ids, marker.id])
    setView({ x: marker.x, y: marker.y, z: Math.max(0.024, v.z) })
    dismiss()
  }
  function show(next) {
    setIds(next)
    setDraft(null)
    dismiss()
    if (next.length) fitAll(next)
  }
  function toggleRegion(id) {
    show(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
  }
  function selectAll() {
    show(ids.length === codes(cat).length ? [] : codes(cat))
  }
  function hit(p) {
    if (png) return
    const spot = project(p)
    const mark = markers.find(
      (m) =>
        Math.hypot(spot.x - m.x, spot.y - m.y) <= m.radius + 3 ||
        (m.entry &&
          v.z > 0.0075 &&
          Math.hypot(spot.x - m.x - m.radius * 0.83, spot.y - m.y - m.radius * 0.65) < 9) ||
        (m.entry &&
          !m.entry.lock &&
          Number.isInteger(m.entry.need) &&
          v.z > 0.047 &&
          Math.hypot(spot.x - m.x - 29, spot.y - m.y) < 12),
    )
    if (mark) return mark.room
    let closest,
      dist = Infinity
    for (const r of shown)
      for (const a of r.rooms) {
        const x = Math.abs(a.x - p.x),
          y = Math.abs(a.y - p.y)
        const pad = Math.min(650, 5 / v.z)
        if (x > a.w / 2 + pad || y > a.h / 2 + pad) continue
        const d = Math.hypot(x, y)
        if (d < dist) {
          closest = a
          dist = d
        }
      }
    return closest
  }
  function setLocation(p) {
    const r = p.key ? p : hit(p)
    setPin({ x: p.x, y: p.y, id: r?.id, name: r?.name })
    chooseMode('pan')
  }
  function connect(room, allowed, centerPath = false) {
    if (!room) return say('Elegí una sala del mapa para conectar la ruta.')
    if (!draft) {
      setMessage('')
      setDraft({ ink, kind, keys: [room.key] })
      return
    }
    if (room.key === draft.keys[0]) return say('Elegí otra sala como destino.')
    const keys = shortest(world, draft.keys[0], room.key, allowed, table)
    if (!keys) {
      setDraft({ ...draft, pending: room.key })
      return say(explain(draft.keys[0], room.key, allowed, settings))
    }
    setRoutes((rs) => rs.concat({ keys, ink, kind }))
    setDraft(null)
    if (centerPath) setView(fit(bounds(keys.map((k) => world.byKey[k])), w, h, 0.65))
    say(keys.length + ' salas · ' + [...new Set(keys.map((k) => k.split('/')[0]))].join(' → '))
  }
  function clickAt(p) {
    const room = hit(p)
    if (mode === 'pin') {
      setLocation(p)
      return
    }
    if (mode === 'pan') {
      setInfo(room || null)
      return
    }
    if (kind === 'line') setDraft({ ink, kind, points: [...(draft?.points || []), p] })
    if (kind === 'auto') connect(room, ids)
  }
  function local(e) {
    const b = canvas.current.getBoundingClientRect()
    return { x: e.clientX - b.left, y: e.clientY - b.top }
  }
  function down(e) {
    if (!world || e.button === 2 || (!ids.length && !png)) return
    const el = canvas.current
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    const point = local(e)
    touch.current.set(e.pointerId, point)
    dismiss()
    const pts = [...touch.current.values()]
    if (pts.length >= 2) {
      const [a, b] = pts
      if (kind === 'draw') setDraft(null)
      gesture.current = {
        scale: v.z / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        mid: pointer((a.x + b.x) / 2, (a.y + b.y) / 2),
      }
      return
    }
    const moving =
      mode === 'pan' &&
      markerVisible &&
      Math.hypot(mPos.x - point.x, mPos.y - 26 * scale - point.y) < Math.max(14, 21 * scale)
    const drawing = mode === 'route' && kind === 'draw' && !e.shiftKey && e.button !== 1
    gesture.current = { point, v, moving, drawing }
    if (drawing) setDraft({ ink, kind, points: [pointer(point.x, point.y)] })
  }
  function move(e) {
    const p = local(e),
      pos = pointer(p.x, p.y),
      g = gesture.current
    if (!touch.current.has(e.pointerId) || !g) {
      if (e.pointerType !== 'touch') {
        setHover(hit(pos))
        setCursor(p)
      }
      return
    }
    touch.current.set(e.pointerId, p)
    const pts = [...touch.current.values()]
    if (g.mid && pts.length >= 2) {
      const [a, b] = pts,
        z = clamp(g.scale * Math.hypot(a.x - b.x, a.y - b.y), 0.00055, png ? 0.22 : 0.85)
      setView({ z, x: g.mid.x - (a.x + b.x - w) / 2 / z, y: g.mid.y - (a.y + b.y - h) / 2 / z })
      return
    }
    if (!g.point) return
    const dx = p.x - g.point.x,
      dy = p.y - g.point.y
    if (Math.hypot(dx, dy) > 3) g.drag = true
    if (!g.drag) return
    if (g.moving) {
      setPin(pointer(p.x, p.y + 26 * scale))
      return
    }
    if (g.drawing) {
      setDraft((d) =>
        d && Math.hypot(d.points.at(-1).x - pos.x, d.points.at(-1).y - pos.y) * v.z > 2
          ? { ...d, points: d.points.concat(pos) }
          : d,
      )
      return
    }
    setView({ x: g.v.x - dx / g.v.z, y: g.v.y - dy / g.v.z, z: g.v.z })
  }
  function up(e) {
    const g = gesture.current,
      p = local(e)
    touch.current.delete(e.pointerId)
    gesture.current = null
    if (!g || g.mid) return
    if (g.drawing) {
      if (draft?.points.length > 1) setRoutes((a) => a.concat(draft))
      setDraft(null)
    } else if (g.moving && g.drag) setLocation(pointer(p.x, p.y + 26 * scale))
    else if (!g.drag) clickAt(pointer(p.x, p.y))
  }
  function undo() {
    if (draft) {
      setDraft(draft.points?.length > 1 ? { ...draft, points: draft.points.slice(0, -1) } : null)
      return
    }
    setRoutes((a) => a.slice(0, -1))
  }
  function toggle(name) {
    setPopup(popup === name ? null : name)
    setInfo(null)
  }
  function keypress(e) {
    if (e.key === 'Escape') {
      if (popup || info) dismiss()
      else if (draft) setDraft(null)
      else if (isMobile() && open) setOpen(false)
      else chooseMode('pan')
    }
    if (e.target.tagName === 'INPUT' || ['help', 'routes', 'delete', 'karma'].includes(popup)) return
    if (e.key === '+' || e.key === '=') zoom(1.4)
    if (e.key === '-') zoom(0.7)
    if (e.key === '0') fitAll()
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      undo()
    }
    if (
      e.target === canvas.current &&
      e.key === 'Enter' &&
      mode === 'route' &&
      kind === 'line' &&
      draft?.points.length > 1
    )
      chooseMode('pan')
    if (e.target === canvas.current) {
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const d = 100 / v.z
        setView({
          ...v,
          x: v.x + (e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0),
          y: v.y + (e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0),
        })
      }
      if (e.key === 'Enter' && (kind !== 'line' || mode !== 'route' || !draft?.points?.length))
        clickAt({ x: v.x, y: v.y })
    }
  }
  useEffect(() => {
    const wheel = (e) => {
      e.preventDefault()
      const p = local(e)
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -220, 220) * 0.0026), p.x, p.y)
    }
    const el = canvas.current
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keypress)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keypress)
    }
  })
  const match = normalize(q.trim())
  const results = codes(cat).filter((id) =>
    normalize([id, title(cat, id), spanish(id), campaigns.white.regions[id]].join(' ')).includes(match),
  )
  const roomResults =
    match.length > 1 && world
      ? world.rooms.filter((a) => normalize(a.name).includes(match)).slice(0, 24)
      : []
  const instruction =
    mode === 'pin'
      ? 'Tocá el mapa para mover tu posición'
      : mode === 'route'
        ? kind === 'auto'
          ? draft
            ? 'Desde ' + world.byKey[draft.keys[0]].name + ' · Elegí el destino'
            : 'Elegí la sala de inicio'
          : kind === 'line'
            ? 'Marcá los puntos y pulsá Listo'
            : 'Arrastrá para dibujar · Mayús para mover el mapa'
        : ''
  function miniClick(e) {
    if (!miniView.current) return
    const el = e.currentTarget,
      b = el.getBoundingClientRect(),
      p = unproject(
        e.clientX - b.left,
        e.clientY - b.top,
        miniView.current,
        el.clientWidth,
        el.clientHeight,
      )
    setView({ ...v, ...p })
    dismiss()
  }
  return (
    <main>
      {open && <div className="scrim mobile" onClick={() => setOpen(false)} />}
      {open && (
        <aside>
          <div className="brand">
            <Cat size={40} hero />
            <h1>
              RAIN WORLD<span>ATLAS INTERACTIVO</span>
            </h1>
            <Button label="Ocultar panel" onClick={() => setOpen(false)}>
              <ChevronLeft />
            </Button>
          </div>
          <div className="campaign">
            <div className="eyebrow">CAMPAÑA</div>
            <button className="select" aria-expanded={popup === 'cats'} onClick={() => toggle('cats')}>
              <Cat ink={cats[cat][1]} size={27} />
              {cats[cat][0]}
              <ChevronDown size={17} />
            </button>
            {popup === 'cats' && (
              <div className="catMenu panel">
                {Object.entries(cats).map(([id, [name, ink]]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setPopup(null)
                      setPng(false)
                      change(id)
                      hideMobile()
                    }}
                  >
                    <Cat ink={ink} size={24} />
                    {name}
                    {cat === id && <Check size={17} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!png && <KarmaBar {...{ cat, settings, update }} show={() => toggle('karma')} />}
          {!png ? (
            <>
              <div className="regionsHead">
                <div className="row">
                  <h2>Regiones</h2>
                  <span className="count">
                    {ids.length}/{codes(cat).length}
                  </span>
                  <button className="all" onClick={selectAll}>
                    {ids.length === codes(cat).length ? 'Ocultar todas' : 'Ver todas'}
                  </button>
                </div>
                <label className="search">
                  <Search size={17} />
                  <input
                    placeholder="Buscar región o sala…"
                    aria-label="Buscar región o sala"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && world) {
                        if (results[0]) center(world.regions.find((r) => r.id === results[0]))
                        else if (roomResults[0]) center(roomResults[0], true)
                      }
                    }}
                  />
                  {q && (
                    <Button label="Limpiar búsqueda" onClick={() => setQ('')}>
                      <X size={15} />
                    </Button>
                  )}
                </label>
              </div>
              <section className="list">
                {results.map((id) => {
                  const on = ids.includes(id),
                    name = title(cat, id)
                  return (
                    <div key={id} className={'region ' + (on ? '' : 'off')} style={{ '--ink': color(id) }}>
                      <button
                        className="regionName"
                        disabled={!world}
                        title={'Centrar ' + name + ' · ' + spanish(id)}
                        onClick={() => center(world.regions.find((r) => r.id === id))}
                      >
                        <Postcard id={id} />
                        <span>{name}</span>
                        <small>{id}</small>
                      </button>
                      <Button
                        label={(on ? 'Ocultar ' : 'Mostrar ') + name}
                        aria-pressed={on}
                        onClick={() => toggleRegion(id)}
                      >
                        {on ? <Eye size={17} /> : <EyeOff size={17} />}
                      </Button>
                    </div>
                  )
                })}
                {roomResults.map((r) => (
                  <button className="roomResult" key={r.key} onClick={() => center(r, true)}>
                    <span style={{ color: color(r.id) }}>{r.id}</span>
                    {r.name}
                    <ChevronRight size={15} />
                  </button>
                ))}
                {!results.length && !roomResults.length && <p>Sin coincidencias en esta campaña.</p>}
              </section>
            </>
          ) : (
            <section className="list original">
              <h2>Mapa original</h2>
              <p>
                Vista de referencia de tu PNG. Podés dibujar y marcar tu posición en esta imagen. Las
                anotaciones de esta vista se guardan por separado.
              </p>
            </section>
          )}
          <div className="sideFoot">
            <button
              onClick={() => {
                setPng(!png)
                hideMobile()
              }}
            >
              {png ? <MapIcon /> : <Picture />}
              {png ? 'Volver al atlas' : 'Mapa original'}
              <ChevronRight size={17} />
            </button>
            <a href="https://lucas-sosa-git.github.io/rain-world-atlas/guia/" target="_blank" rel="noreferrer">
              <CircleHelp size={20} />
              Guía y regiones
              <ExternalLink size={15} />
            </a>
          </div>
        </aside>
      )}
      <div className="stage">
        {!png && <Backdrop />}
        <canvas
          aria-label="Mapa interactivo de Rain World"
          tabIndex="0"
          ref={canvas}
          className={'map ' + mode + (hover ? ' over' : '')}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={() => setHover(null)}
          onPointerCancel={(e) => {
            touch.current.delete(e.pointerId)
            gesture.current = null
            if (kind === 'draw') setDraft(null)
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
        {markerVisible && (
          <div className="pin" style={{ left: mPos.x, top: mPos.y, scale }}>
            <Cat ink={pin ? '#fff' : cats[cat][1]} size={24} />
          </div>
        )}
        {hover && cursor && !info && !popup && (
          <div
            className="tooltip"
            style={{
              left: clamp(cursor.x + 15, 5, w - 265),
              top: cursor.y > h - 128 ? cursor.y - 112 : cursor.y + 19,
            }}
          >
            <b>{hover.name}</b>
            <small>
              {hover.shelter
                ? brokenShelter(cat, hover)
                  ? 'Refugio roto · '
                  : hover.tags.includes('ANCIENTSHELTER')
                    ? 'Refugio antiguo · '
                    : 'Refugio · '
                : ''}
              {hover.cross ? '→ ' + title(cat, world.byKey[hover.cross].id) : title(cat, hover.id)}
            </small>
            {table[hover.key] && <GateStatus entry={table[hover.key]} />}
          </div>
        )}
        {!open && (
          <Button className="panel opener" label="Mostrar regiones" onClick={() => setOpen(true)}>
            <Menu />
          </Button>
        )}
        <div className="toolbar panel">
          {modes.map(([id, Icon, name]) => (
            <button
              key={id}
              aria-label={name}
              title={name}
              aria-pressed={mode === id}
              className={mode === id ? 'active' : ''}
              onClick={() => chooseMode(mode === id ? 'pan' : id)}
            >
              <Icon size={18} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div className="topRight">
          <Button className="panel" label="Guía del atlas" onClick={() => toggle('help')}>
            <CircleHelp />
          </Button>
          {document.fullscreenEnabled && (
            <Button
              className="panel full"
              label={full ? 'Salir de pantalla completa' : 'Pantalla completa'}
              onClick={async () => {
                try {
                  await (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())
                } catch {
                  say('Pantalla completa no disponible')
                }
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </Button>
          )}
        </div>
        {mode === 'route' && (
          <div className="routeBar panel">
            {!png && (
              <Button
                label="Conectar salas"
                className={kind === 'auto' ? 'chosen' : ''}
                onClick={() => setKind('auto')}
              >
                <Waypoints />
              </Button>
            )}
            <Button
              label="Unir puntos"
              className={kind === 'line' ? 'chosen' : ''}
              onClick={() => setKind('line')}
            >
              <MousePointer2 />
            </Button>
            <Button
              label="Dibujar a mano"
              className={kind === 'draw' ? 'chosen' : ''}
              onClick={() => setKind('draw')}
            >
              <Pencil />
            </Button>
            <button
              className="palette"
              title="Cambiar color del trazo"
              aria-label="Cambiar color del trazo"
              onClick={() => {
                const next = palette[(palette.indexOf(ink) + 1) % palette.length]
                setInk(next)
                if (draft) setDraft({ ...draft, ink: next })
              }}
            >
              <span style={{ background: ink }} />
            </button>
            {routes.length > 0 && (
              <Button label="Ver mis rutas" onClick={() => toggle('routes')}>
                <ListOrdered />
              </Button>
            )}
            <Button label="Deshacer" disabled={!draft && !routes.length} onClick={undo}>
              <Undo2 />
            </Button>
            <Button
              label="Borrar rutas"
              disabled={!draft && !routes.length}
              onClick={() => toggle('delete')}
            >
              <Trash2 />
            </Button>
            <button className="done" onClick={() => chooseMode('pan')}>
              Listo
            </button>
          </div>
        )}
        {mode === 'pin' && (
          <div className="routeBar panel">
            <button
              className="action"
              onClick={() => {
                setPin(null)
                chooseMode('pan')
              }}
            >
              <RotateCcw size={16} />
              {png ? 'Quitar posición' : 'Volver al inicio'}
            </button>
            <Button label="Cancelar" onClick={() => chooseMode('pan')}>
              <X />
            </Button>
          </div>
        )}
        {(message || instruction) && (
          <div role="status" className={'notice ' + (mode === 'pan' ? 'simple' : '')}>
            {message || instruction}
          </div>
        )}
        <div className="tools">
          <Button label="Centrar en mi posición" className="panel" onClick={locate}>
            <LocateFixed />
          </Button>
          <div className="panel zoom">
            <Button label="Acercar" onClick={() => zoom(1.5)}>
              <Plus />
            </Button>
            <Button label="Alejar" onClick={() => zoom(1 / 1.5)}>
              <Minus />
            </Button>
            <Button label="Ajustar a las regiones visibles" onClick={() => fitAll()}>
              <Scan />
            </Button>
          </div>
        </div>
        {!open && !png && (
          <button
            className="compactKarma panel"
            aria-label="Configurar karma"
            onClick={() => toggle('karma')}
          >
            <Glyph name={'Karma' + settings.level} size={20} />
            Karma {effective(cat, settings)}
          </button>
        )}
        <div className="lowerLeft">
          <button
            className={'panel layerButton ' + (popup === 'layers' ? 'chosen' : '')}
            onClick={() => toggle('layers')}
            aria-expanded={popup === 'layers'}
          >
            <Layers size={18} />
            Capas
            <ChevronDown size={15} />
          </button>
          {!png && (
            <div className="legend">
              <span>
                <span className="markKey safe">
                  <Glyph name="Shelter" size={14} />
                </span>
                Refugio
              </span>
              <span>
                <span className="markKey pass">
                  <Glyph name="Gate" size={14} />
                </span>{' '}
                Disponible
              </span>
              <span>
                <span className="markKey fail">
                  <Glyph name="Gate" size={14} />
                </span>{' '}
                Bloqueada
              </span>
            </div>
          )}
        </div>
        {layers.mini && (
          <div className="mini panel">
            <canvas
              aria-label="Minimapa"
              ref={mini}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                miniClick(e)
              }}
              onPointerMove={(e) => {
                if (e.buttons) miniClick(e)
              }}
            />
          </div>
        )}
        {popup === 'layers' && (
          <section className="layerMenu panel">
            <div className="row">
              <h2>Capas</h2>
              <Button label="Cerrar capas" onClick={dismiss}>
                <X />
              </Button>
            </div>
            {Object.entries({
              labels: 'Nombres de región',
              links: 'Conexiones',
              gates: 'Puertas de karma',
              shelters: 'Refugios',
              tolls: 'Peajes de carroñeros',
              rooms: 'Códigos al acercar',
              art: 'Capturas al acercar',
              mini: 'Minimapa',
            })
              .filter(([k]) => !png || k === 'mini')
              .map(([k, name]) => (
                <button
                  key={k}
                  role="switch"
                  aria-checked={layers[k]}
                  onClick={() => setLayers({ ...layers, [k]: !layers[k] })}
                >
                  {name}
                  <i />
                </button>
              ))}
          </section>
        )}
        {(!world || error || (png && !img)) && (
          <div className="empty panel">
            {error ? 'No se pudieron cargar los mapas. Recargá la página.' : 'Cargando mapa…'}
          </div>
        )}
        {!ids.length && !png && (
          <div className="empty panel">
            <h2>No hay regiones visibles</h2>
            <p>Activá una o varias desde el panel.</p>
            <button className="done" onClick={selectAll}>
              Ver todas
            </button>
          </div>
        )}
        {info && (
          <RoomPanel
            {...{
              info,
              world,
              cat,
              dismiss,
              center,
              chooseMode,
              setKind,
              setDraft,
              setLocation,
              ink,
              table,
              settings,
              update,
              toggle,
            }}
          />
        )}
        {popup === 'karma' && (
          <Modal close={dismiss}>
            <KarmaOptions {...{ cat, settings, update, world }} close={dismiss} />
          </Modal>
        )}
        {popup === 'help' && <Help {...{ cat, png, dismiss, world, center }} />}
        {popup === 'routes' && (
          <Modal close={dismiss}>
            <h2>Mis rutas</h2>
            {!routes.length && <p>No quedan rutas guardadas.</p>}
            {reviewed.map((route, i) => {
              const rooms = route.keys?.map((k) => world.byKey[k])
              const points = rooms || route.points.map((p) => ({ ...p, w: 100, h: 100 }))
              const from = rooms?.[0],
                to = rooms?.at(-1)
              return (
                <div className="routeItem" key={i}>
                  <div className="row">
                    <button
                      onClick={() => {
                        if (rooms) setIds([...new Set([...ids, ...rooms.map((r) => r.id)])])
                        setView(fit(bounds(points), w, h, 0.65))
                        chooseMode('pan')
                      }}
                    >
                      <Route size={18} color={route.ink} />
                      {rooms
                        ? from.name + ' → ' + to.name
                        : (route.kind === 'draw' ? 'Dibujo libre ' : 'Recorrido por puntos ') + (i + 1)}
                    </button>
                    <Button
                      label={'Quitar ruta ' + (i + 1)}
                      onClick={() => setRoutes((old) => old.filter((_, j) => j !== i))}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                  {route.blocked && <p className="fail">Ruta en pausa · {route.blocked}</p>}
                  {rooms && (
                    <details>
                      <summary>
                        {rooms.length} salas · {[...new Set(rooms.map((r) => r.id))].join(' → ')}
                      </summary>
                      <p>
                        {route.blocked
                          ? 'Último trazado guardado'
                          : 'Calculada con karma ' + effective(cat, settings)}
                        . Comprobá los saltos y el oxígeno antes de salir.
                      </p>
                      {rooms.map((r, j) => (
                        <button
                          key={r.key}
                          onClick={() => {
                            chooseMode('pan')
                            if (!ids.includes(r.id)) setIds([...ids, r.id])
                            setView({ x: r.x, y: r.y, z: 0.1 })
                            setInfo(r)
                          }}
                        >
                          <small>{j + 1}</small>
                          <span style={{ color: color(r.id) }}>{r.id}</span>
                          {r.name}
                          {r.cross && r.cross === rooms[j + 1]?.key && (
                            <span className={table[r.key].ok ? 'pass' : 'fail'}>
                              {' '}
                              · {typeof table[r.key].need === 'number' ? 'K' + table[r.key].need : 'ID'}
                            </span>
                          )}
                        </button>
                      ))}
                    </details>
                  )}
                </div>
              )
            })}
          </Modal>
        )}
        {popup === 'delete' && (
          <Modal close={dismiss}>
            <h2>¿Borrar los trazos de esta vista?</h2>
            <p>Tu marcador y las demás campañas se conservan.</p>
            <div className="row">
              <button className="action" onClick={dismiss}>
                Cancelar
              </button>
              <button
                className="done"
                onClick={() => {
                  setRoutes([])
                  setDraft(null)
                  dismiss()
                }}
              >
                Borrar rutas
              </button>
            </div>
          </Modal>
        )}
      </div>
    </main>
  )
}
function RoomPanel({
  info,
  world,
  cat,
  dismiss,
  center,
  chooseMode,
  setKind,
  setDraft,
  setLocation,
  ink,
  table,
  settings,
  update,
  toggle,
}) {
  const other = world.byKey[info.cross],
    gate = world.gates.find((g) => g.a === info || g.b === info)
  const detail =
    gate?.name === 'GATE_UW_SL' && world.byKey['SL/GATE_UW_SL']
      ? 'El Precipicio está roto. La puerta da a un sector aislado de Shoreline.'
      : notes[gate?.name]
  return (
    <section className="roomPanel panel">
      <div className="row">
        <span style={{ color: color(info.id) }}>{title(cat, info.id)}</span>
        <Button label="Cerrar ficha" onClick={dismiss}>
          <X size={18} />
        </Button>
      </div>
      <h2>{info.name}</h2>
      {info.shelter && (
        <p className="shelterName">
          <Glyph name={info.tags.includes('ANCIENTSHELTER') ? 'AncientShelter' : 'Shelter'} />
          {brokenShelter(cat, info)
            ? 'Refugio roto en esta campaña'
            : info.tags.includes('ANCIENTSHELTER')
              ? 'Refugio antiguo'
              : 'Refugio'}
        </p>
      )}
      {other && (
        <div className="gateReadout">
          <strong>
            <Glyph name="Gate" />
            {info.id} → {other.id}
          </strong>
          <GateStatus entry={table[info.key]} />
          <small>Regreso · {table[other.key].reason}</small>
          {cat === 'yellow' && !gate.oneWay && (
            <Opened settings={settings} name={info.name} update={update}>
              Ya crucé esta puerta
            </Opened>
          )}
          <button onClick={() => toggle('karma')}>Configurar karma y accesos</button>
        </div>
      )}
      {info.tags.includes('SCAVOUTPOST') && <p>Peaje de carroñeros</p>}
      {info.gate && !other && <p>Sin cruce a otra región en esta campaña.</p>}
      {other && (
        <button className="action" onClick={() => center(other, true)}>
          <ArrowRight size={16} />
          {gate.oneWay && gate.b === info ? 'Solo desde ' : ''}
          {title(cat, other.id)}
        </button>
      )}
      {detail && <p>{detail}</p>}
      <div className="row">
        <button className="action" onClick={() => setLocation(info)}>
          <MapPin size={15} />
          Estoy aquí
        </button>
        <button
          className="action"
          onClick={() => {
            chooseMode('route')
            setKind('auto')
            setDraft({ kind: 'auto', keys: [info.key], ink })
          }}
        >
          <Route size={16} />
          Desde aquí
        </button>
      </div>
    </section>
  )
}
function Modal({ close, children }) {
  const dialog = useRef()
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="panel"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div>
        <Button className="close" label="Cerrar" onClick={close}>
          <X />
        </Button>
        {children}
      </div>
    </dialog>
  )
}
function Help({ cat, png, dismiss, world, center }) {
  return (
    <Modal close={dismiss}>
      <h2>Guía del atlas</h2>
      <a href="https://lucas-sosa-git.github.io/rain-world-atlas/guia/" target="_blank" rel="noreferrer">
        Guía web y regiones por campaña <ExternalLink size={14} />
      </a>
      <a href="https://lucas-sosa-git.github.io/rain-world-atlas/en/" target="_blank" rel="noreferrer" lang="en">
        English map guide <ExternalLink size={14} />
      </a>
      <h3>
        <Cat ink={cats[cat][1]} size={22} />
        {cats[cat][0]}
      </h3>
      <p>{cats[cat][2]}</p>
      {!png && world && (
        <button className="action" onClick={() => center(world.start, true)}>
          <Flag size={15} />
          Ver inicio · {world.start.name}
        </button>
      )}
      <h3>
        <Layers size={18} /> Combinar regiones
      </h3>
      <p>
        Usá los ojos para mostrar u ocultar regiones. Pulsá un nombre para centrarlo y el marco de ajuste
        para ver la selección completa. Las líneas discontinuas marcan pasos de un sentido.
      </p>
      <h3>
        <Route size={18} /> Trazar rutas
      </h3>
      <p>
        Elegí dos salas en el mapa o el buscador para buscar el camino con menos conexiones visibles. El
        cálculo comprueba cada puerta según tu campaña, karma, dirección y accesos marcados. Podés ajustar
        el nivel en el panel. Para el Monje, indicá qué puertas ya cruzaste. El Artífice puede sumar karma
        prestado. El número indica el mínimo para cruzar desde ese lado. El candado señala un bloqueo
        especial. Los refugios tachados están rotos en esta campaña. No se simulan saltos, corrientes, el
        uso previo de una puerta en el ciclo ni todos los sentidos de los conductos. Los accesos sin enlace
        de sala requieren trazado manual.
      </p>
      <p>
        Usá el cursor para unir puntos o el lápiz para dibujar libremente. Con el lápiz, arrastrá con Mayús
        o con dos dedos para mover el mapa.
      </p>
      <h3>
        <MapPinned size={18} /> Estoy aquí
      </h3>
      <p>
        El gato señala el inicio hasta que lo arrastres o marques una posición. En el modo de trazado, el
        botón de lista permite repasar las salas de cada ruta. Las rutas y el marcador se guardan en este
        navegador por campaña. La PNG tiene su propio espacio.
      </p>
      <p>
        Usá la rueda o dos dedos para acercarte. Las teclas +, − y 0 controlan la vista. Escape cierra la
        herramienta y Ctrl + Z deshace el último trazo.
      </p>
      <h3>Fuentes y créditos</h3>
      <p>
        Rain World y Downpour pertenecen a sus respectivos creadores. Atlas de fans basado en la PNG del
        proyecto y en la cartografía comunitaria de Henpemaz, Dual y NobleCat57 (v1.9.07b). Las capturas
        requieren internet.
      </p>
      {[
        ['Mapa de referencia', 'https://rainworldmap.blog/es/#map-tool'],
        ['Rain World Downpour Map', 'https://rain-world-downpour-map.github.io/'],
        ['Mapa de Henpemaz', 'https://henpemaz.github.io/Rain-World-Interactive-Map/'],
        [
          'Iconos de karma · Rain World Wiki vía Vultumast',
          'https://github.com/Vultumast/RainWorldSaveEditor/blob/master/LICENSE-ASSETS.md',
        ],
        ['Wiki de Rain World', 'https://rainworld.miraheze.org/wiki/Regions'],
      ].map(([name, url]) => (
        <a key={url} href={url} target="_blank" rel="noreferrer">
          {name}
          <ExternalLink size={14} />
        </a>
      ))}
    </Modal>
  )
}
createRoot(document.getElementById('root')).render(<App />)

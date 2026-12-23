import campaigns from './campaigns.json' with { type: 'json' }
export { campaigns }
export const cats = {
  white: [
    'Superviviente',
    '#fff9ee',
    'Outskirts. Para acceder a Outer Expanse, primero desbloqueá la puerta en la campaña del Glotón.',
  ],
  yellow: [
    'Monje',
    '#ffe67e',
    'Empieza en Outskirts. Las puertas de karma que ya cruzaste se mantienen abiertas. Outer Expanse requiere el desbloqueo del Glotón.',
  ],
  red: [
    'Cazador',
    '#fc8488',
    'Parte de Farm Arrays. Con ciclos limitados, planificá los refugios de camino a Shoreline. Outer Expanse está cerrada.',
  ],
  gourmand: [
    'Glotón',
    '#edba91',
    'Comienza en Shaded Citadel. Visitá a Five Pebbles para abrir el acceso desde Subterranean a Outer Expanse.',
  ],
  artificer: [
    'Artífice',
    '#e56066',
    'Parte de Garbage Wastes. Waterfront Facility sustituye a Shoreline. Para entrar a Metropolis necesitás la marca del ciudadano de Five Pebbles.',
  ],
  rivulet: [
    'Riachuelo',
    '#88ddf9',
    'Comienza en Drainage System. The Rot reemplaza a Five Pebbles. La celda de rarefacción es clave para atravesar Submerged Superstructure.',
  ],
  spear: [
    'Maestro lancero',
    '#c097e9',
    'Entra por el extremo de Outskirts. Desde Waterfront Facility hay dos accesos a Looks to the Moon.',
  ],
  saint: [
    'Santo',
    '#a0ed80',
    'Empieza en Windswept Spires. Undergrowth sustituye a Drainage System y Silent Construct a Shaded Citadel. Para el descenso a Rubicon necesitás karma máximo.',
  ],
  inv: [
    'Inv',
    '#6969bd',
    'Campaña secreta con nombres y condiciones especiales. Las rutas son orientativas y no contemplan los peligros de cada ciclo.',
  ],
}
// Relative centers in thousands of game pixels. Region interiors keep the export coordinates.
const placement = {
  SU: [0, 1, '#69ddc7', 'Afueras'],
  HI: [35, -5, '#f6bd67', 'Complejo industrial'],
  DS: [6, 20.5, '#b397ff', 'Sistema de drenaje'],
  GW: [46, 18, '#b4d771', 'Vertederos'],
  CC: [32, -30, '#ff896c', 'Chimenea'],
  SI: [-5, -24, '#edacd6', 'Islas celestes'],
  LF: [-41, -5, '#80b5dc', 'Campos de cultivo'],
  SH: [83, -5, '#ada2ef', 'Ciudadela sombría'],
  SL: [135, 19, '#79caff', 'Costa'],
  VS: [78, 42, '#de84ba', 'Tuberías'],
  UW: [85, -41, '#eeae80', 'El exterior'],
  SS: [129, -45, '#9db8f5', 'Cinco guijarros'],
  SB: [12, 54, '#ea9179', 'Subterráneo'],
  OE: [-66, 27, '#e7c18a', 'Extensión exterior'],
  MS: [190, 30, '#5eb4c7', 'Superestructura sumergida'],
  LC: [61, -85, '#f3d274', 'Metrópolis'],
  UG: [6, 20.5, '#b397ff', 'Maleza'],
  CL: [83, -6, '#b7acec', 'Construcción silenciosa'],
  HR: [11, 100, '#ff7677', 'Rubicón'],
  DM: [172, 15, '#85d7ed', 'Mira a la luna'],
  LM: [134, 13, '#82bce9', 'Instalación costera'],
  RM: [129, -45, '#be94cf', 'La putrefacción'],
}
export const regionOrder = 'SU HI DS GW SH SL CC SI LF VS UW SS SB OE MS'.split(' ')
const variants = { UG: 'DS', LM: 'SL', RM: 'SS', CL: 'SH' }
export const codes = (cat) => Object.keys(campaigns[cat].regions).sort((a, b) => order(a) - order(b))
function order(id) {
  const n = regionOrder.indexOf(variants[id] || id)
  return n < 0 ? 99 : n
}
export const color = (id) => placement[id][2]
export const spanish = (id) => placement[id][3]
export const title = (cat, id) =>
  cat === 'inv' && ['VS', 'GW', 'SU'].includes(id)
    ? campaigns.white.regions[id]
    : campaigns[cat].regions[id]
export const notes = {
  GATE_OE_SU: 'La corriente solo permite viajar desde Outer Expanse a Outskirts.',
  GATE_SB_OE: 'Acceso condicionado al progreso del Glotón con Five Pebbles.',
  GATE_UW_LC: 'Requiere la marca del ciudadano.',
  GATE_SL_MS: 'Salida de Bitter Aerie hacia la costa. No es la entrada submarina.',
  GATE_MS_SL: 'Acceso bajo el agua. Tené en cuenta la capacidad pulmonar de tu slugcat.',
  GATE_SL_VS: 'El túnel está sumergido. Volver desde la costa exige una inmersión larga.',
  GATE_LF_SB: 'La caída hacia Subterranean dificulta el regreso por la misma puerta.',
  RUBICON: 'Descenso a Rubicon, sin retorno. Conexión de historia aproximada.',
}
function makeRegion(cat, id, data) {
  const [x, y, ink] = placement[id]
  const left = Math.min(...data.rooms.map((a) => a[1])),
    top = Math.min(...data.rooms.map((a) => a[2]))
  const w = Math.max(...data.rooms.map((a) => a[3])) - left,
    h = Math.max(...data.rooms.map((a) => a[4])) - top
  const dx = Math.round(x * 1000 - w / 2 - left),
    dy = Math.round(y * 1000 - h / 2 - top)
  const region = {
    id,
    ink,
    dx,
    dy,
    w,
    h,
    x: x * 1000,
    y: y * 1000,
    name: title(cat, id),
    file: campaigns[cat].files[id],
  }
  region.rooms = data.rooms.map(([name, a, b, c, d, tags], i) => ({
    name,
    key: id + '/' + name,
    i,
    id,
    tags,
    x: dx + (a + c) / 2,
    y: dy + (b + d) / 2,
    w: c - a,
    h: d - b,
    shelter: tags.some((t) => t.endsWith('SHELTER')),
    gate: name.startsWith('GATE_'),
    neighbors: [],
  }))
  region.links = data.links.map(([i, j, ...points]) => {
    const a = region.rooms[i],
      b = region.rooms[j]
    const line = points.map((p, k) => p + (k % 2 ? dy : dx))
    if (a.gate) a.side = Number(line[0] > a.x)
    if (b.gate) b.side = Number(line.at(-2) > b.x)
    a.neighbors.push(b.key)
    b.neighbors.push(a.key)
    return { line, a, b }
  })
  return region
}
// Corridors are schematic between exports. Keep the elbows in the gaps between maps.
function corridor(a, b, name) {
  const { x, y } = a,
    { x: u, y: v } = b
  const viaX = (k) => [x, y, k, y, k, v, u, v],
    viaY = (k) => [x, y, x, k, u, k, u, v]
  switch (name) {
    case 'GATE_SU_HI':
      return viaX(16850)
    case 'GATE_HI_CC':
      return viaY(-13800)
    case 'GATE_SI_VS':
      return [x, y, x, -12800, 18000, -12800, 18000, 8000, 70500, 8000, 70500, v, u, v]
    case 'GATE_HI_VS':
      return [x, y, x, 10300, 51200, 10300, 51200, v, u, v]
    case 'GATE_DS_CC':
      return [x, y, x, 5900, 53800, 5900, 53800, v, u, v]
    case 'GATE_LF_SB':
      return [x, y, x, 11800, -20800, 11800, -20800, v, u, v]
    case 'GATE_SB_SL':
      return viaY(67000)
    case 'GATE_SH_UW':
      return viaX(115300)
    case 'GATE_GW_SH':
      return viaY(6800)
    case 'GATE_UW_SL':
      return viaX(115700)
    case 'GATE_SB_VS':
      return viaX(43600)
    case 'GATE_OE_SU':
      return viaX(-18900)
    case 'GATE_SB_OE':
      return viaX(-22900)
    case 'GATE_UW_SS':
      return viaY(-19500)
    case 'GATE_SS_UW':
      return viaY(-71000)
    case 'GATE_UW_LC':
      return viaY(-65500)
    case 'RUBICON':
      return [x, y, x, 73400, -12500, 73400, -12500, v, u, v]
    default:
      return Math.abs(x - u) > Math.abs(y - v) ? viaX((x + u) / 2) : viaY((y + v) / 2)
  }
}
export function makeWorld(cat, files) {
  const regions = codes(cat).map((id) => makeRegion(cat, id, files[id]))
  const rooms = regions.flatMap((r) => r.rooms),
    byKey = Object.fromEntries(rooms.map((r) => [r.key, r]))
  const gates = [],
    ends = {}
  function join(a, b, name, oneWay = false) {
    a.neighbors.push(b.key)
    if (!oneWay) b.neighbors.push(a.key)
    const gate = { a, b, name, oneWay, line: corridor(a, b, name) }
    a.crossName = b.crossName = name
    a.cross = b.key
    b.cross = a.key
    gates.push(gate)
  }
  for (const room of rooms.filter((r) => r.gate)) {
    const name = room.name
    const other = ends[name]
    if (!other) {
      ends[name] = room
      continue
    }
    const first = {
      GATE_OE_SU: 'OE',
      GATE_SL_MS: 'MS',
      GATE_SB_OE: 'SB',
      GATE_SI_VS: 'SI',
      GATE_UW_SS: 'UW',
      GATE_SS_UW: 'SS',
      GATE_DS_CC: 'DS',
      GATE_GW_SH: 'GW',
      GATE_SB_SL: 'SB',
      GATE_UW_SL: 'UW',
      GATE_HI_CC: 'HI',
      GATE_SH_UW: 'SH',
      GATE_SB_VS: 'SB',
      GATE_LF_SB: 'LF',
    }[name]
    const [a, b] = room.id === first ? [room, other] : [other, room]
    join(a, b, name, ['GATE_OE_SU', 'GATE_SL_MS'].includes(name))
  }
  if (cat === 'saint') join(byKey['SB/SB_E05SAINT'], byKey['HR/HR_C01'], 'RUBICON', true)
  const start = byKey[campaigns[cat].startingRegion + '/' + campaigns[cat].startingRoom]
  return { cat, regions, rooms, byKey, gates, start }
}
export function shortest(world, from, to, allowed, table) {
  if (!world.byKey[from] || !world.byKey[to] || !allowed.includes(world.byKey[from].id)) return null
  const via = new Map([[from, null]]),
    queue = [from]
  for (let i = 0; i < queue.length; i++) {
    const key = queue[i]
    if (key === to) {
      const keys = []
      for (let p = key; p; p = via.get(p)) keys.push(p)
      return keys.reverse()
    }
    for (const next of world.byKey[key].neighbors) {
      if (table && world.byKey[key].cross === next && !table[key]?.ok) continue
      if (!via.has(next) && allowed.includes(world.byKey[next].id)) {
        via.set(next, key)
        queue.push(next)
      }
    }
  }
  return null
}
export function bounds(rs) {
  const minX = Math.min(...rs.map((r) => r.x - r.w / 2)),
    maxX = Math.max(...rs.map((r) => r.x + r.w / 2))
  const minY = Math.min(...rs.map((r) => r.y - r.h / 2)),
    maxY = Math.max(...rs.map((r) => r.y + r.h / 2))
  return { x: (maxX + minX) / 2, y: (maxY + minY) / 2, w: maxX - minX, h: maxY - minY }
}

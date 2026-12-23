// Rain World + More Slugcats, world/gates/locks.txt. Values are left, right.
// Use the physical side of the local pipe, not the first two letters of a region:
// GATE_DS_SB, for instance, has the Drainage entrance on the right.
const locks = {
  SU_DS: [4, 2],
  SU_HI: [3, 2],
  LF_SU: [2, 5],
  CC_UW: [4, 1],
  DS_GW: [1, 3],
  DS_SB: [1, 4],
  GW_SL: [3, 2],
  HI_CC: [3, 3],
  LF_SB: [5, 4],
  HI_GW: [2, 2],
  HI_SH: [5, 1],
  SB_SL: [2, 5],
  SH_UW: [1, 1],
  SH_SL: [3, 2],
  SI_CC: [3, 2],
  SI_LF: [3, 3],
  SS_UW: [1, 1],
  UW_SS: [5, 1],
  SL_MS: ['id', 5],
  MS_SL: [5, 1],
  SB_OE: [5, 1],
  UW_LC: ['id', 5],
  OE_SU: [1, 5],
  SL_DM: [5, 1],
  UW_SL: [1, 1],
  GW_SH: [4, 2],
  DS_CC: [5, 3],
  SL_CL: [5, 1],
  HI_VS: [4, 2],
  SL_VS: [3, 3],
  SB_VS: [3, 5],
  SI_VS: [4, 3],
  DM_SL: [1, 1],
}
const broken = {
  HI_S03: ['red', 'artificer', 'saint', 'spear'],
  LF_S07: ['red', 'artificer', 'saint', 'spear'],
  SL_S11: ['white', 'red', 'artificer', 'saint', 'gourmand'],
  SL_STOP: ['saint'],
  LM_S10: ['artificer'],
  LM_S12: ['artificer'],
  LM_S14: ['artificer'],
  LM_S15: ['artificer'],
  MS_S04: ['white', 'yellow', 'red', 'inv', 'artificer', 'saint', 'spear', 'gourmand'],
  OE_S06: ['yellow'],
  VS_S02: ['artificer', 'spear'],
}
export const brokenShelter = (cat, room) => room.shelter && !!broken[room.name]?.includes(cat)
export function initialKarma(cat) {
  return {
    level: cat === 'red' ? 3 : 1,
    opened: [],
    outer: false,
    citizen: false,
    bonus: 0,
    attuned: false,
  }
}
export function effective(cat, settings) {
  return Math.min(10, settings.level + (cat === 'artificer' ? settings.bonus || 0 : 0))
}
export function requirement(room) {
  if (room.crossName === 'RUBICON') return 10
  const pair = locks[room.name.slice(5)]
  return pair?.[room.side]
}
export function access(cat, room, settings) {
  const need = requirement(room)
  const denied = (reason, lock = true) => ({ ok: false, reason, need, lock })
  if (!room.cross) return denied('Sin acceso en esta campaña')
  if (!room.neighbors.includes(room.cross)) return denied('Solo en sentido contrario')
  if (room.crossName === 'RUBICON') {
    return cat === 'saint' && (settings.level === 10 || settings.attuned)
      ? { ok: true, need, reason: 'Sintonización alcanzada' }
      : denied('Necesitás alcanzar el karma máximo de Santo')
  }
  if (!need) return denied('Requisito desconocido')
  if (need === 'id')
    return cat === 'artificer' && settings.citizen
      ? { ok: true, need, reason: 'Dron de ciudadano activo' }
      : denied('Necesitás el dron activado por Five Pebbles')
  if (cat === 'yellow' && settings.opened.includes(room.name))
    return { ok: true, need: 1, reason: 'Ya abierta por el Monje' }
  if (room.name === 'GATE_SB_OE' && room.id === 'SB' && !settings.outer)
    return denied('Falta desbloquear Outer Expanse con el Glotón')
  if (effective(cat, settings) < need) return denied('Requiere karma ' + need, false)
  return { ok: true, need, reason: 'Podés cruzar · Karma ' + need }
}
export function gateTable(world, settings) {
  const table = {}
  for (const r of world.rooms) if (r.cross || r.gate) table[r.key] = access(world.cat, r, settings)
  return table
}
export function blockage(world, keys, table) {
  for (let i = 1; i < keys.length; i++) {
    const source = world.byKey[keys[i - 1]]
    if (source.cross === keys[i] && !table[source.key]?.ok)
      return source.id + ' → ' + world.byKey[keys[i]].id + ' · ' + table[source.key].reason
  }
  return null
}

import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { campaigns, codes, makeWorld, shortest } from '../src/world.js'
import { screen, unproject } from '../src/paint.js'
function load(cat) {
  const data = {}
  for (const [id, file] of Object.entries(campaigns[cat].files)) {
    const read = (name) =>
      JSON.parse(readFileSync(new URL('../public/maps/' + name + '.json', import.meta.url)))
    data[id] = read(file)
    assert.equal(read(file + '.geo').length, data[id].rooms.length)
  }
  return makeWorld(cat, data)
}
for (const [cat, info] of Object.entries(campaigns)) {
  test(cat + ' has an entrance, reciprocal exits and complete room data', () => {
    const w = load(cat)
    assert.equal(w.start.name, info.startingRoom)
    assert.equal(Object.keys(w.byKey).length, w.rooms.length)
    for (const r of w.regions) {
      assert.ok(w.gates.some((g) => g.a.id === r.id || g.b.id === r.id))
      for (const a of r.rooms) {
        assert.ok(Number.isFinite(a.x + a.y))
        assert.ok(a.neighbors.length > 0, a.key)
        for (const b of a.neighbors) assert.ok(w.byKey[b] && b !== a.key)
      }
    }
    for (const { a, b, oneWay, line } of w.gates) {
      assert.ok(a.neighbors.includes(b.key))
      assert.equal(b.neighbors.includes(a.key), !oneWay)
      assert.deepEqual(line.slice(0, 2), [a.x, a.y])
      assert.deepEqual(line.slice(-2), [b.x, b.y])
    }
  })
}
test('automatic route crosses both ends of SU-HI, never a hidden region', () => {
  const w = load('white')
  const path = shortest(w, w.start.key, 'HI/HI_S01', ['SU', 'HI'])
  assert.deepEqual(
    path.filter((k) => k.includes('GATE')),
    ['SU/GATE_SU_HI', 'HI/GATE_SU_HI'],
  )
  assert.equal(shortest(w, w.start.key, 'HI/HI_S01', ['SU']), null)
  assert.equal(shortest(w, 'SU/GATE_OE_SU', 'OE/GATE_OE_SU', codes('white')), null)
  assert.equal(shortest(w, 'OE/GATE_OE_SU', 'SU/GATE_OE_SU', ['OE', 'SU']).length, 2)
})
test('campaign-specific geometry and local gate aliases', () => {
  assert.equal(load('spear').gates.filter((g) => [g.a.id, g.b.id].includes('DM')).length, 2)
  assert.equal(load('artificer').byKey['UW/GATE_UW_LC'].cross, 'LC/GATE_UW_LC')
  assert.equal(load('rivulet').byKey['UW/GATE_UW_SS'].cross, 'RM/GATE_UW_SS')
  assert.equal(load('saint').byKey['SU/GATE_SU_DS'].cross, 'UG/GATE_SU_DS')
  assert.equal(load('white').byKey['UW/GATE_UW_LC'].cross, undefined)
})
test('the broken section of the Precipice does not lead to central Shoreline', () => {
  const w = load('white')
  assert.equal(shortest(w, 'UW/GATE_UW_SL', 'SL/GATE_SH_SL', ['SL', 'UW']), null)
})
test('a map coordinate survives zoom and pan', () => {
  const point = { x: 7490, y: -6121 }
  const v = { x: 2100, y: 441, z: 0.71 }
  const { x, y } = screen(point, v, 820, 658)
  const p = unproject(x, y, v, 820, 658)
  assert.ok(Math.hypot(point.x - p.x, point.y - p.y) < 1e-8)
})

import { gateTable, requirement, initialKarma, brokenShelter, blockage } from '../src/karma.js'
function config(w, level, options = {}) {
  return gateTable(w, { ...initialKarma(w.cat), level, ...options })
}
test('both sides of all campaign gates have a known requirement and opposite entrances', () => {
  for (const cat of Object.keys(campaigns)) {
    const w = load(cat)
    for (const { name, a, b } of w.gates) {
      if (name !== 'RUBICON') assert.notEqual(a.side, b.side, cat + name)
      for (const r of [a, b]) assert.ok(requirement(r), r.key)
    }
  }
})
test('Outskirts needs 3 to reach Industrial, but 2 in reverse, and no routing through hidden regions', () => {
  const w = load('white'),
    districts = ['SU', 'HI']
  const from = 'SU/SU_C04',
    to = 'HI/HI_S01'
  const path = shortest(w, from, to, districts, config(w, 3))
  assert.ok(path)
  assert.equal(shortest(w, from, to, districts, config(w, 2)), null)
  assert.ok(shortest(w, to, from, districts, config(w, 2)))
  assert.match(blockage(w, path, config(w, 2)), /karma 3/)
  assert.equal(shortest(w, to, from, ['HI'], config(w, 5)), null)
  assert.equal(config(w, 3)['DS/GATE_DS_SB'].need, 4)
  assert.equal(config(w, 3)['SB/GATE_DS_SB'].need, 1)
})
test('finds a longer path via Garbage Wastes instead of crossing HI-SH at karma 4', () => {
  const w = load('white')
  const start = 'HI/GATE_HI_SH',
    end = 'SH/GATE_HI_SH'
  const walk = (n) => shortest(w, start, end, ['HI', 'SH', 'GW'], config(w, n))
  assert.equal(walk(5).length, 2)
  assert.ok(walk(4).includes('GW/GATE_GW_SH'))
  assert.equal(walk(3), null)
})
test('Monk can mark prior crossings, without granting permission to other cats or bypassing direction', () => {
  const monk = load('yellow'),
    normal = load('white')
  const opened = ['GATE_SU_HI', 'GATE_OE_SU']
  assert.ok(config(monk, 1, { opened })['SU/GATE_SU_HI'].ok)
  assert.ok(config(monk, 1, { opened })['HI/GATE_SU_HI'].ok)
  assert.equal(config(normal, 1, { opened })['SU/GATE_SU_HI'].ok, false)
  assert.equal(config(monk, 10, { opened })['SU/GATE_OE_SU'].ok, false)
})
test('Outer Expanse, Metropolis and Rubicon require progression', () => {
  const w = load('gourmand'),
    a = load('artificer'),
    s = load('saint')
  assert.equal(config(w, 10)['SB/GATE_SB_OE'].ok, false)
  assert.ok(config(w, 5, { outer: true })['SB/GATE_SB_OE'].ok)
  assert.equal(config(a, 10)['UW/GATE_UW_LC'].ok, false)
  assert.ok(config(a, 1, { citizen: true })['UW/GATE_UW_LC'].ok)
  assert.ok(config(a, 1, { bonus: 3 })['GW/GATE_GW_SH'].ok)
  assert.equal(config(a, 1, { bonus: 2 })['GW/GATE_GW_SH'].ok, false)
  assert.equal(config(s, 9)['SB/SB_E05SAINT'].ok, false)
  assert.ok(config(s, 10)['SB/SB_E05SAINT'].ok)
  assert.equal(config(s, 10)['HR/HR_C01'].ok, false)
})
test('broken shelters are specific to the campaign', () => {
  const w = load('white'),
    a = load('artificer')
  assert.ok(brokenShelter('artificer', a.byKey['HI/HI_S03']))
  assert.equal(brokenShelter('white', w.byKey['HI/HI_S03']), false)
})

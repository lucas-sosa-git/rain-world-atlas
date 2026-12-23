import React from 'react'
import { Minus, Plus, ChevronDown, Check } from 'lucide-react'
import { effective } from './karma'
import { title, cats } from './world'
const urls = import.meta.glob('./icons/*.png', { eager: true, import: 'default' })
export const sprites = Object.fromEntries(
  Object.entries(urls).map(([path, url]) => {
    const image = new Image()
    image.src = url
    return [path.slice(8, -4), image]
  }),
)
export const readySprites = Promise.all(Object.values(sprites).map((img) => img.decode()))
export function Glyph({ name, size = 20 }) {
  const crop = name.startsWith('Karma') ? (+name.slice(5) > 5 ? 1.65 : 2.15) : 2.05
  return (
    <span className="glyph" aria-hidden="true" style={{ width: size, height: size }}>
      <img src={sprites[name].src} width={size * crop} height={size * crop} alt="" draggable="false" />
    </span>
  )
}
export function KarmaBar({ cat, settings, update, show }) {
  const { level } = settings
  return (
    <div className="karmaBar">
      <button className="karmaLabel" aria-label="Configurar karma" onClick={show}>
        Karma actual <ChevronDown size={14} />
      </button>
      <button
        className="step"
        aria-label="Bajar karma"
        disabled={level === 1}
        onClick={() => update({ level: level - 1 })}
      >
        <Minus size={16} />
      </button>
      <button className="current" onClick={show} aria-label={'Karma ' + level + '. Elegir nivel'}>
        <Glyph name={'Karma' + level} size={21} />
        <span>
          {level}
          {cat === 'artificer' && settings.bonus > 0 ? '+' + settings.bonus : ''}
        </span>
      </button>
      <button
        className="step"
        aria-label="Subir karma"
        disabled={level === 10}
        onClick={() => update({ level: level + 1 })}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
export function KarmaOptions({ cat, settings, update, world, close }) {
  const { level, opened } = settings
  const flag = (field, text) => (
    <button
      className="karmaFlag"
      role="switch"
      aria-checked={!!settings[field]}
      onClick={() => update({ [field]: !settings[field] })}
    >
      <i>{settings[field] && <Check size={15} />}</i>
      {text}
    </button>
  )
  return (
    <>
      <h2>Karma actual</h2>
      <p>{cats[cat][0]} · Las rutas se recalculan con este nivel.</p>
      <div className="levels">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            aria-label={'Karma ' + n}
            aria-pressed={level === n}
            onClick={() => update({ level: n })}
          >
            <Glyph name={'Karma' + n} size={26} />
            {n}
          </button>
        ))}
      </div>
      {['white', 'yellow', 'gourmand'].includes(cat) &&
        flag('outer', 'Outer Expanse desbloqueada por el Glotón')}
      {cat === 'artificer' && (
        <>
          {flag('citizen', 'Five Pebbles activó mi dron de ciudadano')}
          <label className="bonus">
            Karma prestado por un carroñero
            <select value={settings.bonus} onChange={(e) => update({ bonus: Number(e.target.value) })}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <option key={i} value={i}>
                  +{i}
                </option>
              ))}
            </select>
          </label>
          <p>
            Karma efectivo {effective(cat, settings)}. Mantené el cuerpo durante el trayecto para contar con
            ese extra.
          </p>
        </>
      )}
      {cat === 'saint' && flag('attuned', 'Ya alcancé el karma máximo de Santo')}
      {cat === 'yellow' && world && (
        <details className="opened">
          <summary>Puertas ya cruzadas con el Monje ({opened.length})</summary>
          <p>Marcá las que ya abriste en la partida. Seguirán abiertas aunque baje tu karma.</p>
          {world.gates
            .filter((g) => !g.oneWay)
            .map((g) => (
              <Opened key={g.name} name={g.name} settings={settings} update={update}>
                {title(cat, g.a.id)} ↔ {title(cat, g.b.id)} · {g.name.slice(5)}
              </Opened>
            ))}
        </details>
      )}
      <div className="guideKey">
        <span className="pass">● Disponible</span>
        <span className="fail">● Bloqueada</span>
      </div>
      <p>
        El número de cada puerta indica el karma que pide desde ese lado. Un candado indica una restricción
        especial. El trazado manual es libre.
      </p>
      <button className="done confirmKarma" onClick={close}>
        Listo
      </button>
    </>
  )
}
export function Opened({ name, settings, update, children }) {
  const active = settings.opened.includes(name)
  return (
    <button
      className="karmaFlag"
      role="switch"
      aria-checked={active}
      onClick={() =>
        update({
          opened: active ? settings.opened.filter((n) => n !== name) : settings.opened.concat(name),
        })
      }
    >
      <i>{active && <Check size={14} />}</i>
      {children}
    </button>
  )
}
export function GateStatus({ entry }) {
  const name = Number.isInteger(entry.need) ? 'Karma' + entry.need : 'Gate'
  return (
    <span className={'gateStatus ' + (entry.ok ? 'pass' : 'fail')}>
      <Glyph name={name} size={17} />
      {entry.reason}
    </span>
  )
}

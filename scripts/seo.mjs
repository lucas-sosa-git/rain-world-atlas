import { mkdir, writeFile } from 'node:fs/promises'
import { campaigns, cats, codes, title } from '../src/world.js'

const site = 'https://lucas-sosa-git.github.io/rain-world-atlas/'
const repo = 'https://github.com/lucas-sosa-git/rain-world-atlas'
const englishNames = {
  white: 'Survivor', yellow: 'Monk', red: 'Hunter', gourmand: 'Gourmand',
  artificer: 'Artificer', rivulet: 'Rivulet', spear: 'Spearmaster', saint: 'Saint', inv: 'Inv',
}
const englishNotes = {
  white: 'Starts in Outskirts. Outer Expanse requires the unlock from Gourmand’s campaign.',
  yellow: 'Starts in Outskirts. Gates previously crossed can be marked as already open.',
  red: 'Starts in Farm Arrays. Plan shelter stops carefully because cycles are limited. Outer Expanse is closed.',
  gourmand: 'Starts in Shaded Citadel. Progress with Five Pebbles unlocks the route from Subterranean to Outer Expanse.',
  artificer: 'Starts in Garbage Wastes. Waterfront Facility replaces Shoreline. Metropolis requires the citizen ID drone.',
  rivulet: 'Starts in Drainage System. The Rot replaces Five Pebbles; the rarefaction cell is important in Submerged Superstructure.',
  spear: 'Starts at the Outer Expanse gate in Outskirts. Two gates connect Waterfront Facility and Looks to the Moon.',
  saint: 'Starts in Windswept Spires. Undergrowth and Silent Construct replace Drainage System and Shaded Citadel. Rubicon requires maximum karma.',
  inv: 'Secret campaign with unusual names and conditions. Route estimates do not account for cycle hazards.',
}
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]))

const styles = `
  * { box-sizing: border-box; }
  html { color-scheme: dark; }
  body { margin: 0; background: #101017; color: #f4f1fa; font: 16px/1.65 system-ui, sans-serif; }
  header, main, footer { max-width: 980px; margin: auto; padding: 24px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #353344; }
  a { color: #c1a4fc; text-underline-offset: 3px; }
  a:hover { color: #fff; }
  h1, h2, h3 { line-height: 1.2; }
  h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 0 0 20px; }
  h2 { margin-top: 40px; }
  h3 { margin: 0 0 12px; }
  p { max-width: 75ch; }
  .button { display: inline-block; background: #c1a4fc; color: #17101f; padding: 12px 20px; border-radius: 7px; font-weight: 700; text-decoration: none; }
  .button:hover { background: #d9c7ff; color: #17101f; }
  img { display: block; width: 100%; height: auto; border-radius: 10px; border: 1px solid #353344; }
  figure { margin: 28px 0; } figcaption, footer { color: #b0adbf; font-size: .9rem; }
  .contents { display: flex; flex-wrap: wrap; gap: 10px; padding: 0; list-style: none; }
  .contents a { display: block; border: 1px solid #353344; border-radius: 6px; padding: 7px 12px; }
  .campaign { padding: 22px; border: 1px solid #353344; border-left: 4px solid var(--ink); border-radius: 8px; background: #191923; margin: 18px 0; }
  .regions { display: grid; grid-template-columns: repeat(auto-fit, minmax(205px, 1fr)); gap: 4px 16px; padding-left: 20px; }
  code { color: #d5c5ff; overflow-wrap: anywhere; }
  footer { border-top: 1px solid #353344; }
`

function campaignSection(id, en) {
  const campaign = campaigns[id]
  const name = en ? englishNames[id] : `${cats[id][0]} (${englishNames[id]})`
  const note = en ? englishNotes[id] : cats[id][2]
  const regions = codes(id).map((code) => `<li>${escape(title(id, code))} (<code>${code}</code>)</li>`).join('\n')
  return `<section class="campaign" id="${id}" style="--ink:${cats[id][1]}">
      <h3>${escape(name)}</h3>
      <p>${en ? 'Starting room' : 'Sala inicial'} <code>${campaign.startingRoom}</code> · ${codes(id).length} ${en ? 'regions' : 'regiones'}.</p>
      <p>${escape(note)}</p>
      <ul class="regions">${regions}</ul>
    </section>`
}

function guide(en) {
  const lang = en ? 'en' : 'es'
  const path = en ? 'en/' : 'guia/'
  const heading = en ? 'Rain World & Downpour interactive map guide' : 'Guía del mapa interactivo de Rain World y Downpour'
  const description = en
    ? 'Free Rain World Downpour map with all nine Slugcat campaigns, region lists, starting rooms, shelters, karma gates and a route planner.'
    : 'Mapa gratis de Rain World y Downpour con las nueve campañas, listas de regiones, salas iniciales, refugios, puertas de karma y planificador de rutas.'
  const intro = en
    ? 'Rain World Atlas is a free community-made interactive map of Rain World with the Downpour expansion. Pick a Slugcat campaign to explore its world, search by room or region code, identify shelters and karma gates, and plan routes between rooms based on your current karma. The interactive interface is in Spanish; this English guide explains its controls and lists the regions in each campaign.'
    : 'Rain World Atlas es un mapa interactivo gratuito de Rain World con la expansión Downpour. Elige una campaña de Slugcat para explorar su mundo, buscar por sala o región, ubicar refugios y puertas de karma, y calcular rutas según tu nivel actual.'
  const questions = en ? [
    ['How do I find a room or region?', 'Open the atlas, select a campaign (Campaña) and type a room code such as SU_C04 or a region name in the search field. Select a result to center it. Use the eye icons to show or hide regions.'],
    ['How do I plan a route between regions?', 'Choose Trazar ruta, select two rooms or search for their codes. Set Karma actual to your current karma level. The planner finds the available route with the fewest room transitions through visible regions and checks modeled gate requirements. For example, try SU_C04 and HI_S01 as Survivor.'],
    ['How are karma gates and shelters shown?', 'Green indicates you can cross a gate from that side under the current settings; red indicates a restriction. The number gives the minimum karma. Gold markers identify shelters, and a red slash indicates a broken shelter for this campaign. Adjust special access conditions in the karma panel.'],
    ['Can I save my progress?', 'Use Estoy aquí to mark your position and draw annotations or routes. Markers, karma settings and routes persist locally in your browser by campaign. The Original map (Mapa original) view has its own saved annotations.'],
    ['Which version of Rain World is covered?', 'The atlas uses the Downpour v1.9.07b map exports, including the three original Slugcats with the expansion active. It covers nine campaigns, excluding The Watcher and modded regions. The map layout and some story transitions are approximate. Route calculations do not simulate rain, oxygen, enemies, movement inside rooms or all cycle-specific conditions.'],
  ] : [
    ['¿Cómo buscar una sala o región?', 'Abre el atlas, selecciona una campaña y escribe un código de sala como SU_C04 o el nombre de una región en el buscador. Selecciona el resultado para centrarlo. Usa los ojos para mostrar u ocultar regiones.'],
    ['¿Cómo calcular una ruta entre regiones?', 'Selecciona Trazar ruta y elige dos salas en el mapa o con el buscador. Indica tu Karma actual. El planificador busca el recorrido disponible con menos transiciones entre salas visibles y comprueba los requisitos de las puertas modeladas. Por ejemplo, prueba SU_C04 y HI_S01 con Superviviente.'],
    ['¿Cómo identificar puertas de karma y refugios?', 'El verde indica que puedes cruzar desde ese lado con la configuración actual, y el rojo indica una restricción. El número muestra el karma mínimo. Los refugios son dorados y una barra roja señala un refugio roto en esa campaña. Ajusta los accesos especiales en el panel de karma.'],
    ['¿Puedo guardar mi posición y las rutas?', 'Usa Estoy aquí para marcar tu posición y las herramientas de dibujo para hacer anotaciones o rutas. Los marcadores, el karma y las rutas se guardan por campaña en tu navegador. La vista Mapa original guarda sus propias anotaciones.'],
    ['¿Qué versión de Rain World incluye?', 'El atlas se basa en las exportaciones de Downpour v1.9.07b, incluidos los tres personajes originales con la expansión activa. Abarca nueve campañas y excluye The Watcher y las regiones de mods. La disposición general y ciertas conexiones de historia son aproximadas. Las rutas no simulan lluvia, oxígeno, enemigos, movimiento dentro de una sala ni todas las condiciones específicas de cada ciclo.'],
  ]
  const structured = {
    '@context': 'https://schema.org', '@type': 'WebPage',
    name: heading, description, url: site + path, inLanguage: lang, isAccessibleForFree: true,
    isPartOf: { '@type': 'WebSite', name: 'Rain World Atlas', url: site },
    about: { '@type': 'WebApplication', name: 'Rain World Atlas', url: site },
    author: { '@type': 'Person', name: 'Lucas Sosa', url: 'https://github.com/lucas-sosa-git' },
  }
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101017">
  <title>${escape(heading)} | Rain World Atlas</title>
  <meta name="description" content="${escape(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${site + path}">
  <link rel="alternate" hreflang="es" href="${site}guia/">
  <link rel="alternate" hreflang="en" href="${site}en/">
  <link rel="alternate" hreflang="x-default" href="${site}en/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Rain World Atlas">
  <meta property="og:title" content="${escape(heading)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${site + path}">
  <meta property="og:image" content="${site}atlas-preview.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(structured)}</script>
  <style>${styles}</style>
</head>
<body>
  <header><a href="../">Rain World Atlas</a><a href="../${en ? 'guia/' : 'en/'}" lang="${en ? 'es' : 'en'}">${en ? 'Español' : 'English'}</a></header>
  <main>
    <h1>${escape(heading)}</h1>
    <p>${escape(intro)}</p>
    <a class="button" href="../">${en ? 'Open the interactive map' : 'Abrir mapa interactivo'}</a>
    <figure><a href="../"><img src="../atlas-preview.jpg" width="1200" height="630" alt="${en ? 'Interactive Rain World Atlas showing regional maps, rooms and karma settings' : 'Atlas interactivo de Rain World con mapas regionales, salas y ajustes de karma'}"></a><figcaption>${en ? 'Survivor campaign in Rain World Atlas.' : 'Campaña de Superviviente en Rain World Atlas.'}</figcaption></figure>
    <h2>${en ? 'Rain World regions by Slugcat campaign' : 'Regiones de Rain World por campaña'}</h2>
    <ul class="contents">${Object.keys(englishNames).map((id) => `<li><a href="#${id}">${escape(en ? englishNames[id] : cats[id][0])}</a></li>`).join('')}</ul>
    ${Object.keys(englishNames).map((id) => campaignSection(id, en)).join('\n')}
    <h2>${en ? 'How to use the map' : 'Cómo utilizar el mapa'}</h2>
    ${questions.map(([q, a]) => `<section><h3>${escape(q)}</h3><p>${escape(a)}</p></section>`).join('\n')}
    <h2>${en ? 'Sources and credits' : 'Fuentes y créditos'}</h2>
    <p>${en ? 'Independent fan project by Lucas Sosa. Rain World and Downpour belong to their respective rights holders.' : 'Proyecto independiente de fans de Lucas Sosa. Rain World y Downpour pertenecen a sus respectivos titulares.'}</p>
    <ul>
      <li><a href="${repo}">${en ? 'Project source and documentation on GitHub' : 'Código fuente y documentación del proyecto en GitHub'}</a></li>
      <li><a href="https://henpemaz.github.io/Rain-World-Interactive-Map/">Rain World Interactive Map (Henpemaz)</a></li>
      <li><a href="https://rain-world-map.github.io/">Rain World Map (Dual)</a></li>
      <li><a href="https://rain-world-downpour-map.github.io/">Rain World Downpour Map</a></li>
      <li><a href="https://github.com/NobleCat57/vanilla-1.9.07b/tree/v1.9.07b">Vanilla map exports</a> · <a href="https://github.com/NobleCat57/msc-1.9.07b/tree/v1.9.07b">Downpour map exports (NobleCat57)</a></li>
      <li><a href="https://github.com/Vultumast/RainWorldSaveEditor/blob/master/LICENSE-ASSETS.md">Rain World Wiki karma icons</a></li>
    </ul>
    <p><a class="button" href="../">${en ? 'Explore the map' : 'Explorar el mapa'}</a></p>
  </main>
  <footer>Rain World Atlas · <a href="${repo}">GitHub</a> · <a href="../sitemap.xml">Sitemap</a></footer>
</body>
</html>`
}

for (const [path, en] of [['guia', false], ['en', true]]) {
  await mkdir(`dist/${path}`, { recursive: true })
  await writeFile(`dist/${path}/index.html`, guide(en))
}

await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', 'guia/', 'en/'].map((path) => `  <url><loc>${site + path}</loc></url>`).join('\n')}
</urlset>\n`)

await writeFile('dist/llms.txt', `# Rain World Atlas

> Free interactive map for Rain World and its Downpour expansion (v1.9.07b), with all nine campaigns, room search, shelters, karma gates, route planning and saved annotations. Independent fan project by Lucas Sosa.

## Map and documentation

- [Interactive map](${site}): Explore the map and plan karma-aware routes. Interface in Spanish.
- [English map guide](${site}en/): Campaign region lists, starting rooms, instructions, scope and credits.
- [Guía en español](${site}guia/): Regiones, salas iniciales, karma, refugios y rutas por campaña.
- [Source code and complete credits](${repo}): Data provenance, technical details and project documentation.

The atlas uses Downpour map exports, and excludes The Watcher and modded regions. Route estimates model room transitions and configured gates, with limitations documented in the guides.
`)

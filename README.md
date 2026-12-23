# Rain World · Atlas interactivo

**[Abrir el atlas online](https://lucas-sosa-git.github.io/rain-world-atlas/)** · [Guía y regiones por campaña](https://lucas-sosa-git.github.io/rain-world-atlas/guia/) · [English map guide](https://lucas-sosa-git.github.io/rain-world-atlas/en/)

Rain World Atlas is a free interactive fan map for Rain World and Downpour. It covers nine Slugcat campaigns, room search, shelters, karma gates, and route planning based on the selected campaign and current karma. The map interface is in Spanish.

Abrí **Rain World - Atlas.html** en Chrome, Edge o Firefox actualizado. Es un archivo independiente que incluye la PNG original, los datos de salas y sus contornos. Las capturas detalladas al acercar se solicitan a GitHub. Podés desactivarlas en **Capas**.

## Cómo usar el atlas

- Elegí una campaña. El gato marca tu sala inicial. Para ver el mundo completo presioná **0** o usá el marco de ajuste.
- Para combinar solo algunas regiones, pulsá **Ocultar todas** y activá sus ojos. Pulsá un nombre para centrar la vista. El buscador admite nombres, traducciones y códigos de sala.
- Pulsá **Estoy aquí** y marcá un lugar. También podés arrastrar el gato en modo **Explorar**. La mira vuelve a tu posición.
- En **Trazar ruta**, seleccioná dos salas del mapa o buscalas por código. Por ejemplo, probá **SU_C04** y **HI_S01** con Superviviente. La lista de rutas permite ver el recorrido, revisar cada sala y quitar trazos individuales. Las rutas automáticas se ocultan si desactivás una región que atraviesan.
- El cursor permite marcar puntos y el lápiz dibuja a mano. Pulsá **Listo** para cerrar. Para mover el mapa con el lápiz activo mantené Mayús o usá dos dedos. Ctrl + Z deshace.
- **Mapa original** abre la PNG completa con zoom, anotaciones y posición independientes. El trazado automático pertenece al atlas de salas.
- Las anotaciones quedan en el almacenamiento local del navegador. El HTML y el servidor local guardan datos por separado. Cambiar de navegador o mover el archivo puede cambiar el almacenamiento disponible.

## Campañas y alcance

Las campañas usan las exportaciones de Downpour v1.9.07b, incluidas las de los tres personajes originales con la expansión activa. Se mantienen los nombres ingleses de las regiones de la PNG. Para Inv se abrevian los tres nombres de broma largos usando los nombres comunes. No incluye The Watcher, regiones de mods ni un segundo conjunto de mapas sin Downpour.

| Campaña | Inicio | Regiones | Particularidades |
| --- | --- | ---: | --- |
| Superviviente | SU_C04 | 15 | Outer Expanse requiere el desbloqueo del Glotón. |
| Monje | SU_C04 | 15 | Comparte el inicio con Superviviente. |
| Cazador | LF_H01 | 14 | Comienza en Farm Arrays sin acceso a Outer Expanse. |
| Glotón | SH_GOR02 | 15 | La puerta de Subterranean a Outer Expanse depende del progreso con Five Pebbles. |
| Artífice | GW_A24 | 14 | Waterfront Facility y Metropolis. |
| Riachuelo | DS_RIVSTART | 14 | The Rot sustituye a Five Pebbles. |
| Maestro lancero | GATE_OE_SU | 14 | Dos puertas entre Waterfront Facility y Looks to the Moon. |
| Santo | SI_SAINTINTRO | 13 | Undergrowth, Silent Construct y Rubicon. |
| Inv | SH_E01 | 13 | Campaña secreta. |

La distribución de las regiones y las líneas exteriores son esquemáticas y se inspiran en **MAPA RAINWORLD.png**. Los contornos, las salas, sus conexiones y las etiquetas de refugios vienen de las exportaciones comunitarias. Los interiores conservan la posición relativa de las salas. Las miniaturas del panel y el paisaje de fondo son ilustraciones de píxeles generadas por el código de la interfaz.

La herramienta une cada pareja de salas que comparte el identificador de puerta en la misma campaña. Esto conserva los cambios de región aunque el nombre interno de la puerta siga usando el código antiguo. La conexión de historia entre SB_E05SAINT y HR_C01 es una aproximación manual. El grafo trata OE → SU, la salida superior de Bitter Aerie y el descenso a Rubicon como conexiones de un sentido. En la versión derrumbada del Precipicio la puerta termina en un sector aislado.

## Karma, puertas y refugios

El panel **Karma actual** guarda un nivel por campaña entre 1 y 10. El nivel inicial es 3 para Cazador y 1 para las demás campañas. Los botones − y + cambian el nivel. Pulsar el símbolo abre todos los niveles y los ajustes especiales. El atlas no lee ni escribe partidas.

- Verde indica que podés cruzar desde ese lado. Rojo indica un bloqueo. El número es el karma mínimo y el candado indica una restricción especial. Al acercarte aparece también el símbolo del nivel. En la ficha de la puerta se muestran ambos sentidos.
- Dorado identifica un refugio. Una barra roja avisa que está roto para la campaña actual. La vista general usa puntos y cuadrados para evitar tapar salas.
- El Monje puede marcar puertas ya abiertas. Para Artífice se puede sumar el karma prestado por un carroñero y marcar el dron de ciudadano. Se supone que ese extra se mantiene durante todo el trayecto. Santo puede marcar que ya alcanzó el karma máximo. El acceso a Outer Expanse requiere indicar el desbloqueo del Glotón.
- La búsqueda automática comprueba los requisitos en cada cruce con el karma indicado. Si existe una alternativa entre las regiones visibles, usa el recorrido permitido con menos conexiones. Si no, avisa del nivel mínimo o de un bloqueo. Una ruta guardada sin paso queda en pausa y se recupera cuando volvés a cumplir las condiciones. Los trazos libres no se filtran.

Los requisitos se tomaron de `world/gates/locks.txt` y `mods/moreslugcats/modify/world/gates/locks.txt` de Rain World y Downpour. El código determina el lado de entrada a partir del extremo del conducto de cada sala en los datos del mapa. Esto evita invertir puertas como DS_SB. Las excepciones de refugios provienen de las entradas `Broken Shelters` de los archivos de propiedades de las regiones. Las conexiones de historia son aproximadas.

La búsqueda en anchura minimiza las transiciones entre salas visibles. Los extremos de cada atajo se asocian con la geometría más cercana. Las líneas interiores son orientativas. No se simulan el movimiento dentro de cada sala, todos los pasos unidireccionales, los cambios de karma entre ciclos, las puertas agotadas durante el ciclo, las opciones de Remix, los eventos no configurados, el clima ni el oxígeno. En sectores aislados o con transiciones de historia usá la herramienta manual.

## Fuentes

- Iconos de refugio, refugio antiguo y puerta de [Rain World Downpour Map](https://rain-world-downpour-map.github.io/). Símbolos de karma de Rain World Wiki vía [RainWorldSaveEditor](https://github.com/Vultumast/RainWorldSaveEditor/blob/master/LICENSE-ASSETS.md). Se usa la variante de tope 10 para los niveles 6 a 9.

- [Referencia en español](https://rainworldmap.blog/es/#map-tool), [mapa de Henpemaz](https://henpemaz.github.io/Rain-World-Interactive-Map/) y [adaptación de Dual](https://rain-world-map.github.io/).
- [Rain World Downpour Map](https://rain-world-downpour-map.github.io/) y [catálogo de personajes y regiones](https://rain-world-downpour-map.github.io/slugcats.json). Los datos geométricos y las capturas corresponden a los repositorios de NobleCat57 para [personajes originales](https://github.com/NobleCat57/vanilla-1.9.07b/tree/v1.9.07b) y [Downpour](https://github.com/NobleCat57/msc-1.9.07b/tree/v1.9.07b).
- [Nombres de puertas y regiones alternativas](https://archipelago.rusticacres.org/tutorial/Rain%20World/naming_en), [comentario de los desarrolladores sobre conexiones de Sky Islands](https://rw-collection-index.github.io/DevComm_Expanding_Sky_Islands/broadcast/), [corriente de Outer Expanse](https://steamcommunity.com/app/312520/discussions/0/4030224296642773878/), [Precipicio](https://www.reddit.com/r/rainworld/comments/15mkpm0/) y [Bitter Aerie](https://steamcommunity.com/app/312520/discussions/0/6821308966008721046/).
- Proyecto de fans. Rain World y Downpour pertenecen a sus respectivos titulares.

## Desarrollo

React, Canvas 2D y Vite. Usá Node 22.12+ o Node 24.

```sh
npm ci
npm run dev
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm run portable
npm run test:portable
```

La compilación estática queda en **dist**. El comando portable genera **Rain World - Atlas.html** en la raíz. Para regenerar los datos desde cero se requieren Python, requests y scipy. Ejecutá primero **python scripts/fetch.py** y después **python scripts/compile.py**. Las descargas intermedias quedan en **research**. El servidor y el HTML ya cuentan con los datos compilados de **public/maps** y **src/campaigns.json**.

El sitio se publica en GitHub Pages automáticamente con cada cambio en `main`. `npm run build` genera también las guías públicas en español e inglés, el sitemap XML y el archivo `llms.txt`. El workflow notifica a IndexNow tras el despliegue si se ha configurado el secreto `INDEXNOW_KEY` del repositorio.


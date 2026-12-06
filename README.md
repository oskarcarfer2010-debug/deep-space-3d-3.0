# DEEP SPACE 3D

**Deducción social y terror espacial estrictamente en primera persona.**
Juego WebGL completo en Three.js (offline, sin CDNs) con servidor autoritativo de salas online en Node.js + WebSocket, bots con IA de navegación A*/testigos/sospecha/votación, 4 escenarios completos, 12 minijuegos interactivos, 5 tipos de sabotaje, conductos recorridos en primera persona y modo fantasma espectral — más el **módulo fuente C++ para Unreal Engine 5** en [`ue5/`](ue5/README.md).

---

## Jugar

### Enlace público oficial 24/7 en Render (sin registro ni login)
**https://deep-space-3d-obei.onrender.com/**

Desplegado en **Render** (Docker, región Fráncfort) mediante [`render.yaml`](render.yaml) conectado al repositorio de GitHub con `autoDeploy: true`. Sirve en el mismo dominio los estáticos embebidos (con gzip) y el servidor autoritativo de salas WebSocket (`wss://deep-space-3d-obei.onrender.com/ws`).

Verificado en producción: `/health` → HTTP 200, HTML con `#cine-layer`, `bundle.js` íntegro (785 275 bytes descomprimidos), sala online `BZW8YJ` creada por WebSocket en fase `playing` con 6 jugadores, y carga del menú + partida 3D en Chromium real con **0 errores JS**. *(En el plan Free, si lleva ~15 min sin visitas, la primera carga tarda ~50 s en despertar).*

Verificado de punta a punta por Internet con un navegador Chromium real + un segundo jugador externo conectado a la sala `7R8MQ3` por código: `mode: "online"`, `phase: "playing"`, 6 jugadores, **cinemática 3D de rol disparada online**, salto con `Espacio`, **2,86 m** de movimiento remoto replicados en tiempo real y **0 errores JS** ([`screenshots/38_online_cine_rol.png`](screenshots/38_online_cine_rol.png)).

### Ejecutar en local

```bash
npm install
npm start          # valida los 4 mapas, empaqueta public/bundle.js minificado con esbuild y sirve en :3000
```

Abrir `http://localhost:3000`. Variables opcionales: `PORT=3000` y `HOST=0.0.0.0`.

> No hace falta conexión a Internet para jugar: Three.js r170 va empaquetado dentro de `public/bundle.js` (~767 KB minificado), todos los modelos/texturas/PMREM son procedurales y todo el audio (SFX espaciales HRTF, alarmas, ambiente y fanfarrias de cinemáticas) se sintetiza con Web Audio API. Las imágenes de `uploads/` solo se usaron como referencia visual; no se copia ningún asset externo.

---

## Controles (reasignables en Ajustes)

| Tecla | Acción |
|---|---|
| `W A S D` | Moverse en primera persona |
| `Shift` | Esprintar |
| Ratón (clic para capturar) / arrastrar / flechas | Mirar (alternativas sin Pointer Lock incluidas) |
| `E` | Usar consola / panel de reparación / cámaras · cerrar tarea o cámaras |
| `F` | **Tripulante vivo:** linterna de casco · **Impostor vivo:** eliminar objetivo / entrar o salir de conducto |
| `Q` | Reportar cadáver cercano (≤ 3 m con línea de visión) |
| `R` | Convocar reunión de emergencia junto al botón de Cafetería |
| `Tab` | Mapa de la nave · dentro de un conducto: red de conductos para elegir destino |
| `X` | Mapa de **sabotaje** (solo impostor vivo fuera de conductos) |
| **Mantener `G`** | Abre la **rueda radial de emotes**: apunta con el ratón y haz **clic** en un emote sin soltar `G`; al **soltar `G`** se cierra (también en el botón `[G] EMOTES` del HUD para ratón libre/táctil) |
| `Esc` | Cerrar panel activo → menú de pausa / ajustes / abandonar |

Al abrir el juego puedes personalizar **nombre, color de traje (15 colores), sombrero/accesorio y visor**, además de calidad gráfica, sombras, FOV, sensibilidad, balanceo de cabeza, volúmenes y atajos. En pantallas táctiles aparece joystick virtual.
Durante las cinemáticas 3D puedes pulsar **`Espacio` / `Enter` / `E` / `Esc` o hacer clic** (tras el primer impacto de 0,75 s) para saltarlas con un fundido suave.

---

## Estilo anime / cartoon, emotes (`G`) y lobby estable (v0.3)

- **Astronautas estilo dibujo animado (`src/models.js`):** `MeshToonMaterial` con rampa `DataTexture` de 4 bandas duras (cel-shading) en trajes, visores y accesorios; **contorno de tinta negra** mediante casco invertido (`BackSide` + extrusión de vértices por `normal` en `onBeforeCompile`, sin texturas externas); silueta redondeada tipo *bean* con piernas del color del traje; visor grande con marco negro, banda de sombra cel inferior y **doble brillo blanco anime**; `NeutralToneMapping` para conservar colores saturados. Aplicable a partida, manos FP, personalización y las 3 cinemáticas.
- **Rueda radial de emotes (`src/emotes.js`):** 8 gestos originales (`Shhh`, `Allí`, `Bien`, `¡Cuidado!`, `¿Dónde?`, `No`, `No hablar`, `Ven`) con iconos SVG cartoon en **el color real de tu traje**. Al mantener `G` se bloquea el giro de cámara (`controller.lookLocked`) pero puedes seguir caminando: con Pointer Lock activo el ratón mueve un **cursor virtual** sobre los sectores (resaltado morado) y el **clic izquierdo** lanza el emote; sin Pointer Lock funciona el cursor real. Soltar `G` (o `Esc`, reunión, pausa, tarea, mapa o cinemática) la cierra al instante.
- **Emotes 3D y online:** pose animada con *squash & stretch*, **globo de cómic 3D** sobre la cabeza (`CanvasTexture` cacheada por emote+color, dibujada de forma síncrona), gesto de mano en primera persona y sonido Web Audio espacial (`audio.emote`). En online viaja como evento autoritativo `emote` validado en servidor (`EMOTE_IDS`, bloqueado dentro de conductos, anti-spam de 650 ms), con reproducción local optimista sin duplicar el eco propio.
- **Corrección integral de la configuración de sala:**
  1. `MenuManager.updateLobby` construye `#lobby-settings` **una sola vez por modo** y luego actualiza valores in situ, sin pisar nunca el control enfocado o en arrastre (`pointerdown`/`activeElement`). Antes se regeneraba `innerHTML` en cada snapshot (10 Hz), cerrando desplegables y rompiendo sliders.
  2. `server/rooms.mjs` ya **no envía snapshots periódicos en lobby** (solo en join/leave/opciones/perfil/bots); mantiene 10 Hz durante la partida.
  3. Regla compartida `maxImpostorsFor()` en cliente y servidor (`4–6 → 1`, `7–9 → 2`, `10–15 → 3`): opciones imposibles deshabilitadas, corrección automática al bajar `maxPlayers` y ajuste inmediato de bots online.
  4. Al cambiar de mapa en el lobby, `_placeMenuCameraForMap()` recoloca cámara y tripulantes de fondo junto al botón de emergencia del nuevo mapa con resolución de colisiones (antes la cámara quedaba en coordenadas fijas de KEPLER-9, pudiendo quedar dentro de un muro en otros mapas).

---

## Cinemáticas 3D originales (`src/cinematics.js`)

Tres secuencias cinematográficas inspiradas en la puesta en escena clásica de deducción espacial, construidas **100 % con los astronautas procedurales del juego** (su color, sombrero, visor y nombre reales) y con títulos *pixel-art* 5×7 dibujados por código en `<canvas>` (sin fuentes ni imágenes externas):

1. **Revelación de rol (4,4 s):**
   - **Tripulante:** formación en arco de hasta 8 astronautas con tu personaje en primer plano sobre un foco de suelo cian, título `TRIPULANTE` en píxeles biselados y subtítulo «Hay **N Impostores** / **1 Impostor** entre nosotros», con *dolly-in* de cámara y acorde suspendido brillante.
   - **Impostor:** 0,85 s de suspense en luz fría → **flash rojo + golpe grave disonante + glitch RGB** en el título `IMPOSTOR`. La formación se sustituye por **tus cómplices reales** bajo foco rojo sangre, con sus nombres identificados en píldoras de color.
2. **Expulsión tras la votación (4,1 s):**
   - Fondo animado según el escenario: **espacio profundo** con campo estelar en dos capas de paralaje y planeta con halo atmosférico (`orbital` / `cargo`), **ventisca polar con aurora boreal y cordillera** (`frozen`) o **columna de luz abisal con burbujas y partículas bioluminiscentes** (`abyssal`).
   - El astronauta expulsado flota girando de derecha a izquierda por el tercio superior, alejándose hacia el fondo, mientras aparece «**X** era / no era **El Impostor**.» y «Queda(n) **N** Impostor(es).» (o «Nadie fue expulsado.» en empate/skip; respeta `confirmEjects: false` sin filtrar roles).
   - Efecto de esclusa al vacío + doble latido grave y resolución melódica distinta si era inocente o impostor.
3. **Victoria (4,8 s) antes de mostrar la tabla de resultados:**
   - **Gana la tripulación:** fanfarria mayor ascendente, título `VICTORIA` cian, «LA TRIPULACIÓN GANA», ganadores saltando con los brazos en alto entre destellos dorados y **impostores derrotados cabizbajos en los flancos traseros** bajo contraluz rojo, identificados abajo por nombre y color.
   - **Ganan los impostores:** golpe orquestal grave + marcha cromática descendente, `VICTORIA` roja con glitch, «LOS IMPOSTORES GANAN», pose amenazante con respiración lenta bajo halo volumétrico y brasas ascendentes, flanqueados por los medios trajes caídos de la tripulación.
   - Al terminar (o saltarla) se funde directamente con la tabla final de resultados ya preparada debajo.

**Arquitectura limpia:** reutiliza el **mismo `WebGLRenderer`** (cero contextos WebGL extra) con una escena y cámara propias mientras la simulación/red siguen avanzando; bloquea el input de juego, oculta el HUD mediante `body.cine-active { visibility: hidden }` (sin alterar `.hidden` de los overlays), libera materiales/geometrías propias al cerrar sin tocar los caches compartidos de `models.js`, y si una expulsión provoca el fin de la partida encadena directamente con la cinemática de victoria. En online gestiona el orden `events → snapshot` del servidor difiriendo el rol hasta el final de `_enterMatch()`.

---

## Modos de juego

- **Sala rápida / Entrenamiento (local):** lobby configurable con bots (`Sincronizar bots`), opciones de partida (impostores 1–3 con límite `⌊(N−1)/3⌋`, jugadores 4–15, cooldown de kill 10–60 s, alcance 1,2–3,5 m, velocidad, discusión/votación, reuniones de emergencia, voto anónimo, confirmar expulsiones y dificultad de bots `fácil / normal / veterano`).
- **Partida online:** salas **públicas** (buscador con actualización en vivo) o **privadas por código de 6 caracteres**, anfitrión con control exclusivo de opciones/inicio/reinicio, reasignación de nombres/colores duplicados y **reconexión con token** (ventana de 45 s; si el jugador no vuelve, un bot toma el relevo conservando rol y estado).

---

## Los 4 escenarios

| ID | Escenario | Salas | Puertas | Consolas | Ambientación |
|---|---|---:|---:|---:|---|
| `orbital` | Estación Orbital | 14 | 25 | 21 | Nave nodriza con Cafetería, Reactor, Electricidad, O₂, Seguridad, Navegación y Laboratorio Médico |
| `frozen` | Base Helada | 10 | 20 | 17 | Complejo polar compacto con exteriores helados y pasillos estrechos |
| `cargo` | Carguero Espacial | 12 | 19 | 18 | Bodegas con contenedores, motores gemelos y pasarelas industriales |
| `abyssal` | Laboratorio Abisal | 13 | 23 | 18 | Instalación submarina de 13 zonas con núcleo de presión y biología |

`build.mjs` ejecuta `validateMap()` sobre los cuatro mapas en cada compilación (consolas en celdas transitables, alcanzabilidad, rejillas emparejadas, botón de emergencia, paneles de reparación y spawns). **0 errores de mapa.**

---

## Sistemas de gameplay

### Las 12 tareas interactivas
1. **Conectar cables** (`wires`): arrastrar cada terminal por color.
2. **Trazar ruta estelar** (`route`): recorrer nodos en orden.
3. **Interruptores / disyuntores** (`breakers`): activar secuencia correcta.
4. **Deslizar tarjeta ID** (`card`): pasar la tarjeta por la ranura a velocidad válida (ni lenta ni brusca).
5. **Código de acceso** (`code`): teclado numérico con memoria de dígitos.
6. **Revisar registros** (`logs`): clasificar entradas sospechosas del registro.
7. **Repostar combustible** (`fuel`, etapa 1) → **Bombear en motor** (`engine`, etapa 2): tarea encadenada real que desbloquea su segunda fase en otra sala.
8. **Limpiar filtros O₂** (`filter`): arrastrar residuos fuera del conducto.
9. **Alinear antena / coordenadas** (`nav`): estabilizar retícula sobre el objetivo móvil.
10. **Escáner médico** (`scan`): mantener sincronizado el escáner corporal.
11. **Sintonizar frecuencia** (`comms`): ajustar portadora hasta bloquear señal.
12. **Consolas multi-etapa**: progreso global calculado sobre etapas totales; las **tareas de fantasmas siguen contando** para la victoria de la tripulación. Los impostores tienen **tareas falsas** con nombres reales de las salas y pueden simular uso de panel.

### Los 5 sabotajes del impostor (`X`)
- **Apagón eléctrico:** reduce la visión de los tripulantes (los impostores conservan ventaja); se repara subiendo los **5 interruptores** en Electricidad. Acumulable con un sabotaje crítico.
- **Fusión de reactor (45 s):** exige **2 operadores vivos simultáneos** manteniendo los escáneres **Reactor A** y **Reactor B** durante 2,5 s. Alejarse, morir o entrar en reunión libera automáticamente ese lado. Si expira → victoria impostor.
- **Fallo de O₂ (45 s):** clave privada de **5 dígitos** que debe introducirse en **O₂ A** y **O₂ B**. La clave nunca viaja en el estado público de sabotaje. Si expira → victoria impostor.
- **Comunicaciones:** oculta la lista de tareas y apaga las cámaras de seguridad hasta sintonizar la portadora en Comunicaciones.
- **Cierre de puertas por sala (10 s):** bloquea todas las puertas de una sala elegida en el mapa (sin compartir cooldown con los sistemas).

### Conductos en primera persona
Solo impostores vivos (`F` junto a una rejilla ≤ 1,35 m). Al entrar se abre la **red de conductos** (`Tab` la reabre cuando quieras); al elegir destino, el mapa se cierra y te ves **arrastrarte por dentro del túnel metálico** (ojos a 0,55 m, nervaduras, tiras guía ámbar y rejillas iluminadas en ambos extremos). Los tripulantes cercanos (< 11 m) oyen el metal de la rejilla **sin saber quién la usó**, y no ven al impostor mientras está dentro.

### Eliminación no gráfica, cadáveres y cámaras
- Pulso de impacto rojo no gráfico + animación de manos FP; cae un **medio traje 3D** con **baliza holográfica** flotante y prompt `[Q] Reportar cadáver de <nombre>`.
- **Cámaras de seguridad:** render-to-texture en vivo desde 4 cámaras del mapa (`E` para salir); se apagan con sabotaje de comunicaciones.

### Reuniones, IA de bots y fantasmas
- Reporte o botón de emergencia (`R`, limitado por jugador, bloqueado durante Reactor/O₂) → **Discusión** (mínimo 4 s si hay cadáver) → **Votación** (si todos los vivos votan, se resuelve en 1 s) → **Resultados** (4,5 s) → vuelta a Cafetería.
- **Chat separado por canal:** los vivos no leen el chat de muertos y los muertos no leen el chat de vivos (filtrado en servidor).
- Los bots navegan con **A* + suavizado por línea de visión**, hacen sus tareas, acuden a reparar sabotajes (incluido reactor cooperativo), recuerdan **testigos de kills**, sospechan de auto-reportes y acusaciones en chat, debaten y votan según sospecha y dificultad.
- Tras una reunión: vivos recolocados en Cafetería, puertas desbloqueadas y reseteadas, sabotajes limpiados, cooldown de sabotaje 8 s y **anti spawn-kill de 10 s** para impostores.
- Al morir o ser expulsado pasas a **modo espectral**: guantes cian translúcidos, tinte espectral, atraviesas muros y puertas, ves a otros fantasmas y puedes seguir completando tus tareas.

### Condiciones de victoria
- **Tripulación:** expulsar a todos los impostores **o** completar el 100 % de las etapas de tareas (incluidas las de fantasmas).
- **Impostores:** igualar en número a los tripulantes vivos **o** agotar la cuenta atrás de Reactor / O₂.
- Pantalla final persistente con motivo, revelación de todos los impostores, **Jugar de nuevo** (reinicio limpio sin overlays residuales) y **Menú principal**.

---

## Publicar en Internet (Supabase, Render y hosting estático)

### Qué hay subido ya en tu proyecto Supabase (`rzuhxisjjvauekowgpot`)
1. **Bucket público de Storage `deep-space-3d`** (carpeta `v1/`, subida verificada por **SHA-256**):
   - `https://rzuhxisjjvauekowgpot.supabase.co/storage/v1/object/public/deep-space-3d/v1/bundle.js`
   - `https://rzuhxisjjvauekowgpot.supabase.co/storage/v1/object/public/deep-space-3d/v1/style.css`
   - `https://rzuhxisjjvauekowgpot.supabase.co/storage/v1/object/public/deep-space-3d/v1/index.html`
   - `https://rzuhxisjjvauekowgpot.supabase.co/storage/v1/object/public/deep-space-3d/v1/server.mjs` (motor de salas portable `createRoomHub()`)
2. **Edge Function `deep-space-3d`** (`ACTIVE`, `verify_jwt = false`): manifiesto/estado de la CDN y redirección de assets.
   - Estado: `https://rzuhxisjjvauekowgpot.supabase.co/functions/v1/deep-space-3d/health` → `{"ok":true,"mode":"cdn","uploadedNow":[]}`.
   - **Nota de versión:** los archivos de Storage `v1/` corresponden al build anterior a las cinemáticas 3D. El protocolo WS y `server.mjs` no han cambiado (clientes antiguos y nuevos son compatibles entre sí; las cinemáticas son 100 % locales). Para servir el bundle con cinemáticas desde esa CDN, vuelve a sembrar `v1/` siguiendo **[Actualizar los assets de Supabase](#actualizar-los-assets-de-supabase-tras-modificar-el-juego)** o súbelos desde el panel de Storage.

### Por qué el juego NO se abre directamente en una URL `*.supabase.co`
No es un fallo del proyecto: son límites oficiales de la plataforma Supabase ([límites de Edge Functions](https://supabase.com/docs/guides/functions/limits), [timeouts de workers y WebSockets](https://supabase.com/docs/guides/troubleshooting/edge-functions-worker-timeouts-and-websocket-drops)):
- **HTML bloqueado por seguridad anti-phishing:** salvo que vincules un **dominio propio** (función de pago), el gateway de `*.supabase.co` reescribe las respuestas `text/html` de `/functions/v1/` y `/storage/v1/` a **`text/plain`** con `Content-Security-Policy: default-src 'none'; sandbox`. El navegador mostraría código fuente y bloquearía los scripts.
- **Duración máxima del worker (wall clock):** **150 s en Free / 400 s en planes de pago**. `EdgeRuntime.waitUntil()` evita el cierre temprano por inactividad, pero **no** amplía ese techo: las salas en memoria se perderían a mitad de una partida de 5–15 minutos.
- **CPU máxima de 2 s por worker** y aislamiento por región/isolate: un tick autoritativo de 20 Hz con bots A* agota ese presupuesto en minutos y dos jugadores pueden caer en isolates distintos.

Supabase encaja perfectamente como **CDN de assets** (ya configurado) y para **Postgres/Auth** (clasificaciones, cuentas, historial). Las **partidas WebSocket persistentes** necesitan un proceso Node dedicado.

### Opción A (recomendada): todo en una sola URL con Render (gratis)
El repositorio incluye [`Dockerfile`](Dockerfile) multi-etapa (build con `esbuild` → runtime mínimo que solo instala `ws`) y [`render.yaml`](render.yaml) (Blueprint en `frankfurt` con health check `/health`).

1. Sube la carpeta `deep-space-3d/` (incluidas `src/`, `public/` y `server/`) a un repositorio de **GitHub**.
2. En [Render](https://dashboard.render.com/) pulsa **New → Blueprint** (usa `render.yaml` automáticamente) o **New → Web Service → Docker**.
3. Render compila la imagen y te da una URL pública tipo **`https://deep-space-3d-xxxx.onrender.com/`** (con sufijo aleatorio): sirve el juego y `wss://…/ws` en el mismo dominio, sin tocar nada del cliente.
4. **Detalle del plan Free de Render:** se duerme tras ~15 min sin tráfico y tarda ~50 s en despertar en la primera visita. Para que nunca duerma usa un plan Starter de Render, **Fly.io**, **Railway** o cualquier **VPS** (`docker build -t ds3d . && docker run -p 3000:3000 ds3d`).

**Alternativa en un único archivo (subida web a GitHub sin arrastrar carpetas):**
`node build-standalone.mjs` genera [`standalone/server-standalone.mjs`](standalone/server-standalone.mjs) (~368 KB): empaqueta el servidor de salas + simulación + `index.html`, `style.css` y `bundle.js` comprimidos con gzip en base64 dentro de un único módulo ESM que solo necesita `ws` en runtime. Basta subir a la raíz del repo `package.json`, `package-lock.json`, `render.yaml`, `server-standalone.mjs` y usar [`standalone/Dockerfile`](standalone/Dockerfile) como `Dockerfile` (12 líneas, una sola etapa, sin `src/`, `public/` ni `server/`). Es la variante desplegada actualmente en `https://deep-space-3d-obei.onrender.com/`.

### Opción B: frontend en GitHub Pages / Netlify / Vercel / itch.io + backend WS aparte
`public/` contiene solo 3 archivos estáticos (`index.html`, `style.css`, `bundle.js`), con rutas relativas. Si los alojas en un hosting estático y quieres apuntar las salas online a tu servidor Node (Render/Fly/Railway), añade en el `<head>` de `public/index.html`:

```html
<meta name="ds3d-ws-url" content="wss://tu-servidor.onrender.com/ws">
```

(o define `window.__DS3D_WS_URL` antes de cargar `bundle.js`). `src/net.js` respeta ese override; sin él, conecta automáticamente a `${location.host}${basePath}ws`. Si quieres que `style.css` y `bundle.js` se descarguen desde tu CDN de Supabase Storage, cambia sus `href`/`src` por las URLs del bucket `deep-space-3d/v1/` (la CSP sandbox de Storage **no** afecta a subrecursos CSS/JS cargados desde otra página).

### Actualizar los assets de Supabase tras modificar el juego
```bash
node build.mjs
node build-edge.mjs seed   # genera index.ts de siembra con SHA-256 de index.html, style.css, bundle.js y server.mjs
# Define el secreto temporal DS3D_SEED_URL apuntando a un servidor local accesible por HTTPS,
# despliega supabase/functions/deep-space-3d/index.ts y visita /health una vez.
# Después ejecuta: node build-edge.mjs  (modo cdn final), redespliega y borra DS3D_SEED_URL.
```
También puedes subir manualmente `public/index.html`, `public/style.css`, `public/bundle.js` y `supabase/edge/server-v1.mjs` (renombrado a `server.mjs`) desde el panel **Storage → `deep-space-3d` → `v1/`**.

---

## Arquitectura y seguridad online

```
deep-space-3d/
├── build.mjs               # Validación de mapas + esbuild IIFE minificado (es2020) -> public/bundle.js
├── build-edge.mjs          # Empaqueta server/rooms.mjs (ESM) + manifiesto SHA-256 + Edge Function CDN
├── Dockerfile, render.yaml # Despliegue dedicado multi-etapa (Render / Fly / Railway / VPS)
├── package.json            # deps producción: ws · dev: three, esbuild, playwright
├── public/
│   ├── index.html          # Menús, HUD, reuniones, resultados, capas de tareas/mapa (rutas relativas)
│   ├── style.css           # UI espacial sin emojis ni backdrop-filter costoso
│   └── bundle.js           # Generado por npm run build
├── server/
│   ├── rooms.mjs           # createRoomHub(): salas, privacidad, reconexión, bots y tick perezoso 20 Hz (portable)
│   └── index.mjs           # Adaptador Node: HTTP estático seguro + WebSocketServer /ws (snapshots 10 Hz)
├── supabase/               # config.toml, functions/deep-space-3d/index.ts y edge/ (server-v1.mjs + manifest)
├── src/
│   ├── main.js, icons.js   # Bootstrap + iconos SVG inline
│   ├── config.js           # Colores, sombreros, visores, opciones, catálogo de tareas, teclas
│   ├── maps.js             # 4 MAP_DEFS, rejilla, DDA hasLineOfSight, A* findPath, validateMap
│   ├── models.js           # Astronautas procedurales, PMREM, rig FP de manos, apariencia fantasma
│   ├── cinematics.js       # Director 3D de rol / expulsión / victoria + títulos pixel-art 5x7 con glitch
│   ├── emotes.js           # Rueda radial de emotes (G), iconos SVG cartoon y globo cómic 3D síncrono
│   ├── world.js            # Escenario, puertas, consolas, túnel de conducto, pool de luces, cámaras RTT
│   ├── audio.js            # Web Audio sintetizado + panners HRTF + stings de cinemáticas
│   ├── tasks.js            # 12 minijuegos DOM + 4 paneles de reparación
│   ├── simulation.js       # MatchSimulation: reglas autoritativas compartidas local/servidor
│   ├── bots.js             # IA A*, testigos, sospecha, reparaciones cooperativas, chat y voto
│   ├── net.js              # NetClient WebSocket + token de reconexión
│   ├── player.js           # Controlador FP, colisiones, Pointer Lock / arrastre / flechas, fantasma
│   ├── hud.js              # HUD, mapa interactivo (vista/sabotaje/conductos), reunión y resultados
│   ├── menus.js            # Menús, lobby local/online, personalización y reasignación de teclas
│   └── game.js             # Orquestador de render 2 pasadas, eventos privados y snapshots
├── build-standalone.mjs, standalone/ # Empaquetado en 1 solo archivo ESM (servidor + salas + estáticos gzip)
├── tests/                  # verify, smoke, gameplay, impostor, cinematics, emotes_lobby, helpers (.mjs)
├── screenshots/            # Capturas reales generadas por las suites E2E
└── ue5/                    # Plugin C++ UE 5.4+ equivalente (ver ue5/README.md)
```

### Autoridad y privacidad verificadas en servidor
- **Movimiento:** límite de velocidad por `dt` real, rechazo de celdas sólidas y saltos a través de muros/puertas bloqueadas para vivos; en conducto la posición la controla el servidor.
- **Acciones:** distancia ≤ 2,4 m revalidada en servidor para tareas, emergencia y reparaciones; kills exigen rol impostor, ambos vivos, fuera de conducto, cooldown agotado, alcance y línea de visión.
- **Privacidad por espectador:**
  - `role` ajeno e `impostorIds` solo para impostores (o todos al terminar la partida).
  - Impostores dentro de conducto se envían como `hiddenInVent: true` sin `inVent` a tripulantes vivos.
  - `killerId` se elimina tanto del **evento `kill`** como de **`snapshot.bodies`** para todo jugador salvo asesino/víctima (solo se revela al terminar).
  - `sabotage.o2Code` nunca se envía en el estado público; la clave solo llega en `my.o2Code` a vivos o bajo `request_o2_code`.
  - Voto anónimo: solo se exponen conteos y `votedIds` hasta la fase de resultados.
- **Reconexión segura:** un socket antiguo que se cierra tarde tras `reconnect` no expulsa al socket nuevo; el token anterior es reemplazado/invalidado al terminar la sesión.

### Rendimiento WebGL
- Pool de **6 luces dinámicas** asignadas a las luminarias más cercanas; solo 1 `SpotLight` proyecta sombras (mapa 512, 1 sola pasada en vez de las 6 caras de un `PointLight`).
- Sombras de personajes solo en brazos + mancha de contacto (`blob`) barata.
- Cero `backdrop-filter` en HUD/modales (evita repintados costosos en GPU integrada/SwiftShader).
- Render en **dos pasadas** (`world.scene` → `clearDepth()` → `fpRig.scene`): las manos FP jamás se cortan contra paredes.
- Al entrar en conducto se ocultan `shipGroup` y `actorGroup`, renderizando solo el túnel; los recursos del túnel se liberan al salir sin tocar texturas cacheadas.
- Medido en CPU (SwiftShader sin GPU): `orbital` 56 draw calls / ~49,8 k triángulos en smoke; mapas alternativos `frozen` 514 dc, `cargo` 487 dc, `abyssal` 1127 dc. Calidad escalable en Ajustes.

---

## Pruebas automatizadas

```bash
npm test               # verify.mjs: simulación autoritativa + servidor WS real con 4 clientes (~36 s, sin navegador)
npm run test:smoke     # smoke.mjs: arranque, menú, movimiento W, mirar abajo (botas), render y 0 errores JS (~49 s)
npm run test:gameplay  # gameplay.mjs: los 12 minijuegos + fuel fase 2 + cámaras + linterna + 4 mapas (~208 s)
npm run test:impostor  # impostor.mjs: 11 grupos de impostor, sabotajes, conductos FP, kill, reunión, fantasma y victoria (~276 s)
npm run test:cinematics # cinematics.mjs: 11 aserciones de rol/expulsión/victorias, skip, encadenado y 1 solo WebGL (~180 s)
npm run test:emotes    # emotes_lobby.mjs: 7 grupos de lobby sin bloqueos + rueda G real + 8 poses + 2 navegadores online (~105 s)
npm run test:e2e       # build + smoke + gameplay + impostor + cinematics + emotes_lobby
npm run test:all       # build + verify + smoke + gameplay + impostor + cinematics + emotes_lobby
npm run build:standalone # build + standalone/server-standalone.mjs (un único archivo para Render/Docker)
```

Para las suites Playwright por primera vez: `npx playwright install --with-deps chromium`.
Las suites E2E usan `window.__DS3D` (`step(dt, n)`, `headlessMode()`, `teleport`, `lookAt`, `quickStart`) porque SwiftShader sin GPU pausa `requestAnimationFrame` bajo carga; así la simulación avanza de forma determinista fotograma a fotograma.

### Último resultado verificado (todo en verde)
- **`npm test`:** **15/15 grupos** en 36,2 s (mapas, roles, kills, conductos interrumpidos, reactor con liberación por distancia, O₂/fantasmas, 4 partidas completas de 8 bots, HTTP/traversal, salas, permisos, anti-trampas, privacidad `killerId`/conducto/O₂, chat vivo/muerto, voto anónimo, reconexión tardía y `play_again`).
- **`smoke.mjs`:** exit 0, 0 errores de consola.
- **`gameplay.mjs`:** exit 0, 12/12 tareas + fase 2 de combustible + 4 mapas, `ERRORES: []`.
- **`impostor.mjs`:** exit 0, **11/11 grupos**, `Errores: 0` (incluye aserción de que la pantalla de victoria permanece visible varios frames y de que el mapa de conductos se cierra al llegar al destino).
- **`cinematics.mjs`:** exit 0, **11/11 aserciones**, `Errores: 0` (evento `role` real, bloqueo de movimiento, salto con `Espacio`, rol tripulante/impostor, expulsión inocente orbital e impostor polar, encadenado expulsión → victoria, aparición limpia de la tabla final, ambas victorias y reutilización de un único contexto WebGL).
- **`npm run test:all`:** exit 0 con las **5 suites** completas en verde.
- **E2E online público (Cloudflare Tunnel):** sala `7R8MQ3` con navegador + cliente WS externo, cinemática de rol online activa (`hudHidden: true`), salto con `Espacio`, **2,86 m** replicados y **0 errores JS** ([`screenshots/38_online_cine_rol.png`](screenshots/38_online_cine_rol.png)).

---

## Unreal Engine 5

En [`ue5/`](ue5/README.md) se incluye el plugin nativo **DeepSpace3D** para UE 5.4+ (`ADeepSpaceGameMode`, `ADeepSpaceGameState`, `ADeepSpacePlayerState` con `COND_OwnerOnly`, `ADeepSpaceCharacter` con brazos `SDPG_Foreground`, `ADEPDoor`, `ADEPVent`, `ADEPTaskConsole`, `ADEPCorpse` y `UDEPHUDWidget`), con paridad 1:1 de reglas y distancias (1 m = 100 uu).
Este contenedor no tiene GPU ni Unreal Engine instalado, por lo que el entregable ejecutable y testado de extremo a extremo es la versión WebGL; el módulo UE5 está listo para copiar en un proyecto C++ de Unreal y compilar en una estación con UE 5.4+.

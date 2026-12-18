# Pisa Awards

App para votar los premios del grupo. Frontend en Angular, backend en Express + SQLite, desplegado en Fly.io.

```
pisa-proyect/
├── src/                 Angular (login + lista de categorías con votación)
└── backend/
    ├── server.ts        Express: API en /api y sirve el build de Angular
    ├── db.ts            Conexión SQLite, esquema y helpers run/get/all
    ├── passwords.ts     Hash de contraseñas (scrypt)
    ├── middleware/      Autenticación por token (Authorization: Bearer)
    ├── routes/          auth, categorias, votos
    ├── seed.ts          Usuarios, categorías y nominaciones
    └── reset-passwords.ts
```

## API

| Método | Ruta               | Auth  | Qué hace                                                    |
| ------ | ------------------ | ----- | ----------------------------------------------------------- |
| POST   | `/api/auth/login`  | —     | `{ username, password }` → `{ token, usuario }`             |
| POST   | `/api/auth/logout` | token | Cierra la sesión                                            |
| GET    | `/api/categorias`  | token | Categorías del año actual (o `?anio=2025`), nominaciones y tu voto (+ `resultados` si admin) |
| PATCH  | `/api/categorias/:id` | admin | `{ votacion_abierta }` → abre/cierra una categoría en la velada |
| POST   | `/api/votos`       | token | `{ nominacion_id }` → vota o cambia el voto                 |
| GET    | `/api/videos/...`  | token/cookie | Vídeos de las nominaciones (desde `<SQLITE_DIR>/videos`) |
| GET    | `/api/palmares`    | token | Ganadores de cada edición (`seed-data/palmares.ts`)       |
| GET    | `/api/usuarios`    | token | Participantes (sin contraseñas)                           |
| GET    | `/api/gala/autovotos` | admin | Quién se ha votado a sí mismo este año (muro de la vergüenza) |
| GET    | `/api/sonidos`     | token | Lista de sonidos subidos a `<SQLITE_DIR>/sonidos`          |
| GET    | `/api/comentarios?categoria_id=X[&desde=ID]` | token | Chat del premio (con `desde`, solo los nuevos) |
| GET    | `/api/comentarios/conteos` | token | Nº de comentarios por premio del año actual          |
| POST   | `/api/comentarios` | token | `{ categoria_id, texto?, gif?: { url, ancho, alto } }`    |
| DELETE | `/api/comentarios/:id` | autor/admin | Borra un comentario                                |
| GET    | `/api/gifs?q=...`  | token | Búsqueda de GIFs en Klipy (sin `q`: populares)            |

El servidor sabe quién eres por el token: no puedes votar por otro, ni votarte a ti mismo,
y solo el admin recibe los resultados. Las sesiones duran 30 días.

## Desarrollo local

```bash
# Backend (puerto 8080, BD en backend/data/premios.db)
cd backend
npm install
npm run build && npm run seed   # la primera vez: imprime las contraseñas generadas
npm run dev

# Frontend (puerto 4200, /api se redirige al backend)
npm install
npm start
```

## Contraseñas

Se guardan hasheadas. No están en el código: el seed genera una aleatoria para cada usuario nuevo
y la imprime una sola vez. Para generar contraseñas nuevas (y cerrar sus sesiones):

```bash
npm run reset-passwords              # todos
npm run reset-passwords -- rey botas # solo algunos
```

En producción:

```bash
fly ssh console -C "sh -c 'cd /app/backend && npm run reset-passwords'"
```

## Ediciones, velada y vídeos

- Cada año va en `backend/seed-data/<año>.ts`. La app enseña siempre el año más reciente.
- Las categorías con `en_velada: true` (historias) empiezan cerradas: se ven sombreadas
  con "Se vota en la velada" y sin nominaciones. El admin las abre desde la app.
- Los vídeos **no van en git** (el repo es público). Viven en `<SQLITE_DIR>/videos/<año>/`
  y solo se sirven a usuarios con sesión. Para subirlos a producción:

```bash
fly ssh console -C "mkdir -p /data/videos/2026"
fly ssh sftp shell        # put clip.mp4 /data/videos/2026/clip.mp4
```

## Gala, autovotos y sonidos

- **Modo gala** (`/gala`, solo admin, pestaña 🎬): pensado para el PC en la tele. Por cada premio:
  título → nominados (vídeos o fotos) → sobre → **Desvelar** (redoble, barras con los votos y ganador con confeti).
  Teclado: → / espacio avanza, ← retrocede, `Inicio`/`Fin` portada/muro de la vergüenza, `F` pantalla completa. En las historias, desde la diapositiva de
  nominados se abre la votación para que voten en directo desde el móvil (el contador se actualiza solo).
  Al final sale el **muro de la vergüenza**.
- **Votarse a uno mismo** está permitido y cuenta, pero queda registrado en la tabla `autovotos`.
- **Frases al votar**: `src/app/frases.ts` (una por username). No se sube al repo (es público): en un clon nuevo,
  copia `src/app/frases.example.ts` como `frases.ts`. Lo mismo con `src/assets/fotos-perfil/monereo.png`.
- **Premio trampa** (`backend/seed-data/trampa.ts`): en «Mejor creador de aplicaciones» el seed pone a todos un voto
  a un Alberto, y votar a Mario cuenta como voto a un Alberto.
- **Fecha de la velada**: `src/app/config.ts` (`FECHA_VELADA`), sale con cuenta atrás en Votar.
- **Fotos**: `src/assets/fotos-perfil/<username>.png`; si no hay, salen las iniciales.
- **Sonidos**: cada toque suena un efecto aleatorio (20 sintetizados en el navegador, sin descargar nada).
  Para añadir más, sube mp3/ogg/wav a `<SQLITE_DIR>/sonidos` (en Fly, `/data/sonidos`) y entran en la rueda.
  Botón 🔊/🔇 en la cabecera.
- **Sonidos de la gala**: el redoble y el desvelar usan grabaciones de `src/assets/sonidos/`, todas CC0
  (dominio público, sin obligación de citar). Si no cargan, suenan los sintetizados. El ganador sale justo
  cuando entra el platillo del redoble (`MS_REDOBLE` en `sonidos.service.ts`).

  | Fichero         | Origen                                                                                              |
  | --------------- | --------------------------------------------------------------------------------------------------- |
  | `redoble.mp3`   | [Drum Roll Please.wav](https://freesound.org/people/Scheffler/sounds/201211/), Scheffler (Freesound) |
  | `fanfarria.ogg` | [Just a random fanfare](https://opengameart.org/content/just-a-random-fanfare), Spring Spring (OpenGameArt) |
  | `aplausos.mp3`  | [Crowd Cheering](https://freesound.org/people/SoundsExciting/sounds/365132/), SoundsExciting (Freesound) |

## Comentarios y GIFs

- Cada premio tiene su chat (botón «💬 Comentarios» al abrirlo en Votar). Sin sockets: mientras el chat
  está abierto pregunta cada 4 s por mensajes nuevos, así la máquina de Fly se sigue apagando cuando no hay nadie.
- Las historias cerradas tampoco se pueden comentar hasta que se abren en la velada.
- Cada uno borra sus comentarios; el admin, cualquiera.
- Los GIFs vienen de [KLIPY](https://klipy.com/docs). La clave **no va en el código** (el repo es público):

```bash
fly secrets set KLIPY_API_KEY=...        # producción
KLIPY_API_KEY=... npm run dev            # local (en backend/)
```

  La clave de test da 100 llamadas por **hora**: el backend guarda cada búsqueda 1 h en memoria y, si Klipy
  dice que se ha agotado, deja de llamar 5 min. Sin clave, el chat funciona igual pero sin GIFs.

## Despliegue

```bash
fly deploy
```

La BD vive en el volumen `data` montado en `/data` (`SQLITE_DIR`). Al arrancar, el servidor crea
las tablas que falten y hashea cualquier contraseña antigua que siga en texto plano.

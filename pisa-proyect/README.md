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
| GET    | `/api/categorias`  | token | Categorías, nominaciones y tu voto (+ `resultados` si admin) |
| POST   | `/api/votos`       | token | `{ nominacion_id }` → vota o cambia el voto                 |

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

## Despliegue

```bash
fly deploy
```

La BD vive en el volumen `data` montado en `/data` (`SQLITE_DIR`). Al arrancar, el servidor crea
las tablas que falten y hashea cualquier contraseña antigua que siga en texto plano.

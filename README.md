# condominio-frontend
Next.js 16 + React 19 + SCSS.

## Variables de entorno
| Variable | Uso | Por defecto |
|---|---|---|
| `API_URL` | URL del backend para el proxy `/api` | `http://127.0.0.1:8080` |

## Sin Docker
    cp .env.example .env.local
    npm ci && npm run dev          # http://localhost:4200

## Docker (desarrollo, Dockerfile original)
    docker build -t condominio-frontend:dev .
    docker run --rm -p 4200:4200 -e API_URL=http://host.docker.internal:8080 condominio-frontend:dev

## Docker (producción, nginx)
    docker build -f Dockerfile.prod -t condominio-frontend .
    docker run --rm -p 8081:8080 -e API_URL=http://host.docker.internal:8080 condominio-frontend

En Docker Desktop no necesitas `--add-host`: `host.docker.internal` ya funciona. En Linux añade
`--add-host=host.docker.internal:host-gateway`. `API_URL` va sin barra final.

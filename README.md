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

## Despliegue estático en AWS
Al hacer push a `main`, `.github/workflows/deploy.yml` ejecuta `npm run build` y publica `out/`
en S3; después invalida CloudFront. La configuración de GitHub Actions requiere:

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `AWS_ROLE_ARN` | ARN del rol asumido por GitHub Actions mediante OIDC |
| Variable | `S3_BUCKET` | Nombre del bucket de destino |
| Variable | `CLOUDFRONT_DISTRIBUTION_ID` | ID de la distribución que sirve el bucket |

El rol debe confiar en el proveedor OIDC de GitHub para este repositorio y permitir subir y
eliminar objetos del bucket, así como crear invalidaciones en la distribución.

Configura CloudFront para resolver las rutas exportadas de Next.js (`/login`, `/resident`,
`/admin`) a sus archivos HTML, enviar `/api/*` al backend y aplicar las cabeceras de seguridad
que actualmente configura nginx. La app llama al backend con rutas relativas `/api`; `API_URL`
solo configura el proxy local de desarrollo y no se necesita al compilar para S3.

## Seguridad de dependencias y código
Dependabot revisa semanalmente las dependencias de npm y las acciones de GitHub, y propone
actualizaciones mediante pull requests. CodeQL analiza JavaScript y TypeScript en los pull
requests y pushes a `main`, además de ejecutar un análisis semanal; los resultados se publican
en la pestaña **Security** del repositorio.

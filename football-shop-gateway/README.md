# Football Shop Gateway

Punto de entrada HTTP único para el frontend. El gateway no contiene lógica de catálogo ni de IA: reenvía las peticiones y las respuestas de forma transparente.

## Requisitos y configuración

- Node.js 18 o superior
- Catálogo en `http://localhost:3002`
- Servicio IA en `http://localhost:3001`

```bash
cd football-shop-gateway
cp .env.example .env
npm install
npm run dev
```

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto del gateway | `3000` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `CATALOG_SERVICE_URL` | URL base del catálogo | Requerida |
| `AI_SERVICE_URL` | URL base del servicio IA | Requerida |
| `ALLOWED_ORIGINS` | Orígenes de navegador permitidos | `http://localhost:4200` en `.env.example` |
| `PROXY_TIMEOUT_MS` | Timeout de inactividad del proxy | `15000` |
| `PROXY_MAX_BODY_BYTES` | Tamaño máximo del body entrante | `1048576` |

El gateway valida URLs y valores numéricos al arrancar. No instala un rate limit propio: el servicio IA ya aplica el suyo y así no se reducen accidentalmente las cuotas.

## Enrutado

| Ruta entrante | Destino |
|---|---|
| `/api/ai/*` | `AI_SERVICE_URL` |
| `/api/*` | `CATALOG_SERVICE_URL` |
| `/api-docs*` | Documentación del catálogo |
| `/health` | Estado y reachability del catálogo y la IA |

El proxy conserva método, query, headers relevantes, body, status y respuesta en streaming. Las peticiones SSE se transmiten por chunks. El gateway controla los headers CORS de la respuesta en lugar de confiar en los del upstream. Cada petición recibe `X-Request-Id`; los logs no incluyen body ni query string.

## Ejemplos

Listado de catálogo:

```bash
curl -i "http://localhost:3000/api/products?page=1&limit=10"
```

Chat normal:

```bash
curl -i -X POST "http://localhost:3000/api/ai/chat" \
  -H "Content-Type: application/json" \
  -d "{\"productId\":\"ID_REAL_DEL_PRODUCTO\",\"messages\":[{\"role\":\"user\",\"content\":\"¿Qué tallas hay?\"}]}"
```

Streaming:

```bash
curl -N -X POST "http://localhost:3000/api/ai/chat/stream" \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d "{\"productId\":\"ID_REAL_DEL_PRODUCTO\",\"messages\":[{\"role\":\"user\",\"content\":\"¿Qué tallas hay?\"}]}"
```

Si un upstream está detenido, el gateway devuelve `502 UPSTREAM_UNAVAILABLE`; si supera el timeout, devuelve `504 UPSTREAM_TIMEOUT`.

## Pruebas

```bash
npm test
npm run lint
```

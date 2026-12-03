# Football Shop AI

Servicio independiente de conversación que usa Groq desde el backend y consulta los datos reales del producto al catálogo HTTP.

## Requisitos

- Node.js 18 o superior
- Catálogo iniciado en `http://localhost:3002`
- API key de Groq

## Configuración

```bash
cd football-shop-ai
cp .env.example .env
npm install
```

Variables:

| Variable | Descripción | Valor |
|---|---|---|
| `PORT` | Puerto del servicio | `3001` |
| `GROQ_API_KEY` | Clave privada de Groq | Sin valor por defecto |
| `GROQ_MODEL` | Modelo configurable de Groq | Sin valor fijo |
| `CATALOG_API_URL` | URL base del catálogo | `http://localhost:3002/api` |
| `ALLOWED_ORIGINS` | Orígenes CORS separados por comas | `http://localhost:4200` |
| `AI_MAX_HISTORY_MESSAGES` | Mensajes recientes conservados | `10` |
| `AI_TEMPERATURE` | Temperatura | `0.3` |
| `AI_MAX_TOKENS` | Máximo de tokens de respuesta | `600` |
| `AI_TIMEOUT_MS` | Timeout hacia proveedores | `30000` |

Consulta los modelos disponibles desde la documentación o la API vigente de Groq; no hay un nombre de modelo fijo en este proyecto. Después, asigna el identificador vigente a `GROQ_MODEL`.

## Arranque

```bash
npm run dev
# o
npm start
```

Swagger: `http://localhost:3001/api-docs`

## Endpoints

- `GET /health`
- `POST /api/ai/chat`
- `POST /api/ai/chat/stream`

El frontend debe enviar únicamente `productId` y `messages`. En el uso habitual las peticiones llegan por el gateway; el producto se obtiene desde `GET /api/products/:id` del catálogo.

## Ejecución de pruebas

```bash
npm test
npm run lint
```

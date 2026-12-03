# Football Shop Gateway — Postman

Usa `http://localhost:3000` como URL base. Todas las rutas de catálogo e IA pasan por el gateway.

## Catálogo

`GET /api/products?page=1&limit=10`

## Chat IA

`POST /api/ai/chat`

```json
{
  "productId": "ID_REAL_DEL_PRODUCTO",
  "messages": [
    { "role": "user", "content": "¿Qué tallas hay?" }
  ]
}
```

## Chat IA con streaming

`POST /api/ai/chat/stream`, con `Content-Type: application/json` y `Accept: text/event-stream`. Usa el mismo body del ejemplo de chat.

## Health

`GET /health` devuelve el estado del gateway y `reachable`/`unavailable` para cada servicio.

Cuando un servicio upstream no está disponible:

```json
{
  "success": false,
  "error": {
    "code": "UPSTREAM_UNAVAILABLE",
    "message": "El servicio no está disponible temporalmente"
  }
}
```

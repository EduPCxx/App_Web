# Football Shop AI — Postman

## Variables

- `ai_url`: `http://localhost:3001`
- `catalog_product_id`: identificador MongoDB real de un producto

## POST `/api/ai/chat`

Request:

```json
{
  "productId": "{{catalog_product_id}}",
  "messages": [
    { "role": "user", "content": "¿Queda la talla M?" }
  ]
}
```

Respuesta `200`:

```json
{
  "success": true,
  "data": {
    "reply": "Necesito consultar las variantes reales.",
    "model": "modelo-configurado",
    "usage": { "promptTokens": 100, "completionTokens": 25 }
  },
  "message": "OK"
}
```

## POST `/api/ai/chat/stream`

Headers: `Content-Type: application/json`, `Accept: text/event-stream`.

Body: el mismo ejemplo anterior.

Eventos:

```text
event: token
data: {"token":"Hola"}

event: done
data: {"reply":"Hola","model":"modelo-configurado","usage":{"promptTokens":0,"completionTokens":0}}
```

## Errores

`400` validación:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Datos de entrada no válidos"
  }
}
```

`404` producto inexistente:

```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Producto no encontrado" } }
```

`429` rate limit:

```json
{ "success": false, "error": { "code": "RATE_LIMITED", "message": "Has superado el límite de solicitudes. Inténtalo de nuevo en unos minutos." } }
```

`502` proveedor Groq:

```json
{ "success": false, "error": { "code": "GROQ_ERROR", "message": "Error al comunicarse con el proveedor de IA" } }
```

`504` timeout:

```json
{ "success": false, "error": { "code": "GROQ_TIMEOUT", "message": "El proveedor de IA tardó demasiado en responder" } }
```

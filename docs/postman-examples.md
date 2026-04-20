# Postman / API Test Guide

Base URL: `http://localhost:5000/api`

## 1) Auth Client

### Register client
`POST /client/register`

```json
{
  "fullName": "Client Test",
  "email": "client.test@hairconcept.fr",
  "password": "password123",
  "confirmPassword": "password123"
}
```

Réponse succès attendue: `201`

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 12,
      "name": "Client Test",
      "email": "client.test@hairconcept.fr",
      "role": "client"
    },
    "token": "<jwt_token>"
  }
}
```

Réponse erreur attendue (email déjà utilisé): `409`

```json
{
  "success": false,
  "message": "Email already in use"
}
```

### Login client
`POST /client/login`

```json
{
  "email": "client@hairconcept.fr",
  "password": "password"
}
```

### Login client (mot de passe incorrect)
`POST /client/login`

```json
{
  "email": "client@hairconcept.fr",
  "password": "wrong-password"
}
```

Réponse attendue: `401`

```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

## 2) Auth Admin

### Login admin
`POST /admin/login`

```json
{
  "email": "admin@hairconcept.fr",
  "password": "password"
}
```

### Login admin (mot de passe incorrect)
`POST /admin/login`

```json
{
  "email": "admin@hairconcept.fr",
  "password": "wrong-password"
}
```

Réponse attendue: `401`

```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

## 3) Forgot / Reset Password

### Client forgot
`POST /client/forgot-password`

```json
{
  "email": "client@hairconcept.fr"
}
```

### Client reset
`POST /client/reset-password/:token`

```json
{
  "password": "newPassword123"
}
```

### Admin forgot
`POST /admin/forgot-password`

```json
{
  "email": "admin@hairconcept.fr"
}
```

### Admin reset
`POST /admin/reset-password/:token`

```json
{
  "password": "newPassword123"
}
```

## 4) Public Catalog

- `GET /services`
- `GET /products`
- `GET /barbers`
- `GET /appointments/slots?date=2026-04-12`

## 5) Booking (client)

`POST /appointments`

```json
{
  "clientName": "Client Demo",
  "serviceId": 1,
  "date": "2026-04-12",
  "slot": "14:00",
  "barberId": 1,
  "note": "Contour barbe net"
}
```

## 6) Client Space (requires Bearer token)

- `GET /appointments/history`
- `PATCH /appointments/:id/cancel`
- `GET /users/me`
- `PUT /users/me`
- `GET /recommendations/me`

```json
{
  "fullName": "Client Updated",
  "email": "client@hairconcept.fr",
  "phone": "+33 6 11 22 33 44"
}
```

### Recommandations intelligentes client
`GET /recommendations/me`

Headers:

`Authorization: Bearer <client_jwt_token>`

## 7) Admin Back-Office (requires admin Bearer token)

- `GET /admin/dashboard/stats`
- `GET /admin/dashboard/revenue`
- `GET /admin/appointments`
- `PATCH /admin/appointments/:id`
- `GET /admin/planning/blocked`
- `POST /admin/planning/blocked`
- `GET|POST|PUT|DELETE /admin/services`
- `GET|POST|PUT|DELETE /admin/products`
- `GET|POST|PUT|DELETE /admin/promotions`
- `GET /admin/clients`
- `GET /admin/clients/:id/appointments`

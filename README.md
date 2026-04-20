# HairConcept Backend

API REST pour la gestion d’un salon de beauté.

## Stack
- Node.js
- Express.js
- MySQL

## Installation
```bash
npm install
copy .env.example .env
npm run dev
```

## Structure

- `src/routes/`
- `src/controllers/`
- `src/services/`
- `src/middlewares/`
- `src/config/`

## Endpoints principaux (synchronisés Front/Back)

- Auth client: `POST /api/client/register`, `POST /api/client/login` (compat: `POST /api/auth/register`, `POST /api/auth/login`)
- Auth admin: `POST /api/admin/login` (compat: `POST /api/auth/admin/login`)
- Forgot/Reset: 
	- `POST /api/client/forgot-password`
	- `POST /api/client/reset-password/:token`
	- `POST /api/admin/forgot-password`
	- `POST /api/admin/reset-password/:token`
- Catalog: `GET /api/services`, `GET /api/products`, `GET /api/barbers`
- Booking: `GET /api/appointments/slots`, `POST /api/appointments`
- Espace client: `GET /api/appointments/history`, `PATCH /api/appointments/:id/cancel`, `GET/PUT /api/users/me`
- Recommandations IA light: `GET /api/recommendations/me`
- Admin: `/api/admin/dashboard/*`, `/api/admin/appointments`, `/api/admin/services`, `/api/admin/products`, `/api/admin/promotions`, `/api/admin/clients`

## Forgot Password (séparé Client/Admin)

- `POST /api/client/forgot-password`
- `POST /api/client/reset-password/:token`
- `POST /api/admin/forgot-password`
- `POST /api/admin/reset-password/:token`

### Variables d'environnement recommandées

- `FRONTEND_URL=http://localhost:5174`
- `EMAIL_USER=votre_adresse_gmail@gmail.com`
- `EMAIL_PASS=votre_app_password_gmail`
- `MAIL_FROM=no-reply@hairconcept.local`

Le mailer est centralisé dans `src/utils/mailer.js` via `sendEmail(to, subject, html)`.
Si `EMAIL_USER`/`EMAIL_PASS` ne sont pas configurés, l'envoi passe en mode `jsonTransport` (dev).

## Base de données

Scripts à exécuter dans l'ordre :

1. `../database/schema.sql`
2. `../database/seed.sql`

## Vérifications rapides

```bash
npm run check
npm run smoke
```

## Sécurité login (Client + Admin)

- Vérification mot de passe: `bcrypt.compare` côté backend
- Hash à l'inscription: `bcrypt.hash` côté backend
- JWT délivré uniquement après authentification valide
- Mot de passe modifié uniquement via reset password (`/api/*/reset-password/:token`)

## Vérifier / migrer les mots de passe legacy

```bash
npm run passwords:check
npm run passwords:rehash
```

- `passwords:check` = dry-run (aucune écriture)
- `passwords:rehash` = applique le re-hash bcrypt sur les valeurs non bcrypt détectées

## Tests API (Postman)

Voir `docs/postman-examples.md`.

## Remarque
Les routes de création/modification/suppression sont protégées par JWT.

## Système de recommandation (rule-based)

- Intègre automatiquement chaque client à l'inscription (`client_reco_profiles`).
- Met à jour les visites à chaque login client.
- Met à jour l'usage service + stats globales à chaque réservation authentifiée.
- Retourne des recommandations personnalisées (historique), packs suggérés et promotions ciblées.

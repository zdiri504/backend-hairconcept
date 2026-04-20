# Mapping base de données (Anglais -> Français)

## Tables

- `admins` -> `administrateurs`
- `users` -> `utilisateurs`
- `products` -> `produits`
- `barbers` -> `barbiers`
- `blocked_slots` -> `creneaux_bloques`
- `appointments` -> `rendez_vous`

## Colonnes communes

- `name` -> `nom`
- `phone` -> `telephone`
- `password_hash` -> `mot_de_passe_hash`
- `reset_token` -> `jeton_reinitialisation`
- `reset_token_expire` -> `expiration_jeton_reinitialisation`
- `created_at` -> `cree_le`
- `active` -> `actif`
- `price` -> `prix`

## Colonnes spécifiques

### `services`
- `duration_minutes` -> `duree_minutes`
- `kind` -> `type_service`

### `produits`
- `category` -> `categorie`

### `barbiers`
- `specialty` -> `specialite`

### `promotions`
- `label` -> `libelle`
- `discount_percent` -> `pourcentage_reduction`
- `starts_at` -> `date_debut`
- `ends_at` -> `date_fin`

### `creneaux_bloques`
- `slot` -> `creneau`
- `reason` -> `raison`

### `rendez_vous`
- `client_name` -> `nom_client`
- `client_phone` -> `telephone_client`
- `barber_id` -> `barbier_id`
- `date` -> `date_rdv`
- `slot` -> `creneau`
- `appointment_date` -> `date_rendez_vous`
- `status` -> `statut`
- `total_price` -> `prix_total`

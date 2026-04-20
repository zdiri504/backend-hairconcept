const mysql = require('mysql2/promise');

const databaseName = process.env.DB_NAME || 'hairconcept_db';

let pool;

const buildPool = () => {
  return mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: databaseName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
};

const columnExists = async (tableName, columnName) => {
  const activePool = await getPool();
  const [rows] = await activePool.execute(
    `SELECT COUNT(*) AS count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [databaseName, tableName, columnName]
  );

  return Number(rows[0]?.count || 0) > 0;
};

const renameColumnIfNeeded = async (tableName, oldName, newName, newDefinition) => {
  const oldExists = await columnExists(tableName, oldName);
  const newExists = await columnExists(tableName, newName);

  if (oldExists && !newExists) {
    const activePool = await getPool();
    await activePool.execute(
      `ALTER TABLE ${tableName} CHANGE COLUMN \`${oldName}\` \`${newName}\` ${newDefinition}`
    );
  }
};

const ensureServicesSchema = async () => {
  await renameColumnIfNeeded('services', 'name', 'nom', 'VARCHAR(120) NOT NULL');
  await renameColumnIfNeeded('services', 'price', 'prix', 'DECIMAL(10,2) NOT NULL');
  await renameColumnIfNeeded('services', 'duration_minutes', 'duree_minutes', 'INT NOT NULL');
  await renameColumnIfNeeded(
    'services',
    'created_at',
    'cree_le',
    'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP'
  );

  const activePool = await getPool();

  await activePool.execute(`
    ALTER TABLE services
    ADD COLUMN IF NOT EXISTS type_service ENUM('service', 'package') DEFAULT 'service',
    ADD COLUMN IF NOT EXISTS actif TINYINT(1) DEFAULT 1,
    ADD COLUMN IF NOT EXISTS cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `);
};

const ensureDatabaseExists = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\``);
  await connection.end();
};

const ensureCoreTables = async () => {
  const activePool = await getPool();

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS utilisateurs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      mot_de_passe_hash VARCHAR(255) NOT NULL,
      jeton_reinitialisation VARCHAR(255) NULL,
      expiration_jeton_reinitialisation DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS administrateurs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      telephone VARCHAR(30) NULL,
      mot_de_passe_hash VARCHAR(255) NOT NULL,
      jeton_reinitialisation VARCHAR(255) NULL,
      expiration_jeton_reinitialisation DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS clients (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      telephone VARCHAR(30) NULL,
      mot_de_passe_hash VARCHAR(255) NOT NULL,
      jeton_reinitialisation VARCHAR(255) NULL,
      expiration_jeton_reinitialisation DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    ALTER TABLE clients
    ADD COLUMN IF NOT EXISTS telephone VARCHAR(30) NULL,
    ADD COLUMN IF NOT EXISTS jeton_reinitialisation VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS expiration_jeton_reinitialisation DATETIME NULL
  `);

  await activePool.execute(`
    ALTER TABLE administrateurs
    ADD COLUMN IF NOT EXISTS telephone VARCHAR(30) NULL,
    ADD COLUMN IF NOT EXISTS jeton_reinitialisation VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS expiration_jeton_reinitialisation DATETIME NULL
  `);

  await activePool.execute(`
    ALTER TABLE utilisateurs
    ADD COLUMN IF NOT EXISTS jeton_reinitialisation VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS expiration_jeton_reinitialisation DATETIME NULL
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS services (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      description TEXT,
      prix DECIMAL(10,2) NOT NULL,
      duree_minutes INT NOT NULL,
      type_service ENUM('service', 'package') DEFAULT 'service',
      actif TINYINT(1) DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureServicesSchema();

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS produits (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      description TEXT,
      categorie VARCHAR(80) DEFAULT 'General',
      prix DECIMAL(10,2) NOT NULL,
      stock INT DEFAULT 0,
      image_url VARCHAR(255) NULL,
      actif TINYINT(1) DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS barbiers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      specialite VARCHAR(120) NULL,
      actif TINYINT(1) DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS promotions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(80) NOT NULL UNIQUE,
      libelle VARCHAR(150) NOT NULL,
      pourcentage_reduction INT NOT NULL,
      date_debut DATE NOT NULL,
      date_fin DATE NOT NULL,
      actif TINYINT(1) DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(150) NOT NULL,
      entity ENUM('client', 'admin') NOT NULL,
      user_table VARCHAR(64) NOT NULL,
      user_id INT NOT NULL,
      token_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      consumed_at DATETIME NULL,
      request_ip VARCHAR(64) NULL,
      user_agent VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_password_resets_email_entity_created (email, entity, created_at),
      INDEX idx_password_resets_token_hash (token_hash),
      INDEX idx_password_resets_expires (expires_at)
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS client_reco_profiles (
      client_id INT PRIMARY KEY,
      visite_count INT NOT NULL DEFAULT 0,
      last_login_at DATETIME NULL,
      last_activity_at DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      modifie_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_reco_profile_client FOREIGN KEY (client_id) REFERENCES clients(id)
        ON UPDATE CASCADE ON DELETE CASCADE
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS client_service_usage (
      id INT AUTO_INCREMENT PRIMARY KEY,
      client_id INT NOT NULL,
      service_id INT NOT NULL,
      usage_count INT NOT NULL DEFAULT 0,
      last_used_at DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_client_service_usage (client_id, service_id),
      CONSTRAINT fk_usage_client FOREIGN KEY (client_id) REFERENCES clients(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
      CONSTRAINT fk_usage_service FOREIGN KEY (service_id) REFERENCES services(id)
        ON UPDATE CASCADE ON DELETE CASCADE
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS global_service_stats (
      service_id INT PRIMARY KEY,
      booking_count INT NOT NULL DEFAULT 0,
      last_booked_at DATETIME NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      modifie_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_global_stats_service FOREIGN KEY (service_id) REFERENCES services(id)
        ON UPDATE CASCADE ON DELETE CASCADE
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS recommendation_packs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(150) NOT NULL,
      description TEXT,
      service_ids_json JSON NOT NULL,
      remise_percent INT NOT NULL DEFAULT 10,
      actif TINYINT(1) DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_reco_pack_nom (nom)
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS creneaux_bloques (
      id INT AUTO_INCREMENT PRIMARY KEY,
      date DATE NOT NULL,
      creneau VARCHAR(10) NOT NULL,
      raison VARCHAR(255) NOT NULL,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_creneau_bloque (date, creneau)
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS rendez_vous (
      id INT AUTO_INCREMENT PRIMARY KEY,
      client_id INT NULL,
      nom_client VARCHAR(120) NOT NULL,
      telephone_client VARCHAR(30) NULL,
      service_id INT NOT NULL,
      barbier_id INT NULL,
      date_rdv DATE NULL,
      creneau VARCHAR(10) NULL,
      date_rendez_vous DATETIME NULL,
      statut ENUM('pending', 'confirmed', 'refused', 'completed', 'cancelled') DEFAULT 'pending',
      notes TEXT,
      prix_total DECIMAL(10,2) DEFAULT 0,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_rendez_vous_client FOREIGN KEY (client_id) REFERENCES clients(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
      CONSTRAINT fk_rendez_vous_service FOREIGN KEY (service_id) REFERENCES services(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
      CONSTRAINT fk_rendez_vous_barbier FOREIGN KEY (barbier_id) REFERENCES barbiers(id)
        ON UPDATE CASCADE ON DELETE SET NULL
    )
  `);

  await activePool.execute(`
    CREATE TABLE IF NOT EXISTS panier_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      client_id INT NOT NULL,
      produit_id INT NOT NULL,
      quantite INT NOT NULL DEFAULT 1,
      cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      modifie_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_panier_client_produit (client_id, produit_id),
      CONSTRAINT fk_panier_client FOREIGN KEY (client_id) REFERENCES clients(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
      CONSTRAINT fk_panier_produit FOREIGN KEY (produit_id) REFERENCES produits(id)
        ON UPDATE CASCADE ON DELETE CASCADE
    )
  `);

  await activePool.execute(`
    ALTER TABLE rendez_vous
    ADD COLUMN IF NOT EXISTS client_id INT NULL,
    ADD COLUMN IF NOT EXISTS barbier_id INT NULL,
    ADD COLUMN IF NOT EXISTS date_rdv DATE NULL,
    ADD COLUMN IF NOT EXISTS creneau VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS prix_total DECIMAL(10,2) DEFAULT 0
  `);

  await activePool.execute(`
    ALTER TABLE rendez_vous
    MODIFY COLUMN telephone_client VARCHAR(30) NULL,
    MODIFY COLUMN date_rendez_vous DATETIME NULL,
    MODIFY COLUMN statut ENUM('pending', 'confirmed', 'refused', 'completed', 'cancelled') DEFAULT 'pending'
  `);

  await activePool.execute(`
    UPDATE rendez_vous
    SET date_rdv = COALESCE(date_rdv, DATE(date_rendez_vous)),
        creneau = COALESCE(creneau, DATE_FORMAT(date_rendez_vous, '%H:%i'))
    WHERE date_rendez_vous IS NOT NULL
  `);

  await activePool.execute(`
    INSERT INTO barbiers (nom, specialite, actif)
    SELECT 'Nassim', 'Fade & design', 1 FROM DUAL
    WHERE NOT EXISTS (SELECT 1 FROM barbiers WHERE nom = 'Nassim')
  `);

  await activePool.execute(`
    INSERT INTO barbiers (nom, specialite, actif)
    SELECT 'Yanis', 'Classic cuts', 1 FROM DUAL
    WHERE NOT EXISTS (SELECT 1 FROM barbiers WHERE nom = 'Yanis')
  `);

  await activePool.execute(`
    INSERT INTO barbiers (nom, specialite, actif)
    SELECT 'Karim', 'Beard sculpting', 1 FROM DUAL
    WHERE NOT EXISTS (SELECT 1 FROM barbiers WHERE nom = 'Karim')
  `);

  await activePool.execute(`
    INSERT INTO recommendation_packs (nom, description, service_ids_json, remise_percent, actif)
    VALUES
      (
        'Pack Coupe + Barbe',
        'Offre combinée pour clients réguliers coupe + barbe.',
        JSON_ARRAY(
          (SELECT id FROM services WHERE nom = 'Coupe Classique' LIMIT 1),
          (SELECT id FROM services WHERE nom = 'Barbe Signature' LIMIT 1)
        ),
        10,
        1
      )
    ON DUPLICATE KEY UPDATE
      description = VALUES(description),
      service_ids_json = VALUES(service_ids_json),
      remise_percent = VALUES(remise_percent),
      actif = VALUES(actif)
  `);
};

const getPool = async () => {
  if (!pool) {
    await ensureDatabaseExists();
    pool = buildPool();
  }

  return pool;
};

const execute = async (sql, params = []) => {
  const activePool = await getPool();
  return activePool.execute(sql, params);
};

const testDatabaseConnection = async () => {
  const activePool = await getPool();
  const connection = await activePool.getConnection();
  await connection.ping();
  connection.release();

  await ensureCoreTables();

  console.log('MySQL connection established successfully');
};

module.exports = {
  execute,
  getPool,
  testDatabaseConnection
};

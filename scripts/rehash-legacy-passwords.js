const bcrypt = require('bcryptjs');
const { execute } = require('../src/config/db');

const TABLES = [
  { table: 'clients', passwordColumn: 'mot_de_passe_hash' },
  { table: 'administrateurs', passwordColumn: 'mot_de_passe_hash' },
  { table: 'utilisateurs', passwordColumn: 'mot_de_passe_hash' },
  { table: 'admins', passwordColumn: 'password_hash' },
  { table: 'users', passwordColumn: 'password_hash' }
];

const isBcryptHash = (value) => typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);

const tableExists = async (tableName) => {
  const [rows] = await execute(
    `SELECT 1 AS found
     FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = ?
     LIMIT 1`,
    [tableName]
  );

  return rows.length > 0;
};

const run = async () => {
  const applyChanges = process.argv.includes('--apply');
  const roundsArg = process.argv.find((arg) => arg.startsWith('--rounds='));
  const rounds = roundsArg ? Number(roundsArg.split('=')[1]) : 12;

  if (!Number.isInteger(rounds) || rounds < 10 || rounds > 15) {
    throw new Error('Invalid rounds value. Use --rounds=10..15');
  }

  console.log(applyChanges ? 'Mode APPLY: re-hash en cours...' : 'Mode DRY-RUN: aucune écriture DB.');

  let totalToUpdate = 0;
  let totalUpdated = 0;

  for (const config of TABLES) {
    const exists = await tableExists(config.table);
    if (!exists) {
      console.log(`[${config.table}] table absente, ignorée.`);
      continue;
    }

    const [rows] = await execute(
      `SELECT id, ${config.passwordColumn} AS passwordValue FROM ${config.table}`
    );

    const candidates = rows.filter((row) => row.passwordValue && !isBcryptHash(row.passwordValue));
    totalToUpdate += candidates.length;

    console.log(`[${config.table}] comptes à re-hash: ${candidates.length}`);

    if (!applyChanges || candidates.length === 0) {
      continue;
    }

    for (const row of candidates) {
      const hashed = await bcrypt.hash(String(row.passwordValue), rounds);
      await execute(
        `UPDATE ${config.table} SET ${config.passwordColumn} = ? WHERE id = ?`,
        [hashed, row.id]
      );
      totalUpdated += 1;
    }
  }

  if (!applyChanges) {
    console.log(`DRY-RUN terminé. Comptes potentiellement impactés: ${totalToUpdate}`);
    console.log('Exécutez avec --apply pour appliquer les changements.');
    return;
  }

  console.log(`Terminé. Comptes re-hashés: ${totalUpdated}`);
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Erreur script rehash:', error.message);
    process.exit(1);
  });

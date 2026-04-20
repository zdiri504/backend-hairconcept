const { execute } = require('../config/db');

const getAllBarbers = async () => {
  const [rows] = await execute(
    `SELECT id, nom AS name, specialite AS specialty, actif AS active FROM barbiers WHERE actif = 1 ORDER BY nom ASC`
  );

  return rows;
};

module.exports = {
  getAllBarbers
};

const { execute } = require('../config/db');

const getAllProducts = async () => {
  const [rows] = await execute(
    `SELECT id, nom AS name, description, prix AS price, stock, categorie AS category, image_url AS image
     FROM produits
     WHERE actif = 1
     ORDER BY id DESC`
  );

  return rows;
};

module.exports = {
  getAllProducts
};

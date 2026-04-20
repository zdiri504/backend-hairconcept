const { execute } = require('../config/db');

const resolveClientId = async (authUser) => {
  const [rows] = await execute('SELECT id FROM clients WHERE email = ? LIMIT 1', [authUser.email]);

  if (rows.length === 0) {
    const error = new Error('Client account not found');
    error.statusCode = 403;
    throw error;
  }

  return Number(rows[0].id);
};

const mapCartRows = (rows) => {
  const items = rows.map((row) => ({
    productId: String(row.productId),
    quantity: Number(row.quantity),
    product: {
      id: String(row.productId),
      name: row.name,
      description: row.description,
      price: Number(row.price || 0),
      image: row.image || '',
      category: row.category || ''
    }
  }));

  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const total = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  return {
    items,
    itemCount,
    total
  };
};

const getCart = async (authUser) => {
  const clientId = await resolveClientId(authUser);

  const [rows] = await execute(
    `SELECT pi.produit_id AS productId,
            pi.quantite AS quantity,
            p.nom AS name,
            p.description,
            p.prix AS price,
            p.image_url AS image,
            p.categorie AS category
     FROM panier_items pi
     INNER JOIN produits p ON p.id = pi.produit_id
     WHERE pi.client_id = ? AND p.actif = 1
     ORDER BY pi.id DESC`,
    [clientId]
  );

  return mapCartRows(rows);
};

const addItem = async (authUser, { productId, quantity = 1 }) => {
  const clientId = await resolveClientId(authUser);
  const normalizedProductId = Number(productId);
  const normalizedQuantity = Math.max(1, Number(quantity || 1));

  const [productRows] = await execute(
    'SELECT id FROM produits WHERE id = ? AND actif = 1 LIMIT 1',
    [normalizedProductId]
  );

  if (productRows.length === 0) {
    const error = new Error('Product not found');
    error.statusCode = 404;
    throw error;
  }

  await execute(
    `INSERT INTO panier_items (client_id, produit_id, quantite)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantite = quantite + VALUES(quantite)`,
    [clientId, normalizedProductId, normalizedQuantity]
  );

  return getCart(authUser);
};

const updateItemQuantity = async (authUser, productId, quantity) => {
  const clientId = await resolveClientId(authUser);
  const normalizedProductId = Number(productId);
  const normalizedQuantity = Number(quantity);

  if (!Number.isFinite(normalizedQuantity)) {
    const error = new Error('Quantity is invalid');
    error.statusCode = 400;
    throw error;
  }

  if (normalizedQuantity <= 0) {
    await execute('DELETE FROM panier_items WHERE client_id = ? AND produit_id = ?', [
      clientId,
      normalizedProductId
    ]);
    return getCart(authUser);
  }

  await execute(
    'UPDATE panier_items SET quantite = ? WHERE client_id = ? AND produit_id = ?',
    [normalizedQuantity, clientId, normalizedProductId]
  );

  return getCart(authUser);
};

const removeItem = async (authUser, productId) => {
  const clientId = await resolveClientId(authUser);
  await execute('DELETE FROM panier_items WHERE client_id = ? AND produit_id = ?', [
    clientId,
    Number(productId)
  ]);
  return getCart(authUser);
};

const clearCart = async (authUser) => {
  const clientId = await resolveClientId(authUser);
  await execute('DELETE FROM panier_items WHERE client_id = ?', [clientId]);
  return getCart(authUser);
};

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart
};

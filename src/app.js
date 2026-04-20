const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const routes = require('./routes');
const notFoundMiddleware = require('./middlewares/notFound.middleware');
const errorHandlerMiddleware = require('./middlewares/errorHandler.middleware');

const app = express();

// Middlewares globaux de base
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Endpoint simple pour vérifier rapidement que l'API répond
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'HairConcept API is running'
  });
});

// Routes métier
app.use('/api', routes);

// Gestion des routes inexistantes et des erreurs
app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);

module.exports = app;

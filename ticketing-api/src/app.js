// 1. PRIMISSIMA COSA ASSOLUTA: dotenv prima di tutto il resto
require('dotenv').config();

// 2. Poi zod-openapi (richiede che le env siano già caricate)
const { z } = require('zod');
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi');
extendZodWithOpenApi(z);

// 3. MODULI ESTERNI
const express = require('express');
const swaggerUi = require('swagger-ui-express');

// 4. MODELLI (dopo dotenv, così Sequelize legge DB_HOST ecc. correttamente)
const { sequelize } = require('./models');

// 5. INIZIALIZZA EXPRESS
const app = express();

// CORS: necessario per Swagger UI e client browser
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuti
  max: 1000000, // test
});

app.use(limiter);

app.use(express.json());

const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');

app.use('/auth', authRoutes);
app.use('/projects', projectRoutes);

const { generateOpenApiDocument } = require('./openapi');

try {
  const openApiDocument = generateOpenApiDocument();
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, {
    swaggerOptions: { persistAuthorization: true }
  }));
  console.log('✅ Swagger configurato correttamente su /api-docs');
} catch (error) {
  console.error('❌ Errore durante la generazione del documento OpenAPI:', error);
}

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint non trovato.' });
});

const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

sequelize.authenticate()
  .then(() => {
    console.log('✅ Connessione al database stabilita.');
    app.listen(PORT, () => {
      console.log(`🚀 Server in ascolto sulla porta ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Impossibile connettersi al database:', err.message);
    process.exit(1);
  });

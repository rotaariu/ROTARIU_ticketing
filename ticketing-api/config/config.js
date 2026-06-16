require('dotenv').config();

const dbConfig = {
  username: process.env.DB_USER || 'dev_user',
  password: process.env.DB_PASSWORD || 'dev_password',
  database: process.env.DB_NAME || 'ticketing_db',
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
  logging: false,
  define: {
    timestamps: true
  }
};

module.exports = {
  development: dbConfig,
  test: dbConfig,
  production: dbConfig
};
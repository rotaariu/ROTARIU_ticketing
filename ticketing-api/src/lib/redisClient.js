const Redis = require('ioredis');

const redisClient = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379
});

redisClient.on('error', (err) => {
  console.error('Errore di connessione a Redis:', err.message);
});

module.exports = redisClient;

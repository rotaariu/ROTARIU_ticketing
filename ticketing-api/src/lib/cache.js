const redisClient = require('./redisClient');

const DEFAULT_TTL_SECONDS = 60;

async function getCached(key) {
  try {
    const cached = await redisClient.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (err) {
    console.error('Errore lettura cache Redis:', err.message);
    return null;
  }
}

async function setCached(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    console.error('Errore scrittura cache Redis:', err.message);
  }
}

async function invalidateByPrefix(prefix) {
  try {
    const stream = redisClient.scanStream({ match: `${prefix}*`, count: 100 });
    const keysToDelete = [];

    for await (const keys of stream) {
      keysToDelete.push(...keys);
    }

    if (keysToDelete.length > 0) {
      await redisClient.del(keysToDelete);
    }
  } catch (err) {
    console.error('Errore invalidazione cache Redis:', err.message);
  }
}

module.exports = {
  getCached,
  setCached,
  invalidateByPrefix,
  DEFAULT_TTL_SECONDS
};

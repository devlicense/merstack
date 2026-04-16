const Redis = require('ioredis');

let redis = null;

const connectRedis = async () => {
  try {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    redis.on('connect', () => console.log('Redis connected'));
    redis.on('error', (err) => console.error('Redis error:', err.message));
  } catch (error) {
    console.error('Redis connection failed:', error.message);
    // Continue without Redis — degrade gracefully
    redis = null;
  }
};

const getRedis = () => redis;

module.exports = { connectRedis, getRedis };

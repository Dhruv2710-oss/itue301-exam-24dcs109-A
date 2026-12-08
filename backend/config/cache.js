const NodeCache = require('node-cache');

const CACHE_KEYS = {
  ALL_HUBS: 'hubs:all',
};

// Shared in-memory cache instance with a 60-second standard TTL
const cache = new NodeCache({
  stdTTL: 60,
  checkperiod: 120,
});

module.exports = {
  cache,
  CACHE_KEYS,
};

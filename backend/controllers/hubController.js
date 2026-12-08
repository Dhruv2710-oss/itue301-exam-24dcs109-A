const Hub = require('../models/Hub');
const { cache, CACHE_KEYS } = require('../config/cache');

const getAllHubs = async (req, res, next) => {
  try {
    const cachedHubs = cache.get(CACHE_KEYS.ALL_HUBS);

    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(CACHE_KEYS.ALL_HUBS, hubs, 60);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      count: hubs.length,
      hubs,
    });
  } catch (error) {
    return next(error);
  }
};

const toggleHubOperational = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate cached hubs only after the database update succeeds
    cache.del(CACHE_KEYS.ALL_HUBS);

    return res.status(200).json({
      success: true,
      message: `Hub status updated to ${hub.isOperational ? 'operational' : 'non-operational'}.`,
      hub,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllHubs,
  toggleHubOperational,
};

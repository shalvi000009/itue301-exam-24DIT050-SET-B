const NodeCache = require("node-cache");

// Shared in-memory cache with a 60-second TTL.
// TTL guarantees stale doctor lists expire automatically, while explicit cache.del()
// invalidation ensures availability changes appear immediately after a PATCH.
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;

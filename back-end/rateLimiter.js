// In-memory fixed-window limiter per client IP. Resets on server restart, which
// is fine for a single local process; use a shared store if this ever scales out.
function createRateLimiter({ maxRequests, windowMs, message }) {
  const windows = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of windows) {
      if (entry.resetAt <= now) {
        windows.delete(ip);
      }
    }
  }, windowMs);
  cleanup.unref();

  return function rateLimit(request, response, next) {
    const now = Date.now();
    let entry = windows.get(request.ip);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      windows.set(request.ip, entry);
    }

    entry.count += 1;

    if (entry.count > maxRequests) {
      response.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      response.status(429).json({ error: message });
      return;
    }

    next();
  };
}

module.exports = { createRateLimiter };

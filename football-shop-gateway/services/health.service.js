const probe = async (baseUrl, timeoutMs) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(new URL('/health', baseUrl), { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};

const getHealth = async (config) => {
  const [catalog, ai] = await Promise.all([
    probe(config.catalogServiceUrl, config.proxyTimeoutMs),
    probe(config.aiServiceUrl, config.proxyTimeoutMs)
  ]);
  return {
    status: catalog && ai ? 'ok' : 'degraded',
    services: { catalog: catalog ? 'reachable' : 'unavailable', ai: ai ? 'reachable' : 'unavailable' }
  };
};

module.exports = { getHealth };

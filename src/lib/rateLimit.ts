type Limit = { max: number; windowMs: number };

/**
 * Says whether one more is allowed for this key, and counts it. The count lives in this server's
 * memory: it starts anew with a deployment and each running copy of the server has its own. That is
 * enough to keep somebody from pressing a button a thousand times, and needs no database.
 */
export const createRateLimit = ({ max, windowMs }: Limit) => {
  const times = new Map<string, number[]>();

  return (key: string) => {
    const since = Date.now() - windowMs;

    for (const [other, all] of times) {
      const recent = all.filter((time) => time > since);
      if (recent.length > 0) times.set(other, recent);
      else times.delete(other);
    }

    const recent = times.get(key) ?? [];
    if (recent.length >= max) return false;
    times.set(key, [...recent, Date.now()]);
    return true;
  };
};

import Redis from "ioredis";

declare global {
  // eslint-disable-next-line no-var
  var __redis: Redis | undefined;
}

function makeClient(): Redis {
  return new Redis(process.env.REDIS_URL || "redis://localhost:6379/0", {
    lazyConnect: false,
    maxRetriesPerRequest: 3,
  });
}

export const redis = global.__redis ?? makeClient();

if (process.env.NODE_ENV !== "production") {
  global.__redis = redis;
}

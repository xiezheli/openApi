import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.RELAY_PORT || '3000', 10),
  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/claude_relay',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
};

// All settings come from environment variables (server/.env on your own computer).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, '..', '.env'), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  isProduction: process.env.NODE_ENV === 'production',
  // On Render every request arrives through Cloudflare, which puts the visitor's address in this header.
  // Anywhere else the header could be faked, so it is ignored.
  clientIpHeader: process.env.RENDER ? 'cf-connecting-ip' : null,
  version: process.env.RENDER_GIT_COMMIT?.slice(0, 7),   // which commit is live
  clientDist: path.join(here, '..', '..', 'client', 'dist'),
};

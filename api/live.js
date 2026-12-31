import { createServer } from 'node:http';
import { blobProfiles, redisVisits } from '../lib/cloud.js';
import { attachRooms } from '../lib/live.js';

const url = process.env.REDIS_URL || process.env.KV_URL;
const setupError = !url || !/^rediss:\/\//.test(url) || !(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN)
  ? 'Connect a private Vercel Blob store and set a TLS Redis URL before creating an island.'
  : null;

const server = createServer((req, res) => {
  res.writeHead(setupError ? 503 : 200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ configured: !setupError, error: setupError }));
});

export default attachRooms(server, {
  profiles: blobProfiles, visits: redisVisits(url), setupError, createCode: process.env.ISLAND_CREATE_CODE
});

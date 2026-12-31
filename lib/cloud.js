import { del, get, put } from '@vercel/blob';
import { Redis } from 'ioredis';
import { visitSeconds } from './live.js';

const path = id => `islands/${id}.json`;
export const blobProfiles = {
  async read(id) {
    const data = await get(path(id), { access: 'private', useCache: false });
    if (!data) return null;
    if (data.statusCode !== 200) throw new Error('Unexpected response from private storage.');
    return new Response(data.stream).json();
  },
  async write(id, record, editing = false) {
    await put(path(id), JSON.stringify(record), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: editing
    });
  },
  remove: id => del(path(id))
};

function check(results) {
  for (const [error] of results) if (error) throw error;
}

export function redisVisits(url) {
  return async (id, deliver, lost) => {
    const key = `midnight:visit:${id}`;
    // WATCH is connection-scoped. Each socket serializes its edits on its own connection.
    const writer = new Redis(url, {
      lazyConnect: true, retryStrategy: null, connectTimeout: 6000, commandTimeout: 6000,
      enableReadyCheck: false, maxRetriesPerRequest: 0
    });
    const reader = writer.duplicate();
    const clients = [writer, reader];
    function close() {
      for (const client of clients) {
        client.off('end', lost);
        client.disconnect();
      }
    }
    for (const client of clients) {
      client.on('error', error => console.error('Redis connection:', error.code || error.name));
    }
    try {
      await Promise.all(clients.map(client => client.connect()));
      reader.on('message', (_, event) => deliver(event));
      await reader.subscribe(key);
      for (const client of clients) client.once('end', lost);
    } catch (error) {
      close();
      throw error;
    }
    return {
      async update(change) {
        for (let attempt = 0; attempt < 12; attempt++) {
          const read = await writer.pipeline().watch(key).get(key).exec();
          let transaction;
          let reply;
          try {
            check(read);
            const result = change(read[1][1]);
            if (!result.value) return result.reply;
            reply = result.reply;
            transaction = writer.multi().set(key, result.value, 'EX', visitSeconds);
            if (result.event) transaction.publish(key, result.event);
          } finally {
            if (!transaction) await writer.unwatch();
          }
          const committed = await transaction.exec();
          if (committed === null) continue;
          check(committed);
          return reply;
        }
        throw new Error('Concurrent room changes did not settle.');
      },
      close
    };
  };
}

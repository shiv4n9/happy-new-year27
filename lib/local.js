import { EventEmitter } from 'node:events';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { visitSeconds } from './live.js';

export function localProfiles(directory) {
  const file = id => join(directory, `${id}.json`);
  return {
    async read(id) {
      try {
        return JSON.parse(await readFile(file(id), 'utf8'));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return null;
      }
    },
    async write(id, record) {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const path = file(id);
      await writeFile(path + '.tmp', JSON.stringify(record), { mode: 0o600 });
      await rename(path + '.tmp', path);
    },
    remove: id => unlink(file(id))
  };
}

export function memoryVisits() {
  const sessions = new Map();
  const events = new EventEmitter();
  return (id, deliver) => {
    events.on(id, deliver);
    return {
      update(change) {
        const previous = sessions.get(id);
        const { value, event, reply } = change(previous?.value);
        if (value) {
          clearTimeout(previous?.timer);
          const timer = setTimeout(() => sessions.delete(id), visitSeconds * 1000).unref();
          sessions.set(id, { value, timer });
        }
        if (event) events.emit(id, event);
        return reply;
      },
      close() { events.off(id, deliver); }
    };
  };
}

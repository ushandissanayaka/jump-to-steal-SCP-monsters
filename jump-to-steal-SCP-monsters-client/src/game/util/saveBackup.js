// A second copy of the player's save, kept in this browser. The server's copy (its database) is the real
// one and follows the player to any device; this copy is used only when the server has lost its own:
//   - the server has no save for this player at all, or
//   - the server's save was made in this same browser and is older than this one (its last write was
//     lost, for example because the server stopped).
// A save made on another device is never replaced by this one.

const KEY = 'jsh_backup:';
const DEVICE_KEY = 'jsh_device';

let device = null;
export function deviceId() {
  if (device) return device;
  try {
    device = localStorage.getItem(DEVICE_KEY);
    if (!device) { device = Math.random().toString(36).slice(2, 12); localStorage.setItem(DEVICE_KEY, device); }
  } catch { device = Math.random().toString(36).slice(2, 12); }   // (no storage: a new one each time)
  return device;
}

export function keepBackup(user, save) {
  try { localStorage.setItem(KEY + (user || 'guest'), JSON.stringify(save)); } catch {}
}

export function newestSave(user, server) {
  let mine = null;
  try { mine = JSON.parse(localStorage.getItem(KEY + (user || 'guest'))); } catch {}
  if (!mine || mine.v !== 1) return server || null;
  if (!server) return mine;
  return server.dev === mine.dev && (mine.at || 0) > (server.at || 0) ? mine : server;
}

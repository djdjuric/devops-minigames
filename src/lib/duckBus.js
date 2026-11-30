// Small event bus so games and pages can make CloudDuck react without prop drilling.
const listeners = new Set();

export function emitDuck(type, detail = {}) {
  listeners.forEach((listener) => listener({ type, ...detail }));
}

export function onDuck(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

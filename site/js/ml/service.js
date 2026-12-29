import { shouldTrain, trainAll, trainingData } from './trainer.js';

/**
 * Keeps the trained parameters beside the user's data, under their own key, and trains in the background when it is worth it.
 * Losing them costs nothing: they are learned again. They are never part of a backup.
 */
export function createModels({ storage, key, onChange }) {
  let current = null, busy = false, lastError = null;
  try { current = JSON.parse(storage.getItem(key)); } catch { current = null; }
  function keep(models) {
    current = models; busy = false; lastError = null;
    try { storage.setItem(key, JSON.stringify(models)); } catch { /* used until the page closes */ }
    onChange();
  }
  /** Browsers without module workers train in an idle moment on the page instead. */
  function here(data, today) { (globalThis.requestIdleCallback ?? setTimeout)(() => { try { keep(trainAll(data, today)); } catch (error) { fail(error); } }); }
  function fail(error) { busy = false; lastError = String(error); onChange(); }
  return {
    get current() { return current; }, get busy() { return busy; }, get error() { return lastError; },
    /** Trains only when shouldTrain() agrees, or when forced from the developer screen. */
    refresh(state, today, force = false) {
      if (busy || (!force && !shouldTrain(current, state, today))) return false;
      busy = true;
      const data = trainingData(state);
      let worker;
      try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { here(data, today); return true; }
      worker.onmessage = ({ data: { models, error } }) => { worker.terminate(); if (models) keep(models); else fail(error); };
      worker.onerror = (e) => { e.preventDefault(); worker.terminate(); here(data, today); };
      worker.postMessage({ data, today });
      return true;
    },
    /** For when other data takes the place of this one. */
    forget() { current = null; try { storage.removeItem(key); } catch { /* nothing stored */ } },
  };
}

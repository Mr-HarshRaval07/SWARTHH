import { trainAll } from './trainer.js';

// Training runs here, away from the page, so it can never make a tap wait.
self.onmessage = ({ data: { data, today } }) => { try { self.postMessage({ models: trainAll(data, today) }); } catch (error) { self.postMessage({ error: String(error) }); } };

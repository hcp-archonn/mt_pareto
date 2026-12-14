import { computeScopeFrontier } from '../utils/paretoSolver.js';

self.addEventListener('message', (event) => {
  const { requestId, scopeId, endLevel, availableEquipment } = event.data || {};
  if (typeof requestId !== 'number') return;

  try {
    const result = computeScopeFrontier(
      scopeId,
      endLevel,
      availableEquipment,
      (progress, status) => {
        self.postMessage({
          type: 'progress',
          requestId,
          progress,
          status,
        });
      },
    );

    self.postMessage({
      type: 'result',
      requestId,
      result,
    });
  } catch (err) {
    self.postMessage({
      type: 'error',
      requestId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

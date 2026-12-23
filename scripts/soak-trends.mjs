// Each pair measures the same screen before entry and after returning to its baseline.
// Separate by account/workspace so different permissions and data sizes are not pooled.
export const signals = {
  workingSetBytes: [8 * 1024 ** 2, 1024 ** 2],
  privateBytes: [8 * 1024 ** 2, 1024 ** 2],
  heapBytes: [1024 ** 2, 128 * 1024],
  handles: [5, 2],
  activeResources: [5, 2],
  mainListeners: [5, 1],
  documents: [4, 1],
  nodes: [50, 10],
  listeners: [10, 2],
};
export const minimumTrendSpanMs = 15 * 60_000;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function seriesBy(items, key) {
  const grouped = new Map();
  for (const item of items) {
    const id = key(item);
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(item);
  }
  return grouped;
}

export function analyze(samples, visits) {
  const steadyGrowth = [];
  const processes = samples.flatMap(sample => sample.metrics.map(process => ({ ...process, elapsedMs: sample.elapsedMs })));
  for (const [process, series] of seriesBy(processes, entry => entry.identity)) {
    for (const [metric, [threshold]] of Object.entries(signals)) {
      // Discard startup and compare four chronological medians to smooth GC and allocator noise.
      const points = series.slice(1).filter(point => Number.isFinite(point[metric]));
      const spanMs = points.at(-1)?.elapsedMs - points[0]?.elapsedMs;
      if (points.length < 4 || spanMs < minimumTrendSpanMs) continue;
      const medians = Array.from({ length: 4 }, (_, bucket) => median(points.slice(
        Math.floor(bucket * points.length / 4), Math.floor((bucket + 1) * points.length / 4),
      ).map(point => point[metric])));
      const steps = medians.slice(1).map((value, i) => value - medians[i]);
      const growth = medians[3] - medians[0];
      if (growth >= threshold && steps.filter(step => step > 0).length >= 2 && steps.at(-1) > 0 &&
          steps.every(step => step >= -threshold / 4)) {
        steadyGrowth.push({ process, account: points[0].account, component: points[0].component,
          metric, growth, medians, observations: points.length, spanMs });
      }
    }
  }

  const suspects = [];
  for (const [screen, cycles] of seriesBy(visits, visit => `${visit.account}/${visit.workspace}/${visit.route}`)) {
    for (const component of ['main', 'renderer']) {
      for (const [metric, [, threshold]] of Object.entries(signals)) {
        const pairs = cycles.flatMap(cycle => {
          const before = cycle.before.find(row => row.component === component);
          const after = cycle.after.find(row => row.identity === before?.identity);
          return Number.isFinite(before?.[metric]) && Number.isFinite(after?.[metric])
            ? [{ identity: before.identity, elapsedMs: cycle.elapsedMs, baseline: before[metric], delta: after[metric] - before[metric] }] : [];
        });
        for (const [process, series] of seriesBy(pairs, pair => pair.identity)) {
          const points = series.slice(1);
          const spanMs = points.at(-1)?.elapsedMs - points[0]?.elapsedMs;
          if (points.length < 3 || spanMs < minimumTrendSpanMs) continue;
          const deltas = points.map(point => point.delta);
          const medianRetained = median(deltas);
          const middle = Math.floor(points.length / 2);
          const baselineGrowth = median(points.slice(-middle).map(point => point.baseline)) -
            median(points.slice(0, middle).map(point => point.baseline));
          if (baselineGrowth >= threshold && medianRetained >= threshold &&
              deltas.filter(delta => delta > 0).length / deltas.length >= 0.75) {
            suspects.push({ screen, process, component, metric, medianRetained, baselineGrowth, spanMs, deltas });
          }
        }
      }
    }
  }
  suspects.sort((a, b) => b.medianRetained / signals[b.metric][1] - a.medianRetained / signals[a.metric][1]);
  return { steadyGrowth, suspects };
}

export interface RoadNode {
  id: string;
  label: string;
  sublabel?: string;

  x: number;
  y: number;
  role?: 'origin' | 'destination' | 'hub';
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  label: string;

  a: number;
  b: number;

  toll?: number;
  formulaLabel: string;
  kind: 'bridge' | 'highway' | 'shortcut' | 'local';
  open: boolean;

  curve?: number;

  labelOffset?: number;
}

export interface TransitNetwork {
  origin: string;
  destination: string;
  totalCars: number;
  nodes: RoadNode[];
  edges: RoadEdge[];
}

export interface RoutePath {
  id: string;
  edgeIds: string[];
  nodeIds: string[];
}

export interface EdgeState {
  edgeId: string;
  flow: number;
  travelTime: number;
  perceivedCost: number;

  congestion: number;
}

export interface EquilibriumResult {
  connected: boolean;
  edgeFlows: Record<string, number>;
  edgeStates: Record<string, EdgeState>;
  pathFlows: Array<{ path: RoutePath; flow: number; travelTime: number; perceivedCost: number }>;
  avgTravelTime: number;
  maxTravelTime: number;
  avgPerceivedCost: number;
}

export function enumerateOpenPaths(network: TransitNetwork): RoutePath[] {
  const adj = new Map<string, RoadEdge[]>();
  for (const edge of network.edges) {
    if (!edge.open) continue;
    const list = adj.get(edge.from) ?? [];
    list.push(edge);
    adj.set(edge.from, list);
  }

  const paths: RoutePath[] = [];
  const visited = new Set<string>([network.origin]);

  function dfs(curr: string, edgeIds: string[], nodeIds: string[]) {
    if (curr === network.destination) {
      paths.push({
        id: edgeIds.join('>'),
        edgeIds: [...edgeIds],
        nodeIds: [...nodeIds],
      });
      return;
    }
    const outgoing = adj.get(curr) ?? [];
    for (const edge of outgoing) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      edgeIds.push(edge.id);
      nodeIds.push(edge.to);
      dfs(edge.to, edgeIds, nodeIds);
      nodeIds.pop();
      edgeIds.pop();
      visited.delete(edge.to);
    }
  }

  dfs(network.origin, [], [network.origin]);
  return paths;
}

export function edgeTravelTime(edge: RoadEdge, flow: number): number {
  return edge.a * flow + edge.b;
}

export function edgePerceivedCost(edge: RoadEdge, flow: number): number {
  return edge.a * flow + edge.b + (edge.toll ?? 0);
}

export function evaluatePathFlows(
  network: TransitNetwork,
  paths: RoutePath[],
  pathFlowMap: Record<string, number>
): EquilibriumResult {
  const edgeFlows: Record<string, number> = {};
  for (const e of network.edges) {
    edgeFlows[e.id] = 0;
  }

  if (paths.length === 0) {
    const edgeStates: Record<string, EdgeState> = {};
    for (const e of network.edges) {
      edgeStates[e.id] = {
        edgeId: e.id,
        flow: 0,
        travelTime: e.b,
        perceivedCost: e.b + (e.toll ?? 0),
        congestion: 0,
      };
    }
    return {
      connected: false,
      edgeFlows,
      edgeStates,
      pathFlows: [],
      avgTravelTime: Infinity,
      maxTravelTime: Infinity,
      avgPerceivedCost: Infinity,
    };
  }

  const edgeById = new Map(network.edges.map((e) => [e.id, e]));

  for (const p of paths) {
    const f = Math.max(0, pathFlowMap[p.id] ?? 0);
    for (const eid of p.edgeIds) {
      edgeFlows[eid] = (edgeFlows[eid] ?? 0) + f;
    }
  }

  const edgeStates: Record<string, EdgeState> = {};
  for (const e of network.edges) {
    const f = edgeFlows[e.id] ?? 0;
    const tt = edgeTravelTime(e, f);
    const pc = edgePerceivedCost(e, f);
    let congestion = 0;
    if (!e.open) {
      congestion = 0;
    } else if (e.a > 0) {
      const refTime = Math.max(15, e.a * Math.max(network.totalCars, 4000));
      congestion = Math.min(1, Math.max(0, (e.a * f) / (refTime * 0.92)));
    } else {
      congestion = f > 1 ? 0.14 : 0.04;
    }
    edgeStates[e.id] = {
      edgeId: e.id,
      flow: f,
      travelTime: tt,
      perceivedCost: pc,
      congestion,
    };
  }

  let totalTime = 0;
  let totalPerceived = 0;
  let totalFlow = 0;
  let maxTime = 0;

  const pathFlows = paths.map((p) => {
    const flow = Math.max(0, pathFlowMap[p.id] ?? 0);
    let tt = 0;
    let pc = 0;
    for (const eid of p.edgeIds) {
      const e = edgeById.get(eid)!;
      tt += edgeTravelTime(e, edgeFlows[eid]);
      pc += edgePerceivedCost(e, edgeFlows[eid]);
    }
    if (flow > 1e-3) {
      totalTime += flow * tt;
      totalPerceived += flow * pc;
      totalFlow += flow;
      if (tt > maxTime) maxTime = tt;
    }
    return { path: p, flow, travelTime: tt, perceivedCost: pc };
  });

  const denom = Math.max(totalFlow, 1e-6);
  return {
    connected: true,
    edgeFlows,
    edgeStates,
    pathFlows,
    avgTravelTime: totalTime / denom,
    maxTravelTime: maxTime,
    avgPerceivedCost: totalPerceived / denom,
  };
}

export function solveEquilibrium(
  network: TransitNetwork,
  mode: 'nash' | 'optimum' = 'nash',
  iterations = 240
): EquilibriumResult {
  const paths = enumerateOpenPaths(network);
  if (paths.length === 0) {
    return evaluatePathFlows(network, paths, {});
  }

  const N = network.totalCars;
  const edgeById = new Map(network.edges.map((e) => [e.id, e]));

  const pathFlowMap: Record<string, number> = {};
  for (const p of paths) {
    pathFlowMap[p.id] = N / paths.length;
  }

  const edgeFlows: Record<string, number> = {};
  for (const e of network.edges) edgeFlows[e.id] = 0;
  for (const p of paths) {
    const f = pathFlowMap[p.id];
    for (const eid of p.edgeIds) {
      edgeFlows[eid] += f;
    }
  }

  const pathMarginalCost = (p: RoutePath): number => {
    let cost = 0;
    for (const eid of p.edgeIds) {
      const e = edgeById.get(eid)!;
      const x = edgeFlows[eid];
      cost += mode === 'nash' ? e.a * x + e.b + (e.toll ?? 0) : 2 * e.a * x + e.b;
    }
    return cost;
  };

  for (let iter = 0; iter < iterations; iter++) {
    let bestPath = paths[0];
    let bestCost = Infinity;
    let worstActivePath: RoutePath | null = null;
    let worstActiveCost = -Infinity;

    for (const p of paths) {
      const cost = pathMarginalCost(p);
      if (cost < bestCost) {
        bestCost = cost;
        bestPath = p;
      }
      if (pathFlowMap[p.id] > 1e-9 && cost > worstActiveCost) {
        worstActiveCost = cost;
        worstActivePath = p;
      }
    }

    if (!worstActivePath || worstActivePath.id === bestPath.id) break;
    const gap = worstActiveCost - bestCost;
    if (gap < 1e-7) break;

    const diff: Record<string, number> = {};
    for (const eid of bestPath.edgeIds) diff[eid] = (diff[eid] ?? 0) + 1;
    for (const eid of worstActivePath.edgeIds) diff[eid] = (diff[eid] ?? 0) - 1;

    let curvature = 0;
    for (const eid in diff) {
      const d = diff[eid];
      if (d === 0) continue;
      const e = edgeById.get(eid)!;
      curvature += (mode === 'nash' ? e.a : 2 * e.a) * d * d;
    }

    const available = pathFlowMap[worstActivePath.id];
    const delta = curvature > 1e-12 ? Math.min(available, gap / curvature) : available;
    if (delta < 1e-10) break;

    pathFlowMap[worstActivePath.id] -= delta;
    if (pathFlowMap[worstActivePath.id] < 1e-10) pathFlowMap[worstActivePath.id] = 0;
    pathFlowMap[bestPath.id] += delta;

    for (const eid in diff) {
      const d = diff[eid];
      if (d !== 0) {
        edgeFlows[eid] = Math.max(0, edgeFlows[eid] + delta * d);
      }
    }
  }

  return evaluatePathFlows(network, paths, pathFlowMap);
}

export function stepSelfishDynamics(
  network: TransitNetwork,
  pathFlowMap: Record<string, number>,
  dtSeconds: number,
  rate = 0.85
): Record<string, number> {
  const paths = enumerateOpenPaths(network);
  const next: Record<string, number> = {};
  if (paths.length === 0) return next;

  const N = network.totalCars;
  let sum = 0;
  for (const p of paths) {
    const f = Math.max(0, pathFlowMap[p.id] ?? 0);
    next[p.id] = f;
    sum += f;
  }

  if (sum <= 1e-6) {
    for (const p of paths) next[p.id] = N / paths.length;
  } else if (Math.abs(sum - N) > 1e-3) {
    const scale = N / sum;
    for (const p of paths) next[p.id] *= scale;
  }

  const evaluated = evaluatePathFlows(network, paths, next);
  if (evaluated.pathFlows.length <= 1) return next;

  let minCost = Infinity;
  let fastestId = evaluated.pathFlows[0].path.id;
  for (const pf of evaluated.pathFlows) {
    if (pf.perceivedCost < minCost) {
      minCost = pf.perceivedCost;
      fastestId = pf.path.id;
    }
  }

  let incomingToFastest = 0;
  const maxStep = Math.min(0.45, dtSeconds * rate);

  for (const pf of evaluated.pathFlows) {
    if (pf.path.id === fastestId) continue;
    const gap = pf.perceivedCost - minCost;
    if (gap > 0.02 && pf.flow > 0.05) {
      const frac = Math.min(0.48, (gap / 14) * maxStep);
      const minAbsShift = gap > 0.4 ? N * 0.045 * rate * dtSeconds : N * 0.008 * gap * dtSeconds;
      const shift = Math.min(pf.flow, Math.max(pf.flow * frac, minAbsShift));
      next[pf.path.id] -= shift;
      incomingToFastest += shift;
    }
  }
  next[fastestId] += incomingToFastest;

  return next;
}

export function createClassicDiamond(options?: {
  totalCars?: number;
  shortcutOpen?: boolean;
  shortcutTime?: number;
  shortcutToll?: number;
}): TransitNetwork {
  const totalCars = options?.totalCars ?? 4000;
  const shortcutOpen = options?.shortcutOpen ?? false;
  const shortcutTime = options?.shortcutTime ?? 0;
  const shortcutToll = options?.shortcutToll ?? 0;

  return {
    origin: 'S',
    destination: 'T',
    totalCars,
    nodes: [
      { id: 'S', label: 'HOME', sublabel: 'Start', x: 0.12, y: 0.5, role: 'origin' },
      { id: 'A', label: 'A', sublabel: 'North Jct', x: 0.5, y: 0.17, role: 'hub' },
      { id: 'B', label: 'B', sublabel: 'South Jct', x: 0.5, y: 0.83, role: 'hub' },
      { id: 'T', label: 'WORK', sublabel: 'Downtown', x: 0.88, y: 0.5, role: 'destination' },
    ],
    edges: [
      {
        id: 'SA',
        from: 'S',
        to: 'A',
        label: 'North Bridge (Narrow)',
        a: 1 / 100,
        b: 0,
        formulaLabel: 'T / 100',
        kind: 'bridge',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'AT',
        from: 'A',
        to: 'T',
        label: 'North Highway (Wide)',
        a: 0,
        b: 45,
        formulaLabel: '45 min',
        kind: 'highway',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'SB',
        from: 'S',
        to: 'B',
        label: 'South Highway (Wide)',
        a: 0,
        b: 45,
        formulaLabel: '45 min',
        kind: 'highway',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'BT',
        from: 'B',
        to: 'T',
        label: 'South Bridge (Narrow)',
        a: 1 / 100,
        b: 0,
        formulaLabel: 'T / 100',
        kind: 'bridge',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'AB',
        from: 'A',
        to: 'B',
        label: 'Express Shortcut (A → B)',
        a: 0,
        b: shortcutTime,
        toll: shortcutToll,
        formulaLabel: shortcutToll > 0 ? `${shortcutTime}m + ${shortcutToll}m toll` : `${shortcutTime} min`,
        kind: 'shortcut',
        open: shortcutOpen,
        labelOffset: 0,
      },
    ],
  };
}

export interface PhasePoint {
  N: number;
  nashNoShortcut: number;
  nashWithShortcut: number;
  socialOptimum: number;
  shortcutFlow: number;
  priceOfAnarchy: number;
  regime: 'helps' | 'paradox' | 'unused';
}

export function evaluateClassicPhase(N: number): PhasePoint {
  const nashNoShortcut = 45 + N / 200;

  let nashWithShortcut: number;
  let shortcutFlow: number;
  if (N <= 4500) {
    nashWithShortcut = N / 50;
    shortcutFlow = N;
  } else if (N < 9000) {
    nashWithShortcut = 90;
    shortcutFlow = 9000 - N;
  } else {
    nashWithShortcut = 45 + N / 200;
    shortcutFlow = 0;
  }

  let socialOptimum: number;
  if (N <= 2250) {
    socialOptimum = N / 50;
  } else if (N < 4500) {
    socialOptimum = 90 - 101250 / N;
  } else {
    socialOptimum = 45 + N / 200;
  }

  const priceOfAnarchy = nashWithShortcut / Math.max(1e-6, socialOptimum);
  const regime: PhasePoint['regime'] =
    N < 3000 ? 'helps' : N < 9000 ? 'paradox' : 'unused';

  return {
    N,
    nashNoShortcut,
    nashWithShortcut,
    socialOptimum,
    shortcutFlow,
    priceOfAnarchy,
    regime,
  };
}

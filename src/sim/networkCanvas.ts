import {
  EquilibriumResult,
  RoadEdge,
  RoadNode,
  RoutePath,
  TransitNetwork,
} from './networkSolver';

export interface CanvasOptions {
  height?: number;
  interactive?: boolean;
  isEdgeInteractive?: (edge: RoadEdge) => boolean;
  showFrame?: boolean;
  showFormulas?: boolean;
  showFlowCounts?: boolean;
  compact?: boolean;
  onEdgeClick?: (edge: RoadEdge) => void;
  onEdgeHover?: (edge: RoadEdge | null) => void;
}

interface CarParticle {
  pathId: string;
  edgeIndex: number;
  t: number;
  laneOffset: number;
  phase: number;
}

interface RebelCar {
  edgeIds: string[];
  edgeIndex: number;
  t: number;
  active: boolean;
}

interface Point {
  x: number;
  y: number;
}

const COLORS = {
  ink: '#1D2327',
  inkMuted: '#525C65',
  paper: '#FAF7F0',
  blueprint: '#EDE6D6',
  border: '#D4CBB8',
  sage: '#2E7D62',
  amber: '#D48C1C',
  terracotta: '#D94E34',
  terracottaText: '#B83921',
  slateBlue: '#2C5270',
  closed: '#B8AD98',
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
  const bl = Math.round(lerp(a & 255, b & 255, c));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function congestionColor(ratio: number, kind: RoadEdge['kind']): string {
  if (kind === 'shortcut') {
    if (ratio > 0.05) return COLORS.terracotta;
    return '#C86D52';
  }
  if (ratio <= 0.48) {
    return lerpColor(COLORS.sage, COLORS.amber, ratio / 0.48);
  }
  return lerpColor(COLORS.amber, COLORS.terracotta, (ratio - 0.48) / 0.52);
}

export class TransitNetworkCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private network: TransitNetwork;
  private result: EquilibriumResult;
  private options: CanvasOptions;

  private width = 0;
  private height = 0;
  private dpr = 1;
  private cars: CarParticle[] = [];
  private rebelCar: RebelCar | null = null;
  private hoveredEdgeId: string | null = null;
  private selectedEdgeId: string | null = null;
  private edgeBadgeRects = new Map<string, { x: number; y: number; w: number; h: number }>();

  private rafId: number | null = null;
  private lastTime = 0;
  private isVisible = true;
  private isPaused = false;
  private prefersReducedMotion = false;
  private dirty = true;
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private onTickCallback: ((dt: number) => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    network: TransitNetwork,
    initialResult: EquilibriumResult,
    options: CanvasOptions = {}
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.network = network;
    this.result = initialResult;
    this.options = options;
    this.height = options.height ?? 340;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    this.seedCars();
    this.bindEvents();
    this.startLoop();
  }

  public setOnTick(cb: (dt: number) => void): void {
    this.onTickCallback = cb;
  }

  public setState(network: TransitNetwork, result: EquilibriumResult): void {
    this.network = network;
    this.result = result;
    this.reconcileCars();
    this.dirty = true;
  }

  public setSelectedEdge(edgeId: string | null): void {
    if (this.selectedEdgeId !== edgeId) {
      this.selectedEdgeId = edgeId;
      this.dirty = true;
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.dirty = true;
  }

  public stepFrame(dt = 0.08): void {
    this.advanceParticles(dt);
    this.dirty = false;
    this.draw();
  }

  public launchRebelCar(edgeIds: string[]): void {
    this.rebelCar = {
      edgeIds,
      edgeIndex: 0,
      t: 0.3,
      active: true,
    };
    this.dirty = true;
  }

  public clearRebelCar(): void {
    this.rebelCar = null;
    this.dirty = true;
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
  }

  private resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect?.width ?? 640));
    const measuredH = rect?.height ? Math.floor(rect.height) : 0;
    const h = measuredH >= 180 ? measuredH : (this.options.height ?? 340);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
  }

  private isNarrow(): boolean {
    return this.width < 480;
  }

  private isDenseMobile(): boolean {
    return this.isNarrow() && this.network.nodes.length > 4;
  }

  private isEdgeActive(edge: RoadEdge): boolean {
    if (this.options.interactive === false) return false;
    if (this.options.isEdgeInteractive) return this.options.isEdgeInteractive(edge);
    return Boolean(this.options.onEdgeClick || this.options.onEdgeHover);
  }

  private nodePos(node: RoadNode): Point {
    const narrow = this.isNarrow();
    const dense = this.isDenseMobile();
    const padX = dense ? 26 : narrow ? 36 : this.options.compact ? 48 : 66;
    const padY = dense ? 36 : narrow ? 34 : this.options.compact ? 42 : 48;
    return {
      x: padX + node.x * (this.width - padX * 2),
      y: padY + node.y * (this.height - padY * 2),
    };
  }

  private edgeGeometry(edge: RoadEdge): { p0: Point; pc: Point; p1: Point } {
    const n0 = this.network.nodes.find((n) => n.id === edge.from)!;
    const n1 = this.network.nodes.find((n) => n.id === edge.to)!;
    const p0 = this.nodePos(n0);
    const p1 = this.nodePos(n1);
    const mx = (p0.x + p1.x) * 0.5;
    const my = (p0.y + p1.y) * 0.5;
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const curvePx = (edge.curve ?? 0) * Math.min(this.width, this.height);
    const pc = { x: mx + nx * curvePx, y: my + ny * curvePx };
    return { p0, pc, p1 };
  }

  private pointOnEdge(edge: RoadEdge, t: number): { x: number; y: number; angle: number } {
    const { p0, pc, p1 } = this.edgeGeometry(edge);
    const u = 1 - t;
    const x = u * u * p0.x + 2 * u * t * pc.x + t * t * p1.x;
    const y = u * u * p0.y + 2 * u * t * pc.y + t * t * p1.y;
    const tx = 2 * u * (pc.x - p0.x) + 2 * t * (p1.x - pc.x);
    const ty = 2 * u * (pc.y - p0.y) + 2 * t * (p1.y - pc.y);
    return { x, y, angle: Math.atan2(ty, tx) };
  }

  private targetCarCount(): number {
    const base = this.options.compact ? 26 : 42;
    const scaled = Math.round(base * Math.min(1.5, Math.max(0.45, this.network.totalCars / 4000)));
    return scaled;
  }

  private seedCars(): void {
    this.cars = [];
    this.reconcileCars();
  }

  private reconcileCars(): void {
    if (!this.result.connected || this.result.pathFlows.length === 0) {
      this.cars = [];
      return;
    }
    const activePaths = this.result.pathFlows.filter((pf) => pf.flow > 1);
    if (activePaths.length === 0) {
      this.cars = [];
      return;
    }

    const totalCount = this.targetCarCount();
    const totalFlow = activePaths.reduce((s, p) => s + p.flow, 0);

    const desired = new Map<string, number>();
    let assigned = 0;
    activePaths.forEach((pf, idx) => {
      const share =
        idx === activePaths.length - 1
          ? Math.max(0, totalCount - assigned)
          : Math.round((pf.flow / totalFlow) * totalCount);
      desired.set(pf.path.id, share);
      assigned += share;
    });

    const kept: CarParticle[] = [];
    const counts = new Map<string, number>();
    for (const car of this.cars) {
      const target = desired.get(car.pathId) ?? 0;
      const cur = counts.get(car.pathId) ?? 0;
      if (cur < target) {
        kept.push(car);
        counts.set(car.pathId, cur + 1);
      }
    }

    for (const pf of activePaths) {
      const target = desired.get(pf.path.id) ?? 0;
      let cur = counts.get(pf.path.id) ?? 0;
      while (cur < target) {
        const edgeCount = pf.path.edgeIds.length;
        const pos = ((cur + 0.35) / Math.max(1, target)) * edgeCount;
        const edgeIndex = Math.min(edgeCount - 1, Math.floor(pos));
        kept.push({
          pathId: pf.path.id,
          edgeIndex,
          t: pos - edgeIndex,
          laneOffset: ((cur % 3) - 1) * 3.1,
          phase: Math.random() * Math.PI * 2,
        });
        cur++;
      }
    }

    this.cars = kept;
  }

  private bindEvents(): void {
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      this.draw();
    });
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    this.observer.observe(this.canvas);

    if (this.options.interactive !== false) {
      this.canvas.addEventListener('pointermove', (ev) => {
        if (ev.pointerType === 'touch') return;
        const hit = this.hitTestEdge(ev);
        const edge = hit && this.isEdgeActive(hit) ? hit : null;
        const nextId = edge?.id ?? null;
        if (nextId !== this.hoveredEdgeId) {
          this.hoveredEdgeId = nextId;
          this.dirty = true;
          this.canvas.style.cursor = edge ? 'pointer' : 'default';
          this.options.onEdgeHover?.(edge);
        }
      });

      this.canvas.addEventListener('pointerleave', () => {
        this.canvas.style.cursor = 'default';
        if (this.hoveredEdgeId !== null) {
          this.hoveredEdgeId = null;
          this.dirty = true;
          this.options.onEdgeHover?.(null);
        }
      });

      this.canvas.addEventListener('click', (ev) => {
        const hit = this.hitTestEdge(ev);
        if (hit && this.isEdgeActive(hit)) {
          this.options.onEdgeClick?.(hit);
        }
      });
    }
  }

  private hitTestEdge(ev: MouseEvent): RoadEdge | null {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.width / Math.max(1, rect.width);
    const scaleY = this.height / Math.max(1, rect.height);
    const mx = (ev.clientX - rect.left) * scaleX;
    const my = (ev.clientY - rect.top) * scaleY;

    for (let i = this.network.edges.length - 1; i >= 0; i--) {
      const edge = this.network.edges[i];
      const box = this.edgeBadgeRects.get(edge.id);
      if (box && mx >= box.x && mx <= box.x + box.w && my >= box.y && my <= box.y + box.h) {
        return edge;
      }
    }

    let best: RoadEdge | null = null;
    let bestDist = 24;

    for (const edge of this.network.edges) {
      for (let i = 1; i <= 11; i++) {
        const pt = this.pointOnEdge(edge, i / 12);
        const d = Math.hypot(pt.x - mx, pt.y - my);
        if (d < bestDist) {
          bestDist = d;
          best = edge;
        }
      }
    }
    return best;
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (!this.lastTime) this.lastTime = now;
      const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (this.isVisible) {
        let shouldDraw = this.dirty;
        if (!this.isPaused) {
          this.onTickCallback?.(dt);
          if (!this.prefersReducedMotion) {
            this.advanceParticles(dt);
            shouldDraw = true;
          }
        }
        if (shouldDraw || this.dirty) {
          this.dirty = false;
          this.draw();
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private advanceParticles(dt: number): void {
    const pathMap = new Map<string, RoutePath>();
    for (const pf of this.result.pathFlows) pathMap.set(pf.path.id, pf.path);

    for (const car of this.cars) {
      const path = pathMap.get(car.pathId);
      if (!path || path.edgeIds.length === 0) continue;
      if (car.edgeIndex >= path.edgeIds.length) car.edgeIndex = 0;

      const edgeId = path.edgeIds[car.edgeIndex];
      const state = this.result.edgeStates[edgeId];

      const tt = Math.max(4, state?.travelTime ?? 20);
      const speed = Math.min(1.65, Math.max(0.16, 13.5 / tt));

      car.t += speed * dt;
      if (car.t >= 1) {
        car.t -= 1;
        car.edgeIndex = (car.edgeIndex + 1) % path.edgeIds.length;
      }
    }

    if (this.rebelCar && this.rebelCar.active) {
      const eid = this.rebelCar.edgeIds[this.rebelCar.edgeIndex];
      const state = this.result.edgeStates[eid];
      const tt = Math.max(8, state?.travelTime ?? 25);
      const speed = Math.min(1.1, Math.max(0.18, 12 / tt));
      this.rebelCar.t += speed * dt;
      if (this.rebelCar.t >= 1) {
        this.rebelCar.t -= 1;
        this.rebelCar.edgeIndex++;
        if (this.rebelCar.edgeIndex >= this.rebelCar.edgeIds.length) {
          this.rebelCar.edgeIndex = 0;
        }
      }
    }
  }

  public draw(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.options.showFrame !== false) this.drawCoordinateFrame(ctx);

    const ordered = [...this.network.edges].sort((a, b) => {
      if (a.open !== b.open) return a.open ? 1 : -1;
      if (a.kind === 'shortcut' && b.kind !== 'shortcut') return 1;
      if (b.kind === 'shortcut' && a.kind !== 'shortcut') return -1;
      return 0;
    });

    for (const edge of ordered) {
      this.drawEdge(ctx, edge);
    }

    this.drawCars(ctx);

    if (this.rebelCar && this.rebelCar.active) {
      this.drawRebelCar(ctx, this.rebelCar);
    }

    this.edgeBadgeRects.clear();
    for (const edge of ordered) {
      this.drawEdgeBadge(ctx, edge);
    }

    for (const node of this.network.nodes) {
      this.drawNode(ctx, node);
    }

    ctx.restore();
  }

  private drawCoordinateFrame(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(29, 35, 39, 0.14)';
    ctx.lineWidth = 1;
    const tick = 6;
    const step = 64;
    for (let x = step; x < this.width - 20; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tick);
      ctx.moveTo(x, this.height);
      ctx.lineTo(x, this.height - tick);
      ctx.stroke();
    }
    for (let y = step; y < this.height - 20; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(tick, y);
      ctx.moveTo(this.width, y);
      ctx.lineTo(this.width - tick, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEdge(ctx: CanvasRenderingContext2D, edge: RoadEdge): void {
    const { p0, pc, p1 } = this.edgeGeometry(edge);
    const state = this.result.edgeStates[edge.id];
    const isHovered = this.hoveredEdgeId === edge.id;
    const isSelected = this.selectedEdgeId === edge.id;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(pc.x, pc.y, p1.x, p1.y);
    };

    if (!edge.open) {
      trace();
      ctx.strokeStyle = isHovered ? COLORS.inkMuted : COLORS.closed;
      ctx.lineWidth = isHovered ? 4 : 3;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    const color = congestionColor(state?.congestion ?? 0, edge.kind);
    const flowRatio = Math.min(1, (state?.flow ?? 0) / Math.max(1000, this.network.totalCars));
    const coreWidth =
      edge.kind === 'shortcut'
        ? 9 + flowRatio * 5
        : edge.kind === 'bridge'
        ? 8 + flowRatio * 6
        : 10 + flowRatio * 3;

    if (isHovered || isSelected) {
      trace();
      ctx.strokeStyle = 'rgba(44, 82, 112, 0.24)';
      ctx.lineWidth = coreWidth + 14;
      ctx.stroke();
    }

    trace();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = coreWidth + 4;
    ctx.stroke();

    trace();
    ctx.strokeStyle = color;
    ctx.lineWidth = coreWidth;
    ctx.stroke();

    if (edge.kind === 'highway' || edge.kind === 'shortcut') {
      trace();
      ctx.strokeStyle = 'rgba(250, 247, 240, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const arrows = edge.kind === 'shortcut' ? [0.28, 0.72] : [0.74];
    for (const at of arrows) {
      const pt = this.pointOnEdge(edge, at);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillStyle = COLORS.paper;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-4, -4.5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCars(ctx: CanvasRenderingContext2D): void {
    const pathMap = new Map<string, RoutePath>();
    for (const pf of this.result.pathFlows) pathMap.set(pf.path.id, pf.path);

    const edgeById = new Map(this.network.edges.map((e) => [e.id, e]));

    ctx.save();
    for (const car of this.cars) {
      const path = pathMap.get(car.pathId);
      if (!path) continue;
      const eid = path.edgeIds[car.edgeIndex];
      const edge = edgeById.get(eid);
      if (!edge || !edge.open) continue;

      const pt = this.pointOnEdge(edge, car.t);
      const nx = -Math.sin(pt.angle);
      const ny = Math.cos(pt.angle);

      ctx.save();
      ctx.translate(pt.x + nx * car.laneOffset, pt.y + ny * car.laneOffset);
      ctx.rotate(pt.angle);

      ctx.fillStyle = COLORS.ink;
      ctx.beginPath();
      ctx.roundRect(-5.5, -3.2, 11, 6.4, 2.6);
      ctx.fill();

      ctx.fillStyle = COLORS.paper;
      ctx.beginPath();
      ctx.roundRect(-4.2, -2.1, 8.4, 4.2, 1.8);
      ctx.fill();

      ctx.fillStyle = COLORS.slateBlue;
      ctx.fillRect(1.2, -1.6, 2.0, 3.2);

      ctx.restore();
    }
    ctx.restore();
  }

  private drawRebelCar(ctx: CanvasRenderingContext2D, rebel: RebelCar): void {
    const eid = rebel.edgeIds[rebel.edgeIndex];
    const edge = this.network.edges.find((e) => e.id === eid);
    if (!edge || !edge.open) return;

    const pt = this.pointOnEdge(edge, rebel.t);
    ctx.save();
    ctx.translate(pt.x, pt.y);

    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(44, 82, 112, 0.3)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 247, 240, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.rotate(pt.angle);
    ctx.fillStyle = COLORS.slateBlue;
    ctx.strokeStyle = COLORS.paper;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-8, -5, 16, 10, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawEdgeBadge(ctx: CanvasRenderingContext2D, edge: RoadEdge): void {
    const state = this.result.edgeStates[edge.id];
    const mid = this.pointOnEdge(edge, 0.5);
    const { p0, p1 } = this.edgeGeometry(edge);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len;
    let ny = dx / len;

    const offset = edge.labelOffset ?? 0;
    let bx = mid.x + nx * offset;
    let by = mid.y + ny * offset;

    if (edge.kind === 'shortcut' && Math.abs(dx) < 12) {
      bx = mid.x;
      by = mid.y;
    }

    ctx.save();

    if (!edge.open) {
      const tag = edge.kind === 'shortcut' && !this.isDenseMobile() ? `Closed · ${edge.b} min` : 'Closed';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      const w = ctx.measureText(tag).width + 14;
      const h = 22;
      bx = Math.max(w / 2 + 6, Math.min(this.width - w / 2 - 6, bx));
      by = Math.max(h / 2 + 6, Math.min(this.height - h / 2 - 6, by));
      this.edgeBadgeRects.set(edge.id, { x: bx - w / 2, y: by - h / 2, w, h });

      ctx.fillStyle = 'rgba(237, 230, 214, 0.94)';
      ctx.strokeStyle = this.hoveredEdgeId === edge.id ? COLORS.slateBlue : COLORS.closed;
      ctx.lineWidth = this.hoveredEdgeId === edge.id ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(bx - w / 2, by - h / 2, w, h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.inkMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, bx, by + 0.5);
      ctx.restore();
      return;
    }

    const tt = Math.round((state?.travelTime ?? edge.b) * 10) / 10;
    const ttText = Number.isInteger(tt) ? `${tt} min` : `${tt.toFixed(1)} min`;
    const hasToll = Boolean(edge.toll && edge.toll > 0);
    const line1 = hasToll ? `${edge.b}m + ${edge.toll}m toll` : ttText;

    const showSub = this.options.showFormulas || this.options.showFlowCounts;
    const cleanFormula =
      !this.options.showFlowCounts && edge.formulaLabel === line1
        ? edge.kind === 'highway'
          ? 'Fixed Highway'
          : edge.kind === 'shortcut'
          ? 'Express Link'
          : edge.formulaLabel
        : edge.formulaLabel;

    const narrow = this.isNarrow();
    const dense = this.isDenseMobile();

    const formatFlow = (raw: number): string => {
      const rounded = Math.round(raw);
      if (dense && rounded >= 1000) {
        const k = rounded / 1000;
        return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
      }
      return rounded.toLocaleString();
    };

    let line2 = '';
    if (hasToll && this.options.showFlowCounts) {
      line2 = `${formatFlow(state?.flow ?? 0)} cars`;
    } else if (hasToll && this.options.showFormulas) {
      line2 = 'Tolled Link';
    } else if (this.options.showFlowCounts && this.options.showFormulas) {
      const carsText = formatFlow(state?.flow ?? 0);
      line2 =
        !narrow && edge.kind === 'bridge'
          ? `${edge.formulaLabel.replace(/\s+/g, '')} · ${carsText}`
          : `${carsText} cars`;
    } else if (this.options.showFlowCounts) {
      line2 = `${formatFlow(state?.flow ?? 0)} cars`;
    } else if (this.options.showFormulas) {
      line2 = cleanFormula;
    }

    const f1 = dense
      ? '700 10.5px "JetBrains Mono", monospace'
      : narrow
      ? '700 11.5px "JetBrains Mono", monospace'
      : '700 12px "JetBrains Mono", monospace';
    const f2 = dense
      ? '500 9.5px "JetBrains Mono", monospace'
      : narrow
      ? '500 10px "JetBrains Mono", monospace'
      : '500 10.5px "JetBrains Mono", monospace';
    ctx.font = f1;
    const w1 = ctx.measureText(line1).width;
    ctx.font = f2;
    const w2 = showSub ? ctx.measureText(line2).width : 0;

    const padX = dense ? 5 : narrow ? 7 : 8;
    const boxW = Math.max(w1, w2) + padX * 2;
    const boxH = showSub ? (dense ? 29 : narrow ? 32 : 36) : 23;

    if (offset !== 0 && !(edge.kind === 'shortcut' && Math.abs(dx) < 12)) {
      const roadHalf = dense ? 6 : narrow ? 7 : 8;
      const projHalf = (Math.abs(nx) * boxW + Math.abs(ny) * boxH) / 2;
      const gap = dense ? 4 : 6;
      const clearance = Math.max(Math.abs(offset), roadHalf + projHalf + gap);
      bx = mid.x + nx * Math.sign(offset) * clearance;
      by = mid.y + ny * Math.sign(offset) * clearance;
    }

    bx = Math.max(boxW / 2 + 6, Math.min(this.width - boxW / 2 - 6, bx));
    by = Math.max(boxH / 2 + 6, Math.min(this.height - boxH / 2 - 6, by));
    this.edgeBadgeRects.set(edge.id, { x: bx - boxW / 2, y: by - boxH / 2, w: boxW, h: boxH });

    const isHighlighted = this.hoveredEdgeId === edge.id || this.selectedEdgeId === edge.id;
    const isHot = (state?.congestion ?? 0) > 0.72 || (edge.kind === 'shortcut' && (state?.flow ?? 0) > 10);

    ctx.fillStyle = COLORS.paper;
    ctx.strokeStyle = isHighlighted
      ? COLORS.slateBlue
      : isHot
      ? COLORS.terracotta
      : COLORS.border;
    ctx.lineWidth = isHighlighted ? 2 : 1.25;
    ctx.shadowColor = 'rgba(29, 35, 39, 0.1)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.roundRect(bx - boxW / 2, by - boxH / 2, boxW, boxH, 5);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = f1;
    ctx.fillStyle = isHot ? COLORS.terracottaText : COLORS.ink;
    ctx.fillText(line1, bx, showSub ? by - (narrow ? 6 : 7) : by + 0.5);

    if (showSub) {
      ctx.font = f2;
      ctx.fillStyle = COLORS.inkMuted;
      ctx.fillText(line2, bx, by + (narrow ? 7 : 8));
    }

    ctx.restore();
  }

  private drawNode(ctx: CanvasRenderingContext2D, node: RoadNode): void {
    const pos = this.nodePos(node);
    const narrow = this.isNarrow();
    const dense = this.isDenseMobile();
    const isTerminal = node.role === 'origin' || node.role === 'destination';
    const r = isTerminal
      ? dense
        ? 16
        : narrow
        ? 19
        : this.options.compact
        ? 22
        : 26
      : dense
      ? 11.5
      : narrow
      ? 13
      : this.options.compact
      ? 15
      : 17;

    ctx.save();

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 240, 230, 0.92)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle =
      node.role === 'origin'
        ? COLORS.ink
        : node.role === 'destination'
        ? COLORS.slateBlue
        : COLORS.paper;
    ctx.fill();

    ctx.lineWidth = isTerminal ? 2.5 : 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isTerminal ? COLORS.paper : COLORS.ink;
    ctx.font = isTerminal
      ? `700 ${narrow ? 9 : this.options.compact ? 10 : 11}px "JetBrains Mono", monospace`
      : `700 ${narrow ? 11 : 13}px "JetBrains Mono", monospace`;
    ctx.fillText(node.label, pos.x, pos.y + 0.5);

    if (node.sublabel && !this.options.compact && !narrow) {
      ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.inkMuted;
      const offsetY =
        node.y < 0.35 ? -r - 12 : node.y > 0.65 ? r + 13 : r + 14;
      ctx.fillText(node.sublabel, pos.x, pos.y + offsetY);
    }

    ctx.restore();
  }
}

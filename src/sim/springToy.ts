export class SpringParadoxToy {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 440;
  private height = 360;
  private dpr = 1;

  private readonly L0 = 20;
  private readonly loadFull = 100;
  private readonly Lc = 6;
  private readonly Lsafe = 136;

  private isCut = false;
  private yA = 120;
  private vA = 0;
  private yB = 126;
  private vB = 0;
  private yW = 246;
  private vW = 0;
  private snipFlash = 0;
  private snipGap = 0;
  private lastEmittedWeightCm = -1;
  private lastEmittedIsCut: boolean | null = null;

  private rafId: number | null = null;
  private lastTime = 0;
  private isVisible = true;
  private prefersReducedMotion = false;
  private needsDraw = true;
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private onStateChange?: (state: { isCut: boolean; weightCm: number; riseCm: number }) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onStateChange?: (state: { isCut: boolean; weightCm: number; riseCm: number }) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.onStateChange = onStateChange;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    this.bindEvents();
    this.startLoop();
    this.emitState();
  }

  public getIsCut(): boolean {
    return this.isCut;
  }

  public snip(): void {
    if (this.isCut) return;
    this.isCut = true;
    this.snipFlash = this.prefersReducedMotion ? 0 : 1;
    if (this.prefersReducedMotion) {
      this.yA = this.L0 + this.loadFull * 0.5;
      this.yB = this.Lsafe;
      this.yW = this.yA + this.Lsafe;
      this.vA = 0;
      this.vB = 0;
      this.vW = 0;
      this.snipGap = 1;
      this.needsDraw = false;
      this.draw();
    } else {
      this.vA = -190;
      this.vB = 80;
      this.vW = -120;
      this.needsDraw = true;
    }
    this.emitState(true);
  }

  public reset(): void {
    this.isCut = false;
    this.snipFlash = 0;
    this.snipGap = 0;
    if (this.prefersReducedMotion) {
      this.yA = this.L0 + this.loadFull;
      this.yB = this.yA + this.Lc;
      this.yW = this.yB + this.L0 + this.loadFull;
      this.vA = 0;
      this.vB = 0;
      this.vW = 0;
      this.needsDraw = false;
      this.draw();
    } else {
      this.vA = 90;
      this.vB = -30;
      this.vW = 140;
      this.needsDraw = true;
    }
    this.emitState(true);
  }

  public toggle(): void {
    if (this.isCut) this.reset();
    else this.snip();
  }

  private emitState(force = false): void {
    const baseline = 246;
    const weightCm = Math.round(this.yW);
    if (!force && weightCm === this.lastEmittedWeightCm && this.isCut === this.lastEmittedIsCut) {
      return;
    }
    this.lastEmittedWeightCm = weightCm;
    this.lastEmittedIsCut = this.isCut;
    this.onStateChange?.({
      isCut: this.isCut,
      weightCm,
      riseCm: baseline - weightCm,
    });
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width || 420));
    const h = 360;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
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
        const wasVisible = this.isVisible;
        this.isVisible = entries[0]?.isIntersecting ?? true;
        if (this.isVisible && !wasVisible) this.needsDraw = true;
      },
      { threshold: 0.02 }
    );
    this.observer.observe(this.canvas);

    this.canvas.style.cursor = 'pointer';
    this.canvas.addEventListener('click', () => {
      this.toggle();
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (!this.lastTime) this.lastTime = now;
      const dt = Math.max(0, Math.min(0.032, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (this.isVisible) {
        const active = !this.prefersReducedMotion && this.stepPhysics(dt);
        if (active || this.needsDraw) {
          this.draw();
          this.needsDraw = false;
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepPhysics(dt: number): boolean {
    const targetA = this.isCut ? this.L0 + this.loadFull * 0.5 : this.L0 + this.loadFull;
    const targetB = this.isCut ? this.Lsafe : targetA + this.Lc;
    const targetW = this.isCut ? targetA + this.Lsafe : targetB + this.L0 + this.loadFull;

    const atRest =
      Math.abs(this.yA - targetA) < 0.04 &&
      Math.abs(this.vA) < 0.04 &&
      Math.abs(this.yB - targetB) < 0.04 &&
      Math.abs(this.vB) < 0.04 &&
      Math.abs(this.yW - targetW) < 0.04 &&
      Math.abs(this.vW) < 0.04 &&
      this.snipFlash === 0 &&
      (!this.isCut || this.snipGap >= 1);

    if (atRest) {
      this.yA = targetA;
      this.yB = targetB;
      this.yW = targetW;
      this.vA = 0;
      this.vB = 0;
      this.vW = 0;
      return false;
    }

    const stiffness = 68;
    const damping = 9.2;

    const integrate = (y: number, v: number, target: number): [number, number] => {
      const acc = (target - y) * stiffness - v * damping;
      const nv = v + acc * dt;
      const ny = y + nv * dt;
      return [ny, nv];
    };

    [this.yA, this.vA] = integrate(this.yA, this.vA, targetA);
    [this.yB, this.vB] = integrate(this.yB, this.vB, targetB);
    [this.yW, this.vW] = integrate(this.yW, this.vW, targetW);

    if (this.snipFlash > 0) {
      this.snipFlash = Math.max(0, this.snipFlash - dt * 2.6);
    }
    if (this.isCut) {
      this.snipGap = Math.min(1, this.snipGap + dt * 4.5);
    }

    this.emitState();
    return true;
  }

  private drawSpring(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    coils = 10,
    amp = 10,
    color = '#1D2327'
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const lead = Math.min(14, len * 0.14);
    const body = Math.max(8, len - lead * 2);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + ux * lead, y1 + uy * lead);

    const steps = coils * 2;
    for (let i = 1; i <= steps; i++) {
      const frac = i / steps;
      const dist = lead + frac * body;
      const side = i === steps ? 0 : i % 2 === 1 ? 1 : -1;
      const px = x1 + ux * dist + nx * side * amp;
      const py = y1 + uy * dist + ny * side * amp;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawString(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    slackBow: number,
    color: string,
    taut: boolean
  ): void {
    const mx = (x1 + x2) / 2 + slackBow;
    const my = (y1 + y2) / 2 + Math.abs(slackBow) * 0.35;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = taut ? 2.4 : 1.8;
    if (!taut) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  public draw(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    const topY = 28;
    const scale = 1.12;
    const cmToPx = (cm: number) => topY + cm * scale;

    const cx = this.width * 0.56;
    const colLeft = cx - 44;
    const colRight = cx + 44;

    const rulerX = 52;
    ctx.strokeStyle = '#B8AD98';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rulerX, topY);
    ctx.lineTo(rulerX, this.height - 16);
    ctx.stroke();

    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#7E878E';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('cm', rulerX - 10, topY - 12);

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#525C65';
    for (let cm = 0; cm <= 260; cm += 20) {
      const y = cmToPx(cm);
      if (y > this.height - 14) break;
      const major = cm % 40 === 0;
      ctx.beginPath();
      ctx.moveTo(rulerX - (major ? 7 : 4), y);
      ctx.lineTo(rulerX, y);
      ctx.strokeStyle = major ? '#525C65' : '#C6BCA8';
      ctx.stroke();
      if (major) {
        ctx.fillText(`${cm}`, rulerX - 10, y);
      }
    }

    ctx.fillStyle = '#1D2327';
    ctx.fillRect(cx - 104, topY - 10, 208, 10);

    ctx.strokeStyle = '#7E878E';
    ctx.lineWidth = 1;
    for (let hx = cx - 96; hx <= cx + 96; hx += 12) {
      ctx.beginPath();
      ctx.moveTo(hx, topY - 10);
      ctx.lineTo(hx + 7, topY - 18);
      ctx.stroke();
    }

    const basePx = cmToPx(246);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rulerX + 6, basePx);
    ctx.lineTo(this.width - 14, basePx);
    ctx.strokeStyle = 'rgba(217, 78, 52, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#B8442F';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    if (this.isCut) ctx.fillText('Start · 246 cm', this.width - 14, basePx + 5);
    ctx.restore();

    const pAy = cmToPx(this.yA);
    const pBy = cmToPx(this.yB);
    const pWy = cmToPx(this.yW);

    const taut1 = this.isCut || this.yW - this.yA >= this.Lsafe - 2;
    const bow1 = taut1 ? 0 : -26;
    this.drawString(
      ctx,
      colLeft,
      pAy,
      cx - 10,
      pWy,
      bow1,
      taut1 ? '#2E7D62' : '#8C949A',
      taut1
    );

    const taut2 = this.isCut || this.yB >= this.Lsafe - 2;
    const bow2 = taut2 ? 0 : 28;
    this.drawString(
      ctx,
      colRight,
      topY,
      colRight,
      pBy,
      bow2,
      taut2 ? '#2E7D62' : '#8C949A',
      taut2
    );

    const springColor = this.isCut ? '#2E7D62' : '#1D2327';
    this.drawSpring(ctx, colLeft, topY, colLeft, pAy, 9, 9, springColor);
    this.drawSpring(ctx, colRight, pBy, cx + 10, pWy, 9, 9, springColor);

    if (!this.isCut) {
      ctx.save();
      ctx.strokeStyle = '#D94E34';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(colLeft, pAy);
      ctx.lineTo(colRight, pBy);
      ctx.stroke();

      ctx.restore();
    } else {
      const dxEnd = 8 + this.snipGap * 10;
      const dyEnd = 6 + this.snipGap * 10;
      ctx.save();
      ctx.strokeStyle = '#D94E34';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(colLeft, pAy);
      ctx.lineTo(colLeft + dxEnd, pAy + dyEnd);
      ctx.moveTo(colRight, pBy);
      ctx.lineTo(colRight - dxEnd, pBy + dyEnd + 2);
      ctx.stroke();

      if (this.snipFlash > 0.01) {
        const mx = (colLeft + colRight) / 2;
        const my = (pAy + pBy) / 2;
        ctx.strokeStyle = `rgba(217, 78, 52, ${this.snipFlash})`;
        ctx.lineWidth = 2;
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2;
          const r1 = 6 + (1 - this.snipFlash) * 14;
          const r2 = r1 + 8;
          ctx.beginPath();
          ctx.moveTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
          ctx.lineTo(mx + Math.cos(ang) * r2, my + Math.sin(ang) * r2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    const drawJoint = (x: number, y: number, label: string, side: -1 | 1) => {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF7F0';
      ctx.fill();
      ctx.strokeStyle = '#1D2327';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#525C65';
      ctx.textAlign = side < 0 ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + side * 12, y);
    };
    drawJoint(colLeft, pAy, 'A', -1);
    drawJoint(colRight, pBy, 'B', 1);

    const wBoxW = 64;
    const wBoxH = 38;
    ctx.save();
    ctx.fillStyle = this.isCut ? '#2E7D62' : '#1D2327';
    ctx.strokeStyle = '#1D2327';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - wBoxW / 2, pWy, wBoxW, wBoxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, pWy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FAF7F0';
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FAF7F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10 kg', cx, pWy + wBoxH * 0.54);
    ctx.restore();

    if (this.isCut && this.yW < 236) {
      const arrowX = Math.min(this.width - 78, cx + 62);
      ctx.save();
      ctx.strokeStyle = '#2E7D62';
      ctx.fillStyle = '#2E7D62';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arrowX, basePx - 2);
      ctx.lineTo(arrowX, pWy + 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(arrowX, pWy);
      ctx.lineTo(arrowX - 5, pWy + 9);
      ctx.lineTo(arrowX + 5, pWy + 9);
      ctx.closePath();
      ctx.fill();

      const rise = Math.round(246 - this.yW);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${rise} cm`, arrowX + 9, (basePx + pWy) / 2);
      ctx.restore();
    }

    ctx.restore();
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
  }
}

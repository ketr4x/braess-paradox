import { evaluateClassicPhase } from '../sim/networkSolver';

export function renderChapter3(): string {
  return `
    <section class="chapter-section" id="ch3">
      <div class="chapter-divider">
        <span class="transit-bullet is-amber">3</span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">When does the shortcut help?</h2>
        <p>Adding a road doesn’t always backfire. Here is the same network on a quiet morning. Drag
          across the graph to add traffic, and watch where the two curves cross.</p>
      </div>

      <div class="plate-col">
        <div class="inline-experiment">
          <div class="phase-chart-wrap">
            <div class="phase-legend" aria-label="Chart legend">
              <span class="phase-legend-item">
                <span class="phase-swatch" aria-hidden="true"></span>
                With shortcut
              </span>
              <span class="phase-legend-item">
                <span class="phase-swatch is-dashed" aria-hidden="true"></span>
                Without shortcut
              </span>
              <span class="phase-legend-item is-hidden" id="ch3-legend-opt">
                <span class="phase-swatch is-sage" aria-hidden="true"></span>
                Coordinated routes
              </span>
            </div>
            <canvas id="ch3-chart" aria-label="Phase diagram comparing commute time with and without the shortcut across commuter counts"></canvas>
          </div>

          <div class="plate-controls">
            <div class="slider-group">
              <div class="slider-label-row">
                <label for="ch3-n-slider">Drivers</label>
                <span class="slider-value" id="ch3-n-value">1,500 cars</span>
              </div>
              <input
                type="range"
                id="ch3-n-slider"
                class="transit-slider"
                min="500"
                max="10000"
                step="100"
                value="1500"
              />
            </div>

            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
              <div class="seg-control" role="group" aria-label="Driver coordination comparison">
                <button type="button" class="seg-btn is-active" id="ch3-mode-nash" aria-pressed="true">
                  Individual routes
                </button>
                <button type="button" class="seg-btn" id="ch3-mode-opt" aria-pressed="false">
                  Coordinated routes
                </button>
              </div>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch3-summary" aria-live="polite"></span>
            <div class="chart-jumps" role="group" aria-label="Set number of drivers">
              ${[1500, 4000, 4500, 9500].map(n =>
                `<button type="button" class="mech-btn is-subtle" data-ch3-jump="${n}">${n.toLocaleString()}</button>`
              ).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <p>Below <strong>3,000 drivers</strong>, the shortcut helps. The bridges are light enough
          that crossing both is quicker than sitting on a 45-minute highway. At exactly 3,000, the
          two networks tie at 60 minutes.</p>
        <p>From <strong>3,000 to 9,000 drivers</strong>, the paradox kicks in. Drivers choosing only
          for themselves, which economists call <em>selfish routing</em>, crowd both bridges, and
          the trip takes longer than it would with the shortcut closed. Above <strong>9,000</strong>,
          the bridges are so packed that the highways win again. Nobody uses the shortcut, and the
          two curves meet.</p>
        <p>The gap is widest at <strong>4,500 drivers</strong>. Left to choose for themselves,
          everyone spends 90 minutes on the road (45 minutes on each bridge). A central dispatcher
          who kept the shortcut closed and split traffic evenly would get everyone there in 67.5
          minutes, 22.5 minutes sooner.</p>
        <p>Divide 90 by 67.5 and you get <strong>4/3</strong>. The ratio of the average commute at
          Nash equilibrium to the best coordinated average is called the <em>price of anarchy</em>.
          In a paper published in 2002, Tim Roughgarden and Éva Tardos proved that 4/3 is as bad as
          it gets. In any network where each road’s delay is constant or grows linearly with
          traffic, however large, the selfish average is never more than <strong>4/3</strong> of the
          coordinated one. This five-road diamond hits that limit exactly.</p>
      </div>
    </section>
  `;
}

export function initChapter3(): void {
  const canvasEl = document.getElementById('ch3-chart') as HTMLCanvasElement | null;
  const slider = document.getElementById('ch3-n-slider') as HTMLInputElement | null;
  const nValEl = document.getElementById('ch3-n-value');
  const summaryEl = document.getElementById('ch3-summary');
  const modeNashBtn = document.getElementById('ch3-mode-nash');
  const modeOptBtn = document.getElementById('ch3-mode-opt');
  const legendOpt = document.getElementById('ch3-legend-opt');

  if (!canvasEl || !slider) return;

  let currentN = 1500;
  let explored = false;
  let showOptimum = false;

  const drawChart = () => {
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width || 880));
    const h = 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasEl.width !== Math.floor(w * dpr) || canvasEl.height !== Math.floor(h * dpr)) {
      canvasEl.width = Math.floor(w * dpr);
      canvasEl.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padL = w < 440 ? 44 : 54;
    const padR = w < 440 ? 14 : 22;
    const padT = 28;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxN = 10000;
    const maxY = 105;

    const toX = (n: number) => padL + (n / maxN) * plotW;
    const toY = (t: number) => padT + plotH * (1 - t / maxY);

    ctx.textBaseline = 'middle';
    if (explored) {
      ctx.fillStyle = 'rgba(46, 125, 98, 0.09)';
      ctx.fillRect(toX(0), padT, toX(3000) - toX(0), plotH);

      ctx.fillStyle = 'rgba(217, 78, 52, 0.09)';
      ctx.fillRect(toX(3000), padT, toX(9000) - toX(3000), plotH);

      ctx.fillStyle = 'rgba(44, 82, 112, 0.08)';
      ctx.fillRect(toX(9000), padT, toX(10000) - toX(9000), plotH);

      const compactLabels = plotW < 420;
      ctx.font = compactLabels
        ? '700 9px "JetBrains Mono", monospace'
        : '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#266852';
      ctx.fillText(compactLabels ? 'HELPS' : 'SHORTCUT HELPS', (toX(0) + toX(3000)) / 2, padT - 13);
      ctx.fillStyle = '#B83921';
      ctx.fillText(
        compactLabels ? 'SLOWER' : 'SHORTCUT ADDS TIME',
        (toX(3000) + toX(9000)) / 2,
        padT - 13
      );
      ctx.fillStyle = '#2C5270';
      ctx.fillText('TIE', (toX(9000) + toX(10000)) / 2, padT - 13);
    }

    ctx.strokeStyle = 'rgba(29, 35, 39, 0.1)';
    ctx.lineWidth = 1;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    for (let yv = 0; yv <= 100; yv += 20) {
      const y = toY(yv);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      ctx.fillStyle = '#525C65';
      ctx.textAlign = 'right';
      ctx.fillText(`${yv}m`, padL - 8, y + 0.5);
    }

    const xTicks = explored ? [0, 2000, 3000, 4500, 6000, 9000, 10000] : [0, 2000, 4000, 6000, 8000, 10000];
    for (const xv of xTicks) {
      const x = toX(xv);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.strokeStyle =
        xv === 3000 || xv === 9000 ? 'rgba(29, 35, 39, 0.24)' : 'rgba(29, 35, 39, 0.08)';
      if (xv === 3000 || xv === 9000) ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (w > 460 || !explored || xv % 3000 === 0) {
        ctx.fillStyle = '#525C65';
        ctx.textAlign = 'center';
        ctx.fillText(xv === 0 ? '0' : `${xv / 1000}k`, x, padT + plotH + 16);
      }
    }

    ctx.fillStyle = '#7E878E';
    ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Drivers', padL + plotW / 2, h - 7);

    if (showOptimum) {
      ctx.beginPath();
      for (let n = 0; n <= maxN; n += 100) {
        const pt = evaluateClassicPhase(n);
        const x = toX(n);
        const y = toY(pt.nashWithShortcut);
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let n = maxN; n >= 0; n -= 100) {
        const pt = evaluateClassicPhase(n);
        ctx.lineTo(toX(n), toY(pt.socialOptimum));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(212, 140, 28, 0.22)';
      ctx.fill();
    }

    if (showOptimum) {
      ctx.beginPath();
      for (let n = 0; n <= maxN; n += 100) {
        const pt = evaluateClassicPhase(n);
        const x = toX(n);
        const y = toY(pt.socialOptimum);
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#2E7D62';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(toX(0), toY(45));
    ctx.lineTo(toX(maxN), toY(45 + maxN / 200));
    ctx.strokeStyle = '#2C5270';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    for (let n = 0; n <= maxN; n += 100) {
      const pt = evaluateClassicPhase(n);
      const x = toX(n);
      const y = toY(pt.nashWithShortcut);
      if (n === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#D94E34';
    ctx.lineWidth = 3;
    ctx.stroke();

    const cur = evaluateClassicPhase(currentN);
    const cx = toX(currentN);
    ctx.beginPath();
    ctx.moveTo(cx, padT);
    ctx.lineTo(cx, padT + plotH);
    ctx.strokeStyle = '#1D2327';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const yYes = toY(cur.nashWithShortcut);
    const yRef = showOptimum ? toY(cur.socialOptimum) : toY(cur.nashNoShortcut);
    ctx.beginPath();
    ctx.moveTo(cx, yYes);
    ctx.lineTo(cx, yRef);
    ctx.strokeStyle = showOptimum
      ? cur.nashWithShortcut > cur.socialOptimum + 0.2
        ? 'rgba(212, 140, 28, 0.8)'
        : 'rgba(46, 125, 98, 0.7)'
      : cur.nashWithShortcut > cur.nashNoShortcut + 0.2
      ? 'rgba(217, 78, 52, 0.7)'
      : 'rgba(46, 125, 98, 0.7)';
    ctx.lineWidth = 5;
    ctx.stroke();

    const drawDot = (y: number, fill: string) => {
      ctx.beginPath();
      ctx.arc(cx, y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#FAF7F0';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawDot(toY(cur.nashNoShortcut), '#2C5270');
    if (showOptimum) drawDot(toY(cur.socialOptimum), '#2E7D62');
    drawDot(yYes, '#D94E34');

    if (showOptimum) {
      const peakX = toX(4500);
      const peakY = toY(90);
      const peakLabel = plotW > 380 ? '4/3 max (4.5k)' : '4/3';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      const tw = ctx.measureText(peakLabel).width;
      const placeLeft = currentN >= 4400 && currentN <= 5600;
      const pillW = tw + 10;
      const pillH = 17;
      const pillX = placeLeft ? peakX - pillW - 6 : peakX + 6;
      const pillY = peakY - pillH - 4;
      ctx.fillStyle = 'rgba(250, 247, 240, 0.94)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 4);
      ctx.fill();
      ctx.fillStyle = '#B83921';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(peakLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    }

    ctx.restore();
  };

  const updateAll = () => {
    explored ||= currentN >= 3000 || showOptimum;
    const pt = evaluateClassicPhase(currentN);
    slider.value = String(currentN);
    legendOpt?.classList.toggle('is-hidden', !showOptimum);

    if (nValEl) nValEl.textContent = `${currentN.toLocaleString()} cars`;
    const delta = pt.nashWithShortcut - pt.nashNoShortcut;
    if (summaryEl) {
      const change = Math.abs(delta) < 0.05 ? 'no change'
        : `${Math.abs(delta).toFixed(1)} min ${delta > 0 ? 'longer' : 'shorter'}`;
      summaryEl.innerHTML = `Closed ${pt.nashNoShortcut.toFixed(1)} → open ${pt.nashWithShortcut.toFixed(1)} min
        <strong>(${change})</strong>${showOptimum
          ? `<br>Coordinated average ${pt.socialOptimum.toFixed(1)} min · Price of anarchy ${pt.priceOfAnarchy.toFixed(2)}×`
          : ''}`;
    }

    document.querySelectorAll<HTMLButtonElement>('[data-ch3-jump]').forEach((btn) => {
      const isMatch = Number(btn.dataset.ch3Jump) === currentN;
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.classList.toggle('is-ink', isMatch);
      btn.classList.toggle('is-subtle', !isMatch);
    });

    drawChart();
  };

  slider.addEventListener('input', () => {
    currentN = Number(slider.value);
    updateAll();
  });

  modeNashBtn?.addEventListener('click', () => {
    showOptimum = false;
    modeNashBtn.classList.add('is-active');
    modeNashBtn.setAttribute('aria-pressed', 'true');
    modeOptBtn?.classList.remove('is-active');
    modeOptBtn?.setAttribute('aria-pressed', 'false');
    updateAll();
  });

  modeOptBtn?.addEventListener('click', () => {
    showOptimum = true;
    modeOptBtn.classList.add('is-active');
    modeOptBtn.setAttribute('aria-pressed', 'true');
    modeNashBtn?.classList.remove('is-active');
    modeNashBtn?.setAttribute('aria-pressed', 'false');
    updateAll();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-ch3-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentN = Number(btn.dataset.ch3Jump);
      updateAll();
    });
  });

  let dragging = false;
  let touchStart: { id: number; x: number; y: number; active: boolean } | null = null;
  const scrubFromPointer = (ev: PointerEvent) => {
    const rect = canvasEl.getBoundingClientRect();
    const padL = rect.width < 440 ? 44 : 54;
    const padR = rect.width < 440 ? 14 : 22;
    const frac = Math.min(1, Math.max(0, (ev.clientX - rect.left - padL) / Math.max(1, rect.width - padL - padR)));
    const snapped = Math.round((frac * 10000) / 100) * 100;
    currentN = Math.min(10000, Math.max(500, snapped));
    updateAll();
  };

  canvasEl.style.cursor = 'ew-resize';
  canvasEl.style.touchAction = 'pan-y';
  canvasEl.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch') {
      touchStart = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, active: false };
      return;
    }
    dragging = true;
    canvasEl.setPointerCapture(ev.pointerId);
    scrubFromPointer(ev);
  });
  canvasEl.addEventListener('pointermove', (ev) => {
    if (touchStart && ev.pointerId === touchStart.id) {
      const dx = Math.abs(ev.clientX - touchStart.x);
      const dy = Math.abs(ev.clientY - touchStart.y);
      if (!touchStart.active) {
        if (dx > 8 && dx > dy * 1.2) {
          touchStart.active = true;
          canvasEl.setPointerCapture(ev.pointerId);
        } else {
          return;
        }
      }
      scrubFromPointer(ev);
      return;
    }
    if (dragging) scrubFromPointer(ev);
  });
  canvasEl.addEventListener('pointerup', (ev) => {
    if (touchStart && ev.pointerId === touchStart.id) {
      const dx = Math.abs(ev.clientX - touchStart.x);
      const dy = Math.abs(ev.clientY - touchStart.y);
      if (!touchStart.active && dx < 8 && dy < 8) {
        scrubFromPointer(ev);
      }
      touchStart = null;
    }
    dragging = false;
  });
  canvasEl.addEventListener('pointercancel', () => {
    touchStart = null;
    dragging = false;
  });

  const resizeObserver = new ResizeObserver(() => drawChart());
  if (canvasEl.parentElement) {
    resizeObserver.observe(canvasEl.parentElement);
  }
  updateAll();
}

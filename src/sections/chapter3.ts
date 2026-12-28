import { evaluateClassicPhase } from '../sim/networkSolver';

export function renderChapter3(): string {
  return `
    <section class="chapter-section" id="ch3">
      <div class="chapter-divider">
        <span class="chapter-tag">
          <span class="transit-bullet is-amber">3</span>
          Chapter Three · The Phase Diagram
        </span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">The Goldilocks Zone of Traffic</h2>
        <p class="chapter-lead">
          Does building a shortcut <em>always</em> make traffic worse? Thankfully, no.
          Braess's Paradox only kicks in when traffic sits in a middle band: neither too empty nor
          too packed.
        </p>
        <p>
          Slide the <strong>Total Commuters (N)</strong> dial below (or drag directly across the
          chart) from a sleepy Sunday morning (<span class="mono">500</span> cars) to mega-city
          rush hour (<span class="mono">10,000</span> cars). Watch the city pass through three
          distinct regimes. Toggle <strong>+ Social Optimum</strong> to see the cost of uncoordinated
          driving, a ratio computer scientists call the <strong>Price of Anarchy</strong>.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot is-alert" id="ch3-dot"></span>
              PLATE 03 · TRAFFIC PHASE DIAGRAM · PRICE OF ANARCHY
            </span>
            <div class="plate-metrics">
              <span class="metric-pill" id="ch3-no-pill">
                No Shortcut: <strong>65.0 min</strong>
              </span>
              <span class="metric-pill is-terracotta" id="ch3-yes-pill">
                With Shortcut: <strong>80.0 min</strong>
              </span>
              <span class="metric-pill is-amber" id="ch3-poa-pill">
                Price of Anarchy: <strong>1.24×</strong>
              </span>
            </div>
          </div>

          <div class="phase-chart-wrap">
            <div class="phase-legend" aria-label="Chart legend">
              <span class="phase-legend-item">
                <span class="phase-swatch" aria-hidden="true"></span>
                With Shortcut (Selfish Nash)
              </span>
              <span class="phase-legend-item">
                <span class="phase-swatch is-dashed" aria-hidden="true"></span>
                Without Shortcut (Baseline)
              </span>
              <span class="phase-legend-item is-hidden" id="ch3-legend-opt">
                <span class="phase-swatch is-sage" aria-hidden="true"></span>
                Coordinated Drivers (Social Optimum)
              </span>
            </div>
            <canvas id="ch3-chart" aria-label="Phase diagram comparing commute time with and without the shortcut across commuter counts"></canvas>
          </div>

          <div class="regime-cards">
            <button type="button" class="regime-card" id="ch3-card-helps" data-regime-jump="1500">
              <strong>I · Light Traffic (N &lt; 3,000)</strong>
              Both bridges stay breezy, so the shortcut genuinely saves everyone time.
            </button>
            <button type="button" class="regime-card is-current-terracotta" id="ch3-card-paradox" data-regime-jump="4500">
              <strong>II · Paradox Zone (3,000–9,000)</strong>
              The shortcut jams both narrow bridges. Worst penalty hits at N = 4,500 (+22.5 min!).
            </button>
            <button type="button" class="regime-card" id="ch3-card-unused" data-regime-jump="9500">
              <strong>III · Heavy Gridlock (N ≥ 9,000)</strong>
              Bridges already take over 45 min on their own, so nobody touches the shortcut and both networks tie.
            </button>
          </div>

          <div class="plate-controls">
            <div class="slider-group">
              <div class="slider-label-row">
                <label for="ch3-n-slider">Total Commuters (N)</label>
                <span class="slider-value" id="ch3-n-value">4,000 cars</span>
              </div>
              <input
                type="range"
                id="ch3-n-slider"
                class="transit-slider"
                min="500"
                max="10000"
                step="100"
                value="4000"
              />
            </div>

            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
              <div class="seg-control" role="group" aria-label="Driver coordination comparison">
                <button type="button" class="seg-btn is-active" id="ch3-mode-nash" aria-pressed="true">
                  Selfish (Nash)
                </button>
                <button type="button" class="seg-btn" id="ch3-mode-opt" aria-pressed="false">
                  + Social Optimum
                </button>
              </div>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch3-summary" aria-live="polite">
              At <strong>N = 4,000</strong>: opening the shortcut adds <strong>+15.0 min</strong> (65.0 → 80.0 min).
            </span>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
              <button type="button" class="mech-btn is-subtle" style="min-height: 32px; padding: 4px 10px; font-size: 12px;" data-ch3-jump="1500">1,500</button>
              <button type="button" class="mech-btn is-subtle" style="min-height: 32px; padding: 4px 10px; font-size: 12px;" data-ch3-jump="4000">4,000</button>
              <button type="button" class="mech-btn is-subtle" style="min-height: 32px; padding: 4px 10px; font-size: 12px;" data-ch3-jump="4500">Peak (4,500)</button>
              <button type="button" class="mech-btn is-subtle" style="min-height: 32px; padding: 4px 10px; font-size: 12px;" data-ch3-jump="9500">9,500</button>
            </div>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <div class="prose-note">
          <strong>The 4/3 Speed Limit of Selfishness:</strong> At <span class="mono">N = 4,500</span>,
          a central dispatcher could route everyone in <strong>67.5 min</strong> (by simply keeping
          the shortcut closed), while selfish drivers trap themselves at <strong>90.0 min</strong>.
          That ratio (<span class="mono">90 / 67.5 = 4/3 ≈ 1.333×</span>) is a hard ceiling. In
          2002, Tim Roughgarden and Éva Tardos proved that in <em>any</em> road network with linear
          congestion, selfish routing is at worst <strong>33% slower</strong> than optimal central
          routing.
        </div>
      </div>
    </section>
  `;
}

export function initChapter3(): void {
  const canvasEl = document.getElementById('ch3-chart') as HTMLCanvasElement | null;
  const slider = document.getElementById('ch3-n-slider') as HTMLInputElement | null;
  const nValEl = document.getElementById('ch3-n-value');
  const noPill = document.getElementById('ch3-no-pill');
  const yesPill = document.getElementById('ch3-yes-pill');
  const poaPill = document.getElementById('ch3-poa-pill');
  const summaryEl = document.getElementById('ch3-summary');
  const dotEl = document.getElementById('ch3-dot');
  const modeNashBtn = document.getElementById('ch3-mode-nash');
  const modeOptBtn = document.getElementById('ch3-mode-opt');
  const cardHelps = document.getElementById('ch3-card-helps');
  const cardParadox = document.getElementById('ch3-card-paradox');
  const cardUnused = document.getElementById('ch3-card-unused');
  const legendOpt = document.getElementById('ch3-legend-opt');

  if (!canvasEl || !slider) return;

  let currentN = 4000;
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
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2E7D62';
    ctx.fillText(compactLabels ? 'HELPS' : 'SHORTCUT HELPS', (toX(0) + toX(3000)) / 2, padT - 13);
    ctx.fillStyle = '#D94E34';
    ctx.fillText(
      compactLabels ? 'PARADOX ZONE' : 'BRAESS PARADOX ZONE',
      (toX(3000) + toX(9000)) / 2,
      padT - 13
    );
    ctx.fillStyle = '#2C5270';
    ctx.fillText('TIE', (toX(9000) + toX(10000)) / 2, padT - 13);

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

    const xTicks = [0, 2000, 3000, 4500, 6000, 9000, 10000];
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

      if (w > 460 || xv === 0 || xv === 3000 || xv === 6000 || xv === 9000) {
        ctx.fillStyle = '#525C65';
        ctx.textAlign = 'center';
        ctx.fillText(xv === 0 ? '0' : `${xv / 1000}k`, x, padT + plotH + 16);
      }
    }

    ctx.fillStyle = '#7E878E';
    ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Total Commuters (N)', padL + plotW / 2, h - 7);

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

    ctx.beginPath();
    ctx.moveTo(toX(0), toY(45));
    ctx.lineTo(toX(maxN), toY(45 + maxN / 200));
    ctx.strokeStyle = '#2C5270';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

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
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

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

    const peakX = toX(4500);
    const peakY = toY(90);
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#B83921';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('4/3 PEAK', peakX + 5, peakY - 6);

    ctx.restore();
  };

  const updateAll = () => {
    const pt = evaluateClassicPhase(currentN);
    slider.value = String(currentN);
    legendOpt?.classList.toggle('is-hidden', !showOptimum);

    if (nValEl) nValEl.textContent = `${currentN.toLocaleString()} cars`;
    if (noPill) noPill.innerHTML = `No Shortcut: <strong>${pt.nashNoShortcut.toFixed(1)} min</strong>`;
    if (yesPill) {
      yesPill.innerHTML = `With Shortcut: <strong>${pt.nashWithShortcut.toFixed(1)} min</strong>`;
      yesPill.className =
        pt.regime === 'helps'
          ? 'metric-pill is-sage'
          : pt.regime === 'paradox'
          ? 'metric-pill is-terracotta'
          : 'metric-pill';
    }
    if (poaPill) {
      poaPill.innerHTML = showOptimum
        ? `Optimum: <strong>${pt.socialOptimum.toFixed(1)}m</strong> · PoA <strong>${pt.priceOfAnarchy.toFixed(2)}×</strong>`
        : `Price of Anarchy: <strong>${pt.priceOfAnarchy.toFixed(2)}×</strong>`;
      poaPill.className =
        pt.priceOfAnarchy > 1.05 ? 'metric-pill is-amber' : 'metric-pill is-sage';
    }
    if (dotEl) {
      dotEl.className =
        pt.regime === 'helps'
          ? 'plate-code-dot'
          : pt.regime === 'paradox'
          ? 'plate-code-dot is-alert'
          : 'plate-code-dot is-amber';
    }

    cardHelps?.classList.toggle('is-current-sage', pt.regime === 'helps');
    cardParadox?.classList.toggle('is-current-terracotta', pt.regime === 'paradox');
    cardUnused?.classList.toggle('is-current-slate', pt.regime === 'unused');

    const delta = pt.nashWithShortcut - pt.nashNoShortcut;
    if (summaryEl) {
      if (pt.regime === 'helps') {
        summaryEl.innerHTML = `At <strong>N = ${currentN.toLocaleString()}</strong>: the shortcut <strong>saves ${Math.abs(delta).toFixed(1)} min</strong> (${pt.nashNoShortcut.toFixed(1)} → ${pt.nashWithShortcut.toFixed(1)} min).`;
      } else if (pt.regime === 'paradox' && Math.abs(delta) < 0.05) {
        summaryEl.innerHTML = `At <strong>N = ${currentN.toLocaleString()}</strong>: exact crossover point (<strong>${pt.nashWithShortcut.toFixed(1)} min</strong> either way). Any more traffic tips into the paradox zone.${
          showOptimum
            ? ` Coordinated drivers could already average <strong>${pt.socialOptimum.toFixed(1)} min</strong>.`
            : ''
        }`;
      } else if (pt.regime === 'paradox') {
        summaryEl.innerHTML = `At <strong>N = ${currentN.toLocaleString()}</strong>: opening the shortcut adds <strong>+${delta.toFixed(1)} min</strong> (${pt.nashNoShortcut.toFixed(1)} → ${pt.nashWithShortcut.toFixed(1)} min).${
          showOptimum
            ? ` Coordinated drivers could average <strong>${pt.socialOptimum.toFixed(1)} min</strong>.`
            : ''
        }`;
      } else {
        summaryEl.innerHTML = `At <strong>N = ${currentN.toLocaleString()}</strong>: both narrow bridges already exceed 45 min, so <strong>0 drivers</strong> use the shortcut (${pt.nashWithShortcut.toFixed(1)} min tie).`;
      }
    }

    document.querySelectorAll<HTMLButtonElement>('[data-ch3-jump]').forEach((btn) => {
      const isMatch = Number(btn.dataset.ch3Jump) === currentN;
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

  document.querySelectorAll<HTMLButtonElement>('[data-regime-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentN = Number(btn.dataset.regimeJump);
      updateAll();
    });
  });

  let dragging = false;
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
    dragging = true;
    canvasEl.setPointerCapture(ev.pointerId);
    scrubFromPointer(ev);
  });
  canvasEl.addEventListener('pointermove', (ev) => {
    if (dragging) scrubFromPointer(ev);
  });
  canvasEl.addEventListener('pointerup', () => {
    dragging = false;
  });
  canvasEl.addEventListener('pointercancel', () => {
    dragging = false;
  });

  const resizeObserver = new ResizeObserver(() => drawChart());
  if (canvasEl.parentElement) {
    resizeObserver.observe(canvasEl.parentElement);
  }
  updateAll();
}

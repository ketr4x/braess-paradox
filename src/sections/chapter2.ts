import {
  createClassicDiamond,
  enumerateOpenPaths,
  evaluatePathFlows,
  stepSelfishDynamics,
} from '../sim/networkSolver';
import { TransitNetworkCanvas } from '../sim/networkCanvas';

export function renderChapter2(): string {
  return `
    <section class="chapter-section" id="ch2">
      <div class="chapter-divider">
        <span class="chapter-tag">
          <span class="transit-bullet is-terracotta">2</span>
          Chapter Two · The Shortcut Trap
        </span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Build the 0-Minute Superhighway</h2>
        <p class="chapter-lead">
          Sixty-five minutes is fine, thinks the city planner, but we can do better. Right now,
          every commuter has to sit through a 45-minute highway. What if we connect
          <strong>Junction A</strong> directly to <strong>Junction B</strong> with a one-way
          <strong>0-minute express bridge</strong>?
        </p>
        <p>
          Think about how tempting that looks on Day One. The first clever driver does the math:
          <em>"Hold on: the North Bridge takes 20 min, the new bridge takes 0 min, and the South
          Bridge takes 20 min. That's 40 minutes instead of 65. I can skip both highways!"</em>
        </p>
        <p>
          Flip the switch below to open the bridge. Watch the live commute chart as early switchers
          celebrate, then see what happens once everyone else has the same bright idea.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot" id="ch2-dot"></span>
              PLATE 02 · EXPRESS BRIDGE PARADOX · LIVE MIGRATION
            </span>
            <div class="plate-metrics">
              <span class="metric-pill is-sage" id="ch2-avg-pill">
                Avg Commute: <strong>65.0 min</strong>
              </span>
              <span class="metric-pill" id="ch2-shortcut-flow-pill">
                Using Shortcut: <strong>0 / 4,000</strong>
              </span>
            </div>
          </div>

          <div class="ch2-layout">
            <div class="plate-canvas-stage" style="min-height: 360px; height: 100%;">
              <canvas id="ch2-canvas" aria-label="Chapter 2 Braess paradox shortcut migration diagram"></canvas>
            </div>

            <div class="ch2-telemetry">
              <div class="sparkline-box">
                <div class="sparkline-header">
                  <span>Commute Time History</span>
                  <span id="ch2-spark-readout">65.0 min</span>
                </div>
                <canvas id="ch2-sparkline" aria-label="Live sparkline of average commute time"></canvas>
              </div>

              <div class="narrator-card" id="ch2-narrator" aria-live="polite">
                <div class="narrator-title" id="ch2-narrator-stage">Stage 0 · Before Construction</div>
                <div id="ch2-narrator-text">
                  The express bridge is closed. Traffic splits cleanly 2,000 North and 2,000 South,
                  giving every commuter a predictable <strong>65.0 min</strong> drive.
                </div>
              </div>

              <div style="display: flex; flex-direction: column; gap: 9px;">
                <button
                  type="button"
                  class="lever-switch"
                  id="ch2-bridge-switch"
                  aria-pressed="false"
                  style="width: 100%; justify-content: flex-start;"
                >
                  <span class="lever-track"><span class="lever-knob"></span></span>
                  <span id="ch2-bridge-label">Build Express Bridge (A → B, 0 min)</span>
                </button>

                <button
                  type="button"
                  class="mech-btn is-ink"
                  id="ch2-rebel-btn"
                  disabled
                  style="width: 100%;"
                >
                  Open Bridge to Test Solo Switch
                </button>
              </div>

              <div class="switch-back-result" id="ch2-rebel-result">
                <strong>You tried HOME → A → WORK alone:</strong><br />
                North Bridge (40 min) + Highway (45 min) = <strong>85.0 min</strong>!<br />
                That's <strong>+5 min slower</strong> than staying on the 80-min shortcut. Nobody can escape unilaterally.
              </div>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch2-route-breakdown" class="mono" style="font-size: 12px;">
              Top: 2,000 (65m) · Shortcut: 0 (closed) · Bottom: 2,000 (65m)
            </span>
            <span style="font-size: 12.5px;">Tip: Flip the bridge off &amp; on again to replay the cascade.</span>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <div class="prose-note is-alert">
          <strong>Why can't drivers just agree to ignore the shortcut?</strong> Because traffic has
          no group chat. Once all 4,000 cars are jammed onto <span class="mono">HOME → A → B → WORK</span>
          at <strong>80 minutes</strong>, every single driver checks the alternatives and sees
          <span class="mono">40 + 45 = 85 minutes</span>. Switching back punishes you personally by
          another 5 minutes! The city is locked in a worse Nash Equilibrium.
        </div>
        <p>
          In 1968, German mathematician <strong>Dietrich Braess</strong> worked out this exact
          example. Adding a zero-cost road acted like a magnet. It pulled commuters off the
          uncongested highways and funneled <em>everyone</em> through <em>both</em> narrow bridges
          at once.
        </p>
      </div>
    </section>
  `;
}

export function initChapter2(): void {
  const canvasEl = document.getElementById('ch2-canvas') as HTMLCanvasElement | null;
  const sparkEl = document.getElementById('ch2-sparkline') as HTMLCanvasElement | null;
  const bridgeSwitch = document.getElementById('ch2-bridge-switch') as HTMLButtonElement | null;
  const bridgeLabel = document.getElementById('ch2-bridge-label');
  const rebelBtn = document.getElementById('ch2-rebel-btn') as HTMLButtonElement | null;
  const rebelResult = document.getElementById('ch2-rebel-result');
  const avgPill = document.getElementById('ch2-avg-pill');
  const shortcutPill = document.getElementById('ch2-shortcut-flow-pill');
  const sparkReadout = document.getElementById('ch2-spark-readout');
  const narratorCard = document.getElementById('ch2-narrator');
  const narratorStage = document.getElementById('ch2-narrator-stage');
  const narratorText = document.getElementById('ch2-narrator-text');
  const routeBreakdown = document.getElementById('ch2-route-breakdown');
  const dotEl = document.getElementById('ch2-dot');

  if (!canvasEl || !sparkEl || !bridgeSwitch || !rebelBtn) return;

  const network = createClassicDiamond({ totalCars: 4000, shortcutOpen: false, shortcutTime: 0 });
  let pathFlows: Record<string, number> = {
    'SA>AT': 2000,
    'SB>BT': 2000,
  };
  let bridgeOpen = false;
  let rebelActive = false;

  const historyAvg: number[] = Array(90).fill(65);
  const historyShortcut: Array<number | null> = Array(90).fill(null);
  let sampleAccum = 0;
  let lastUiUpdate = 0;

  const evalCurrent = () => evaluatePathFlows(network, enumerateOpenPaths(network), pathFlows);

  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 350,
    showFormulas: true,
    showFlowCounts: true,
    isEdgeInteractive: (edge) => edge.id === 'AB',
    onEdgeClick: (edge) => {
      if (edge.id === 'AB') toggleBridge();
    },
  });

  const drawSparkline = () => {
    const ctx = sparkEl.getContext('2d');
    if (!ctx) return;
    const rect = sparkEl.getBoundingClientRect();
    const w = Math.max(180, Math.floor(rect.width || 240));
    const h = 106;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (sparkEl.width !== Math.floor(w * dpr) || sparkEl.height !== Math.floor(h * dpr)) {
      sparkEl.width = Math.floor(w * dpr);
      sparkEl.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padL = 30;
    const padR = 10;
    const padT = 10;
    const padB = 14;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const minY = 38;
    const maxY = 86;

    const toY = (val: number) => padT + plotH * (1 - (val - minY) / (maxY - minY));
    const toX = (idx: number) => padL + (idx / (historyAvg.length - 1)) * plotW;

    const ticks = [45, 65, 80];
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const tv of ticks) {
      const y = toY(tv);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.strokeStyle = tv === 65 ? 'rgba(46, 125, 98, 0.5)' : 'rgba(29, 35, 39, 0.1)';
      ctx.lineWidth = tv === 65 ? 1.25 : 1;
      if (tv === 65) ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = tv === 65 ? '#2E7D62' : '#7E878E';
      ctx.fillText(`${tv}m`, padL - 5, y);
    }

    const baseY = toY(65);

    ctx.beginPath();
    ctx.moveTo(toX(0), baseY);
    for (let i = 0; i < historyAvg.length; i++) {
      ctx.lineTo(toX(i), Math.min(baseY, toY(historyAvg[i])));
    }
    ctx.lineTo(toX(historyAvg.length - 1), baseY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(217, 78, 52, 0.16)';
    ctx.fill();

    ctx.beginPath();
    let started = false;
    for (let i = 0; i < historyShortcut.length; i++) {
      const v = historyShortcut[i];
      if (v === null) {
        started = false;
        continue;
      }
      const x = toX(i);
      const y = toY(v);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = 'rgba(44, 82, 112, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    for (let i = 0; i < historyAvg.length; i++) {
      const x = toX(i);
      const y = toY(historyAvg[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const latest = historyAvg[historyAvg.length - 1];
    const lineColor = latest > 67 ? '#D94E34' : '#2E7D62';
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const lx = toX(historyAvg.length - 1);
    const ly = toY(latest);
    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();
    ctx.strokeStyle = '#FAF7F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (historyShortcut.some((v) => v !== null)) {
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lyLeg = padT + 4;
      ctx.strokeStyle = 'rgba(44, 82, 112, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(padL + 6, lyLeg);
      ctx.lineTo(padL + 20, lyLeg);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#2C5270';
      ctx.fillText('Shortcut time', padL + 24, lyLeg + 0.5);
    }

    ctx.restore();
  };

  const updateUI = (force = false) => {
    const now = performance.now();
    if (!force && now - lastUiUpdate < 65) return;
    lastUiUpdate = now;

    const res = evalCurrent();
    const avg = res.avgTravelTime;
    const abFlow = Math.round(res.edgeFlows['AB'] ?? 0);
    const topFlow = Math.round(pathFlows['SA>AT'] ?? 0);
    const botFlow = Math.round(pathFlows['SB>BT'] ?? 0);
    const topPf = res.pathFlows.find((p) => p.path.id === 'SA>AT');
    const botPf = res.pathFlows.find((p) => p.path.id === 'SB>BT');
    const zigPf = res.pathFlows.find((p) => p.path.id === 'SA>AB>BT');

    if (avgPill) {
      avgPill.innerHTML = `Avg Commute: <strong>${avg.toFixed(1)} min</strong>`;
      avgPill.className =
        avg > 70
          ? 'metric-pill is-terracotta'
          : avg > 66
          ? 'metric-pill is-amber'
          : 'metric-pill is-sage';
    }
    if (shortcutPill) {
      shortcutPill.innerHTML = `Using Shortcut: <strong>${abFlow.toLocaleString()} / 4,000</strong>`;
      shortcutPill.className =
        abFlow > 2800
          ? 'metric-pill is-terracotta'
          : abFlow > 50
          ? 'metric-pill is-amber'
          : 'metric-pill';
    }
    if (sparkReadout) {
      sparkReadout.textContent = `${avg.toFixed(1)} min`;
      sparkReadout.style.color = avg > 67 ? 'var(--terracotta)' : 'var(--sage)';
    }
    if (dotEl) {
      dotEl.className =
        avg > 70 ? 'plate-code-dot is-alert' : bridgeOpen ? 'plate-code-dot is-amber' : 'plate-code-dot';
    }

    if (routeBreakdown) {
      const tStr = topPf ? `${topPf.travelTime.toFixed(0)}m` : 'closed';
      const bStr = botPf ? `${botPf.travelTime.toFixed(0)}m` : 'closed';
      const zStr = zigPf ? `${zigPf.travelTime.toFixed(0)}m` : 'closed';
      routeBreakdown.textContent = `Top: ${topFlow.toLocaleString()} (${tStr}) · Shortcut: ${abFlow.toLocaleString()} (${zStr}) · Bottom: ${botFlow.toLocaleString()} (${bStr})`;
    }

    if (narratorCard && narratorStage && narratorText) {
      if (!bridgeOpen) {
        narratorCard.className = 'narrator-card';
        narratorStage.textContent = 'Stage 0 · Before Construction';
        narratorText.innerHTML =
          'The express bridge is closed. Traffic splits evenly at 2,000 / 2,000, keeping every commute at a calm <strong>65.0 min</strong>.';
      } else if (abFlow < 1500) {
        const zTime = zigPf ? zigPf.travelTime.toFixed(1) : '45.0';
        narratorCard.className = 'narrator-card is-amber';
        narratorStage.textContent = 'Stage 1 · Early Pioneers Celebrate!';
        narratorText.innerHTML = `First switchers discover <span class="mono">HOME → A → B → WORK</span> and race across in <strong>${zTime} min</strong>! Word spreads fast…`;
      } else if (abFlow < 3750) {
        narratorCard.className = 'narrator-card is-amber';
        narratorStage.textContent = 'Stage 2 · The Cascade';
        narratorText.innerHTML = `Commuters abandon both wide highways and pile onto <em>both</em> narrow bridges. Average commute blows past 65 min toward <strong>${avg.toFixed(1)} min</strong>!`;
      } else {
        narratorCard.className = 'narrator-card is-terracotta';
        narratorStage.textContent = 'Stage 3 · Trapped at 80 Minutes';
        narratorText.innerHTML =
          'All 4,000 drivers now cram through both narrow bridges: <strong>40 + 0 + 40 = 80.0 min</strong>. Every single commuter is now <strong>15 minutes worse off</strong>.';
      }
    }

    const trapped = bridgeOpen && abFlow >= 3600;
    rebelBtn.disabled = !trapped;
    if (!trapped) {
      if (rebelActive) {
        rebelActive = false;
        view.clearRebelCar();
        rebelResult?.classList.remove('is-visible');
      }
      rebelBtn.textContent = bridgeOpen
        ? 'Waiting for traffic to lock in…'
        : 'Open Bridge to Test Solo Switch';
    } else if (!rebelActive) {
      rebelBtn.textContent = 'Try Switching Back! (1 Solo Driver)';
    }

    drawSparkline();
  };

  const toggleBridge = () => {
    bridgeOpen = !bridgeOpen;
    const abEdge = network.edges.find((e) => e.id === 'AB')!;
    abEdge.open = bridgeOpen;
    bridgeSwitch.setAttribute('aria-pressed', String(bridgeOpen));

    if (bridgeOpen) {
      pathFlows = {
        'SA>AT': 1880,
        'SB>BT': 1880,
        'SA>AB>BT': 240,
      };
      if (bridgeLabel) bridgeLabel.textContent = 'Express Bridge OPEN (Click to Demolish)';
    } else {
      pathFlows = {
        'SA>AT': 2000,
        'SB>BT': 2000,
      };
      rebelActive = false;
      view.clearRebelCar();
      rebelResult?.classList.remove('is-visible');
      rebelBtn.textContent = 'Try Switching Back! (1 Solo Driver)';
      if (bridgeLabel) bridgeLabel.textContent = 'Build Express Bridge (A → B, 0 min)';
    }

    view.setState(network, evalCurrent());
    updateUI(true);
  };

  bridgeSwitch.addEventListener('click', toggleBridge);

  rebelBtn.addEventListener('click', () => {
    rebelActive = !rebelActive;
    if (rebelActive) {
      view.launchRebelCar(['SA', 'AT'], 'YOU: 85m!');
      rebelResult?.classList.add('is-visible');
      rebelBtn.textContent = 'Hide Solo Rebel Test';
    } else {
      view.clearRebelCar();
      rebelResult?.classList.remove('is-visible');
      rebelBtn.textContent = 'Try Switching Back! (1 Solo Driver)';
    }
  });

  view.setOnTick((dt) => {
    pathFlows = stepSelfishDynamics(network, pathFlows, dt, 0.92);
    const res = evalCurrent();
    view.setState(network, res);

    sampleAccum += dt;
    if (sampleAccum >= 0.08) {
      sampleAccum = 0;
      historyAvg.push(res.avgTravelTime);
      if (historyAvg.length > 90) historyAvg.shift();
      const zig = res.pathFlows.find((p) => p.path.id === 'SA>AB>BT');
      historyShortcut.push(bridgeOpen && zig ? zig.travelTime : null);
      if (historyShortcut.length > 90) historyShortcut.shift();
    }

    updateUI(false);
  });

  updateUI(true);
}

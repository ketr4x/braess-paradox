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
        <span class="transit-bullet is-terracotta">2</span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Why stay on the shortcut?</h2>
        <p>Now suppose the city connects junction <strong>A</strong> to junction <strong>B</strong>
          with a one-way, zero-minute shortcut. On the first morning, every driver still spends
          45 minutes on a highway, so the shortcut looks like an easy win.</p>
        <p>Imagine you’re the first commuter to try it. You cross the north bridge (20 minutes), zip
          from A to B (0 minutes), and take the south bridge (20 minutes), skipping both highways for
          a <strong>40-minute</strong> commute. Yet once everyone else does the same math, each
          bridge swells to 40 minutes and the trip climbs to 80. Why doesn’t anyone switch back?</p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="ch2-layout">
            <div class="plate-canvas-stage">
              <canvas id="ch2-canvas" aria-label="Chapter 2 Braess paradox shortcut migration diagram"></canvas>
            </div>

            <div class="ch2-telemetry">
              <div class="sparkline-box">
                <div class="sparkline-header">
                  <span>Average commute</span>
                  <span id="ch2-spark-readout">80.0 min</span>
                </div>
                <canvas id="ch2-sparkline" aria-label="Live sparkline of average commute time"></canvas>
              </div>

              <div class="narrator" aria-live="polite">
                <p id="ch2-narrator-text"></p>
                <p id="ch2-rebel-result" hidden>
                  Your blue car spends 40 minutes on the bridge and 45 on the highway.
                  That’s <strong>85 minutes</strong>, five more than the shortcut.
                </p>
              </div>

              <div class="bridge-actions">
                <button type="button" class="mech-btn is-ink" id="ch2-rebel-btn">
                  Try the old route
                </button>
                <button type="button" class="mech-btn is-subtle" id="ch2-bridge-switch">
                  Close the shortcut
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <p>Taking the shortcut is what game theorists call a <em>dominant strategy</em>. Even if
          every car in town crowds onto the north bridge, it takes 40 minutes, which still beats the
          45-minute south highway. In the same way, the south bridge never takes longer than the
          45-minute north highway. Whatever the other 3,999 drivers do, you save time by crossing
          both bridges and using the shortcut.</p>
        <p>That makes the morning rush a 4,000-player <strong>Prisoner’s Dilemma</strong>. Everyone
          would get to work sooner if nobody used the shortcut: 65 minutes instead of 80. But each
          driver, taken alone, does better by using it. Before the shortcut, each car slowed down
          one bridge. Now each car slows down both. No one can undo that by switching alone, so
          everyone stays at 80 minutes until the shortcut closes and the whole crowd moves back
          together.</p>
        <p>The German mathematician Dietrich Braess described this effect in 1968. The 4,000-driver
          version here, with 45-minute highways and T/100 bridges, is a modern textbook example that
          shows the same mechanism with round numbers.</p>
      </div>
    </section>
  `;
}

export function initChapter2(): void {
  const canvasEl = document.getElementById('ch2-canvas') as HTMLCanvasElement | null;
  const sparkEl = document.getElementById('ch2-sparkline') as HTMLCanvasElement | null;
  const bridgeSwitch = document.getElementById('ch2-bridge-switch') as HTMLButtonElement | null;
  const rebelBtn = document.getElementById('ch2-rebel-btn') as HTMLButtonElement | null;
  const rebelResult = document.getElementById('ch2-rebel-result');
  const sparkReadout = document.getElementById('ch2-spark-readout');
  const narratorText = document.getElementById('ch2-narrator-text');

  if (!canvasEl || !sparkEl || !bridgeSwitch || !rebelBtn) return;

  const network = createClassicDiamond({ totalCars: 4000, shortcutOpen: true, shortcutTime: 0 });
  let pathFlows: Record<string, number> = {
    'SA>AT': 2000,
    'SB>BT': 2000,
  };
  let bridgeOpen = true;
  let settled = false;
  let rebelActive = false;

  const historyAvg: number[] = Array(90).fill(65);
  const historyShortcut: Array<number | null> = Array(90).fill(null);
  let sampleAccum = 0;
  let lastUiUpdate = 0;

  const evalCurrent = () => evaluatePathFlows(network, enumerateOpenPaths(network), pathFlows);

  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 350,
    showFormulas: false,
    showFlowCounts: false,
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
    const h = 114;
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
    const padT = 22;
    const padB = 12;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const minY = 38;
    const maxY = 86;

    const toY = (val: number) => padT + plotH * (1 - (val - minY) / (maxY - minY));
    const toX = (idx: number) => padL + (idx / (historyAvg.length - 1)) * plotW;

    const ticks = [45, 65, 80];
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const tv of ticks) {
      const y = toY(tv);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.strokeStyle = tv === 65 ? 'rgba(46, 125, 98, 0.55)' : 'rgba(29, 35, 39, 0.13)';
      ctx.lineWidth = tv === 65 ? 1.25 : 1;
      if (tv === 65) ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = tv === 65 ? '#266852' : '#525C65';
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
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lyLeg = 9;
      ctx.strokeStyle = 'rgba(44, 82, 112, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(padL + 2, lyLeg);
      ctx.lineTo(padL + 16, lyLeg);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#2C5270';
      ctx.fillText('Shortcut time', padL + 21, lyLeg + 0.5);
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
    if (sparkReadout) {
      sparkReadout.textContent = `${avg.toFixed(1)} min`;
      sparkReadout.style.color = avg > 67 ? 'var(--terracotta-text)' : 'var(--sage)';
    }

    settled = abFlow === network.totalCars;
    const message = !bridgeOpen ? 'Both routes take 65 minutes.'
      : abFlow < 1500 ? 'The first drivers save time by skipping both highways.'
      : !settled ? 'Each new driver on the shortcut adds traffic to both bridges.'
      : 'All 4,000 drivers take the shortcut. Press “Try the old route” to send one car back.';
    if (narratorText && narratorText.textContent !== message) narratorText.textContent = message;
    rebelBtn.hidden = !settled;

    drawSparkline();
  };

  const toggleBridge = () => {
    bridgeOpen = !bridgeOpen;
    const abEdge = network.edges.find((e) => e.id === 'AB')!;
    abEdge.open = bridgeOpen;
    sampleAccum = 0;

    historyAvg.fill(65);
    historyShortcut.fill(null);
    if (bridgeOpen) {
      bridgeSwitch.textContent = 'Close the shortcut';
    } else {
      pathFlows = {
        'SA>AT': 2000,
        'SB>BT': 2000,
      };
      rebelActive = false;
      view.clearRebelCar();
      if (rebelResult) rebelResult.hidden = true;
      if (narratorText) narratorText.hidden = false;
      rebelBtn.textContent = 'Try the old route';
      bridgeSwitch.textContent = 'Open the shortcut';
    }

    view.setState(network, evalCurrent());
    updateUI(true);
  };

  bridgeSwitch.addEventListener('click', toggleBridge);

  rebelBtn.addEventListener('click', () => {
    rebelActive = !rebelActive;
    if (rebelResult) rebelResult.hidden = !rebelActive;
    if (narratorText) narratorText.hidden = rebelActive;
    if (rebelActive) {
      view.launchRebelCar(['SA', 'AT']);
      rebelBtn.textContent = 'Return to the shortcut';
    } else {
      view.clearRebelCar();
      rebelBtn.textContent = 'Try the old route';
    }
  });

  const sample = () => {
    const res = evalCurrent();
    historyAvg.shift();
    historyAvg.push(res.avgTravelTime);
    historyShortcut.shift();
    historyShortcut.push(res.pathFlows.find(p => p.path.id === 'SA>AB>BT')?.travelTime ?? null);
  };

  // Start at equilibrium with a trace of how traffic got there. Reopening replays it.
  for (let i = 0; i < historyAvg.length; i++) {
    sample();
    pathFlows = stepSelfishDynamics(network, pathFlows, 0.08, 0.92);
    if (Math.round(pathFlows['SA>AB>BT']) === network.totalCars) break;
  }
  sample();
  view.setState(network, evalCurrent());

  view.setOnTick((dt) => {
    if (!bridgeOpen || settled) return;
    pathFlows = stepSelfishDynamics(network, pathFlows, dt, 0.92);
    view.setState(network, evalCurrent());
    const reachedEnd = Math.round(pathFlows['SA>AB>BT']) === network.totalCars;
    sampleAccum += dt;
    if (sampleAccum >= 0.08 || reachedEnd) {
      sampleAccum = 0;
      sample();
    }
    updateUI(reachedEnd);
  });

  new ResizeObserver(drawSparkline).observe(sparkEl);
  updateUI(true);
}

import {
  createClassicDiamond,
  enumerateOpenPaths,
  evaluatePathFlows,
  RoadEdge,
  stepSelfishDynamics,
} from '../sim/networkSolver';
import { TransitNetworkCanvas } from '../sim/networkCanvas';

export function renderChapter1(): string {
  return `
    <section class="chapter-section" id="ch1">
      <div class="chapter-divider">
        <span class="chapter-tag">
          <span class="transit-bullet is-sage">1</span>
          Chapter One · The Two-Route City
        </span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">How Selfish Drivers Find Balance</h2>
        <p class="chapter-lead">
          Before we break traffic, let's see why it usually works. Imagine a small commuter town
          where <strong>4,000 drivers</strong> leave <strong>HOME</strong> at 8:00 AM sharp, all
          heading to <strong>WORK</strong>.
        </p>
        <p>
          They have two mirror-image routes across town, each combining one <strong>wide six-lane
          highway</strong> (always a steady <span class="inline-chip">45 min</span>, no matter how
          many cars use it) and one <strong>narrow river bridge</strong> whose travel time grows
          with congestion: <span class="inline-chip">T / 100 min</span> for <span class="mono">T</span>
          cars. Put 1,000 cars on a bridge and it takes 10 minutes; cram 4,000 cars onto it and it
          crawls to 40 minutes.
        </p>
        <p>
          Drag the split slider below to send more commuters North or South, or switch on
          <strong>Let Drivers Decide</strong> to watch commuters balance the network on their own.
          Click or hover any road to inspect its math.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot" id="ch1-dot"></span>
              PLATE 01 · SELFISH EQUILIBRIUM · 2 ROUTES
            </span>
            <div class="plate-metrics">
              <span class="metric-pill" id="ch1-top-pill">
                North: <strong>65.0 min</strong>
              </span>
              <span class="metric-pill" id="ch1-bot-pill">
                South: <strong>65.0 min</strong>
              </span>
              <span class="metric-pill is-sage" id="ch1-avg-pill">
                Avg: <strong>65.0 min</strong>
              </span>
            </div>
          </div>

          <div class="inspector-strip" id="ch1-inspector">
            <span>
              <strong>Road Inspector:</strong> Hover or click any road segment to inspect its formula and live traffic.
            </span>
            <span class="inspector-formula" id="ch1-inspector-formula">N = 4,000 commuters</span>
          </div>

          <div class="plate-canvas-stage" style="height: 310px;">
            <canvas id="ch1-canvas" aria-label="Chapter 1 two-route traffic equilibrium diagram"></canvas>
          </div>

          <div class="plate-controls">
            <div class="slider-group">
              <div class="slider-label-row">
                <label for="ch1-split-slider">Route Split (North vs. South)</label>
                <span class="slider-value" id="ch1-split-value">3,200 North · 800 South</span>
              </div>
              <input
                type="range"
                id="ch1-split-slider"
                class="transit-slider"
                min="0"
                max="4000"
                step="50"
                value="3200"
              />
            </div>

            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
              <button
                type="button"
                class="lever-switch is-sage-switch"
                id="ch1-auto-switch"
                aria-pressed="false"
              >
                <span class="lever-track"><span class="lever-knob"></span></span>
                <span>Let Drivers Decide</span>
              </button>
              <button type="button" class="mech-btn is-subtle" id="ch1-unbalance-btn">
                Jam North (85 / 15)
              </button>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch1-status-text" aria-live="polite">
              North is crowded (<strong>77 min</strong>) while South zips by (<strong>53 min</strong>). Flip "Let Drivers Decide" to watch commuters switch!
            </span>
            <span class="mono" style="font-size: 12px;" id="ch1-eq-tag">UNBALANCED</span>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <div class="prose-note is-good">
          <strong>Nash Equilibrium (in plain English):</strong> At a 2,000 / 2,000 split, both
          routes take exactly <strong>65 minutes</strong> (<span class="mono">2000/100 + 45</span>).
          No driver gains anything by switching, since moving to the other bridge only slows it down.
          Nobody planned this, yet pure self-interest landed on the <em>fastest possible</em> split
          for the whole town.
        </div>
        <p>
          It feels reassuring, right? Free choice + more asphalt should always make cities faster.
          Which brings us to the mayor's big ribbon-cutting ceremony.
        </p>
      </div>
    </section>
  `;
}

export function initChapter1(): void {
  const canvasEl = document.getElementById('ch1-canvas') as HTMLCanvasElement | null;
  const slider = document.getElementById('ch1-split-slider') as HTMLInputElement | null;
  const splitValueEl = document.getElementById('ch1-split-value');
  const autoSwitch = document.getElementById('ch1-auto-switch') as HTMLButtonElement | null;
  const unbalanceBtn = document.getElementById('ch1-unbalance-btn') as HTMLButtonElement | null;
  const topPill = document.getElementById('ch1-top-pill');
  const botPill = document.getElementById('ch1-bot-pill');
  const avgPill = document.getElementById('ch1-avg-pill');
  const statusText = document.getElementById('ch1-status-text');
  const eqTag = document.getElementById('ch1-eq-tag');
  const dotEl = document.getElementById('ch1-dot');
  const inspectorEl = document.getElementById('ch1-inspector');
  const inspectorFormulaEl = document.getElementById('ch1-inspector-formula');

  if (!canvasEl || !slider || !autoSwitch) return;

  const network = createClassicDiamond({ totalCars: 4000, shortcutOpen: false });
  network.edges = network.edges.filter((e) => e.id !== 'AB');

  let pathFlows: Record<string, number> = {
    'SA>AT': 3200,
    'SB>BT': 800,
  };
  let autoMode = false;
  let hoveredEdge: RoadEdge | null = null;
  let selectedEdge: RoadEdge | null = null;
  let lastUiUpdate = 0;

  const evalCurrent = () => evaluatePathFlows(network, enumerateOpenPaths(network), pathFlows);

  const renderInspector = () => {
    const edge = hoveredEdge ?? selectedEdge;
    if (!inspectorEl || !inspectorFormulaEl) return;
    const res = evalCurrent();
    if (!edge) {
      inspectorEl.firstElementChild!.innerHTML =
        '<strong>Road Inspector:</strong> Hover or click any road segment to inspect its formula and live traffic.';
      inspectorFormulaEl.textContent = 'N = 4,000 commuters';
      return;
    }
    const st = res.edgeStates[edge.id];
    const flow = Math.round(st.flow);
    const tt = st.travelTime.toFixed(1);
    const desc =
      edge.kind === 'bridge'
        ? `Narrow bridge: every 100 cars adds +1 min.`
        : `Wide highway: steady 45 min regardless of traffic.`;
    inspectorEl.firstElementChild!.innerHTML = `<strong>${edge.label}:</strong> ${desc}`;
    inspectorFormulaEl.textContent = `${edge.formulaLabel} · ${flow.toLocaleString()} cars → ${tt} min`;
  };

  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 310,
    showFormulas: true,
    showFlowCounts: true,
    onEdgeHover: (edge) => {
      hoveredEdge = edge;
      renderInspector();
    },
    onEdgeClick: (edge) => {
      selectedEdge = selectedEdge?.id === edge.id ? null : edge;
      view.setSelectedEdge(selectedEdge?.id ?? null);
      renderInspector();
    },
  });

  const updateUI = (force = false) => {
    const now = performance.now();
    if (!force && now - lastUiUpdate < 55) return;
    lastUiUpdate = now;

    const res = evalCurrent();
    const topFlow = Math.round(pathFlows['SA>AT'] ?? 0);
    const botFlow = Math.round(pathFlows['SB>BT'] ?? 0);
    const topPf = res.pathFlows.find((p) => p.path.id === 'SA>AT');
    const botPf = res.pathFlows.find((p) => p.path.id === 'SB>BT');
    const topT = topPf?.travelTime ?? 65;
    const botT = botPf?.travelTime ?? 65;
    const avgT = res.avgTravelTime;

    slider.value = String(topFlow);
    if (splitValueEl) {
      splitValueEl.textContent = `${topFlow.toLocaleString()} North · ${botFlow.toLocaleString()} South`;
    }

    if (topPill) {
      topPill.innerHTML = `North: <strong>${topT.toFixed(1)} min</strong>`;
      topPill.className =
        topT > 69 ? 'metric-pill is-terracotta' : topT < 61 ? 'metric-pill is-sage' : 'metric-pill';
    }
    if (botPill) {
      botPill.innerHTML = `South: <strong>${botT.toFixed(1)} min</strong>`;
      botPill.className =
        botT > 69 ? 'metric-pill is-terracotta' : botT < 61 ? 'metric-pill is-sage' : 'metric-pill';
    }
    if (avgPill) {
      avgPill.innerHTML = `Avg: <strong>${avgT.toFixed(1)} min</strong>`;
      avgPill.className = avgT <= 65.5 ? 'metric-pill is-sage' : 'metric-pill is-amber';
    }

    const balanced = Math.abs(topT - botT) < 0.6;
    if (dotEl) {
      dotEl.className = balanced ? 'plate-code-dot' : 'plate-code-dot is-amber';
    }
    if (eqTag) {
      eqTag.textContent = balanced ? 'NASH EQUILIBRIUM ✓' : 'UNBALANCED';
      eqTag.style.color = balanced ? 'var(--sage)' : 'var(--amber)';
    }
    if (statusText) {
      if (balanced) {
        statusText.innerHTML =
          'Balanced! Both North and South take <strong>65.0 min</strong>, so nobody can save time by switching.';
      } else if (topT > botT) {
        statusText.innerHTML = autoMode
          ? `Drivers are fleeing the crowded North bridge (<strong>${topT.toFixed(1)} min</strong>) for the faster South route (<strong>${botT.toFixed(1)} min</strong>)…`
          : `North is jammed (<strong>${topT.toFixed(1)} min</strong>) while South flows faster (<strong>${botT.toFixed(1)} min</strong>). Flip <strong>Let Drivers Decide</strong> to watch them equalize.`;
      } else {
        statusText.innerHTML = autoMode
          ? `Drivers are shifting from South (<strong>${botT.toFixed(1)} min</strong>) toward the emptier North bridge (<strong>${topT.toFixed(1)} min</strong>)…`
          : `South is jammed (<strong>${botT.toFixed(1)} min</strong>) while North is faster (<strong>${topT.toFixed(1)} min</strong>). Flip <strong>Let Drivers Decide</strong> to watch them equalize.`;
      }
    }

    if (hoveredEdge || selectedEdge) {
      renderInspector();
    }
  };

  slider.addEventListener('input', () => {
    const top = Number(slider.value);
    autoMode = false;
    autoSwitch.setAttribute('aria-pressed', 'false');
    pathFlows = { 'SA>AT': top, 'SB>BT': 4000 - top };
    view.setState(network, evalCurrent());
    updateUI(true);
  });

  autoSwitch.addEventListener('click', () => {
    autoMode = !autoMode;
    autoSwitch.setAttribute('aria-pressed', String(autoMode));
    updateUI(true);
  });

  unbalanceBtn?.addEventListener('click', () => {
    pathFlows = { 'SA>AT': 3400, 'SB>BT': 600 };
    view.setState(network, evalCurrent());
    updateUI(true);
  });

  view.setOnTick((dt) => {
    if (autoMode) {
      pathFlows = stepSelfishDynamics(network, pathFlows, dt, 1.15);
      view.setState(network, evalCurrent());
      updateUI(false);
    }
  });

  updateUI(true);
}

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
        <span class="transit-bullet is-sage">1</span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Why traffic balances itself</h2>
        <p>Start without the shortcut. Each morning, <strong>4,000 drivers</strong> leave
          <strong>HOME</strong> for <strong>WORK</strong>, and they can take either of two routes
          that mirror each other.</p>
        <p>Each route has one wide highway and one narrow river bridge. The highway always takes
          <strong>45 minutes</strong>, however many cars use it. The bridge slows down linearly with
          traffic: <strong>1 minute for every 100 cars</strong>. With 1,000 cars on it, a bridge
          takes 10 minutes. With all 4,000, it takes 40.</p>
        <p>Right now, 3,200 drivers are headed north and only 800 south. Which route would you pick?
          Drag the slider to change the split, or select a road to see how its time is worked out.
          Then turn on <strong>Let drivers decide</strong>.</p>
      </div>

      <div class="prose-col">
        <div class="inline-experiment">
          <div class="plate-canvas-stage">
            <canvas id="ch1-canvas" aria-label="Two routes from Home to Work, each with a highway and a bridge"></canvas>
          </div>

          <div class="inspector-strip" id="ch1-inspector">
            <span id="ch1-inspector-text" aria-live="polite"></span>
            <span class="inspector-formula" id="ch1-inspector-formula" aria-live="polite"></span>
            <details class="road-options" id="ch1-road-options">
              <summary>Inspect a road by name</summary>
              <div class="puzzle-road-bar" id="ch1-road-bar" role="group" aria-label="Select a road to inspect its travel time calculation"></div>
            </details>
          </div>
          <div class="plate-controls">
            <div class="slider-group">
              <div class="slider-label-row">
                <label for="ch1-split-slider">Drivers going north</label>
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
                <span>Let drivers decide</span>
              </button>
              <button type="button" class="mech-btn is-subtle" id="ch1-unbalance-btn">
                Make it lopsided
              </button>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch1-status-text" aria-live="polite"></span>
          </div>
        </div>
        <p>Whenever one route is faster, a few commuters switch over. Each switcher slows their new
          bridge slightly and eases the old one until both routes tie at 2,000 cars and
          <strong>20 + 45 = 65 minutes</strong>.</p>
        <p>At that even split, no driver can save time by switching alone. Game theorists call a
          point like this a <em>Nash equilibrium</em>. In this network, what is best for each driver
          is also best for the group: nobody coordinates, and the crowd still ends up with the
          lowest average commute two routes allow.</p>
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
  const statusText = document.getElementById('ch1-status-text');
  const inspectorTextEl = document.getElementById('ch1-inspector-text');
  const inspectorFormulaEl = document.getElementById('ch1-inspector-formula');
  const roadBarEl = document.getElementById('ch1-road-bar');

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

  const syncInspectorButtons = () => {
    if (!roadBarEl) return;
    roadBarEl.querySelectorAll<HTMLButtonElement>('[data-inspect-edge]').forEach((btn) => {
      const isActive = selectedEdge?.id === btn.dataset.inspectEdge;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.classList.toggle('is-active', isActive);
    });
  };

  const renderInspector = () => {
    const edge = hoveredEdge ?? selectedEdge;
    if (!inspectorTextEl || !inspectorFormulaEl) return;
    const res = evalCurrent();
    if (!edge) {
      inspectorTextEl.textContent = 'Select a road to see the calculation.';
      inspectorFormulaEl.textContent = '4,000 drivers';
      syncInspectorButtons();
      return;
    }
    const st = res.edgeStates[edge.id];
    const flow = Math.round(st.flow);
    const tt = st.travelTime.toFixed(1);
    const desc =
      edge.kind === 'bridge'
        ? `1 minute per 100 cars`
        : `45 minutes in any traffic`;
    inspectorTextEl.innerHTML = `<strong>${edge.label}:</strong> ${desc}`;
    inspectorFormulaEl.textContent = edge.kind === 'bridge'
      ? `${flow.toLocaleString()} ÷ 100 = ${tt} min`
      : `${flow.toLocaleString()} cars · ${tt} min`;
    syncInspectorButtons();
  };

  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 310,
    showFrame: false,
    showFormulas: false,
    showFlowCounts: false,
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

  if (roadBarEl) {
    roadBarEl.innerHTML = network.edges
      .map(
        (e) =>
          `<button type="button" class="puzzle-road-chip" data-inspect-edge="${e.id}" aria-pressed="false"><span>${e.label}</span></button>`
      )
      .join('');
    roadBarEl.querySelectorAll<HTMLButtonElement>('[data-inspect-edge]').forEach((btn) => {
      const edge = network.edges.find((e) => e.id === btn.dataset.inspectEdge) ?? null;
      btn.addEventListener('click', () => {
        selectedEdge = selectedEdge?.id === edge?.id ? null : edge;
        view.setSelectedEdge(selectedEdge?.id ?? null);
        renderInspector();
      });
      btn.addEventListener('focus', () => {
        hoveredEdge = edge;
        view.setSelectedEdge(edge?.id ?? null);
        renderInspector();
      });
      btn.addEventListener('blur', () => {
        hoveredEdge = null;
        view.setSelectedEdge(selectedEdge?.id ?? null);
        renderInspector();
      });
    });
  }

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

    slider.value = String(topFlow);
    if (splitValueEl) {
      splitValueEl.textContent = `${topFlow.toLocaleString()} North · ${botFlow.toLocaleString()} South`;
    }

    if (statusText) {
      const balanced = Math.abs(topT - botT) < 0.1;
      statusText.setAttribute('aria-live', autoMode && !balanced ? 'off' : 'polite');
      const totals = `North <strong>${topT.toFixed(1)} min</strong> · South <strong>${botT.toFixed(1)} min</strong>`;
      const status = balanced
        ? `${totals}. Both routes take the same time.`
        : `${totals}. ${topT < botT ? 'North' : 'South'} is ${Math.abs(topT - botT).toFixed(1)} min faster. Average ${res.avgTravelTime.toFixed(1)} min.`;
      if (statusText.innerHTML !== status) statusText.innerHTML = status;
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
    const northHeavy = (pathFlows['SA>AT'] ?? 2000) >= 3000;
    pathFlows = northHeavy
      ? { 'SA>AT': 800, 'SB>BT': 3200 }
      : { 'SA>AT': 3200, 'SB>BT': 800 };
    view.setState(network, evalCurrent());
    updateUI(true);
  });

  view.setOnTick((dt) => {
    if (autoMode && pathFlows['SA>AT'] !== 2000) {
      pathFlows = stepSelfishDynamics(network, pathFlows, dt, 1.15);
      const balanced = Math.abs(pathFlows['SA>AT'] - 2000) < 2;
      if (balanced) pathFlows = { 'SA>AT': 2000, 'SB>BT': 2000 };
      view.setState(network, evalCurrent());
      updateUI(balanced);
    }
  });

  renderInspector();
  updateUI(true);
}

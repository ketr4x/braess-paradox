import {
  createClassicDiamond,
  RoadEdge,
  solveEquilibrium,
} from '../sim/networkSolver';
import { TransitNetworkCanvas } from '../sim/networkCanvas';
import { iconPause, iconPlay, iconReset, iconStep } from '../ui/icons';

export function renderChapter5(): string {
  return `
    <section class="chapter-section" id="ch5">
      <div class="chapter-divider">
        <span class="chapter-tag">
          <span class="transit-bullet is-blue">5</span>
          Chapter Five · Free Transit Sandbox
        </span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Build, Demolish, Price &amp; Break Your Own City</h2>
        <p class="chapter-lead">
          Now the whole drafting table is yours. Toggle any road open or closed right on the map,
          slow down the shortcut to see when the paradox vanishes, slap on a congestion toll, or
          switch between <strong>Selfish Drivers</strong> and a <strong>Coordinated City</strong>.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot" id="sb-dot"></span>
              PLATE 05 · OPEN TRANSIT SANDBOX · LIVE SOLVER
            </span>
            <div class="plate-metrics">
              <div class="seg-control" role="group" aria-label="Sandbox routing mode">
                <button type="button" class="seg-btn is-active" id="sb-mode-nash" aria-pressed="true">Selfish (Nash)</button>
                <button type="button" class="seg-btn" id="sb-mode-opt" aria-pressed="false">Social Optimum</button>
              </div>
            </div>
          </div>

          <div class="sandbox-grid">
            <div style="display: flex; flex-direction: column;">
              <div class="plate-canvas-stage" style="height: 360px; flex: 1;">
                <canvas id="sb-canvas" aria-label="Interactive open transit sandbox network"></canvas>
              </div>
              <div class="plate-footer-bar" style="border-top: none;">
                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                  <button type="button" class="mech-btn is-subtle" id="sb-play-btn" aria-pressed="false" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconPause}<span>Pause Cars</span>
                  </button>
                  <button type="button" class="mech-btn is-subtle" id="sb-step-btn" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconStep}<span>Step Wave</span>
                  </button>
                  <button type="button" class="mech-btn is-subtle" id="sb-reset-btn" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconReset}<span>Reset</span>
                  </button>
                </div>
                <span class="mono" style="font-size: 11.5px; color: var(--ink-muted);" id="sb-hint" aria-live="polite">
                  Click any road to close / reopen
                </span>
              </div>
            </div>

            <div class="sandbox-panel">
              <div class="metric-compare-grid">
                <div class="metric-card">
                  <div class="metric-card-label">Selfish (Nash)</div>
                  <div class="metric-card-value" id="sb-nash-val" style="color: var(--terracotta);">80.0 min</div>
                </div>
                <div class="metric-card">
                  <div class="metric-card-label">Social Optimum</div>
                  <div class="metric-card-value" id="sb-opt-val" style="color: var(--sage);">64.7 min</div>
                </div>
                <div class="metric-card">
                  <div class="metric-card-label">Price of Anarchy</div>
                  <div class="metric-card-value" id="sb-poa-val">1.24×</div>
                </div>
                <div class="metric-card">
                  <div class="metric-card-label">Shortcut Flow</div>
                  <div class="metric-card-value" id="sb-flow-val">4,000</div>
                </div>
              </div>

              <div>
                <div class="clock-eyebrow" style="margin-bottom: 6px;">Roads (Click to Toggle)</div>
                <div class="road-toggle-grid" id="sb-road-toggles">
                  <button type="button" class="road-chip-btn" data-edge="SA"><span>HOME → A</span><span>OPEN</span></button>
                  <button type="button" class="road-chip-btn" data-edge="AT"><span>A → WORK</span><span>OPEN</span></button>
                  <button type="button" class="road-chip-btn" data-edge="SB"><span>HOME → B</span><span>OPEN</span></button>
                  <button type="button" class="road-chip-btn" data-edge="BT"><span>B → WORK</span><span>OPEN</span></button>
                  <button type="button" class="road-chip-btn is-shortcut" data-edge="AB"><span>Express Shortcut (A → B)</span><span>OPEN</span></button>
                </div>
              </div>

              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-n-slider">Commuters (N)</label>
                  <span class="slider-value" id="sb-n-val">4,000</span>
                </div>
                <input type="range" id="sb-n-slider" class="transit-slider" min="500" max="9500" step="100" value="4000" />
              </div>

              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-time-slider">Shortcut Travel Time</label>
                  <span class="slider-value" id="sb-time-val">0 min</span>
                </div>
                <input type="range" id="sb-time-slider" class="transit-slider" min="0" max="30" step="1" value="0" />
              </div>

              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-toll-slider">Shortcut Congestion Toll</label>
                  <span class="slider-value" id="sb-toll-val">0.0 min</span>
                </div>
                <input type="range" id="sb-toll-slider" class="transit-slider" min="0" max="35" step="0.5" value="0" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <div class="epilogue-box">
          <h2 style="font-size: 1.75rem; margin-bottom: 12px;">The Bigger Lesson</h2>
          <p>
            Every time a city proposes widening a highway by one more lane, or an engineer adds a
            faster shortcut to a power grid, data center, or supply chain, our intuition whispers:
            <em>"More capacity can never hurt."</em>
          </p>
          <p>
            Braess's Paradox is a sharp counterexample. Whenever independent agents chase their own
            shortest path (drivers at rush hour, packets across a network, or forces through steel
            springs), <strong>local self-interest can leave the whole system worse off</strong>.
            Sometimes the fastest road you can build is a park where a highway used to be.
          </p>

          <div class="clock-eyebrow" style="margin-top: 22px;">Further Reading &amp; Sources</div>
          <ul class="refs-list">
            <li>
              <strong>Dietrich Braess (1968):</strong> <em>"Über ein Paradoxon aus der Verkehrsplanung"</em>,
              Unternehmensforschung 12, 258–268 (translated in <em>Transportation Science</em>, 2005).
            </li>
            <li>
              <strong>Joel E. Cohen &amp; Paul Horowitz (1991):</strong> <em>"Paradoxical behaviour of mechanical and electrical networks"</em>,
              Nature 352, 699–701.
            </li>
            <li>
              <strong>Tim Roughgarden &amp; Éva Tardos (2002):</strong> <em>"How Bad is Selfish Routing?"</em>,
              Journal of the ACM 49(2), 236–259 (proving the 4/3 Price of Anarchy bound).
            </li>
            <li>
              <strong>Seoul Cheonggyecheon Restoration (2003–2005)</strong> &amp; <strong>NYC 42nd Street Earth Day Closure (1990):</strong>
              documented urban case studies in induced demand and counterintuitive road-diet speedups.
            </li>
          </ul>
        </div>
      </div>
    </section>
  `;
}

export function initChapter5(): void {
  const canvasEl = document.getElementById('sb-canvas') as HTMLCanvasElement | null;
  const nSlider = document.getElementById('sb-n-slider') as HTMLInputElement | null;
  const timeSlider = document.getElementById('sb-time-slider') as HTMLInputElement | null;
  const tollSlider = document.getElementById('sb-toll-slider') as HTMLInputElement | null;
  const nValEl = document.getElementById('sb-n-val');
  const timeValEl = document.getElementById('sb-time-val');
  const tollValEl = document.getElementById('sb-toll-val');
  const nashValEl = document.getElementById('sb-nash-val');
  const optValEl = document.getElementById('sb-opt-val');
  const poaValEl = document.getElementById('sb-poa-val');
  const flowValEl = document.getElementById('sb-flow-val');
  const dotEl = document.getElementById('sb-dot');
  const modeNashBtn = document.getElementById('sb-mode-nash');
  const modeOptBtn = document.getElementById('sb-mode-opt');
  const playBtn = document.getElementById('sb-play-btn');
  const stepBtn = document.getElementById('sb-step-btn');
  const resetBtn = document.getElementById('sb-reset-btn');
  const hintEl = document.getElementById('sb-hint');
  const roadToggles = document.querySelectorAll<HTMLButtonElement>('#sb-road-toggles [data-edge]');

  if (!canvasEl || !nSlider || !timeSlider || !tollSlider) return;

  let network = createClassicDiamond({
    totalCars: 4000,
    shortcutOpen: true,
    shortcutTime: 0,
    shortcutToll: 0,
  });

  let viewMode: 'nash' | 'optimum' = 'nash';
  let paused = false;

  const view = new TransitNetworkCanvas(canvasEl, network, solveEquilibrium(network, 'nash'), {
    height: 360,
    showFormulas: true,
    showFlowCounts: true,
    onEdgeClick: (edge: RoadEdge) => {
      edge.open = !edge.open;
      refresh();
    },
  });

  const refresh = () => {
    const ab = network.edges.find((e) => e.id === 'AB');
    if (ab) {
      const t = ab.b;
      const toll = ab.toll ?? 0;
      ab.formulaLabel = toll > 0 ? `${t}m + ${toll}m toll` : `${t} min`;
    }

    const nashRes = solveEquilibrium(network, 'nash', 200);
    const optRes = solveEquilibrium(network, 'optimum', 200);
    const displayed = viewMode === 'nash' ? nashRes : optRes;

    view.setState(network, displayed);

    if (nashValEl) {
      nashValEl.textContent = nashRes.connected ? `${nashRes.avgTravelTime.toFixed(1)} min` : 'CUT';
      nashValEl.style.color = !nashRes.connected
        ? 'var(--terracotta)'
        : nashRes.avgTravelTime > optRes.avgTravelTime + 2
        ? 'var(--terracotta)'
        : 'var(--sage)';
    }
    if (optValEl) {
      optValEl.textContent = optRes.connected ? `${optRes.avgTravelTime.toFixed(1)} min` : 'CUT';
      optValEl.style.color = optRes.connected ? 'var(--sage)' : 'var(--terracotta)';
    }
    if (poaValEl) {
      if (!nashRes.connected || !optRes.connected) {
        poaValEl.textContent = 'n/a';
        poaValEl.style.color = 'var(--ink-muted)';
      } else {
        const poa = nashRes.avgTravelTime / Math.max(0.01, optRes.avgTravelTime);
        poaValEl.textContent = `${poa.toFixed(2)}×`;
        poaValEl.style.color = poa > 1.05 ? 'var(--amber)' : 'var(--sage)';
      }
    }
    if (flowValEl) {
      flowValEl.textContent = Math.round(displayed.edgeFlows['AB'] ?? 0).toLocaleString();
    }
    if (dotEl) {
      dotEl.className = !nashRes.connected
        ? 'plate-code-dot is-alert'
        : nashRes.avgTravelTime > optRes.avgTravelTime + 2
        ? 'plate-code-dot is-alert'
        : 'plate-code-dot';
    }
    if (hintEl) {
      if (!nashRes.connected) {
        hintEl.textContent = 'Network disconnected, reopen a road';
        hintEl.style.color = 'var(--terracotta)';
      } else {
        const gap = nashRes.avgTravelTime - optRes.avgTravelTime;
        if (gap > 0.5) {
          hintEl.textContent = `Selfish penalty: +${gap.toFixed(1)} min vs. optimum`;
          hintEl.style.color = 'var(--terracotta)';
        } else {
          hintEl.textContent = 'Efficient: selfish routing matches optimum';
          hintEl.style.color = 'var(--sage)';
        }
      }
    }

    roadToggles.forEach((btn) => {
      const eid = btn.dataset.edge!;
      const edge = network.edges.find((e) => e.id === eid);
      if (!edge) return;
      btn.classList.toggle('is-closed', !edge.open);
      btn.setAttribute('aria-pressed', String(edge.open));
      const badge = btn.lastElementChild;
      if (badge) badge.textContent = edge.open ? 'OPEN' : 'CLOSED';
    });
  };

  roadToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const eid = btn.dataset.edge!;
      const edge = network.edges.find((e) => e.id === eid);
      if (!edge) return;
      edge.open = !edge.open;
      refresh();
    });
  });

  nSlider.addEventListener('input', () => {
    network.totalCars = Number(nSlider.value);
    if (nValEl) nValEl.textContent = network.totalCars.toLocaleString();
    refresh();
  });

  timeSlider.addEventListener('input', () => {
    const t = Number(timeSlider.value);
    const ab = network.edges.find((e) => e.id === 'AB');
    if (ab) ab.b = t;
    if (timeValEl) timeValEl.textContent = `${t} min`;
    refresh();
  });

  tollSlider.addEventListener('input', () => {
    const toll = Number(tollSlider.value);
    const ab = network.edges.find((e) => e.id === 'AB');
    if (ab) ab.toll = toll;
    if (tollValEl) tollValEl.textContent = `${toll.toFixed(1)} min`;
    refresh();
  });

  modeNashBtn?.addEventListener('click', () => {
    viewMode = 'nash';
    modeNashBtn.classList.add('is-active');
    modeNashBtn.setAttribute('aria-pressed', 'true');
    modeOptBtn?.classList.remove('is-active');
    modeOptBtn?.setAttribute('aria-pressed', 'false');
    refresh();
  });

  modeOptBtn?.addEventListener('click', () => {
    viewMode = 'optimum';
    modeOptBtn.classList.add('is-active');
    modeOptBtn.setAttribute('aria-pressed', 'true');
    modeNashBtn?.classList.remove('is-active');
    modeNashBtn?.setAttribute('aria-pressed', 'false');
    refresh();
  });

  playBtn?.addEventListener('click', () => {
    paused = !paused;
    view.setPaused(paused);
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.innerHTML = paused
      ? `${iconPlay}<span>Play Cars</span>`
      : `${iconPause}<span>Pause Cars</span>`;
  });

  stepBtn?.addEventListener('click', () => {
    if (!paused) {
      paused = true;
      view.setPaused(true);
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', 'true');
        playBtn.innerHTML = `${iconPlay}<span>Play Cars</span>`;
      }
    }
    view.stepFrame(0.14);
  });

  resetBtn?.addEventListener('click', () => {
    network = createClassicDiamond({
      totalCars: 4000,
      shortcutOpen: true,
      shortcutTime: 0,
      shortcutToll: 0,
    });
    viewMode = 'nash';
    modeNashBtn?.classList.add('is-active');
    modeNashBtn?.setAttribute('aria-pressed', 'true');
    modeOptBtn?.classList.remove('is-active');
    modeOptBtn?.setAttribute('aria-pressed', 'false');
    nSlider.value = '4000';
    timeSlider.value = '0';
    tollSlider.value = '0';
    if (nValEl) nValEl.textContent = '4,000';
    if (timeValEl) timeValEl.textContent = '0 min';
    if (tollValEl) tollValEl.textContent = '0.0 min';
    paused = false;
    view.setPaused(false);
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.innerHTML = `${iconPause}<span>Pause Cars</span>`;
    }
    refresh();
  });

  refresh();
}

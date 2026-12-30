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
        <span class="transit-bullet is-blue">5</span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Try it yourself</h2>
        <p>Here is the full five-road network to play with. Select any road on the map to close or
          reopen it. The sliders change the number of drivers, how slow the shortcut is, and the
          toll. Switch between <strong>Individual routes</strong> and <strong>Coordinated
          routes</strong> to see how a central dispatcher would split the same cars.</p>
        <p>Two things worth trying: with 4,000 drivers and the shortcut open, how slow does the
          shortcut have to get before the paradox disappears? And what happens when you add a toll
          in light traffic, where the shortcut was already helping?</p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <div class="seg-control" role="group" aria-label="Sandbox routing mode">
              <button type="button" class="seg-btn is-active" id="sb-mode-nash" aria-pressed="true">Individual routes</button>
              <button type="button" class="seg-btn" id="sb-mode-opt" aria-pressed="false">Coordinated routes</button>
            </div>
            <dl class="sandbox-stats">
              <div><dt>Individual</dt><dd id="sb-nash-val"></dd></div>
              <div><dt>Coordinated</dt><dd id="sb-opt-val"></dd></div>
              <div><dt>Price of anarchy</dt><dd id="sb-poa-val"></dd></div>
              <div><dt>On shortcut</dt><dd id="sb-flow-val"></dd></div>
            </dl>
          </div>

          <div class="sandbox-grid">
            <div style="display: flex; flex-direction: column;">
              <div class="plate-canvas-stage">
                <canvas id="sb-canvas" aria-label="Editable five-road network"></canvas>
              </div>
              <div class="plate-footer-bar" style="border-top: none;">
                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                  <button type="button" class="mech-btn is-subtle" id="sb-play-btn" aria-pressed="false" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconPause}<span>Pause</span>
                  </button>
                  <button type="button" class="mech-btn is-subtle" id="sb-step-btn" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconStep}<span>Step</span>
                  </button>
                  <button type="button" class="mech-btn is-subtle" id="sb-reset-btn" style="min-height: 36px; padding: 6px 12px; font-size: 13px;">
                    ${iconReset}<span>Reset</span>
                  </button>
                </div>
                <span class="mono" style="font-size: 11.5px; color: var(--ink-muted);" id="sb-hint" aria-live="polite">
                  Select a road to close or reopen it
                </span>
              </div>
            </div>

            <div class="sandbox-panel">
              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-n-slider">Drivers</label>
                  <span class="slider-value" id="sb-n-val">4,000</span>
                </div>
                <input type="range" id="sb-n-slider" class="transit-slider" min="500" max="9500" step="100" value="4000" />
              </div>

              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-time-slider">Shortcut travel time</label>
                  <span class="slider-value" id="sb-time-val">0 min</span>
                </div>
                <input type="range" id="sb-time-slider" class="transit-slider" min="0" max="30" step="1" value="0" />
              </div>

              <div class="slider-group">
                <div class="slider-label-row">
                  <label for="sb-toll-slider">Toll in equivalent minutes</label>
                  <span class="slider-value" id="sb-toll-val">0.0 min</span>
                </div>
                <input type="range" id="sb-toll-slider" class="transit-slider" min="0" max="35" step="0.5" value="0" />
              </div>
              <details class="road-options">
                <summary>Open or close roads by name</summary>
                <div class="road-toggle-grid" id="sb-road-toggles">
                  <button type="button" class="road-chip-btn" data-edge="SA"><span>HOME → A</span><span>Open</span></button>
                  <button type="button" class="road-chip-btn" data-edge="AT"><span>A → WORK</span><span>Open</span></button>
                  <button type="button" class="road-chip-btn" data-edge="SB"><span>HOME → B</span><span>Open</span></button>
                  <button type="button" class="road-chip-btn" data-edge="BT"><span>B → WORK</span><span>Open</span></button>
                  <button type="button" class="road-chip-btn is-shortcut" data-edge="AB"><span>Shortcut (A → B)</span><span>Open</span></button>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <div class="epilogue">
          <p>Go back to the <a href="#hero">first morning</a>. If you were the only commuter to take
            the new shortcut, you really would save 25 minutes. The trouble is that 3,999 other
            drivers were doing the exact same arithmetic, and none of them had a reason to stop.</p>
          <p>Braess’s paradox depends on the shape of the network, the traffic volume, shared
            bottlenecks that slow down under load, and travelers who pick their own fastest path
            without paying for the delay they add to others. The same equilibrium mathematics also
            appears in Cohen and Horowitz’s springs, in some electrical circuits, and in data moving
            across the internet.</p>
          <p>When each driver pays only for their own trip, a toll or a closed road can do more for
            the morning commute than a new road.</p>
          <h3>Sources</h3>
          <ul class="refs-list">
            <li>Dietrich Braess, <a href="https://homepage.rub.de/Dietrich.Braess/Paradox-BNW.pdf">On a Paradox of Traffic Planning</a> (1968, translated 2005).</li>
            <li>Walter Knödel, <em>Graphentheoretische Methoden und ihre Anwendungen</em>, Springer (1969), on the Stuttgart road closure.</li>
            <li>Tim Roughgarden and Éva Tardos, <a href="https://doi.org/10.1145/506147.506153">How Bad Is Selfish Routing?</a>, <em>Journal of the ACM</em> (2002).</li>
            <li>Joel E. Cohen and Paul Horowitz, <a href="https://www.nature.com/articles/352699a0">Paradoxical behaviour of mechanical and electrical networks</a>, <em>Nature</em> (1991).</li>
            <li>Seoul · Chung, Hwang and Bae, <a href="https://www.sciencedirect.com/science/article/pii/S0967070X12000108">The loss of road capacity and self-compliance: Lessons from the Cheonggyecheon stream restoration</a>, <em>Transport Policy</em> (2012).</li>
            <li>New York · Gina Kolata, <a href="https://www.nytimes.com/1990/12/25/health/what-if-they-closed-42d-street-and-nobody-noticed.html">What if They Closed 42d Street and Nobody Noticed?</a>, <em>The New York Times</em> (25 December 1990).</li>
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
      nashValEl.textContent = nashRes.connected ? `${nashRes.avgTravelTime.toFixed(1)} min` : 'No route';
      nashValEl.style.color = !nashRes.connected
        ? 'var(--terracotta-text)'
        : nashRes.avgTravelTime - optRes.avgTravelTime >= 0.05
        ? 'var(--terracotta-text)'
        : 'var(--sage)';
    }
    if (optValEl) {
      optValEl.textContent = optRes.connected ? `${optRes.avgTravelTime.toFixed(1)} min` : 'No route';
      optValEl.style.color = optRes.connected ? 'var(--sage)' : 'var(--terracotta-text)';
    }
    if (poaValEl) {
      if (!nashRes.connected || !optRes.connected) {
        poaValEl.textContent = 'n/a';
        poaValEl.style.color = 'var(--ink-muted)';
      } else {
        const poa = nashRes.avgTravelTime / Math.max(0.01, optRes.avgTravelTime);
        poaValEl.textContent = `${poa.toFixed(2)}×`;
        poaValEl.style.color = 'var(--ink)';
      }
    }
    if (flowValEl) {
      flowValEl.textContent = Math.round(displayed.edgeFlows['AB'] ?? 0).toLocaleString();
    }
    if (hintEl) {
      if (!nashRes.connected) {
        hintEl.textContent = 'Reopen a road to restore a route.';
        hintEl.style.color = 'var(--terracotta-text)';
      } else {
        const gap = nashRes.avgTravelTime - optRes.avgTravelTime;
        if (gap >= 0.05) {
          hintEl.textContent = `Individual routes add ${gap.toFixed(1)} min on average`;
          hintEl.style.color = 'var(--terracotta-text)';
        } else {
          hintEl.textContent = 'Both approaches give the same average';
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
      if (badge) badge.textContent = edge.open ? 'Open' : 'Closed';
    });
  };

  roadToggles.forEach((btn) => {
    const eid = btn.dataset.edge!;
    btn.addEventListener('focus', () => view.setSelectedEdge(eid));
    btn.addEventListener('blur', () => view.setSelectedEdge(null));
    btn.addEventListener('pointerenter', () => view.setSelectedEdge(eid));
    btn.addEventListener('pointerleave', () => view.setSelectedEdge(null));
    btn.addEventListener('click', () => {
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
      ? `${iconPlay}<span>Play</span>`
      : `${iconPause}<span>Pause</span>`;
  });

  stepBtn?.addEventListener('click', () => {
    if (!paused) {
      paused = true;
      view.setPaused(true);
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', 'true');
        playBtn.innerHTML = `${iconPlay}<span>Play</span>`;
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
      playBtn.innerHTML = `${iconPause}<span>Pause</span>`;
    }
    refresh();
  });

  refresh();
}

import {
  createClassicDiamond,
  enumerateOpenPaths,
  evaluatePathFlows,
  stepSelfishDynamics,
} from '../sim/networkSolver';
import { TransitNetworkCanvas } from '../sim/networkCanvas';
import { iconArrowRight, iconReset } from '../ui/icons';

export function renderHero(): string {
  return `
    <section class="hero-section" id="hero">
      <div class="hero-header">
        <div>
          <div class="hero-kicker">Interactive Essay · Game Theory &amp; Transit</div>
          <h1 class="hero-title">The Road That Makes Traffic Worse</h1>
        </div>
        <p class="hero-subtitle">
          Every morning, 4,000 commuters drive from <strong>HOME</strong> to <strong>WORK</strong>
          in 65 minutes. The city builds a brand-new, 0-minute express shortcut. Open the shortcut
          below and watch everyone's commute fall apart.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate" id="hero-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot" id="hero-status-dot"></span>
              PLATE 00 · OPENING EXPERIMENT · 4,000 COMMUTERS
            </span>
            <div class="plate-metrics">
              <span class="metric-pill" id="hero-shortcut-pill">
                Shortcut: <strong>CLOSED</strong>
              </span>
              <span class="metric-pill is-sage" id="hero-flow-pill">
                Split: <strong>2,000 / 2,000</strong>
              </span>
            </div>
          </div>

          <div class="hero-plate-grid">
            <div class="plate-canvas-stage">
              <canvas id="hero-canvas" aria-label="Interactive diamond traffic network preview"></canvas>
            </div>

            <div class="hero-side-panel">
              <div class="hero-big-clock">
                <span class="clock-eyebrow">Average Commute Time</span>
                <div class="clock-readout" id="hero-clock">65.0 min</div>
                <div class="clock-delta" id="hero-delta" aria-live="polite">Baseline · balanced two-route flow</div>
              </div>

              <p class="hero-caption" id="hero-caption">
                Right now, traffic splits evenly between the North and South routes. Click below to
                open a free <strong>0-minute shortcut</strong> between Junction A and Junction B.
              </p>

              <div style="display: flex; flex-direction: column; gap: 8px;">
                <button type="button" class="mech-btn is-primary" id="hero-toggle-btn">
                  <span>Open the Express Shortcut</span>${iconArrowRight}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function initHero(): void {
  const canvasEl = document.getElementById('hero-canvas') as HTMLCanvasElement | null;
  const toggleBtn = document.getElementById('hero-toggle-btn') as HTMLButtonElement | null;
  const clockEl = document.getElementById('hero-clock');
  const deltaEl = document.getElementById('hero-delta');
  const captionEl = document.getElementById('hero-caption');
  const statusDot = document.getElementById('hero-status-dot');
  const shortcutPill = document.getElementById('hero-shortcut-pill');
  const flowPill = document.getElementById('hero-flow-pill');

  if (!canvasEl || !toggleBtn) return;

  const network = createClassicDiamond({ totalCars: 4000, shortcutOpen: false, shortcutTime: 0 });
  let pathFlows: Record<string, number> = {
    'SA>AT': 2000,
    'SB>BT': 2000,
  };

  let shortcutOpen = false;
  let lastUiUpdate = 0;

  const evalCurrent = () => evaluatePathFlows(network, enumerateOpenPaths(network), pathFlows);
  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 312,
    compact: false,
    showFormulas: true,
    showFlowCounts: false,
    isEdgeInteractive: (edge) => edge.id === 'AB',
    onEdgeClick: (edge) => {
      if (edge.id === 'AB') toggleShortcut();
    },
  });

  const updateReadouts = (force = false) => {
    const now = performance.now();
    if (!force && now - lastUiUpdate < 60) return;
    lastUiUpdate = now;

    const res = evalCurrent();
    const avg = res.avgTravelTime;
    const diff = avg - 65;

    if (clockEl) {
      clockEl.textContent = `${avg.toFixed(1)} min`;
      clockEl.classList.toggle('is-terracotta', avg > 70);
      clockEl.classList.toggle('is-amber', avg > 66 && avg <= 70);
    }

    if (deltaEl) {
      if (!shortcutOpen && Math.abs(diff) < 0.3) {
        deltaEl.textContent = 'Baseline · balanced two-route flow';
        deltaEl.className = 'clock-delta is-good';
      } else if (diff > 0.4) {
        deltaEl.textContent = `+${diff.toFixed(1)} min slower for every driver`;
        deltaEl.className = 'clock-delta is-bad';
      } else {
        deltaEl.textContent = 'Drivers switching routes...';
        deltaEl.className = 'clock-delta';
      }
    }

    const abFlow = Math.round(res.edgeFlows['AB'] ?? 0);
    if (flowPill) {
      if (shortcutOpen) {
        flowPill.innerHTML = `On Shortcut: <strong>${abFlow.toLocaleString()}</strong>`;
        flowPill.className = abFlow > 2600 ? 'metric-pill is-terracotta' : 'metric-pill is-amber';
      } else {
        const top = Math.round(pathFlows['SA>AT'] ?? 2000);
        const bot = Math.round(pathFlows['SB>BT'] ?? 2000);
        flowPill.innerHTML = `Split: <strong>${top.toLocaleString()} / ${bot.toLocaleString()}</strong>`;
        flowPill.className = 'metric-pill is-sage';
      }
    }

    if (statusDot) {
      statusDot.classList.toggle('is-alert', shortcutOpen);
    }
  };

  const toggleShortcut = () => {
    shortcutOpen = !shortcutOpen;
    const abEdge = network.edges.find((e) => e.id === 'AB')!;
    abEdge.open = shortcutOpen;

    if (shortcutOpen) {
      pathFlows = {
        'SA>AT': 1800,
        'SB>BT': 1800,
        'SA>AB>BT': 400,
      };
      toggleBtn.innerHTML = `${iconReset}<span>Demolish the Shortcut</span>`;
      toggleBtn.classList.remove('is-primary');
      toggleBtn.classList.add('is-sage');
      if (shortcutPill) {
        shortcutPill.innerHTML = 'Shortcut: <strong>OPEN (0 min)</strong>';
        shortcutPill.className = 'metric-pill is-terracotta';
      }
      if (captionEl) {
        captionEl.innerHTML =
          'Watch what happens: drivers spot the free bridge, pile onto <em>both</em> narrow bottlenecks, and trap everyone at <strong>80 minutes</strong>. How did a shortcut add 15 minutes? Scroll down to take the trap apart.';
      }
    } else {
      pathFlows = {
        'SA>AT': 2000,
        'SB>BT': 2000,
      };
      toggleBtn.innerHTML = `<span>Open the Express Shortcut</span>${iconArrowRight}`;
      toggleBtn.classList.remove('is-sage');
      toggleBtn.classList.add('is-primary');
      if (shortcutPill) {
        shortcutPill.innerHTML = 'Shortcut: <strong>CLOSED</strong>';
        shortcutPill.className = 'metric-pill';
      }
      if (captionEl) {
        captionEl.innerHTML =
          'Shortcut closed. Traffic settles back into two 2,000-car streams, and everyone gets those <strong>15 minutes back</strong>.';
      }
    }

    view.setState(network, evalCurrent());
    updateReadouts(true);
  };

  toggleBtn.addEventListener('click', toggleShortcut);

  view.setOnTick((dt) => {
    pathFlows = stepSelfishDynamics(network, pathFlows, dt, 1.95);
    view.setState(network, evalCurrent());
    updateReadouts(false);
  });

  updateReadouts(true);
}

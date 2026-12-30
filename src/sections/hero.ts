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
        <h1 class="hero-title">The Road That Makes Traffic Worse</h1>
        <p class="hero-subtitle">
          Every morning, 4,000 people drive to work in 65 minutes.
          A new shortcut from A to B takes zero minutes.
          <strong>How much time will you save?</strong>
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate" id="hero-plate">
          <div class="hero-plate-grid">
            <div class="plate-canvas-stage">
              <canvas id="hero-canvas" aria-label="Road map: two routes from Home to Work, with a shortcut between them"></canvas>
            </div>

            <div class="hero-side-panel">
              <div class="hero-big-clock">
                <span class="clock-eyebrow">Average commute</span>
                <div class="clock-readout" id="hero-clock">65 min</div>
                <div class="clock-delta" id="hero-delta" aria-live="polite"></div>
              </div>
              <p class="hero-caption" id="hero-caption"></p>
              <button type="button" class="mech-btn is-primary" id="hero-toggle-btn">
                <span>Open the shortcut</span>${iconArrowRight}
              </button>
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
  if (!canvasEl || !toggleBtn) return;

  const network = createClassicDiamond({ totalCars: 4000, shortcutOpen: false, shortcutTime: 0 });
  let pathFlows: Record<string, number> = {
    'SA>AT': 2000,
    'SB>BT': 2000,
  };

  let shortcutOpen = false;
  let lastUiUpdate = 0;
  let settled = true;

  const evalCurrent = () => evaluatePathFlows(network, enumerateOpenPaths(network), pathFlows);
  const view = new TransitNetworkCanvas(canvasEl, network, evalCurrent(), {
    height: 344,
    compact: false,
    showFormulas: false,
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
    const usingBridge = Math.round(res.edgeFlows.AB ?? 0);
    settled = !shortcutOpen || usingBridge === network.totalCars;

    if (clockEl) {
      clockEl.textContent = `${settled ? Math.round(avg) : avg.toFixed(1)} min`;
      clockEl.classList.toggle('is-terracotta', avg > 65);
    }
    const delta = !shortcutOpen ? '2,000 drivers on each route'
      : settled ? '15 minutes longer for everyone' : 'Drivers are changing routes…';
    if (deltaEl && deltaEl.textContent !== delta) {
      deltaEl.textContent = delta;
      deltaEl.classList.toggle('is-bad', shortcutOpen && settled);
    }
    if (captionEl) {
      captionEl.classList.toggle('has-result', shortcutOpen && settled);
      captionEl.textContent = !shortcutOpen ? 'Each driver crosses one narrow bridge and takes one highway.'
        : settled ? 'Now everyone crosses both narrow bridges, and each bridge takes 40 minutes.'
        : `${usingBridge.toLocaleString()} drivers are taking the shortcut.`;
    }
  };

  const toggleShortcut = () => {
    shortcutOpen = !shortcutOpen;
    network.edges.find((e) => e.id === 'AB')!.open = shortcutOpen;
    pathFlows = { 'SA>AT': 2000, 'SB>BT': 2000 };
    toggleBtn.innerHTML = shortcutOpen
      ? `${iconReset}<span>Close the shortcut</span>`
      : `<span>Open the shortcut</span>${iconArrowRight}`;
    toggleBtn.classList.toggle('is-primary', !shortcutOpen);
    toggleBtn.classList.toggle('is-ink', shortcutOpen);
    view.setState(network, evalCurrent());
    updateReadouts(true);
  };

  toggleBtn.addEventListener('click', toggleShortcut);

  view.setOnTick((dt) => {
    if (settled) return;
    pathFlows = stepSelfishDynamics(network, pathFlows, dt, 1.95);
    view.setState(network, evalCurrent());
    updateReadouts(false);
  });

  updateReadouts(true);
}

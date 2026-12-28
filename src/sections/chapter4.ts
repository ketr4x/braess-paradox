import {
  createClassicDiamond,
  RoadEdge,
  solveEquilibrium,
  TransitNetwork,
} from '../sim/networkSolver';
import { TransitNetworkCanvas } from '../sim/networkCanvas';
import { SpringParadoxToy } from '../sim/springToy';
import { iconArrowRight, iconCheck, iconReset, iconScissors } from '../ui/icons';

interface PuzzleDef {
  id: string;
  tabTitle: string;
  cityYear: string;
  headline: string;
  brief: string;
  targetMaxTime: number;
  mode: 'toggle-roads' | 'toll';
  solvedNote: string;
  buildNetwork: () => TransitNetwork;
}

function createSeoulNetwork(): TransitNetwork {
  return {
    origin: 'W',
    destination: 'E',
    totalCars: 4000,
    nodes: [
      { id: 'W', label: 'WEST', sublabel: 'Mapo', x: 0.11, y: 0.5, role: 'origin' },
      { id: 'N', label: 'N', sublabel: 'Jongno', x: 0.5, y: 0.16, role: 'hub' },
      { id: 'S', label: 'S', sublabel: 'Euljiro', x: 0.5, y: 0.84, role: 'hub' },
      { id: 'E', label: 'EAST', sublabel: 'Dongdaemun', x: 0.89, y: 0.5, role: 'destination' },
    ],
    edges: [
      {
        id: 'WN',
        from: 'W',
        to: 'N',
        label: 'North Bridge',
        a: 1 / 100,
        b: 0,
        formulaLabel: 'T/100',
        kind: 'bridge',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'NE',
        from: 'N',
        to: 'E',
        label: 'Ring Blvd',
        a: 0,
        b: 45,
        formulaLabel: '45m',
        kind: 'highway',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'WS',
        from: 'W',
        to: 'S',
        label: 'South Ave',
        a: 0,
        b: 45,
        formulaLabel: '45m',
        kind: 'highway',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'SE',
        from: 'S',
        to: 'E',
        label: 'East Tunnel',
        a: 1 / 100,
        b: 0,
        formulaLabel: 'T/100',
        kind: 'bridge',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'NS',
        from: 'N',
        to: 'S',
        label: 'Cheonggyecheon Overpass',
        a: 0,
        b: 2,
        formulaLabel: '2m overpass',
        kind: 'shortcut',
        open: true,
        labelOffset: 0,
      },
    ],
  };
}

function createNYCNetwork(): TransitNetwork {
  return {
    origin: 'W',
    destination: 'E',
    totalCars: 4000,
    nodes: [
      { id: 'W', label: '8TH', sublabel: 'West Side', x: 0.09, y: 0.5, role: 'origin' },
      { id: 'NW', label: '46W', sublabel: '46th & 7th', x: 0.37, y: 0.18, role: 'hub' },
      { id: 'SW', label: '38W', sublabel: '38th & 7th', x: 0.37, y: 0.82, role: 'hub' },
      { id: 'NE', label: '46E', sublabel: '46th & 6th', x: 0.65, y: 0.18, role: 'hub' },
      { id: 'SE', label: '38E', sublabel: '38th & 6th', x: 0.65, y: 0.82, role: 'hub' },
      { id: 'E', label: '5TH', sublabel: 'Midtown', x: 0.91, y: 0.5, role: 'destination' },
    ],
    edges: [
      {
        id: 'WNW',
        from: 'W',
        to: 'NW',
        label: '46th Ramp',
        a: 1 / 100,
        b: 0,
        formulaLabel: 'T/100',
        kind: 'bridge',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'WSW',
        from: 'W',
        to: 'SW',
        label: '38th Ave',
        a: 0,
        b: 44,
        formulaLabel: '44m',
        kind: 'highway',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'NWNE',
        from: 'NW',
        to: 'NE',
        label: '46th St',
        a: 0,
        b: 22,
        formulaLabel: '22m',
        kind: 'highway',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'SWSE',
        from: 'SW',
        to: 'SE',
        label: '38th St',
        a: 1 / 200,
        b: 0,
        formulaLabel: 'T/200',
        kind: 'bridge',
        open: true,
        labelOffset: 24,
      },
      {
        id: 'NEE',
        from: 'NE',
        to: 'E',
        label: 'East 46th',
        a: 0,
        b: 22,
        formulaLabel: '22m',
        kind: 'highway',
        open: true,
        labelOffset: -22,
      },
      {
        id: 'SEE',
        from: 'SE',
        to: 'E',
        label: 'East 38th',
        a: 1 / 200,
        b: 0,
        formulaLabel: 'T/200',
        kind: 'bridge',
        open: true,
        labelOffset: 24,
      },
      {
        id: '42W',
        from: 'NW',
        to: 'SW',
        label: '42nd St West',
        a: 0,
        b: 1,
        formulaLabel: '1m cut',
        kind: 'shortcut',
        open: true,
        labelOffset: 0,
      },
      {
        id: '42E',
        from: 'NE',
        to: 'SE',
        label: '42nd St East',
        a: 0,
        b: 1,
        formulaLabel: '1m cut',
        kind: 'shortcut',
        open: true,
        labelOffset: 0,
      },
    ],
  };
}

const PUZZLES: PuzzleDef[] = [
  {
    id: 'seoul',
    tabTitle: '1 · Seoul (2003)',
    cityYear: 'SEOUL · CHEONGGYECHEON',
    headline: "Seoul's Cheonggyecheon Overpass",
    brief:
      'Downtown Seoul is stuck at 82.0 min. Click any road on the map to demolish or reopen it. Target: cut average commute to ≤ 66.0 min.',
    targetMaxTime: 66.0,
    mode: 'toggle-roads',
    solvedNote:
      'In 2003, Seoul tore down the elevated Cheonggyecheon highway (168,000 cars/day) and restored a 6-km urban river park. Commuters spread out and city speeds improved.',
    buildNetwork: createSeoulNetwork,
  },
  {
    id: 'nyc',
    tabTitle: '2 · NYC 42nd St (1990)',
    cityYear: 'NEW YORK · MIDTOWN GRID',
    headline: "NYC's 42nd Street Closure",
    brief:
      'Midtown crawls at 81.0 min across a 2-block grid. Click streets to close the right crosstown shortcuts (careful: closing just one still leaves a detour!). Target: ≤ 65.0 min.',
    targetMaxTime: 65.0,
    mode: 'toggle-roads',
    solvedNote:
      'On Earth Day 1990, NYC closed 42nd Street despite headlines predicting "Doomsday." Instead, traffic flowed faster across Midtown!',
    buildNetwork: createNYCNetwork,
  },
  {
    id: 'toll',
    tabTitle: '3 · Congestion Toll',
    cityYear: 'PRICING LAB · PIGOUVIAN TOLL',
    headline: 'Fix Traffic Without a Bulldozer',
    brief:
      'The mayor refuses to demolish the 0-minute bridge. Keep it open, and dial in the congestion toll (in equivalent minutes) so selfish drivers self-organize to an actual drive time of ≤ 65.0 min!',
    targetMaxTime: 65.05,
    mode: 'toll',
    solvedNote:
      'A well-tuned congestion toll changes selfish incentives without concrete demolition. Bonus: at a 22.5-min toll, actual average drive time hits 64.7 min, even faster than closing the bridge.',
    buildNetwork: () => createClassicDiamond({ totalCars: 4000, shortcutOpen: true, shortcutTime: 0, shortcutToll: 0 }),
  },
];

export function renderChapter4(): string {
  const tabsHtml = PUZZLES.map(
    (p, i) => `
      <button type="button" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" class="puzzle-tab${i === 0 ? ' is-active' : ''}" data-puzzle-id="${p.id}">
        <span>${p.tabTitle}</span>
        <span class="solved-check" id="puzzle-check-${p.id}" style="display:none;" aria-label="Solved">${iconCheck}</span>
      </button>`
  ).join('');

  return `
    <section class="chapter-section" id="ch4">
      <div class="chapter-divider">
        <span class="chapter-tag">
          <span class="transit-bullet is-sage">4</span>
          Chapter Four · Real Cities &amp; Physics
        </span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Demolish a Road to Fix the City</h2>
        <p class="chapter-lead">
          Braess's Paradox shows up on real asphalt, not only on blackboards. Cities from Stuttgart
          to New York to Seoul have run into it when a bridge closed for repairs or an elevated
          highway came down for a park, and traffic actually moved <em>faster</em>.
        </p>
        <p>
          Put on your Chief Transit Planner badge. Solve all three real-world inspired city puzzles
          below by clicking roads directly on the blueprint (or pricing a toll) to hit each city's
          commute target.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot is-alert" id="ch4-dot"></span>
              <span>PLATE 04 · CITY PLANNER LAB · <span id="ch4-city-code">SEOUL · CHEONGGYECHEON</span></span>
            </span>
            <div class="plate-metrics">
              <span class="metric-pill is-terracotta" id="ch4-time-pill">
                Actual Commute: <strong>82.0 min</strong>
              </span>
              <span class="metric-pill" id="ch4-target-pill">
                Target: <strong>≤ 66.0 min</strong>
              </span>
              <span class="metric-pill" id="ch4-solved-count">
                Solved: <strong>0 / 3</strong>
              </span>
            </div>
          </div>

          <div class="puzzle-tabs" role="tablist" aria-label="City planner puzzles">
            ${tabsHtml}
          </div>

          <div class="puzzle-brief">
            <div class="puzzle-brief-copy">
              <h3 id="ch4-puzzle-title">Seoul's Cheonggyecheon Overpass</h3>
              <p id="ch4-puzzle-brief">
                Downtown Seoul is stuck at 82.0 min. Click any road on the map to demolish or reopen it. Target: cut average commute to ≤ 66.0 min.
              </p>
            </div>
            <div class="transit-stamp" id="ch4-stamp">APPROVED · FLOW RESTORED</div>
          </div>

          <div class="plate-canvas-stage" style="height: 330px;">
            <canvas id="ch4-canvas" aria-label="Interactive city planner puzzle network"></canvas>
          </div>

          <div class="puzzle-road-bar" id="ch4-road-bar" role="group" aria-label="Toggle individual city roads"></div>

          <div class="plate-controls" id="ch4-controls">
            <div id="ch4-toggle-hint" style="font-size: 13.5px; color: var(--ink-muted);">
              Click any road on the map or use the street toggles above to close or reopen it.
            </div>
            <div class="slider-group" id="ch4-toll-wrap" style="display: none;">
              <div class="slider-label-row">
                <label for="ch4-toll-slider">Express Shortcut Congestion Toll (equivalent min)</label>
                <span class="slider-value" id="ch4-toll-value">0.0 min</span>
              </div>
              <input
                type="range"
                id="ch4-toll-slider"
                class="transit-slider"
                min="0"
                max="35"
                step="0.5"
                value="0"
              />
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
              <button type="button" class="mech-btn is-subtle" id="ch4-reset-btn">
                ${iconReset}<span>Reset City</span>
              </button>
              <button type="button" class="mech-btn is-sage" id="ch4-next-btn" style="display: none;">
                <span>Next Puzzle</span>${iconArrowRight}
              </button>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch4-feedback" aria-live="polite">
              Status: Overpass is pulling commuters onto both narrow river crossings.
            </span>
          </div>
        </div>
      </div>

      <!-- Bonus Mechanical Analog -->
      <div class="prose-col" style="margin-top: 52px;">
        <h3 style="font-size: 1.65rem; margin-bottom: 12px;">
          It Even Works With Springs
        </h3>
        <p>
          If Braess's Paradox still sounds like a quirk of human psychology, look at what plain
          Newtonian mechanics does. In 1991, Joel Cohen and Paul Horowitz published a paper in
          <em>Nature</em> showing that <strong>ordinary springs</strong> fall into the exact same
          trap.
        </p>
        <p>
          Below, a 10 kg weight hangs from two identical elastic springs connected in series by a
          taut red center string, while two loose safety strings droop idly on the sides. Click
          <strong>Snip the Middle String</strong> to remove a load-bearing support, then watch which
          way the weight moves.
        </p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="plate-header">
            <span class="plate-code">
              <span class="plate-code-dot is-alert" id="spring-dot"></span>
              PLATE 04B · MECHANICAL ANALOG · COHEN &amp; HOROWITZ (1991)
            </span>
            <div class="plate-metrics">
              <span class="metric-pill" id="spring-height-pill">
                Weight Drop: <strong>246 cm</strong>
              </span>
              <span class="metric-pill is-sage" id="spring-rise-pill">
                Rise: <strong>0 cm</strong>
              </span>
            </div>
          </div>

          <div class="spring-grid">
            <div class="spring-stage">
              <canvas id="spring-canvas" aria-label="Interactive spring and string Braess paradox physics toy"></canvas>
            </div>

            <div class="spring-panel">
              <div>
                <div class="clock-eyebrow" style="margin-bottom: 6px;">Mechanical Setup</div>
                <p style="font-size: 14px; color: var(--ink-muted); margin-bottom: 12px;" id="spring-explain">
                  Right now, the red center string forces both springs to pull <strong>in series</strong>:
                  each spring carries the full 10 kg load and stretches 100 cm, dropping the weight down
                  to <strong>246 cm</strong> while the safety strings hang slack.
                </p>
                <div class="prose-note" style="margin: 0; font-size: 13px; padding: 10px 12px;">
                  <strong>Why it's Braess's Paradox:</strong> Tension behaves like traffic. Cutting
                  the center string puts the springs <strong>in parallel</strong> (5 kg per spring
                  instead of 10 kg), so each spring stretches half as far and pulls the weight
                  <strong>+40 cm higher</strong>.
                </div>
              </div>

              <div style="display: flex; flex-direction: column; gap: 8px;">
                <button type="button" class="mech-btn is-primary" id="spring-snip-btn">
                  ${iconScissors}<span>Snip the Middle String</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function initChapter4(): void {
  const canvasEl = document.getElementById('ch4-canvas') as HTMLCanvasElement | null;
  const cityCodeEl = document.getElementById('ch4-city-code');
  const titleEl = document.getElementById('ch4-puzzle-title');
  const briefEl = document.getElementById('ch4-puzzle-brief');
  const timePill = document.getElementById('ch4-time-pill');
  const targetPill = document.getElementById('ch4-target-pill');
  const solvedCountEl = document.getElementById('ch4-solved-count');
  const stampEl = document.getElementById('ch4-stamp');
  const feedbackEl = document.getElementById('ch4-feedback');
  const dotEl = document.getElementById('ch4-dot');
  const toggleHintEl = document.getElementById('ch4-toggle-hint');
  const roadBarEl = document.getElementById('ch4-road-bar');
  const tollWrap = document.getElementById('ch4-toll-wrap');
  const tollSlider = document.getElementById('ch4-toll-slider') as HTMLInputElement | null;
  const tollValEl = document.getElementById('ch4-toll-value');
  const resetBtn = document.getElementById('ch4-reset-btn');
  const nextBtn = document.getElementById('ch4-next-btn');

  if (!canvasEl) return;

  let activeIdx = 0;
  let network = PUZZLES[0].buildNetwork();
  const solvedIds = new Set<string>();

  const solveCurrent = () => solveEquilibrium(network, 'nash', 200);

  const view = new TransitNetworkCanvas(canvasEl, network, solveCurrent(), {
    height: 330,
    showFormulas: true,
    showFlowCounts: true,
    isEdgeInteractive: () => PUZZLES[activeIdx].mode === 'toggle-roads',
    onEdgeClick: (edge: RoadEdge) => {
      const puzzle = PUZZLES[activeIdx];
      if (puzzle.mode !== 'toggle-roads') return;
      edge.open = !edge.open;
      refreshPuzzle();
    },
  });

  const syncRoadChips = () => {
    if (!roadBarEl) return;
    const puzzle = PUZZLES[activeIdx];
    if (puzzle.mode !== 'toggle-roads') {
      roadBarEl.style.display = 'none';
      roadBarEl.innerHTML = '';
      return;
    }
    roadBarEl.style.display = 'flex';
    const existing = roadBarEl.querySelectorAll<HTMLButtonElement>('[data-puzzle-edge]');
    if (existing.length !== network.edges.length) {
      roadBarEl.innerHTML = `<span class="puzzle-road-bar-label">Streets:</span>${network.edges
        .map(
          (e) =>
            `<button type="button" class="puzzle-road-chip" data-puzzle-edge="${e.id}" aria-pressed="${e.open}"><span class="chip-dot" aria-hidden="true"></span><span>${e.label}</span></button>`
        )
        .join('')}`;
      roadBarEl.querySelectorAll<HTMLButtonElement>('[data-puzzle-edge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const edge = network.edges.find((e) => e.id === btn.dataset.puzzleEdge);
          if (!edge) return;
          edge.open = !edge.open;
          refreshPuzzle();
        });
      });
    }
    roadBarEl.querySelectorAll<HTMLButtonElement>('[data-puzzle-edge]').forEach((btn) => {
      const edge = network.edges.find((e) => e.id === btn.dataset.puzzleEdge);
      if (!edge) return;
      btn.classList.toggle('is-closed', !edge.open);
      btn.setAttribute('aria-pressed', String(edge.open));
    });
  };

  const refreshPuzzle = () => {
    const puzzle = PUZZLES[activeIdx];
    const res = solveCurrent();
    view.setState(network, res);
    syncRoadChips();

    if (cityCodeEl) cityCodeEl.textContent = puzzle.cityYear;
    if (titleEl) titleEl.textContent = puzzle.headline;
    if (briefEl) briefEl.textContent = puzzle.brief;
    if (targetPill) targetPill.innerHTML = `Target: <strong>≤ ${Math.floor(puzzle.targetMaxTime)}.0 min</strong>`;

    const isConnected = res.connected;
    const avg = res.avgTravelTime;
    const solved = isConnected && avg <= puzzle.targetMaxTime;

    if (solved) {
      solvedIds.add(puzzle.id);
      const chk = document.getElementById(`puzzle-check-${puzzle.id}`);
      if (chk) chk.style.display = 'inline-flex';
    }

    if (solvedCountEl) {
      solvedCountEl.innerHTML = `Solved: <strong>${solvedIds.size} / ${PUZZLES.length}</strong>`;
      solvedCountEl.className =
        solvedIds.size === PUZZLES.length ? 'metric-pill is-sage' : 'metric-pill';
    }

    if (timePill) {
      if (!isConnected) {
        timePill.innerHTML = `Actual Commute: <strong>DISCONNECTED</strong>`;
        timePill.className = 'metric-pill is-terracotta';
      } else {
        timePill.innerHTML = `Actual Commute: <strong>${avg.toFixed(1)} min</strong>`;
        timePill.className = solved
          ? 'metric-pill is-sage'
          : avg < 74
          ? 'metric-pill is-amber'
          : 'metric-pill is-terracotta';
      }
    }

    if (dotEl) {
      dotEl.className = solved ? 'plate-code-dot' : 'plate-code-dot is-alert';
    }

    stampEl?.classList.toggle('is-visible', solved);

    if (nextBtn) {
      nextBtn.style.display = solved && activeIdx < PUZZLES.length - 1 ? 'inline-flex' : 'none';
    }

    if (feedbackEl) {
      if (!isConnected) {
        feedbackEl.innerHTML =
          '<strong>Oops!</strong> You cut off every route to downtown. Reopen a street to reconnect commuters.';
      } else if (solved) {
        feedbackEl.innerHTML = `<strong>Solved (${avg.toFixed(1)} min)!</strong> ${puzzle.solvedNote}`;
      } else if (puzzle.id === 'nyc') {
        const wClosed = !network.edges.find((e) => e.id === '42W')?.open;
        const eClosed = !network.edges.find((e) => e.id === '42E')?.open;
        if (wClosed !== eClosed) {
          feedbackEl.innerHTML =
            avg < 79
              ? `<strong>Getting closer (${avg.toFixed(1)} min)!</strong> Commuters are still cutting across East 42nd Street. Close both crosstown cuts.`
              : `<strong>One down, one to go (still ${avg.toFixed(1)} min).</strong> Everyone is still funneling through West 42nd Street. Close both crosstown cuts.`;
        } else {
          feedbackEl.textContent =
            'Hint: Look at the two vertical 1-minute crosstown shortcuts on 42nd Street.';
        }
      } else if (puzzle.id === 'toll') {
        const toll = network.edges.find((e) => e.id === 'AB')?.toll ?? 0;
        const abFlow = Math.round(res.edgeFlows['AB'] ?? 0);
        feedbackEl.innerHTML =
          toll < 5.5
            ? `At <strong>${toll.toFixed(1)}m toll</strong>, all 4,000 drivers still crowd the shortcut (${avg.toFixed(1)} min). Keep raising the toll!`
            : `At <strong>${toll.toFixed(1)}m toll</strong>, ${abFlow.toLocaleString()} drivers still use the shortcut (avg drive: ${avg.toFixed(1)} min). Push a little higher!`;
      } else {
        feedbackEl.textContent =
          'Hint: Click the central Cheonggyecheon Overpass (N → S) to see what happens when it is demolished.';
      }
    }
  };

  const selectPuzzle = (idx: number) => {
    activeIdx = idx;
    const puzzle = PUZZLES[idx];
    network = puzzle.buildNetwork();

    document.querySelectorAll<HTMLButtonElement>('.puzzle-tab').forEach((btn, i) => {
      const isSelected = i === idx;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    if (toggleHintEl) {
      toggleHintEl.style.display = puzzle.mode === 'toggle-roads' ? 'block' : 'none';
    }
    if (tollWrap) {
      tollWrap.style.display = puzzle.mode === 'toll' ? 'flex' : 'none';
    }
    if (tollSlider) tollSlider.value = '0';
    if (tollValEl) tollValEl.textContent = '0.0 min';

    refreshPuzzle();
  };

  document.querySelectorAll<HTMLButtonElement>('.puzzle-tab').forEach((btn, i) => {
    btn.addEventListener('click', () => selectPuzzle(i));
  });

  tollSlider?.addEventListener('input', () => {
    const toll = Number(tollSlider.value);
    const ab = network.edges.find((e) => e.id === 'AB');
    if (ab) {
      ab.toll = toll;
      ab.formulaLabel = toll > 0 ? `0m + ${toll}m toll` : '0 min';
    }
    if (tollValEl) tollValEl.textContent = `${toll.toFixed(1)} min`;
    refreshPuzzle();
  });

  resetBtn?.addEventListener('click', () => selectPuzzle(activeIdx));
  nextBtn?.addEventListener('click', () => {
    if (activeIdx < PUZZLES.length - 1) selectPuzzle(activeIdx + 1);
  });

  selectPuzzle(0);

  const springCanvas = document.getElementById('spring-canvas') as HTMLCanvasElement | null;
  const snipBtn = document.getElementById('spring-snip-btn') as HTMLButtonElement | null;
  const heightPill = document.getElementById('spring-height-pill');
  const risePill = document.getElementById('spring-rise-pill');
  const explainEl = document.getElementById('spring-explain');
  const springDot = document.getElementById('spring-dot');

  if (springCanvas && snipBtn) {
    const toy = new SpringParadoxToy(springCanvas, ({ isCut, weightCm, riseCm }) => {
      if (heightPill) {
        heightPill.innerHTML = `Weight Drop: <strong>${weightCm} cm</strong>`;
      }
      if (risePill) {
        const sign = riseCm > 0 ? '+' : '';
        risePill.innerHTML = `Rise: <strong>${sign}${riseCm} cm</strong>`;
        risePill.className = riseCm > 8 ? 'metric-pill is-sage' : 'metric-pill';
      }
      if (springDot) {
        springDot.className = isCut ? 'plate-code-dot' : 'plate-code-dot is-alert';
      }
      if (isCut) {
        snipBtn.innerHTML = `${iconReset}<span>Re-tie Middle String</span>`;
        snipBtn.classList.remove('is-primary');
        snipBtn.classList.add('is-sage');
        if (explainEl) {
          explainEl.innerHTML =
            'Cutting the middle string pulled both safety strings taut and split the 10 kg load 50/50 across the two springs in <strong>parallel</strong>, lifting the weight <strong>+40 cm higher</strong>.';
        }
      } else {
        snipBtn.innerHTML = `${iconScissors}<span>Snip the Middle String</span>`;
        snipBtn.classList.remove('is-sage');
        snipBtn.classList.add('is-primary');
        if (explainEl) {
          explainEl.innerHTML =
            'Right now, the red center string forces both springs to pull <strong>in series</strong>: each spring carries the full 10 kg load and stretches 100 cm, dropping the weight down to <strong>246 cm</strong> while the safety strings hang slack.';
        }
      }
    });

    snipBtn.addEventListener('click', () => toy.toggle());
  }
}

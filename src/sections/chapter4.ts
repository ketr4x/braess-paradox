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
        label: 'Overpass',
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
      { id: 'W', label: '50TH', sublabel: 'Midtown N', x: 0.09, y: 0.5, role: 'origin' },
      { id: 'NW', label: '42E', sublabel: '42nd & 5th', x: 0.37, y: 0.18, role: 'hub' },
      { id: 'SW', label: '42W', sublabel: '42nd & 7th', x: 0.37, y: 0.82, role: 'hub' },
      { id: 'NE', label: '40E', sublabel: '40th & 5th', x: 0.65, y: 0.18, role: 'hub' },
      { id: 'SE', label: '40W', sublabel: '40th & 7th', x: 0.65, y: 0.82, role: 'hub' },
      { id: 'E', label: '34TH', sublabel: 'Herald Sq', x: 0.91, y: 0.5, role: 'destination' },
    ],
    edges: [
      {
        id: 'WNW',
        from: 'W',
        to: 'NW',
        label: '5th Ave North',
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
        label: '7th Ave North',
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
        label: '5th Ave Mid',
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
        label: '7th Ave Mid',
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
        label: '5th Ave South',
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
        label: '7th Ave South',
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
        label: '42nd St',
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
        label: '40th St',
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
    tabTitle: 'Seoul',
    headline: 'Across central Seoul',
    brief: 'Select a road on the map to close it and shorten the trip from west to east.',
    targetMaxTime: 66.0,
    mode: 'toggle-roads',
    solvedNote: 'Seoul removed an elevated highway to <a href="https://www.sciencedirect.com/science/article/pii/S0967070X12000108">restore the Cheonggyecheon stream</a>; in the real city many drivers also shifted to the subway. In this model, removing the overpass splits traffic between the two crossings.',
    buildNetwork: createSeoulNetwork,
  },
  {
    id: 'nyc',
    tabTitle: 'New York',
    headline: 'Down Midtown',
    brief: 'Select streets on the map to close them and reach the target. You can close more than one.',
    targetMaxTime: 65.0,
    mode: 'toggle-roads',
    solvedNote: 'In April 1990, New York closed 42nd Street to traffic for Earth Day, an episode <a href="https://www.nytimes.com/1990/12/25/health/what-if-they-closed-42d-street-and-nobody-noticed.html">Gina Kolata linked to Braess’s paradox</a>. Here, closing the two crosstown links keeps drivers from piling onto both bottlenecks.',
    buildNetwork: createNYCNetwork,
  },
  {
    id: 'toll',
    tabTitle: 'Toll',
    headline: 'Beat closing the shortcut',
    brief: 'Drivers treat the toll like extra minutes when choosing a route. Can you get average driving time below 65 minutes without closing the shortcut?',
    targetMaxTime: 64.7,
    mode: 'toll',
    solvedNote: '',
    buildNetwork: () => createClassicDiamond({ totalCars: 4000, shortcutOpen: true, shortcutTime: 0, shortcutToll: 0 }),
  },
];

export function renderChapter4(): string {
  const tabsHtml = PUZZLES.map(
    (p, i) => `
      <button type="button" aria-pressed="${i === 0 ? 'true' : 'false'}" class="puzzle-tab${i === 0 ? ' is-active' : ''}" data-puzzle-id="${p.id}">
        <span>${p.tabTitle}</span>
        <span class="solved-check" id="puzzle-check-${p.id}" role="img" style="display:none;" aria-label="Solved">${iconCheck}</span>
      </button>`
  ).join('');

  return `
    <section class="chapter-section" id="ch4">
      <div class="chapter-divider">
        <span class="transit-bullet is-sage">4</span>
      </div>

      <div class="prose-col">
        <h2 class="chapter-title">Can removing a road help?</h2>
        <p>Braess’s idea soon showed up on real streets. In 1969, after Stuttgart built new roads
          downtown, traffic did not improve until part of a new street was closed again. Seoul’s
          Cheonggyecheon highway removal (where many drivers also switched to the subway) and
          New York’s 1990 Earth Day closure of 42nd Street became the best-known later examples.</p>
        <p>The first two puzzles below are simplified models inspired by Seoul and Midtown
          Manhattan. The third tries a fix that keeps every road open. The commute times come from
          the simulation. Real drivers can also take transit, leave earlier, or skip the trip, so
          these maps show the route-choice effect on its own.</p>
      </div>

      <div class="plate-col">
        <div class="transit-plate">
          <div class="puzzle-tabs" role="group" aria-label="Choose a puzzle">
            ${tabsHtml}
            <span id="ch4-solved-count"></span>
          </div>
          <div class="puzzle-brief">
            <div class="puzzle-brief-copy">
              <h3 id="ch4-puzzle-title"></h3>
              <p id="ch4-puzzle-brief"></p>
            </div>
            <div class="puzzle-times">
              <span id="ch4-time-pill"></span>
              <span id="ch4-target-pill"></span>
            </div>
          </div>

          <div class="plate-canvas-stage">
            <canvas id="ch4-canvas" aria-label="Puzzle map: click a road to close or reopen it"></canvas>
          </div>

          <div class="plate-controls" id="ch4-controls">
            <details class="road-options" id="ch4-road-options">
              <summary>Open or close roads by name</summary>
              <div class="puzzle-road-bar" id="ch4-road-bar" role="group" aria-label="Toggle individual city roads"></div>
            </details>
            <div class="slider-group" id="ch4-toll-wrap" style="display: none;">
              <div class="slider-label-row">
                <label for="ch4-toll-slider">Toll in equivalent minutes</label>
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
                ${iconReset}<span>Reset</span>
              </button>
              <button type="button" class="mech-btn is-sage" id="ch4-next-btn" style="display: none;">
                <span>Next puzzle</span>${iconArrowRight}
              </button>
            </div>
          </div>

          <div class="plate-footer-bar">
            <span id="ch4-feedback" aria-live="polite"></span>
          </div>
        </div>
      </div>

      <div class="prose-col">
        <p>The toll works without closing anything. A <em>congestion toll</em> lets anyone use the
          shortcut, while making each driver pay for the extra delay they add to the drivers behind
          them. Priced right, only some commuters use the shortcut, and the average drive beats
          closing the road altogether.</p>
      </div>

      <aside class="spring-grid plate-col" aria-labelledby="spring-title">
        <div class="spring-stage">
          <canvas id="spring-canvas" aria-label="Two springs joined by a red string carry a 10 kg weight"></canvas>
        </div>
        <div class="spring-panel">
          <h3 id="spring-title">The same paradox, in springs</h3>
          <div class="spring-intro">
            <p>In 1991, Joel Cohen and Paul Horowitz showed in <em>Nature</em> that plain
              mechanics has the same paradox. Here, a 10 kg weight hangs from two identical
              springs linked <strong>in series</strong> by a taut red string, so each spring
              carries the full 10 kg while two side strings hang slack.</p>
            <p>If you cut the red string, will the weight drop or rise?</p>
          </div>
          <div id="spring-height" class="mono"></div>
          <button type="button" class="mech-btn is-primary" id="spring-snip-btn"></button>
          <div id="spring-explain" class="spring-explain" aria-live="polite"></div>
        </div>
      </aside>
    </section>
  `;
}

export function initChapter4(): void {
  const canvasEl = document.getElementById('ch4-canvas') as HTMLCanvasElement | null;
  const titleEl = document.getElementById('ch4-puzzle-title');
  const briefEl = document.getElementById('ch4-puzzle-brief');
  const timePill = document.getElementById('ch4-time-pill');
  const targetPill = document.getElementById('ch4-target-pill');
  const solvedCountEl = document.getElementById('ch4-solved-count');
  const feedbackEl = document.getElementById('ch4-feedback');
  const roadOptions = document.querySelector<HTMLDetailsElement>('#ch4-road-options');
  const roadBarEl = document.getElementById('ch4-road-bar');
  const tollWrap = document.getElementById('ch4-toll-wrap');
  const tollSlider = document.getElementById('ch4-toll-slider') as HTMLInputElement | null;
  const tollValEl = document.getElementById('ch4-toll-value');
  const resetBtn = document.getElementById('ch4-reset-btn');
  const nextBtn = document.getElementById('ch4-next-btn');

  if (!canvasEl) return;

  let activeIdx = 0;
  let renderedPuzzleId = '';
  let network = PUZZLES[0].buildNetwork();
  const solvedIds = new Set<string>();

  const solveCurrent = () => solveEquilibrium(network, 'nash', 200);

  const view = new TransitNetworkCanvas(canvasEl, network, solveCurrent(), {
    height: 330,
    showFormulas: false,
    showFlowCounts: false,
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
      renderedPuzzleId = '';
      roadBarEl.style.display = 'none';
      roadBarEl.innerHTML = '';
      return;
    }
    roadBarEl.style.display = 'flex';
    if (renderedPuzzleId !== puzzle.id) {
      renderedPuzzleId = puzzle.id;
      roadBarEl.innerHTML = network.edges
        .map(
          (e) =>
            `<button type="button" class="puzzle-road-chip" data-puzzle-edge="${e.id}" aria-pressed="${e.open}"><span>${e.label}</span><span>${e.open ? 'Open' : 'Closed'}</span></button>`
        )
        .join('');
      roadBarEl.querySelectorAll<HTMLButtonElement>('[data-puzzle-edge]').forEach((btn) => {
        btn.addEventListener('focus', () => view.setSelectedEdge(btn.dataset.puzzleEdge ?? null));
        btn.addEventListener('blur', () => view.setSelectedEdge(null));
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
      const status = btn.lastElementChild;
      if (status) status.textContent = edge.open ? 'Open' : 'Closed';
    });
  };

  const refreshPuzzle = () => {
    const puzzle = PUZZLES[activeIdx];
    const res = solveCurrent();
    canvasEl.classList.toggle('is-grid-map', puzzle.id === 'nyc');
    view.setState(network, res);
    syncRoadChips();

    if (titleEl) titleEl.textContent = puzzle.headline;
    if (briefEl) briefEl.textContent = puzzle.brief;
    if (targetPill) targetPill.textContent = `Target ≤ ${puzzle.targetMaxTime} min`;

    const isConnected = res.connected;
    const avg = res.avgTravelTime;
    const solved = isConnected && Number(avg.toFixed(1)) <= puzzle.targetMaxTime;

    if (solved) {
      solvedIds.add(puzzle.id);
      const chk = document.getElementById(`puzzle-check-${puzzle.id}`);
      if (chk) chk.style.display = 'inline-flex';
    }

    if (solvedCountEl) solvedCountEl.textContent = `${solvedIds.size} of ${PUZZLES.length} solved`;
    if (timePill) {
      timePill.textContent = isConnected ? `${avg.toFixed(1)} min` : 'No route';
      timePill.classList.toggle('is-solved', solved);
    }

    if (nextBtn) {
      nextBtn.style.display = solved && activeIdx < PUZZLES.length - 1 ? 'inline-flex' : 'none';
    }

    if (feedbackEl) {
      if (!isConnected) {
        feedbackEl.textContent = 'No route connects the two sides. Reopen a road to continue.';
      } else if (solved) {
        if (puzzle.mode === 'toll') {
          const toll = network.edges.find((e) => e.id === 'AB')?.toll ?? 0;
          const abFlow = Math.round(res.edgeFlows.AB ?? 0);
          feedbackEl.innerHTML = `<strong>Target reached.</strong> At a toll of ${toll.toFixed(1)} min, ${abFlow.toLocaleString()} drivers still use the shortcut and the average drive drops to ${avg.toFixed(1)} min. At the 22.5-minute optimum, each bridge carries 2,250 cars, so one more driver adds 22.5 minutes of delay across the others.`;
        } else {
          feedbackEl.innerHTML = `<strong>Target reached.</strong> ${puzzle.solvedNote}`;
        }
      } else if (puzzle.mode === 'toll') {
        const abFlow = Math.round(res.edgeFlows.AB ?? 0);
        feedbackEl.textContent = abFlow === 0
          ? 'A toll that high empties the shortcut completely (65.0 min). Try a slightly lower toll to beat 65 minutes.'
          : `${abFlow.toLocaleString()} drivers use the shortcut. The clock measures driving time only.`;
      } else {
        const closed = network.edges.filter(edge => !edge.open).length;
        feedbackEl.textContent = closed ? `${closed} ${closed === 1 ? 'road' : 'roads'} closed. You’re ${(avg - puzzle.targetMaxTime).toFixed(1)} minutes above the target.`
          : 'Select a road on the map to close it. Select it again to reopen it.';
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
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    if (roadOptions) {
      roadOptions.open = false;
      roadOptions.hidden = puzzle.mode !== 'toggle-roads';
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
  const height = document.getElementById('spring-height');
  const explanation = document.getElementById('spring-explain');

  if (springCanvas && snipBtn) {
    let wasCut: boolean | undefined;
    const toy = new SpringParadoxToy(springCanvas, ({ isCut, weightCm }) => {
      if (height) height.textContent = `${weightCm} cm below the support`;
      if (isCut === wasCut) return;
      wasCut = isCut;
      snipBtn.innerHTML = isCut ? `${iconReset}<span>Retie the string</span>`
        : `${iconScissors}<span>Cut the red string</span>`;
      snipBtn.classList.toggle('is-primary', !isCut);
      snipBtn.classList.toggle('is-ink', isCut);
      if (explanation) {
        explanation.innerHTML = isCut
          ? `<p>The weight settles <strong>40 cm higher</strong> (206 cm instead of 246 cm).
              Without the red link, the side strings pull tight and put the springs <strong>in parallel</strong>:
              each now carries 5 kg instead of 10 kg, so each stretches half as far.</p>
             <p>Each spring acts like a narrow bridge whose delay grows with load. The fixed-length
              side strings act like the 45-minute highways, the red center string is the shortcut,
              and the weight’s distance below the support is the commute time. Cutting the red
              string splits the load between two paths, just as closing the shortcut split
              traffic.</p>`
          : '';
      }
    });

    snipBtn.addEventListener('click', () => toy.toggle());
  }
}

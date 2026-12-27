export interface ChapterNavItem {
  id: string;
  num: string;
  label: string;
}

export const CHAPTER_ITEMS: ChapterNavItem[] = [
  { id: 'hero', num: '0', label: 'Paradox' },
  { id: 'ch1', num: '1', label: 'Balance' },
  { id: 'ch2', num: '2', label: 'Shortcut' },
  { id: 'ch3', num: '3', label: 'Zones' },
  { id: 'ch4', num: '4', label: 'City Lab' },
  { id: 'ch5', num: '5', label: 'Sandbox' },
];

export function renderTopRail(): string {
  const links = CHAPTER_ITEMS.map(
    (item, idx) => `
      <a class="rail-link${idx === 0 ? ' is-active' : ''}" href="#${item.id}" data-rail-target="${item.id}">
        <span class="rail-num">${item.num}</span>
        <span>${item.label}</span>
      </a>`
  ).join('');

  return `
    <header class="top-rail" aria-label="Chapter navigation">
      <div class="top-rail-inner">
        <a class="rail-brand" href="#hero">
          <span class="rail-badge" aria-hidden="true">B</span>
          <span class="rail-brand-text">Braess's Paradox</span>
        </a>
        <nav class="rail-nav">${links}</nav>
      </div>
      <div class="rail-progress-track" aria-hidden="true">
        <div class="rail-progress-bar" id="rail-progress-bar"></div>
      </div>
    </header>
  `;
}

export function initTopRailScrollSpy(): void {
  const bar = document.getElementById('rail-progress-bar');
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-rail-target]'));
  const sections = CHAPTER_ITEMS.map((item) => document.getElementById(item.id)).filter(
    (el): el is HTMLElement => el !== null
  );

  const update = () => {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) {
      bar.style.width = `${Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)).toFixed(1)}%`;
    }

    let currentId = sections[0]?.id ?? 'hero';
    const probeY = scrollTop + 140;
    for (const sec of sections) {
      if (sec.offsetTop <= probeY) {
        currentId = sec.id;
      }
    }

    for (const link of links) {
      const isCurrent = link.dataset.railTarget === currentId;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

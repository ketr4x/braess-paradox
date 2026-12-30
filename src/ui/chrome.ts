import { iconArrowUp } from './icons';

export interface ChapterNavItem {
  id: string;
  num: string;
  label: string;
}

export const CHAPTER_ITEMS: ChapterNavItem[] = [
  { id: 'hero', num: '0', label: 'Paradox' },
  { id: 'ch1', num: '1', label: 'Balance' },
  { id: 'ch2', num: '2', label: 'Shortcut' },
  { id: 'ch3', num: '3', label: 'Volume' },
  { id: 'ch4', num: '4', label: 'Puzzles' },
  { id: 'ch5', num: '5', label: 'Sandbox' },
];

export function renderTopRail(): string {
  const links = CHAPTER_ITEMS.map(
    (item, idx) => `
      <a class="rail-link${idx === 0 ? ' is-active' : ''}" href="#${item.id}" aria-label="${item.num} ${item.label}" data-rail-target="${item.id}">
        <span class="rail-num">${item.num}</span>
        <span>${item.label}</span>
      </a>`
  ).join('');

  return `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <header class="top-rail">
      <div class="top-rail-inner">
        <a class="rail-brand" href="#hero">
          <span class="rail-badge" aria-hidden="true">B</span>
          <span class="rail-brand-text">Braess's Paradox</span>
        </a>
        <nav class="rail-nav" aria-label="Chapter navigation">${links}</nav>
      </div>
      <div class="rail-progress-track" aria-hidden="true">
        <div class="rail-progress-bar" id="rail-progress-bar"></div>
      </div>
    </header>
  `;
}

export function initTopRailScrollSpy(): void {
  const bar = document.getElementById('rail-progress-bar');
  const nav = document.querySelector<HTMLElement>('.rail-nav');
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-rail-target]'));
  const sections = CHAPTER_ITEMS.map((item) => document.getElementById(item.id)).filter(
    (el): el is HTMLElement => el !== null
  );
  let lastActiveId = '';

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

    if (nav && currentId !== lastActiveId) {
      lastActiveId = currentId;
      const activeLink = links.find((l) => l.dataset.railTarget === currentId);
      if (activeLink && nav.scrollWidth > nav.clientWidth + 4) {
        const targetLeft =
          activeLink.offsetLeft - nav.clientWidth / 2 + activeLink.clientWidth / 2;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        nav.scrollTo({
          left: Math.max(0, Math.min(nav.scrollWidth - nav.clientWidth, targetLeft)),
          behavior: reduced ? 'auto' : 'smooth',
        });
      }
    }
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

export function renderFooter(): string {
  return `
    <footer class="site-footer">
      <span>
        Made by
        <a class="footer-site-link" href="https://ketrax.ovh" target="_blank" rel="noopener noreferrer">ketrax.ovh</a>
      </span>
      <a class="footer-top-link" href="#hero">${iconArrowUp}<span>Back to top</span></a>
    </footer>
  `;
}

import './styles/theme.css';
import './styles/layout.css';
import { initTopRailScrollSpy, renderFooter, renderTopRail } from './ui/chrome';
import { initHero, renderHero } from './sections/hero';
import { initChapter1, renderChapter1 } from './sections/chapter1';
import { initChapter2, renderChapter2 } from './sections/chapter2';
import { initChapter3, renderChapter3 } from './sections/chapter3';
import { initChapter4, renderChapter4 } from './sections/chapter4';
import { initChapter5, renderChapter5 } from './sections/chapter5';

const app = document.getElementById('app');

if (app) {
  app.innerHTML = `
    ${renderTopRail()}
    <main id="main-content" tabindex="-1">
      ${renderHero()}
      ${renderChapter1()}
      ${renderChapter2()}
      ${renderChapter3()}
      ${renderChapter4()}
      ${renderChapter5()}
    </main>
    ${renderFooter()}
  `;

  initTopRailScrollSpy();
  initHero();
  initChapter1();
  initChapter2();
  initChapter3();
  initChapter4();
  initChapter5();
}

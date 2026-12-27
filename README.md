# The Road That Makes Traffic Worse: Braess's Paradox

![The Road That Makes Traffic Worse preview](./thumbnail.png)

An interactive explorable essay on **Braess's Paradox**: how opening a brand-new, zero-minute express shortcut can make *every single commuter's* drive 15 minutes slower, and why closing roads (or snipping a tensioned spring's center string) can speed up the whole system.

Built with Vite, TypeScript, and Canvas 2D, with no external charting libraries.

## What's Inside

- **Opening Experiment:** 4,000 commuters drive from `HOME` to `WORK` in 65.0 min. Flip one switch to open the 0-minute express shortcut and watch the average commute climb to **80.0 min**.
- **Chapter 1 (How Selfish Drivers Find Balance):** Drag the route split slider, inspect any road's delay equation (`T / 100` vs. `45 min`), or turn on *Let Drivers Decide* to watch selfish commuters settle into a 2,000 / 2,000 Nash Equilibrium.
- **Chapter 2 (Build the 0-Minute Superhighway):** Watch early switchers enjoy a ~45-minute shortcut before pulling the whole town onto both narrow bridges, tracked on a live commute sparkline. Includes a **"Try Switching Back!"** solo-driver test showing why no individual can leave the 80-min equilibrium (switching alone pushes your own drive to 85 min).
- **Chapter 3 (The Goldilocks Zone of Traffic):** Interactive phase diagram from `N = 500` to `10,000` commuters comparing Light Traffic (shortcut helps), the Paradox Zone (shortcut hurts, peaking at `N = 4,500` with the Roughgarden and Tardos `4/3` Price of Anarchy bound), and Heavy Gridlock (tie), plus a **Selfish (Nash) vs. Social Optimum** toggle.
- **Chapter 4 (Demolish a Road to Fix the City + Mechanical Analog):**
  - *Seoul's Cheonggyecheon (2003):* Close the elevated overpass to drop city commute time from 82 min to 65 min.
  - *NYC's 42nd Street (1990):* Close both crosstown cuts on a 6-node Midtown grid to bring commutes from 81 min down to 64 min.
  - *Smart Congestion Toll:* Keep the shortcut open and set a Pigouvian toll so selfish drivers self-organize to 65 min or faster (hitting the 64.7 min social optimum at a 22.5-min toll).
  - *Springs & Strings:* 2D spring-mass simulation of Cohen & Horowitz (1991). Snip the taut center string and watch the 10 kg weight physically rise **+40 cm higher**.
- **Chapter 5 (Free Transit Sandbox):** Toggle any road open or closed, tune commuter count, shortcut travel time, and congestion toll, pause or step traffic, and compare live Nash vs. Social Optimum routing.

## Running Locally

```bash
npm install
npm run dev
```

## Static Production Build

```bash
npm run build
npm run preview
```

Outputs a self-contained static bundle to `dist/` with relative asset paths (`base: './'`), ready for GitHub Pages, Vercel, or Netlify.

## Credits & Further Reading

- Dietrich Braess (1968), *"Über ein Paradoxon aus der Verkehrsplanung"*, Unternehmensforschung 12, 258-268.
- Joel E. Cohen & Paul Horowitz (1991), *"Paradoxical behaviour of mechanical and electrical networks"*, Nature 352, 699-701.
- Tim Roughgarden & Éva Tardos (2002), *"How Bad is Selfish Routing?"*, Journal of the ACM 49(2), 236-259.

## License

[MIT](./LICENSE)

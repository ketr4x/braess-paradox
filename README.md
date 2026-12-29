# The Road That Makes Traffic Worse

![Preview](./thumbnail.png)

Live at [braess.ketrax.ovh](https://braess.ketrax.ovh).

Interactive explainer on Braess's Paradox: how adding a zero-minute shortcut to a road network can make everyone's commute longer, and why closing a road (or cutting a string in a spring network) can speed things up.

Everything runs client-side with TypeScript and Canvas 2D.

## Sections

- **Opening demo:** 4,000 commuters traveling from `HOME` to `WORK` in 65.0 min. Open the express shortcut and watch the average commute jump to 80.0 min.
- **1. Selfish routing:** Adjust the route split manually, inspect road latency formulas (`T / 100` vs. `45 min`), or let drivers pick their own shortest route until they settle at a 2,000 / 2,000 Nash equilibrium.
- **2. The 0-minute shortcut:** Open the bridge and watch commuters shift onto both narrow roads on a live sparkline. Includes a solo-driver test showing why switching back alone makes your own trip worse (85 min vs. 80 min).
- **3. Traffic volume phase diagram:** Sweep commuter count from `N = 500` to `10,000` to see where the shortcut helps, where it hurts (peaking at the `4/3` Price of Anarchy bound), and where traffic saturates. Toggle Nash vs. Social Optimum.
- **4. City puzzles & spring-string analog:** Three road-fixing puzzles (Seoul's Cheonggyecheon overpass, NYC's 42nd Street grid, and a Pigouvian congestion toll) plus a 2D physics simulation of Cohen & Horowitz's spring-and-string paradox.
- **5. Sandbox:** Toggle any road open or closed, tweak traffic volume, shortcut time, and toll, and compare Nash routing against the social optimum.

## Running locally

```bash
npm install
npm run dev
```

Build static files into `dist/` (pushes to `main` are deployed to GitHub Pages by `.github/workflows/deploy.yml`):

```bash
npm run build
npm run preview
```

## References

- Dietrich Braess (1968), *"Über ein Paradoxon aus der Verkehrsplanung"*, Unternehmensforschung 12, 258-268.
- Joel E. Cohen & Paul Horowitz (1991), *"Paradoxical behaviour of mechanical and electrical networks"*, Nature 352, 699-701.
- Tim Roughgarden & Éva Tardos (2002), *"How Bad is Selfish Routing?"*, Journal of the ACM 49(2), 236-259.

## License

[MIT](./LICENSE)

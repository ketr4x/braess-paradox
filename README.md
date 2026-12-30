# The Road That Makes Traffic Worse

[braess.ketrax.ovh](https://braess.ketrax.ovh)

![Preview](./thumbnail.png)

Interactive explainer on Braess's Paradox: how adding a zero-minute shortcut to a road network can make everyone's commute longer, and why closing a road (or cutting a string in a spring network) can speed things up. Equilibria are solved live in the browser: `src/sim/networkSolver.ts` enumerates every route and runs a pairwise Frank-Wolfe solver for Nash (Wardrop) and social-optimum flows on affine road latencies, `src/sim/networkCanvas.ts` draws the network and moving cars on Canvas 2D, and `src/sim/springToy.ts` simulates the Cohen & Horowitz spring-and-string demo.

## What's in here

1. **Opening demo:** 4,000 commuters travel from `HOME` to `WORK` in 65 minutes. Open the shortcut to see how the average commute changes.
2. **Selfish routing:** Adjust the route split by hand, inspect the road latency formulas (`T / 100` vs. `45 min`), or let drivers pick their own shortest route until they settle at a 2,000 / 2,000 Nash equilibrium.
3. **The 0-minute shortcut:** Try taking the old route alone after everyone switches to the shortcut. Close and reopen the shortcut to replay the traffic shift.
4. **Traffic volume phase diagram:** Sweep the commuter count from `N = 500` to `10,000` to see where the shortcut helps, where it hurts (peaking at the `4/3` Price of Anarchy bound), and where it goes unused. Toggle Nash vs. social optimum.
5. **City puzzles & spring-string analog:** Three simulated puzzles (Seoul's Cheonggyecheon overpass, NYC's 42nd Street closure, a congestion toll) plus a 2D physics toy where cutting the center string makes the hanging weight rise.
6. **Sandbox:** Toggle any road open or closed, then tweak traffic volume, shortcut time, and toll to compare Nash routing against the social optimum.

## Dev & build

```bash
npm install
npm run dev
```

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

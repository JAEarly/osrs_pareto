# OSRS Production Pareto

An interactive Pareto-frontier explorer for Old School RuneScape production skills. It answers the question: *given my levels, what should I make right now for the best trade-off between XP/hr and GP/hr?*

**Live site: https://jearly.co.uk/projects/osrs_pareto/**

![Screenshot of the summary page](docs/screenshot.png)

## What it does

Covers Smithing, Cooking, Crafting, Fletching, and Herblore, with Mining, Fishing, and Woodcutting available as gathering routes for raw materials. For every producible item it enumerates every way to obtain the inputs (buy from the GE, gather them yourself, or craft intermediate products), prices each full strategy against live Grand Exchange data, and plots the Pareto front over XP/hr and GP/hr — the strategies where you can't do better on one axis without giving up the other.

Features:

- **Live GE prices** from the [OSRS wiki real-time prices API](https://prices.runescape.wiki/) — 5-minute volume-weighted averages with automatic refresh, falling back to the latest trade for thinly traded items.
- **Player lookup** via the [Wise Old Man API](https://wiseoldman.net/) — enter a username to filter everything by your actual levels, or set levels by hand.
- **Skill and route filters** — optimize a single skill or any combination, and restrict routes to buy-only, gather-only, or mixed.
- **Quest gating** — strategies behind a quest (e.g. cannonballs behind Dwarf Cannon) are hidden until you mark it complete.
- **Low-volume filtering** — strategies whose output barely trades are excluded by default so the "profit" is actually realizable.
- **Item detail pages** — click any item to compare all of its strategies side by side, with a full input-tree cost breakdown.

## How it works

Recipes live in [`src/data/`](src/data) as hand-curated per-skill files describing inputs, outputs, XP, level/quest requirements, and game ticks per action. The engine ([`src/engine/`](src/engine)) treats them as a DAG: it enumerates every acquisition strategy for each item (buy vs. gather vs. craft at every input), evaluates each strategy's cycle time, cost, and revenue against live prices, and keeps the Pareto-optimal set per query.

### Modeling assumptions

- GE 2% sale tax is applied to revenue; NPC fees (e.g. tanning) are modeled per action.
- Prices are 5-minute volume-weighted averages: buy at the instant-buy price, sell at the instant-sell price.
- Cooking burn chance falls linearly to zero at the stop-burn level (cooking gauntlets supported); burnt attempts consume inputs and give nothing.
- Iron smelting assumes a ring of forging (100% success).
- Untradeable tools (moulds, needles, chisels, knives) cost nothing.
- Gathering ticks are optimistic per-resource averages at a good spot.
- Banking and travel time are ignored.

## Development

```bash
npm install
npm run dev     # dev server
npm test        # unit tests (engine + data validation)
npm run build   # type-check + production build
```

Data tooling (used after editing recipe data):

```bash
npx vite-node scripts/check-names.ts        # verify every item name exists in the GE mapping
npx vite-node scripts/sanity.ts [skill...]  # print live Pareto front + best picks for spot checks
```

Uses [`@jaearly/site-ui`](https://github.com/JAEarly/jaearly-ui) for the shared site header and design tokens, so the embedded app matches [jearly.co.uk](https://jearly.co.uk).

Not deployed on its own — [jaearly.github.io](https://github.com/JAEarly/jaearly.github.io)'s CI checks out this repo, builds it, and copies the output into its own `dist/projects/osrs_pareto/` at deploy time.

## License

[MIT](LICENSE)

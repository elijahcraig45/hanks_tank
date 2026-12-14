/**
 * The CFP bracket as a drawable tree, built from season_sim_bracket rows.
 *
 * A tree only exists once the committee has set the field: every seed held by one team
 * in every simulation. Before selection day a team's seed moves from one simulation to
 * the next, so no single bracket can be drawn; buildCfpTree returns null then, and for
 * any rows that do not fit a bracket (a team in two games of one round, a game without
 * exactly two sides).
 */

// A share this close to 1 is a certainty written out in floating point.
const SURE = 0.9995;
const num = (v) => Number(v);

/** team -> seed when every seed slot holds one team in every simulation, else null. */
export function settledSeeds(rows = [], bracket = 'CFP') {
  const seeds = rows.filter((r) => r.bracket === bracket && r.round === 'seed');
  if (!seeds.length) return null;
  const seedOf = new Map();
  const slots = new Set();
  for (const r of seeds) {
    if (!(num(r.p_slot) >= SURE) || slots.has(num(r.slot)) || seedOf.has(r.team)) return null;
    slots.add(num(r.slot));
    seedOf.set(r.team, num(r.slot));
  }
  return seedOf;
}

/**
 * A game is final when both teams are certain to be in it and one won it in every
 * simulation. The sim fixes played games, so that is how a result shows in its rows; an
 * unplayed game between two playoff teams practically never goes one way in all 10,000
 * draws.
 */
function isDecided(teams) {
  if (teams.length !== 2 || teams.some((t) => t.pSlot < SURE)) return false;
  const wins = teams.map((t) => t.pWin);
  return wins.some((p) => p >= SURE) && wins.some((p) => p <= 1 - SURE);
}

/**
 * Rows -> { columns: [{ round, order, games }] } or null.
 *
 * Each game has two sides, top (the better seed) first. A side is either a seeded team
 * or every team that can come out of one earlier game (`feeder`), each with p_slot (how
 * often it gets here) and p_win (how often it gets here and wins). Columns run from the
 * first round to the final, and games within a column are in drawing order: walking back
 * from the final, top side before bottom, so each game sits level with what feeds it.
 */
export function buildCfpTree(rows = [], bracket = 'CFP') {
  const seedOf = settledSeeds(rows, bracket);
  if (!seedOf) return null;

  const games = new Map();
  rows.forEach((r) => {
    if (r.bracket !== bracket || r.round === 'seed' || !(num(r.p_slot) > 0)) return;
    const key = `${num(r.round_order)}:${num(r.slot)}`;
    if (!games.has(key)) {
      games.set(key, {
        key, round: r.round, order: num(r.round_order), slot: num(r.slot), label: r.slot_label, teams: [],
      });
    }
    games.get(key).teams.push({
      team: r.team,
      name: r.team_name || r.team,
      seed: seedOf.get(r.team) ?? null,
      pSlot: num(r.p_slot),
      pWin: num(r.p_win) || 0,
    });
  });
  if (!games.size) return null;

  const orders = [...new Set([...games.values()].map((g) => g.order))].sort((a, b) => a - b);
  const gameOf = new Map();
  for (const g of games.values()) {
    for (const t of g.teams) {
      const k = `${g.order}|${t.team}`;
      if (gameOf.has(k)) return null;
      gameOf.set(k, g.key);
    }
  }

  for (const g of games.values()) {
    const prev = orders[orders.indexOf(g.order) - 1];
    const sides = new Map();
    g.teams.forEach((t) => {
      const feeder = prev === undefined ? undefined : gameOf.get(`${prev}|${t.team}`);
      const key = feeder ? `game:${feeder}` : `seed:${t.seed}`;
      if (!sides.has(key)) sides.set(key, { key, feeder: feeder || null, teams: [] });
      sides.get(key).teams.push(t);
    });
    if (sides.size !== 2) return null;
    g.sides = [...sides.values()]
      .map((s) => ({
        ...s,
        best: Math.min(...s.teams.map((t) => t.seed ?? Infinity)),
        teams: [...s.teams].sort((a, b) => b.pWin - a.pWin || (a.seed ?? 99) - (b.seed ?? 99)),
      }))
      .sort((a, b) => a.best - b.best);
    g.decided = isDecided(g.teams);
  }

  const finals = [...games.values()].filter((g) => g.order === orders[orders.length - 1]);
  if (finals.length !== 1) return null;
  const columns = orders.map((order) => ({ order, round: null, games: [] }));
  const place = (g) => {
    g.sides.forEach((s) => { if (s.feeder) place(games.get(s.feeder)); });
    const col = columns[orders.indexOf(g.order)];
    col.round = g.round;
    col.games.push(g);
  };
  place(finals[0]);

  // Draw only shapes the layout can join: each column has as many games as the next
  // (byes: one feeder per game) or twice as many (pairs meet).
  for (let i = 0; i < columns.length - 1; i += 1) {
    const a = columns[i].games.length;
    const b = columns[i + 1].games.length;
    if (a !== b && a !== 2 * b) return null;
  }
  if (columns.reduce((n, c) => n + c.games.length, 0) !== games.size) return null;
  return { columns };
}

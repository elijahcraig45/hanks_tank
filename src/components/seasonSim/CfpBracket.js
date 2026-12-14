import React from 'react';
import { ROUND_LABEL, fmtPct } from './simFormat';

// Teams shown per side of a game; the rest fold into one "+N more" line.
const MAX_PER_SIDE = 3;
const SURE = 0.9995;

const COLUMN_LABEL = { ...ROUND_LABEL, final: 'Championship' };

function Team({ t, decided }) {
  const sure = t.pSlot >= SURE;
  const won = decided && t.pWin >= SURE;
  const lost = decided && !won;
  const cls = [
    'cfp-team',
    sure ? '' : 'cfp-team--maybe',
    won ? 'cfp-team--won' : '',
    lost ? 'cfp-team--lost' : '',
  ].filter(Boolean).join(' ');
  let title = t.name;
  if (!sure) title += `: reaches this game in ${fmtPct(t.pSlot)} of simulations`;
  return (
    <li className={cls} title={title}>
      <span className="cfp-seed">{t.seed ?? ''}</span>
      <span className="cfp-name">{t.name}</span>
      <span className="cfp-p">
        {won && 'Won'}
        {lost && 'Lost'}
        {!decided && fmtPct(t.pWin)}
      </span>
    </li>
  );
}

function Side({ side, decided }) {
  const shown = side.teams.slice(0, MAX_PER_SIDE);
  const rest = side.teams.slice(MAX_PER_SIDE);
  const restWin = rest.reduce((s, t) => s + t.pWin, 0);
  return (
    <ul className="cfp-side">
      {shown.map((t) => <Team key={t.team} t={t} decided={decided} />)}
      {rest.length > 0 && (
        <li className="cfp-more" title={rest.map((t) => `${t.name} ${fmtPct(t.pWin)}`).join(', ')}>
          +{rest.length} more <span className="cfp-p">{fmtPct(restWin)}</span>
        </li>
      )}
    </ul>
  );
}

function Game({ game }) {
  return (
    <div
      className={`cfp-game${game.decided ? ' cfp-game--decided' : ''}`}
      data-testid="cfp-game"
      aria-label={`${COLUMN_LABEL[game.round] || game.round}: ${game.label}`}
    >
      {game.sides.map((s) => <Side key={s.key} side={s} decided={game.decided} />)}
    </div>
  );
}

/**
 * The playoff drawn as a bracket, first round on the left to the final on the right.
 * Each game lists who can be in it, by side, with each team's chance to win that game;
 * a grey name has to win its way there first. Rendering only: the tree comes from
 * buildCfpTree.
 */
export default function CfpBracket({ tree }) {
  const { columns } = tree;
  return (
    <div className="cfp-scroll" tabIndex={0} aria-label="Playoff bracket, scrolls sideways">
      <div className="cfp-tree" style={{ '--cfp-cols': columns.length }}>
        {columns.map((col, i) => {
          const next = columns[i + 1];
          const prev = columns[i - 1];
          const out = !next ? 'none' : next.games.length === col.games.length ? 'straight' : 'pair';
          const inn = !prev ? 'none' : prev.games.length === col.games.length ? 'straight' : 'pair';
          const cells = col.games.map((g) => (
            <div key={g.key} className="cfp-cell"><Game game={g} /></div>
          ));
          return (
            <div key={col.order} className="cfp-col">
              <h4 className="cfp-col-name">{COLUMN_LABEL[col.round] || col.round}</h4>
              <div className={`cfp-col-body cfp-out--${out} cfp-in--${inn}`}>
                {out === 'pair'
                  ? cells.reduce((pairs, c, k) => {
                    if (k % 2 === 0) pairs.push([]);
                    pairs[pairs.length - 1].push(c);
                    return pairs;
                  }, []).map((pair) => (
                    <div key={pair[0].key} className="cfp-pair">{pair}</div>
                  ))
                  : cells}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

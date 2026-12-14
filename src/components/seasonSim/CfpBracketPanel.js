import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../../services/api';
import CfpBracket from './CfpBracket';
import { buildCfpTree } from './cfpTree';
import { METHOD_URL, fmtComputedAt } from './simFormat';
import '../styles/SeasonSim.css';

/**
 * The CFP bracket as an extra panel (the FBS power rankings page carries it).
 *
 * Reads the latest season-sim slice and draws the bracket once the committee has set the
 * field. Until then, or with no sim for the season, it renders nothing: the projected
 * bracket before selection day lives on the Season projections page.
 */
export default function CfpBracketPanel({ season }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    ApiService.getSeasonSim('cfb', { season })
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setData(null); });
    return () => { cancelled = true; };
  }, [season]);

  const tree = useMemo(() => buildCfpTree(data?.bracket || []), [data]);
  if (!tree) return null;

  const meta = data.meta || {};
  return (
    <section className="ft-panel ssim-panel cfp-panel" data-testid="cfp-bracket" aria-label="College Football Playoff bracket">
      <div className="ssim-head">
        <div>
          <h2 className="ssim-h2">College Football Playoff</h2>
          <p className="ssim-meta">
            {meta.as_of_week != null ? `As of week ${meta.as_of_week}` : 'Latest run'}
            {meta.n_sims ? ` · ${Number(meta.n_sims).toLocaleString('en-US')} simulations` : ''}
            {meta.computed_at ? ` · run ${fmtComputedAt(meta.computed_at)}` : ''}
          </p>
        </div>
      </div>
      <p className="ssim-note">
        The committee&apos;s field and seeds. Each percentage is a team&apos;s chance to win that
        game, so the teams in one game add up to 100%. A grey name has to win an earlier game
        to get there; finished games show who won.
      </p>
      <CfpBracket tree={tree} />
      <p className="ssim-foot">
        <Link to="/cfb/fbs/projections">Full season projections</Link>
        {' · '}
        <a href={meta.method_url || METHOD_URL}>How the simulation works</a>
      </p>
    </section>
  );
}

import { act, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ApiService from '../../services/api';
import CfpBracketPanel from './CfpBracketPanel';
import SeasonSimSection from './SeasonSimSection';
import { buildCfpTree, settledSeeds } from './cfpTree';

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    getSeasonSim: jest.fn(),
    getSeasonSimTeam: jest.fn(),
    seasonSimExportUrl: jest.fn(),
  },
}));

const NAMES = {
  UGA: 'Georgia Bulldogs', UTAH: 'Utah Utes', ND: 'Notre Dame Fighting Irish', WAKE: 'Wake Forest Demon Deacons',
  TEX: 'Texas Longhorns', TENN: 'Tennessee Volunteers', MIA: 'Miami Hurricanes', BYU: 'BYU Cougars',
  IU: 'Indiana Hoosiers', TTU: 'Texas Tech Red Raiders', IOWA: 'Iowa Hawkeyes', BOIS: 'Boise State Broncos',
};

// The live 2026 slice as of week 16 (selection day done, no CFP game played yet).
const RAW = [
  ['seed', 0, 1, '#1 seed', 'UGA', 1, 1],
  ['seed', 0, 2, '#2 seed', 'UTAH', 1, 1],
  ['seed', 0, 3, '#3 seed', 'ND', 1, 1],
  ['seed', 0, 4, '#4 seed', 'WAKE', 1, 1],
  ['seed', 0, 5, '#5 seed', 'TEX', 1, 1],
  ['seed', 0, 6, '#6 seed', 'TENN', 1, 1],
  ['seed', 0, 7, '#7 seed', 'MIA', 1, 1],
  ['seed', 0, 8, '#8 seed', 'BYU', 1, 1],
  ['seed', 0, 9, '#9 seed', 'IU', 1, 1],
  ['seed', 0, 10, '#10 seed', 'TTU', 1, 1],
  ['seed', 0, 11, '#11 seed', 'IOWA', 1, 1],
  ['seed', 0, 12, '#12 seed', 'BOIS', 1, 1],
  ['first_round', 1, 1, '8 vs 9', 'IU', 1, 0.5406],
  ['first_round', 1, 1, '8 vs 9', 'BYU', 1, 0.4594],
  ['first_round', 1, 2, '7 vs 10', 'MIA', 1, 0.6265],
  ['first_round', 1, 2, '7 vs 10', 'TTU', 1, 0.3735],
  ['first_round', 1, 3, '6 vs 11', 'TENN', 1, 0.5943],
  ['first_round', 1, 3, '6 vs 11', 'IOWA', 1, 0.4057],
  ['first_round', 1, 4, '5 vs 12', 'TEX', 1, 0.7812],
  ['first_round', 1, 4, '5 vs 12', 'BOIS', 1, 0.2188],
  ['quarterfinal', 2, 1, '1 vs 8/9', 'UGA', 1, 0.7129],
  ['quarterfinal', 2, 1, '1 vs 8/9', 'IU', 0.5406, 0.1813],
  ['quarterfinal', 2, 1, '1 vs 8/9', 'BYU', 0.4594, 0.1058],
  ['quarterfinal', 2, 2, '2 vs 7/10', 'UTAH', 1, 0.508],
  ['quarterfinal', 2, 2, '2 vs 7/10', 'MIA', 0.6265, 0.3148],
  ['quarterfinal', 2, 2, '2 vs 7/10', 'TTU', 0.3735, 0.1772],
  ['quarterfinal', 2, 3, '3 vs 6/11', 'ND', 1, 0.6365],
  ['quarterfinal', 2, 3, '3 vs 6/11', 'TENN', 0.5943, 0.2178],
  ['quarterfinal', 2, 3, '3 vs 6/11', 'IOWA', 0.4057, 0.1457],
  ['quarterfinal', 2, 4, '4 vs 5/12', 'WAKE', 1, 0.5781],
  ['quarterfinal', 2, 4, '4 vs 5/12', 'TEX', 0.7812, 0.3633],
  ['quarterfinal', 2, 4, '4 vs 5/12', 'BOIS', 0.2188, 0.0586],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'UGA', 0.7129, 0.4767],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'WAKE', 0.5781, 0.231],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'TEX', 0.3633, 0.1338],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'IU', 0.1813, 0.0994],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'BYU', 0.1058, 0.0449],
  ['semifinal', 3, 1, 'QF1 vs QF4', 'BOIS', 0.0586, 0.0142],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'ND', 0.6365, 0.3887],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'UTAH', 0.508, 0.2274],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'MIA', 0.3148, 0.1306],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'TENN', 0.2178, 0.1063],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'TTU', 0.1772, 0.0741],
  ['semifinal', 3, 2, 'QF2 vs QF3', 'IOWA', 0.1457, 0.0729],
  ['final', 4, 1, 'national championship', 'UGA', 0.4767, 0.2981],
  ['final', 4, 1, 'national championship', 'ND', 0.3887, 0.2047],
  ['final', 4, 1, 'national championship', 'WAKE', 0.231, 0.1118],
  ['final', 4, 1, 'national championship', 'UTAH', 0.2274, 0.0978],
  ['final', 4, 1, 'national championship', 'TEX', 0.1338, 0.0588],
  ['final', 4, 1, 'national championship', 'MIA', 0.1306, 0.0553],
  ['final', 4, 1, 'national championship', 'TENN', 0.1063, 0.0429],
  ['final', 4, 1, 'national championship', 'IU', 0.0994, 0.0476],
  ['final', 4, 1, 'national championship', 'TTU', 0.0741, 0.0306],
  ['final', 4, 1, 'national championship', 'IOWA', 0.0729, 0.0292],
  ['final', 4, 1, 'national championship', 'BYU', 0.0449, 0.0177],
  ['final', 4, 1, 'national championship', 'BOIS', 0.0142, 0.0055],
];

const meta = {
  sport: 'cfb', season: 2026, as_of_week: 16, computed_at: '2026-12-14T18:08:05.660Z',
  model_version: 'season_sim_v1', n_sims: 10000,
};
const row = ([round, order, slot, label, team, pSlot, pWin]) => ({
  ...meta, bracket: 'CFP', round, round_order: order, slot, slot_label: label,
  team, team_name: NAMES[team], p_slot: pSlot, p_win: pWin, is_modal: false, modal_opponent: null,
});
const week16 = RAW.map(row);

// Indiana beats BYU in the first round: the sim then fixes that game and Indiana's spot.
const afterIndiana = week16
  .filter((r) => !(r.round_order >= 2 && r.team === 'BYU'))
  .map((r) => {
    if (r.round === 'first_round' && r.slot === 1) return { ...r, p_win: r.team === 'IU' ? 1 : 0 };
    if (r.round === 'quarterfinal' && r.team === 'IU') return { ...r, p_slot: 1, p_win: 0.29 };
    if (r.round === 'quarterfinal' && r.team === 'UGA') return { ...r, p_win: 0.71 };
    return r;
  });

const teamsOf = (g) => g.sides.map((s) => s.teams.map((t) => t.team));

describe('buildCfpTree', () => {
  test('draws the 12-team bracket with each game level with its feeders', () => {
    const tree = buildCfpTree(week16);
    expect(tree.columns.map((c) => c.round)).toEqual(['first_round', 'quarterfinal', 'semifinal', 'final']);
    expect(tree.columns.map((c) => c.games.length)).toEqual([4, 4, 2, 1]);
    // Walking back from the final, top half first: 1 and 4 meet, then 2 and 3.
    expect(tree.columns[1].games.map((g) => g.label)).toEqual(['1 vs 8/9', '4 vs 5/12', '2 vs 7/10', '3 vs 6/11']);
    expect(tree.columns[0].games.map((g) => g.label)).toEqual(['8 vs 9', '5 vs 12', '7 vs 10', '6 vs 11']);
    expect(teamsOf(tree.columns[1].games[0])).toEqual([['UGA'], ['IU', 'BYU']]);
    expect(teamsOf(tree.columns[0].games[0])).toEqual([['BYU'], ['IU']]);
    expect(teamsOf(tree.columns[2].games[0])).toEqual([['UGA', 'IU', 'BYU'], ['WAKE', 'TEX', 'BOIS']]);
    const final = tree.columns[3].games[0];
    expect(final.sides.map((s) => s.teams[0].team)).toEqual(['UGA', 'ND']);
    expect(final.sides.map((s) => s.teams.length)).toEqual([6, 6]);
    expect(tree.columns.flatMap((c) => c.games).some((g) => g.decided)).toBe(false);
  });

  test('a played game is decided and its winner moves on alone', () => {
    const tree = buildCfpTree(afterIndiana);
    const [fr1] = tree.columns[0].games;
    const [qf1] = tree.columns[1].games;
    expect(fr1.decided).toBe(true);
    expect(teamsOf(qf1)).toEqual([['UGA'], ['IU']]);
    expect(qf1.decided).toBe(false);
  });

  test('no bracket before the committee sets the field', () => {
    const projected = [
      ...week16.filter((r) => !(r.round === 'seed' && r.slot <= 2)),
      { ...row(['seed', 0, 1, '#1 seed', 'UGA', 0.6, 0.6]) },
      { ...row(['seed', 0, 1, '#1 seed', 'UTAH', 0.4, 0.4]) },
      { ...row(['seed', 0, 2, '#2 seed', 'UTAH', 0.6, 0.6]) },
    ];
    expect(settledSeeds(projected)).toBeNull();
    expect(buildCfpTree(projected)).toBeNull();
    expect(buildCfpTree([])).toBeNull();
  });

  test('rows that cannot form one bracket draw nothing', () => {
    // Georgia in two quarterfinals at once.
    const broken = [...week16, row(['quarterfinal', 2, 4, '4 vs 5/12', 'UGA', 0.1, 0.05])];
    expect(buildCfpTree(broken)).toBeNull();
  });
});

describe('CfpBracketPanel', () => {
  const renderPanel = () => render(<MemoryRouter><CfpBracketPanel season={2026} /></MemoryRouter>);

  test('draws every game with each team\'s chance to win it', async () => {
    ApiService.getSeasonSim.mockResolvedValue({ teams: [], bracket: week16, meta });
    renderPanel();
    const panel = await screen.findByTestId('cfp-bracket');
    expect(within(panel).getByText('As of week 16', { exact: false })).toBeInTheDocument();
    const games = within(panel).getAllByTestId('cfp-game');
    expect(games).toHaveLength(11);
    // Quarterfinal 1: Georgia waits for the 8/9 winner.
    const qf1 = games.find((g) => g.getAttribute('aria-label') === 'Quarterfinals: 1 vs 8/9');
    const uga = within(qf1).getByText('Georgia Bulldogs').closest('li');
    expect(within(uga).getByText('71%')).toBeInTheDocument();
    expect(within(qf1).getByText('Indiana Hoosiers').closest('li')).toHaveClass('cfp-team--maybe');
    // The final folds each half past three teams.
    const final = games.find((g) => g.getAttribute('aria-label').startsWith('Championship'));
    expect(within(final).getAllByText(/\+3 more/)).toHaveLength(2);
    expect(ApiService.getSeasonSim).toHaveBeenCalledWith('cfb', { season: 2026 });
  });

  test('a finished game shows who won', async () => {
    ApiService.getSeasonSim.mockResolvedValue({ teams: [], bracket: afterIndiana, meta: { ...meta, as_of_week: 17 } });
    renderPanel();
    const panel = await screen.findByTestId('cfp-bracket');
    const fr1 = within(panel).getAllByTestId('cfp-game')
      .find((g) => g.getAttribute('aria-label') === 'First round: 8 vs 9');
    expect(within(fr1).getByText('Indiana Hoosiers').closest('li')).toHaveClass('cfp-team--won');
    expect(within(fr1).getByText('BYU Cougars').closest('li')).toHaveClass('cfp-team--lost');
    expect(within(fr1).getByText('Won')).toBeInTheDocument();
  });

  test('renders nothing before selection day', async () => {
    ApiService.getSeasonSim.mockResolvedValue({
      teams: [], bracket: [row(['seed', 0, 1, '#1 seed', 'UGA', 0.6, 0.6])], meta,
    });
    const { container } = renderPanel();
    await waitFor(() => expect(ApiService.getSeasonSim).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Season projections copy', () => {
  test('says the field is the committee\'s once it is set', async () => {
    const team = {
      ...meta, team: 'UGA', team_name: 'Georgia Bulldogs', conference: 'SEC', division: null,
      wins: 12, losses: 1, ties: 0, rating: 24.3, p_playoffs: 1, p_champion: 0.298,
    };
    ApiService.getSeasonSim.mockResolvedValue({ teams: [team], bracket: week16, meta });
    render(<SeasonSimSection sport="cfb" season={2026} />);
    expect(await screen.findByText('Playoff bracket')).toBeInTheDocument();
    expect(screen.getByText(/The committee has set the field/)).toBeInTheDocument();
    expect(screen.queryByText(/committee-proxy/)).toBeNull();
  });
});

// The twelve stops of Friend Trail, three in each place. Rows hang from the top and have 9 and 8 bubbles in turn.
//   r y b g p  red, yellow, blue, green, purple        R Y B G P  the same, frozen
//   F friend    C china cup    L lamp    . nothing     par: hiccups for three stars
export const STOPS = [
  { place: 'shallows', par: 5, rows: ['yrbyrbyrb', 'rFryybFr', 'bbrryybby', '.rryybb.'] },
  { place: 'shallows', par: 8, rows: ['bryrbybry', 'bFryyFbr', 'yybbrryyb', 'yyFbrFyy', 'brr.y.bbr'] },
  { place: 'shallows', par: 10, rows: ['yrrbbyyrr', 'yFrbFyrF', 'rrbbyyrrb', 'byyFrFbb', 'bbyrrbyyr', '.b.yy.r.'] },
  { place: 'teahouse', par: 8, rows: ['rrCggCyyb', 'rFCggCFb', 'bbyyrrggb', 'byFrrFgg', '.yy...rr.'] },
  { place: 'teahouse', par: 10, rows: ['CrrbbyygC', 'CFrbbyFC', 'CggrrbbyC', '.gFryFb.', '.ggr.byy.'] },
  { place: 'teahouse', par: 12, rows: ['rrggbbyyr', 'rFgbbyFr', 'yCCrrCCgg', 'yybFFrgg', 'bbrryybbr', '.brCCyb.'] },
  { place: 'cave', par: 9, rows: ['bbyyggrrb', 'bFygLrFb', 'rrbbyyggr', 'rgFbbFgr', '.gg.r.yy.'] },
  { place: 'cave', par: 11, rows: ['rrggyybbr', 'rFLgyLFr', 'bbyyrrggb', 'byyFFrgg', 'rrbbggyyr', 'r.bL.g.y'] },
  { place: 'cave', par: 13, rows: ['bbFrrFggb', 'byyrggyb', 'LrryybbrL', 'grFyyFrg', 'ggbbrryyg', 'gbLrryLb', '..FyybF..'] },
  { place: 'ice', par: 10, rows: ['ppbbrryyp', 'pFbbryFp', 'GGyyPPbbG', 'GyFPPFbG', '.yy.g.bb.'] },
  { place: 'ice', par: 12, rows: ['RRggbbppR', 'RFgbbpFR', 'yyppGGrry', 'ypFGgFry', 'bbRRyyppb', '.bFrrFb.'] },
  { place: 'ice', par: 15, rows: ['ppyyFbbrr', 'pFygbLFr', 'CggrrppyC', 'CgLrpYFC', 'BBggyyRRb', 'BpFggFRb', '.pp.r.bb.'] },
];
const COLORS = 'rybgp';

/** The bubbles of a stop: [{ q, r, ball }]. */
export function readStop({ rows }) {
  let friends = 0;
  return rows.flatMap((row, r) =>
    [...row].flatMap((ch, i) => {
      if (ch === '.') return [];
      const c = COLORS.indexOf(ch.toLowerCase());
      const ball = ch === 'F' ? { t: 'friend', who: friends++ } : ch === 'C' ? { t: 'cup' } : ch === 'L' ? { t: 'lamp' } : ch === ch.toLowerCase() ? { c } : { c, ice: true };
      return [{ q: i - Math.floor(r / 2), r, ball }];
    }),
  );
}

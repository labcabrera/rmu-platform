// Workspace spec 106, decision 8: the tactical boards store feet, the unit of the rules, instead of meters. This
// converts the boards stored before that: positions of actors and scenery, the size of the board (rounded up to a
// multiple of 5') and its grid (the 2 m default becomes 5').
//
// A board in meters is one without `movements`, the list rmu-api-tactical-board adds with the same change; the
// migration creates it empty, so it is idempotent.
//
// Run with `make mongo-migrate f=scripts/migrations/087-tactical-boards-to-feet.js` (DRY_RUN=1 to only report), after
// `make mongo-backup` and before deploying rmu-api-tactical-board and rmu-mfe-tactical-board.

const dryRun = typeof DRY_RUN !== 'undefined' && DRY_RUN === true;
const prefix = dryRun ? '[dry-run] ' : '';
const boards = db.getSiblingDB('rmu-tactical-board').getCollection('boards');

const FEET_PER_METER = 3.28084;
const feet = value => Math.round(value * FEET_PER_METER * 10) / 10;
const point = ({ x, y }) => ({ x: feet(x), y: feet(y) });
const side = value => Math.ceil((value * FEET_PER_METER) / 5) * 5;

let converted = 0;
boards.find({ movements: { $exists: false } }).forEach(board => {
  const dimensions = {
    width: side(board.dimensions.width),
    height: side(board.dimensions.height),
    grid: board.dimensions.grid === 2 ? 5 : Math.max(1, Math.round(board.dimensions.grid * FEET_PER_METER)),
  };
  const actorPositions = (board.actorPositions ?? []).map(entry => ({ ...entry, position: point(entry.position) }));
  const scenery = (board.scenery ?? []).map(item => ({ ...item, position: point(item.position) }));
  print(
    `${prefix}${board.gameId}: ${board.dimensions.width} x ${board.dimensions.height} m -> ` +
      `${dimensions.width} x ${dimensions.height}', ${actorPositions.length} actors, ${scenery.length} scenery`,
  );
  if (!dryRun) {
    boards.updateOne(
      { _id: board._id, movements: { $exists: false } },
      { $set: { dimensions, actorPositions, scenery, movements: [] }, $inc: { version: 1 } },
    );
  }
  converted++;
});
print(`${prefix}${converted} boards converted to feet`);

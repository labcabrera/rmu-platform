// Workspace spec 108, decision 2: rmu-api-tactical-board deletes the board of a tactical game when the game is deleted,
// by its event. The boards of the games deleted before that, and of any game whose event was lost (decision 1), stay
// behind: this deletes every board whose game is not in rmu-tactical.
//
// It can be run again at any time. Run with
// `make mongo-migrate f=scripts/migrations/088-tactical-boards-of-deleted-games.js` (DRY_RUN=1 to only list), after
// `make mongo-backup`.

const dryRun = typeof DRY_RUN !== 'undefined' && DRY_RUN === true;
const prefix = dryRun ? '[dry-run] ' : '';
const boards = db.getSiblingDB('rmu-tactical-board').getCollection('boards');
const games = db.getSiblingDB('rmu-tactical').getCollection('tactical-games');

let kept = 0;
let deleted = 0;
boards.find({}, { gameId: 1, actorPositions: 1, scenery: 1 }).forEach(board => {
  if (games.countDocuments({ _id: board.gameId }, { limit: 1 }) > 0) {
    kept++;
    return;
  }
  print(
    `${prefix}${board.gameId}: no tactical game, ${(board.actorPositions ?? []).length} actors, ` +
      `${(board.scenery ?? []).length} scenery`,
  );
  if (!dryRun) boards.deleteOne({ _id: board._id });
  deleted++;
});
print(`${prefix}${deleted} boards of deleted games removed, ${kept} kept`);

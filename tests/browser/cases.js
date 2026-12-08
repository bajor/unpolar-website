// Independent golden examples: complete synthetic distributions, not answers
// imported from the implementation. Preserve the three reported classifications.
const ANSWERS = [["yes", "no"], ["calm", "pointed", "hostile"], ["not at all", "somewhat", "strongly"]];
const POSTS = [
  ["@north_wind", [[93, 7], [2, 5, 93], [2, 1, 97]]],
  ["@fjord_morning", [[3, 97], [97, 2, 1], [96, 2, 2]]],
  ["@loud_takes", [[88, 12], [2, 28, 70], [0, 1, 99]]],
  ["@indent_notes", [[4, 96], [96, 3, 1], [3, 96, 1]]],
  ["@snow_owl", [[4, 96], [94, 4, 2], [1, 3, 96]]],
  ["@cold_facts", [[91, 9], [3, 6, 91], [5, 4, 91]]],
  ["@aurora_notes", [[2, 98], [98, 1, 1], [97, 2, 1]]],
  ["@hot_take_harald", [[24, 76], [10, 82, 8], [2, 10, 88]]],
  ["@krill_kitchen", [[18, 82], [12, 84, 4], [10, 12, 78]]],
  ["@ice_shelf", [[3, 97], [97, 2, 1], [98, 1, 1]]],
  ["@winter_only", [[89, 11], [3, 8, 89], [4, 3, 93]]],
  ["@berry_picker", [[3, 97], [97, 2, 1], [97, 2, 1]]],
  ["@comma_notes", [[4, 96], [96, 3, 1], [3, 95, 2]]],
  ["@polar_dad", [[2, 98], [98, 1, 1], [96, 3, 1]]],
  ["@rage_bait_daily", [[95, 5], [1, 4, 95], [2, 1, 97]]],
  ["@tundra_runner", [[4, 96], [96, 3, 1], [98, 1, 1]]],
  ["@dark_mode_or_die", [[12, 88], [20, 77, 3], [7, 4, 89]]],
  ["@harbour_seal", [[3, 97], [97, 2, 1], [96, 2, 2]]],
];

module.exports = { ANSWERS, POSTS };

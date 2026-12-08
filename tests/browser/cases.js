// Independent golden examples: complete synthetic distributions, not answers
// imported from the implementation. Preserve the three reported classifications.
const ANSWERS = [["yes", "no"], ["yes", "no"], ["invites debate", "shuts it down", "no dispute"]];
const POSTS = [
  ["@north_wind", [[93, 7], [90, 10], [1, 97, 2]]],
  ["@fjord_morning", [[3, 97], [1, 99], [2, 2, 96]]],
  ["@loud_takes", [[98, 2], [16, 84], [1, 99, 0]]],
  ["@indent_notes", [[4, 96], [1, 99], [96, 1, 3]]],
  ["@snow_owl", [[4, 96], [1, 99], [94, 2, 4]]],
  ["@cold_facts", [[91, 9], [88, 12], [4, 91, 5]]],
  ["@aurora_notes", [[2, 98], [1, 99], [2, 1, 97]]],
  ["@hot_take_harald", [[82, 18], [34, 66], [2, 96, 2]]],
  ["@krill_kitchen", [[84, 16], [81, 19], [12, 78, 10]]],
  ["@ice_shelf", [[3, 97], [1, 99], [1, 1, 98]]],
  ["@winter_only", [[89, 11], [92, 8], [3, 93, 4]]],
  ["@berry_picker", [[3, 97], [1, 99], [2, 1, 97]]],
  ["@comma_notes", [[4, 96], [1, 99], [95, 2, 3]]],
  ["@polar_dad", [[2, 98], [1, 99], [3, 1, 96]]],
  ["@rage_bait_daily", [[95, 5], [93, 7], [1, 97, 2]]],
  ["@tundra_runner", [[4, 96], [1, 99], [1, 1, 98]]],
  ["@dark_mode_or_die", [[87, 13], [42, 58], [4, 89, 7]]],
  ["@harbour_seal", [[3, 97], [1, 99], [2, 2, 96]]],
];

module.exports = { ANSWERS, POSTS };

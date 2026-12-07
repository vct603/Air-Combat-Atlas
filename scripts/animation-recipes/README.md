# Animation recipes

Each JSON file describes one schematic maneuver as timed segments of rotation rates and
speed. `npm run generate:animations` integrates every recipe into keyframes and writes
`public/animations/<id>.json`, which is what the website loads. The site never runs the
recipe itself.

- Body frame: nose −Z, canopy +Y, right wing +X. Every recipe starts flying towards −Z.
- Angles are degrees over the whole segment: `roll` (right +), `pitch` (nose up +),
  `yaw` (nose right +) are body-frame rotations; `turn` is a heading change about the
  world vertical (used for level turns).
- `speed` / `speedTo`: scene units per second at the segment start / end.
- `ease: "smooth"` ramps the rotation rate in and out while keeping the total angle.
- `velocity` sets the direction of motion: `follow` (default, along the nose), `hold` (the
  nose direction at the segment start), `keep` (the direction the previous segment ended
  with), `blend` (from the previous direction back to the nose) or `world` with a fixed
  `direction: [x, y, z]` (tailslides, spins, crabbed approaches).
- A track can use `relative: { to, offsets }` instead of `segments`: `[time, right, up, behind]`
  offsets in the reference track's level heading frame, smoothly interpolated, with the
  attitude derived from the path as coordinated flight (two-aircraft relative motion).
- `toAttitude: { heading, pitch, roll }` rotates smoothly to that attitude; it cannot be
  combined with `roll`, `pitch`, `yaw` or `turn` in the same segment.
- `groundClearance` re-centres the maneuver and lifts its lowest point to that height.

These animations are illustrations, not simulations: shapes, speeds and timings are chosen
for legibility, not to match any aircraft or real flight data. See
`docs/CONTENT_GUIDELINES.md` before adding or changing a recipe.

Check that generated files are up to date with `npm run generate:animations -- --check`.

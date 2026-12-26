# Home nature masterplan
Baseline 352865dff6d3164e0731706d7a2ac343dbf1f662: actual 20 Quaternius Standard variants, 93 trees (79 pine), 52 shrubs, 77 flowers, 30 draw batches; import and desktop driving/mobile browser run 51941084188 passed. Combined model payload 5003628 bytes (4.77 MiB).
## Spatial intent
- Arrival (0,9), HOME sign (5,3): keep arrival views toward cottage (-10,-6), studio (-10,4) and sign clear; low clover and occasional flowers.
- Cottage and reading garden: individual softer broadleaf trees, common shrubs for structure, deliberate flower drifts and low border plants. Retain masonry and Mignon.
- Studio: low plants at margins, preserve visible interior and approach.
- West/north: irregular conifer groves frame the domestic scene, ferns and mushrooms in shade.
- Central meadow and map: open, no tall canopies inside the protected meadow envelope.
- Viewpoint (9,-14): keep sightline to observatory (22.5,-33). Industry sightline from (13,-8) toward (36,-18) also protected.
- Wilderness west: denser groves; frontier north: separated groves with open approaches; industry east: sparse flanking groves; culture south: mixed broadleaf and conifer transition. No new districts, existing landmarks only.
- Shore: retain six rocky/grass clusters; dry inland trees only.
## Implementation
This branch replaces global tree scatter with seventeen named grove envelopes and ten individually proposed broadleaf anchors. Placement is deterministic and rejects conflicts against actual source-derived canopy radii, roads, fixed boxes, interaction envelopes, coast, meadow and five sightlines. Near trees are 3.7–5.3 m, distant 4.7–6.3 m. Prefer lower-poly Pine_5 farther away; preserve all five pine variants. Original 93-tree population is a ceiling. Generated plan: 89 trees (79 pine, 10 broadleaf); 19 occupied zones. Minimum planned canopy clearance from road edge 0.49m. Runtime checks actual asset bounds. Tree colliders move with the new placements; roads, heightfield, architecture, approved car/dog, paths and interaction coordinates unchanged. Flowers chosen by bed style and undergrowth by canopy proximity; existing ground cover, shoreline and planting anchors retained as a first pass. No new asset downloads. This is a composition iteration, not final approval.
## Acceptance
Desktop and mobile arrival, woodland, garden and viewpoint screenshots; drive input; no startup errors; preserve all twenty variants; inspect focal hierarchy, silhouettes, legibility and clipping. Real-device FPS and cold load remain unverified. Preview only; production unchanged.
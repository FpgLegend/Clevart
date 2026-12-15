# Configurable maps and catalogue — Model 6

The capstone lab (third floor, Room 27) is the selected test site, **not** the measured floor bundled in Model 6. The illustrative dataset has 20 products and four zones. Ayed/Ali measure the real room; BLE does not infer the building layout.

## Prepare actual data

1. Agree local origin and scale. Measure boundaries, aisle centerlines, junctions, obstacles and accessible cart paths.
2. Mark zones A–D. Define unique nodes (ENTRY, representative node per zone, junctions, walkable pickup points). Product location is the pickup beside its shelf, not a beacon reading.
3. Add only physically walkable bidirectional edges; metres is the actual measured segment length. Include nodes at junctions; avoid paths through shelves/walls. Verify reachable destinations.
4. Download template in Lab tools > Map & setup or docs/dataset-template.json. Edit a **copy** with actual measurements. Keep exactly 20 distinct catalogue products, A–D plus ENTRY, set provenance to team-supplied only for supplied measured data and assign a new dataset ID/map ID and label.
5. Import the JSON. Validator checks IDs, references, positive weights, representatives, drawing bounds, products and placement. It does not certify the physical floor. Review 2D/3D map with teammates.
6. Freeze version, catalogue and beacon IDs before testing. UI shows the fingerprint (non-cryptographic version/change aid); each test run captures its exact data. Update map ID for any layout/mapping change; retain old data with results.

## Schema 1

| Key | Meaning |
|---|---|
| schemaVersion, id, label, provenance | 1; stable versioned ID; human-readable label; illustrative/team-supplied |
| map.id, width, height | Versioned map ID; drawing coordinate extents (100–4000) |
| map.sections, map.zones | Exactly A–D sections with bilingual names; zone names include ENTRY and A–D, optional walkway zones |
| map.nodes | 5–300 unique ID, zoneId, x, y within bounds |
| map.edges | Unique undirected from/to IDs and positive measured metres |
| map.representatives | Each declared zone → same-zone node; ENTRY → ENTRY |
| map.fixtures | Optional visual shelf/table-like rectangle x,y,w,d,h,zoneId; graph defines walkability |
| map.shelfDisplays | Optional product ID → rectangle; missing shapes use pickup markers |
| map.zoneLabels, entranceLabel | Optional label coordinates |
| map.beacons | Optional up to four {zoneId,x,y,identifier}; spare off map |
| products | 20 unique {id,name:{en,ar},description:{en,ar},unit:{en,ar},priceFils,zoneId,nodeId,shelf}; unique shelf label, matching same-zone pickup node |

## Optional Model 6 catalogue fields

Existing Model 5 datasets can be imported without these fields. Add a category and real, packaged-food label information when the store can verify it.

| Field | Accepted values and handling |
|---|---|
| `categoryId` | `fruit`, `vegetables`, `pasta-grains`, `breakfast`, `legumes`, `cooking-oils`, `milk-yogurt`, `cheese-butter`, `paper`, `dish-care`, `laundry` or `uncategorized`. Missing values display as uncategorized. |
| `foodLabel.source` | `sample` for illustrative labels and `package` for labels checked against the actual package. The validator strips sample food labels from a team-supplied dataset. |
| `foodLabel.diet` | `vegan`, `vegetarian` or `unspecified`. Vegan entries also match vegetarian browsing. |
| `foodLabel.allergens` | Keys may include `milk`, `wheat`, `egg`, `soy`, `peanuts`, `tree-nuts`, `sesame`, `fish` and `shellfish` (crustaceans). Values are `contains`, `may-contain` or `not-listed`. Omit unknowns. |

Only entries with `not-listed` for all selected allergens appear in the filtered catalogue. Avoid making a claim about an individual product from the app alone. Verify the package ingredients and cross-contact warnings. [FDA food-label guidance](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies)

Drawing coordinates and edge weights (metres) are separate. Dijkstra and illustrative motion use the actual configured edge weights. Sample prices and thumbnails are illustrative; unknown new product IDs use generic local artwork.

## CpE-495 / actual supermarket

Obtain store permission and floor plan/planogram. Verify walkable paths with staff; convert intersections/entrance/aisles to nodes and edges. Obtain authorized product data (e.g. CSV of SKU/barcode, name, price, unit, category, confirmed shelf/aisle). Map SKU to pickup node and version the catalogue with the floor. Choose local DB or synchronized store data after scaling beyond the bounded PoC. BLE localizes the cart, not inventory or misplaced products. Staff-verified product location updates belong to the later system; no actual store data, staff authentication, payment or camera recognition in Model 6.

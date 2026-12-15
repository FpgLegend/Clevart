# Store order handoff

Model 6 accepts a local Clevart order JSON or a copy of the customer basket. The driver picks at the assigned store using the product-to-shelf map. The Talabat and Keeta buttons load two local fixtures through the same validator.

## Normalized order file

Use `sample-delivery-order.json` with the bundled map. It can be imported from **Delivery driver**.

| Field | Contract |
|---|---|
| `schemaVersion` | Integer 1 |
| `provider` | `clevart`, `talabat`, `keeta` or `other` |
| `orderId` | 1–64 characters using letters, digits, period, underscore, colon or hyphen. Starts with a letter or digit. |
| `mapId` | Exact ID of the active Clevart map |
| `items` | 1–15 distinct `{sku, quantity}` lines |
| `sku` | Stable, exact local catalogue product ID. Use the same identifier characters as `orderId`. |
| `quantity` | Integer from 1 to 99 |
| `preferences` | Optional `{diet, avoid}`. Diet is `any`, `vegan` or `vegetarian`. Avoid is an array of supported allergen IDs from the dataset guide. |
| `demo` | Optional boolean to label training orders |

An unmatched SKU stays visible and prevents starting a route. Correct the upstream SKU mapping and re-import. Valid orders use fixed requested quantities. A driver can mark an item unavailable, put it back on the route, or confirm the requested quantity at the pickup location. The status becomes **Ready for handoff** only when all units are picked. The JSON holds no customer name, phone number or delivery address. Only the current order is held in the driver screen.

## Live connection path

| Platform | Official access path | What would still be needed |
|---|---|---|
| Talabat | The Partner Orders API documents a Partner Picking Device option and an order webhook/fulfilment flow. [Talabat Partner API overview](https://developer.talabat.com/en/documentation/api-partner-api-overview) | Store/partner approval, sandbox credentials, vendor mapping, SKU reconciliation and tests for retries, updated orders and cancellation |
| Keeta | The Grocery Order API documents accepted-order notifications, detail queries and reconciliation. [Keeta Grocery Order API](https://api-docs.mykeeta.com/apis/grocery/docs/orderintegrationguide) | Store/partner approval and confirmation that the intended Kuwait store and fulfillment workflow are supported |

An approved backend would receive orders, verify their origin, deduplicate repeated notifications, map platform store IDs and SKUs, then give the picker only the required item data. Resolve unmatched items before dispatch. Keep platform credentials server-side. Only enable writing fulfillment or handoff statuses where the partner API and merchant workflow explicitly allow it. Model 6 includes the local handoff and picking steps. No partner service is contacted.

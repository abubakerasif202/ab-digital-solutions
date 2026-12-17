# VANTA Objects (demo)

A fictional Sydney premium technology and lifestyle store with a "command centre" dashboard behind it. One
live store (localStorage, key `ab-demo:vanta:v1`) feeds both views, so what a shopper does shows up in the
business straight away. All data is invented; no payment is taken and nothing leaves the browser.

## Screens

Storefront (`view=customer`): home with a tilting 3D hero and collections, shop (category, price, colour,
in-stock, on-sale filters, five sorts, search, live count, empty state), product page (turntable, four
views, colour and variation changing price/SKU/stock/render, specs, wishlist, related), wishlist, cart drawer
(steppers, promo codes, shipping, GST note), checkout (validated AU address, Luhn card check, latency,
decline and stock-changed errors), confirmation, and order tracking (lookup or this session's orders).

Dashboard (`view=admin`): Overview (six KPIs with deltas, 7/30/90 day chart with series toggles, previous
period comparison, crosshair tooltip, keyboard control and a data-table alternative, insights, category,
top-product and state breakdowns, latest orders), Orders (status filters, fulfilment, tracking number,
cancel, notes, full or partial refunds), Products (search, edit, add, delete), Inventory (levels against
reorder points, receive/adjust with reason log), Customers (segments, history drawer), Discounts
(create, edit, disable, redemptions) and a notification bell with low-stock banner and toast.

## Signature interaction

1. Open the store, choose **Charger** (Wireless Charger Stand, only 8 on hand) from the Desk nav.
2. **Add to cart** (Graphite, quantity 3 of the 4 left), then **Checkout** in the cart drawer. Optional: apply `VANTA10`.
3. Fill the form (any name, `you@example.com`, 12 Crown Street, Surry Hills, NSW, 2010) with card
   `4242 4242 4242 4242`, expiry `12/30`, CVC `123`, then **Place order**.
4. On the confirmation screen press **See it in the business dashboard**.
5. Overview shows the new order card, revenue/orders KPIs and today's chart point updated, and the insights
   changed. A low-stock toast and banner appear, Inventory shows the Charger below its reorder point, and
   Orders lists the order highlighted. Advance it to Packed, Shipped, Delivered, then **Back to the store**
   and open **Track order** to watch the timeline update.

Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined. Promo codes: `VANTA10`
(10% off), `WELCOME15` ($15 off over $150), `FREESHIP` (min $60); `SPRING20` is expired.

## Test ids

| Area | ids |
| --- | --- |
| Storefront | `product-card-<id>`, `wish-<id>`, `cat-<category>`, `sort`, `result-count`, `in-stock-only`, `on-sale-only`, `search-input` |
| Product page | `variant-<colour>`, `option-<option>`, `detail-price`, `detail-sku`, `detail-stock`, `add-to-cart`, `view-<name>` |
| Cart | `cart-button`, `cart-count`, `cart-drawer`, `promo-input`, `promo-apply`, `promo-message`, `cart-total`, `go-checkout` |
| Checkout | `co-<field>`, `co-ship-standard`, `co-ship-express`, `checkout-submit`, `checkout-alert`, `fix-cart`, `order-number`, `see-dashboard` |
| Tracking | `track-number`, `track-email`, `track-submit`, `track-status` |
| Dashboard | `admin-tab-<name>`, `kpi-<revenue/orders/aov/conversion/units/refunds>`, `range-<7/30/90>`, `compare-toggle`, `table-toggle`, `new-order-card`, `bell`, `low-stock-toast` |
| Operations | `order-row-<id>`, `advance-<id>`, `cancel-<id>`, `refund-open-<id>`, `refund-<id>`, `stock-<productId>`, `adjust-<productId>`, `product-row-<id>`, `promo-row-<code>` |

## Tests and checks

`node --experimental-strip-types --import ./tests/register-ts-hooks.mjs --test tests/demo-vanta.test.mjs`
covers filtering, promos, GST, shipping, order placement consistency, refunds, declines and stock races
against the pure logic in `logic.ts` (no React).

## Known limitations

- Imagery is inline SVG with CSS 3D layers; products are stylised, not photographs.
- State is per browser. The seed history is about a megabyte of JSON, so storage-blocked browsers fall back
  to memory for the session. Customers are derived from orders by email, so there is no separate customer record.
- "Sales by state" is a tile cartogram, not a geographic map. Express shipping is never free, even with
  `FREESHIP`, which makes it $10.
- Dashboard numbers are net of refunds and cancellations. Conversion uses seeded session counts.
- Visual and responsive behaviour was not checked in a browser during the build (no dev server was allowed).

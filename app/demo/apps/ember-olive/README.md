# Ember & Olive demo

Fictional modern-Australian wood-fired restaurant: online ordering for customers, a dark "service console" for staff. Everything is local (localStorage via `createDemoStore`, key `ab-demo:ember-olive:v1`), syncs across tabs, and makes no network requests.

## Screens

Customer: Home (open/closed from seeded hours), Menu (category tabs, search, dietary filters, dish sheet with choices/extras/notes), Cart drawer (promo, pickup/delivery, GST note, minimum and free delivery), Checkout (Luhn-checked card, simulated processing), Reservations (14 days, availability from tables), Track order (timeline, ETA, lookup, recent orders).

Admin: Tonight, Orders, Kitchen (KDS), Tables (SVG floor plan + bookings), Menu editor, Stock, Roster, Sales.

## Signature click path

1. Customer > Menu > "Customise" on the ribeye > Add to cart > Cart > Checkout.
2. Name, mobile, email; card `4242 4242 4242 4242`, any future expiry, any 3-digit CVC > Place order.
3. "Watch it arrive in the kitchen" (admin Kitchen tab). Bump New > Cooking > Pass > collected.
4. "Customer tracking" on the ticket: the timeline has moved. Revenue on Tonight/Sales counts at completion.

Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined. Promos: `EMBER10` (10%), `SHARE5` ($5 off over $40). Delivery: $8.50, free over $90, $35 minimum, Inner West suburbs only.

## Files

`types/data/seed` data; `time` (Sydney time), `pricing`, `orders`, `bookings`, `ops` pure logic taking `now`; `logic.ts` barrel (tested by `tests/demo-ember-olive.test.mjs`); `store.ts` store plus ephemeral UI state; `customer/`, `admin/`, `ui/` components.

## Test ids

| Id | Where |
| --- | --- |
| `menu-add-<dishId>` | dish card button |
| `sheet-add`, `cart-button`, `cart-count`, `cart-checkout` | add to cart, header, drawer |
| `checkout-submit`, `order-number`, `order-confirmed` | checkout and confirmation |
| `order-status-<orderId>` | tracking badge and admin detail |
| `res-submit`, `res-ref`, `res-slot-<ts>` | reservations |
| `admin-tab-<tonight/orders/kitchen/tables/menu/inventory/roster/analytics>` | admin nav |
| `kitchen-ticket-<orderId>`, `kitchen-advance-<orderId>` | KDS |
| `order-open-<id>`, `order-advance-<id>`, `new-order-toast` | admin orders |
| `table-<tableId>`, `menu-86-<dishId>`, `stock-receive-<ingredientId>` | tables, menu, stock |

## Known limitations

- Orders are accepted while closed so the demo always works; a banner is not shown for that case.
- Notifications, email and payments are simulated; nothing leaves the browser.
- Not manually exercised in a browser by the build agent (no dev server allowed): lint, types and logic tests only.

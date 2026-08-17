# Happy Sip POS

Fast-food counter POS for a small stall. Built for rush-hour ordering on a phone:

**Tap food → see total → tap Cash or UPI → done.**

There is no checkout page, no quantity popup, and no “are you sure?” after a normal order.

## Run

```bash
npm install
npm test
npm run dev
```

Open the local Vite URL on a phone or browser. The app is a installable-style web POS (standalone manifest) and stores data in this browser with `localStorage`.

## Order flow

1. Tap product tiles. The same product again adds +1.
2. Current item count and total stay on screen.
3. Tap **CASH ₹…** or **UPI ₹…** (only two payment methods).
4. Order is saved, today’s sales update, and the POS resets for the next customer.
5. A short toast shows `✓ Order #034 Saved`.

Fix mistakes on the current order with **− / + / Remove**. Mark **Available / Sold out** on the product card without leaving the POS.

## Owner setup

Use the gear button to add, edit, hide, reprice, recategorize, reorder, and icon/image products; to manage categories; and to create optional Quick Orders (combo tiles). Changes show on the POS immediately.

Tap **TODAY** in the header for automatic EOD figures (orders, items, cash, UPI, product and category sales, average order, top products) and **Close day**.

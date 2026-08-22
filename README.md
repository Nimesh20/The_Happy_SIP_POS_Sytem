# Happy Sip POS

Fast-food counter POS for a small stall:

**Tap food → see total → tap Cash or UPI → done.**

## Run

```bash
npm install
npm test
npm run dev
```

Open **http://localhost:5173**

On first open you will see a short Happy Sip splash, then login:

- **Staff** — POS, stock, orders, today (no PIN by default)
- **Admin** — all screens (default PIN `1234`)

Data stays in this browser (`localStorage` key `happy-sip-pos-v1`). Older saved orders are kept when the app updates.

## Daily use

1. Tap products. The same product again adds +1.
2. Sticky current order shows item count and total.
3. Tap **CASH ₹…** or **UPI ₹…**
4. Order is saved, stock (if tracked) decreases, cart clears.

Header **TODAY** opens the dashboard (sales, expenses, daily net).

Admin can add expenses, manage the menu (add/edit in a drawer, delete unused products, deactivate products that already have sales), and close the day. Prepared-food stock and ingredient expenses are separate.

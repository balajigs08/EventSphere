# Acceptance criteria from the four-page kata
- Registration and login issue bearer tokens. Protect all event and booking routes. Only administrators create, edit, delete and add seats.
- Each event has an ID, unique event code, name, venue, category, start, price and available seats. Reject duplicate codes on both create and update.
- List upcoming events and combine name, venue, category, date and price filters.
- Accept whole positive ticket counts through available capacity before start. Every rejected booking leaves inventory unchanged.
- Persist owner, event, count, immutable purchase price and total, booking time and status.
- Only the owner can cancel a confirmed booking before start. Restore exactly its tickets once, including under competing requests.
- React SPA supports authentication, discovery, filters, quantity and price preview, booking history and all admin operations. Disable sold-out and started events.
- Evidence includes test-first commits, actual test output, screenshots, AI attribution and original conversations. Deliver a fresh repository as a verified bundle.

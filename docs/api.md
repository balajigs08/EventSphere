# EventSphere REST API

Use the same origin as the SPA, by default http://localhost:4000. Send JSON and use `Authorization: Bearer <token>` on every route except registration and login. IDs are opaque strings.

| Method | Path | Access | Input and success |
|---|---|---|---|
| POST | /api/auth/register | Public | Email and password. Returns 201 and a session. |
| POST | /api/auth/login | Public | Email and password. Returns 200 and a session. |
| GET | /api/events | Signed in | Returns an array of active upcoming events, earliest first. |
| GET | /api/events/search | Signed in | Combines optional filters. Returns the same event shape. |
| POST | /api/events | Admin | All event fields below. Returns 201 and the new event. |
| PUT | /api/events/:id | Admin | One or more metadata fields. Returns 200 and updated event. |
| DELETE | /api/events/:id | Admin | Withdraws the event. Returns 204 with an empty body. |
| POST | /api/events/:id/book | Signed in | `{"tickets":2}`. Returns 201 and a confirmed booking. |
| POST | /api/events/:id/add-seats | Admin | `{"seats":50}`. Adds capacity and returns the updated event. |
| GET | /api/bookings/me | Signed in | Own bookings, newest first, each with nested event details. |
| POST | /api/bookings/:id/cancel | Owner | Empty body. Returns 200 and the cancelled booking. |

### Authentication

Send an email address and password as strings. Passwords require at least eight characters and fit within bcrypt's 72-byte input limit. Registration normalizes case and whitespace in the email. The response has the shape `{token, user: {id, email, role}}`. Roles are `CUSTOMER` and `ADMIN`.

### Event example

```json
{
  "code": "NIGHT-01",
  "name": "Night Signals",
  "venue": "Town Hall",
  "category": "Music",
  "startsAt": "2030-02-01T19:00:00+05:30",
  "priceCents": 12550,
  "seats": 50
}
```

The response adds an ID and a nullable `removedAt` timestamp. Codes contain 2–40 letters, digits or hyphens and normalize to uppercase. Name, venue and category accept up to 120 characters. Times require an ISO 8601 offset or Z. Price ranges from 0 to 100,000,000 minor units. Available seats range from 0 to 1,000,000. Adding seats also counts outstanding confirmed tickets toward that capacity limit. PUT supports code, name, venue, category, startsAt and priceCents. Manage seats through the dedicated endpoint.

Search parameters are `name` and `venue` (case-insensitive substring), `category` (case-insensitive equality), `from`, `to` (inclusive ISO instants), `minPriceCents` and `maxPriceCents` (inclusive integers). Every provided criterion must match. Upcoming means strictly after the current instant. No matches returns 200 with an empty array.

```text
GET /api/events/search?category=Music&venue=Hall&minPriceCents=5000&maxPriceCents=15000
```

### Booking response example

```json
{
  "id": "example-booking",
  "userId": "example-user",
  "eventId": "example-event",
  "tickets": 2,
  "unitPriceCents": 12550,
  "totalCents": 25100,
  "bookedAt": "2030-01-15T10:00:00.000Z",
  "status": "CONFIRMED"
}
```

IDs and dates above are illustrative. `GET /api/bookings/me` includes cancelled tickets and the associated event, including after removal. On a network interruption following a purchase, consult My bookings before retrying. A new valid POST represents another purchase.

| Status | Meaning |
|---|---|
| 400 | Malformed JSON, invalid field, range or quantity |
| 401 | Invalid credentials, missing, expired or invalid token |
| 403 | Administrator or booking-owner permission required |
| 404 | Unknown resource or event removed from sale |
| 409 | Duplicate code/email, insufficient inventory, capacity limit, event already started or booking already cancelled |
| 413 | JSON body exceeds the 16 KB limit |

Errors return `{"error":"Human-readable message."}`. Failed inventory operations leave both available seats and the ledger consistent.

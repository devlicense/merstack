# Architecture

A quick map of how the code is organized and the patterns you'll see.

---

## Top-level structure

```
merstack/
├── courtsync-backend/      Express API (Node 20)
│   ├── src/
│   │   ├── index.js                    Entry: app setup, route mounting, error handler
│   │   ├── config/
│   │   │   ├── db.js                   Mongoose connect
│   │   │   └── redis.js                ioredis client (optional in dev)
│   │   ├── middleware/
│   │   │   ├── auth.js                 authenticate, authorize, authorizeOwner
│   │   │   ├── errorHandler.js         Global error handler + AppError class
│   │   │   └── validate.js             Request body validation helper
│   │   ├── models/                     Mongoose schemas (11 models)
│   │   ├── routes/                     Express routers, one per resource (16 files)
│   │   ├── utils/                      Domain helpers (pricing, slots, hmac, sendEmail)
│   │   └── seed.js                     Idempotent seed script
│   ├── .env.example
│   └── package.json
│
├── courtsync-frontend/     Next.js 16 App Router
│   └── src/
│       ├── app/                        File-based routes (pages live under here)
│       ├── components/
│       │   ├── ui/                     Shadcn primitives
│       │   ├── layout/                 Navbar, footer, toggles
│       │   ├── venues/ bookings/ ...   Feature components
│       │   └── shared/                 Cross-cutting (skeletons, role-guard)
│       ├── hooks/                      TanStack Query wrappers (useVenues, useBookings)
│       ├── lib/                        api.ts, utils.ts, query-client.ts, constants
│       ├── stores/                     Zustand stores (auth, checkout, notifications, venue)
│       └── types/                      Shared TypeScript interfaces
│
└── docs/                   Documentation (this folder)
```

---

## Backend

### Request lifecycle

```
Request → helmet / cors / body-parser → morgan logs →
  route file (e.g. venue.routes.js) →
    authenticate middleware (if protected) →
    authorize middleware (if role-gated) →
    handler →
      Mongoose queries against MongoDB →
      optional Redis for locks/cache →
    res.json({ success: true, data }) →
  global errorHandler (on throw) → res.json({ success: false, message })
```

### Models (11 total)

Located in `src/models/`:

| Model | Purpose |
|---|---|
| User | Auth subject — players, owners, admins |
| Venue | A facility with one or more courts |
| Court | A bookable court at a venue |
| Slot | A specific time slot on a specific court on a specific date |
| Booking | A player's reservation of a slot |
| Payment | A payment record tied to a booking |
| SplitPayment | Multi-payer booking |
| Review | Venue review by a player |
| Notification | In-app notification for a user |
| MockEmail | "Sent" emails stored for dev inspection |
| Holiday | Holiday calendar entries used by dynamic pricing |

### Route organization

One route file per resource, mounted in `src/index.js`:

```js
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/venues', require('./routes/venue.routes'));
app.use('/api/slots', require('./routes/slot.routes'));
// ...
```

Handlers are async; errors go through Express's `next(err)` → global error handler.

### Auth middleware

`middleware/auth.js` exports three middlewares:

- **`authenticate`** — verifies JWT from `Authorization: Bearer <token>`, attaches `req.user` (the User doc minus password)
- **`authorize(...allowedRoles)`** — factory that returns a middleware requiring `req.user.role` to match one of the allowed roles
- **`authorizeOwner(paramField, userField)`** — compares a URL param to `req.user._id` (for routes where the URL param IS a user ID)

For venue ownership (where the URL param is a venue ID, not a user ID), a custom per-route check fetches the venue and compares `venue.owner` to `req.user._id`.

### Error handling

All handlers wrap in `try/catch` and call `next(error)`. The global handler in `middleware/errorHandler.js` formats the response. Operational errors are thrown as `AppError` instances with a status code — non-operational errors surface as 500 with a safe generic message.

### Utilities

`src/utils/`:

| File | Purpose |
|---|---|
| `pricing.js` | `calculatePrice` (peak/weekend/holiday logic) + `calculateRefund` (tiered refund) |
| `generateSlots.js` | Given a court + venue + date range, generate slot documents |
| `hmac.js` | HMAC-SHA256 signing + verification for payment/split tokens |
| `sendEmail.js` | Stores email to MockEmail collection (mock SMTP) |

### Seed

`npm run seed` wipes collections and repopulates:

- 50 users (1 admin, 4 owners, 45 players)
- 10 venues across 3 cities
- 30 courts
- 500+ slots across 30 days
- 200 bookings (varied statuses)
- 200 payments
- 100 reviews
- 50 notifications
- 10 holidays
- 50 mock emails

See `docs/SEED_DATA.md` for credentials.

---

## Frontend

### App Router routing

`src/app/` uses Next.js 16's file-based routing. Each folder with a `page.tsx` is a route. `layout.tsx` wraps the tree. Route groups use `(auth)` syntax.

Key routes:

```
src/app/
├── page.tsx                         /
├── layout.tsx                       Root layout: Providers, Navbar, Footer
├── (auth)/
│   ├── login/page.tsx              /login
│   ├── signup/page.tsx             /signup
│   └── forgot-password/page.tsx    /forgot-password
├── venues/
│   ├── page.tsx                    /venues
│   └── [id]/page.tsx               /venues/:id
├── checkout/
│   └── [slotId]/
│       ├── page.tsx                /checkout/:slotId
│       ├── split/page.tsx          /checkout/:slotId/split
│       └── recurring/page.tsx      /checkout/:slotId/recurring
├── admin/ owner/ bookings/ profile/ ... (see FEATURES.md)
```

### State management — two layers

The frontend separates **server state** from **client state**:

**Server state → TanStack Query (`@tanstack/react-query`)**

Anything that comes from the backend lives in React Query's cache. Hooks in `src/hooks/` wrap the axios calls:

- `useVenues`, `useVenue`, `useVenueSlots`, `useCourtSlots`
- `useBookings`, `useBooking`, `useCreateBooking`
- `useNotifications`, `useMarkRead`
- etc.

React Query handles caching, refetching, optimistic updates.

**Client state → Zustand**

Anything that's purely UI or doesn't come from the backend:

- `useAuthStore` — current user + JWT
- `useCheckoutStore` — in-progress checkout state (selected slot, timer, split participants)
- `useNotificationStore` — unread count badge
- `useVenueStore` — viewMode (grid/list/map), selectedDate

Auth store reads token from localStorage on init for session persistence.

### The `api` instance

`src/lib/api.ts` is the single axios instance every hook uses. It:

- Base URL from `NEXT_PUBLIC_API_URL`
- Request interceptor adds `Authorization: Bearer <token>` from localStorage
- Response interceptor handles 401s by refreshing the token (or logging out) + re-attempts the request once
- Handles `withCredentials: true` for the refresh-token cookie

### Component organization

```
src/components/
├── ui/              Shadcn primitives (button, dialog, input, etc.)
├── layout/          Navbar, footer, page containers, dark-mode-toggle
├── landing/         Hero, featured venues, how-it-works
├── auth/            LoginForm, SignupForm, ForgotPasswordForm
├── venues/          VenueCard, PhotoGallery, CourtList, SlotPicker
├── bookings/        BookingCard, BookingTabs, BookingList
├── checkout/        CheckoutStepper, CountdownTimer, PaymentSelector
├── reviews/         ReviewList, ReviewForm, StarRating
├── search/          SearchBar, FilterPanel, MapView
├── owner/           Dashboard charts and analytics widgets
├── admin/           Dashboard tables and moderation widgets
└── shared/          SkeletonCard, ProtectedRoute, RoleGuard, Toast
```

### Styling

Tailwind utility classes throughout. Shared design tokens in `globals.css` via CSS custom properties:

```css
--bg-primary, --bg-secondary, --bg-tertiary
--text-primary, --text-secondary, --text-muted
--accent, --accent-hover, --accent-glow
--success, --warning, --error
```

Use classes like `bg-bg-primary`, `text-text-secondary`, `border-border`. Don't hardcode hex colors in components.

Shadcn UI provides primitives (`Button`, `Dialog`, `Input`, etc.) with consistent styling.

### TypeScript

`src/types/index.ts` centralizes shared interfaces — `User`, `Venue`, `Court`, `Slot`, `Booking`, `Payment`, `Review`, `Notification`, `ApiResponse<T>`, etc. Frontend components and hooks import these.

---

## Database patterns

### References

Collections reference each other via `ObjectId`. Mongoose `populate()` does the join at read time:

```js
Booking.findById(id)
  .populate('user', 'name avatar')
  .populate('venue', 'name address photos')
  .populate('court', 'name type');
```

Avoid deep nested populates — prefer separate queries + combine, or denormalize.

### Indexes

Defined at the bottom of each model file:

```js
userSchema.index({ email: 1 }, { unique: true });
venueSchema.index({ 'address.city': 1, isActive: 1 });
slotSchema.index({ court: 1, date: 1, startTime: 1 }, { unique: true });
```

Indexes build on `mongoose.connect()`. Compound indexes for common query patterns.

### Transactions

MongoDB transactions are available (Atlas supports them on replica sets — free M0 included). Used for multi-step writes that must succeed or fail atomically (onboarding flow, split payment completion). Pattern:

```js
const session = await mongoose.startSession();
session.startTransaction();
try {
  // ...all operations pass { session } ...
  await session.commitTransaction();
} catch (err) {
  await session.abortTransaction();
  throw err;
} finally {
  session.endSession();
}
```

---

## External services (minimal)

### MongoDB Atlas — required

The only external service. Free M0 tier is sufficient for dev.

### Upstash Redis — optional

Used for:
- Distributed slot locking (stronger than DB-only lock)
- Rate limiting (per-IP, per-user)
- Short-lived caches (search results, etc.)

If `REDIS_URL` points to an invalid URL, the backend logs a warning and continues. Features that need Redis fall back to DB-based alternatives (weaker but functional).

Sign up at [upstash.com](https://upstash.com/) and create a free Redis DB if you want the full experience.

### No payment gateway, no email service, no file storage

All mocked in-app. See `FEATURES.md` for details.

---

## Conventions & gotchas

### ObjectId comparison

Don't use `==` or `===` to compare Mongoose ObjectIds. Convert to strings first or use `.equals()`:

```js
// ❌ wrong
if (booking.user === req.user._id) { ... }

// ✅ right
if (booking.user.toString() === req.user._id.toString()) { ... }
// or
if (booking.user.equals(req.user._id)) { ... }
```

### Dates

The backend stores dates two ways:

- `Slot.date` is a string in `YYYY-MM-DD` — easier to index, no timezone confusion
- Most other date fields (`createdAt`, `updatedAt`, `expiresAt`) are Mongoose `Date` objects (UTC)

On the frontend, always display dates in the user's local timezone. Use `date-fns` for formatting (already installed).

### Currency

All prices are integers in INR (Indian Rupees — no decimals, no paise). Format with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` or the `formatCurrency` helper.

### Slot time format

`Slot.startTime` and `Slot.endTime` are strings in `HH:mm` (24-hour), e.g. `'17:00'`. When comparing or computing, parse to minutes or use a small helper — don't do raw string comparison for math.

### Async/await in routes

Always `try/catch` and call `next(err)` on error. The global error handler formats responses.

### Environment variables

All env vars are optional in dev except `MONGODB_URI` and `JWT_SECRET`. See `.env.example` in each package for the full list.

---

## Testing (minimal for now)

The project doesn't ship with a test harness. When you add tests:

- Backend: use `jest` or `node:test` — no opinion, pick what you like
- Frontend: `vitest` + `@testing-library/react`

Most tickets are verified by manual reproduction + acceptance criteria. Automated tests are a nice-to-have, not required.

---

## Where to add new things

| What you're adding | Where |
|---|---|
| New API endpoint | `courtsync-backend/src/routes/<resource>.routes.js` |
| New Mongoose model | `courtsync-backend/src/models/<Model>.js` |
| New page | `courtsync-frontend/src/app/<path>/page.tsx` |
| Reusable component | `courtsync-frontend/src/components/<feature>/<ComponentName>.tsx` |
| New React Query hook | `courtsync-frontend/src/hooks/use-<resource>.ts` |
| New Zustand store | `courtsync-frontend/src/stores/<feature>-store.ts` |
| Shared type | `courtsync-frontend/src/types/index.ts` |
| Backend util | `courtsync-backend/src/utils/<util>.js` |
| Env var | Add to `.env.example` with a placeholder AND document in README |

Follow the existing patterns — they're there for a reason.

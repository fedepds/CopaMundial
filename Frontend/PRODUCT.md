# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three confirmed roles, each authenticated through Auth0 and routed to a different
part of the app by `user.rol`:

- **Cliente** — a fan. Browses the fixture list, buys up to 5 tickets in one
  purchase, shows a rotating QR at the stadium gate, and transfers tickets to
  other people by email. Must complete a full profile (name, document, address,
  at least one phone) and have a verified identity before buying.
- **Funcionario** — a stadium gate operator. Stands at a real turnstile with a
  real handheld phone and scans fans' QR codes to admit or reject them. This is
  a field role in a physical environment, not a desk role.
- **Admin** — manages stadiums, sector capacities, and matches, and reads sales
  statistics. Desk role.

## Product Purpose

Sell, hold, transfer, and validate tickets for the 2026 FIFA World Cup. Success
is a fan getting through a turnstile with a ticket that is provably theirs, and
an operator being able to tell a valid ticket from an invalid one quickly and
without ambiguity.

This is a **portfolio and learning piece**: built to be opened, read, and run by
someone evaluating the work. That makes the codebase part of the deliverable —
comments explaining *why*, honest handling of failure, and defensible design
decisions carry weight alongside the running app. It also means scale, real
payment processing, and legal exposure are explicitly out of scope.

## Positioning

The ticket is not a file. It is a server-issued token that rotates on a fixed
time window, so a screenshot, a forward, or a photo of someone else's screen
stops working within seconds. Ownership transfer is a two-step handshake — the
sender creates a *pending request* and the ticket does not change hands until
the receiver accepts — so a ticket is never in two people's possession and never
in nobody's. Identity verification gates purchase, which is the anti-scalping
control the rest of the system leans on.

## Operating Context

- **Purchase** happens on a phone or desktop, unhurried, before match day.
- **The gate** is the defining scene. A fan reaches a turnstile after queueing,
  possibly in direct sunlight, possibly on one bar of signal inside a concrete
  concourse, one-handed. An operator on the other side works a continuous queue
  on a handheld device. Both sides of this exchange are physical, hurried, and
  unforgiving of an interface that needs attention.
- **Transfer** happens between people who know each other, by email address
  typed from memory. It is irreversible from the sender's side once accepted.
- The backend is Flask + MySQL (`../Backend`), the schema and seed data live in
  `../DataBase`. Business rules are enforced in stored procedures, which are the
  authority; the Flask layer and this frontend hold copies for fast failure and
  for showing users the numbers before they commit.

## Capabilities and Constraints

- Maximum **5 tickets per purchase**, combinable across sectors of one match.
- **5% commission** on every purchase (`COMISION_RATE`, authority
  `DataBase/procedures.sql`). The frontend keeps a copy in `src/format.js` so it
  can quote the real total before charging; `src/format.check.mjs` fails if the
  two drift.
- QR tokens rotate on a **30-second window** (`VENTANA_TOKEN_SEGUNDOS`).
- A ticket can be transferred at most **3 times** (`MAX_TRANSFERENCIAS_POR_ENTRADA`).
- Purchase states: `Pendiente | Confirmada | Cancelada`. Transfer states:
  `Pendiente | Aceptada | Rechazada | Cancelada`. Identity states:
  `Pendiente | Verificada | Rechazada`. These strings come from `seed.sql` and
  are shown to users as-is; they are domain vocabulary, not copy to reword.
- The UI is entirely in **Spanish (rioplatense)**. Any added text follows.
- The backend mixes `camelCase` and `snake_case` in its responses; consumers
  normalize rather than assume.
- No deployed build exists. `http://localhost:8000` is hardcoded in six files.
- **Open decision:** money has no currency in the schema (`Sector.precio` is
  `DECIMAL(10,2)`). The interface currently formats as USD by product decision,
  not by a stored fact.
- **Open decision:** neither `GET /entradas/compras` nor
  `GET /entradas/transferencias` joins `Partido`, so purchases and transfer
  history cannot name the match. The data exists; the queries don't return it.
- **Open decision:** an entrada carries stadium and sector but no **gate, row or
  seat** — the three fields a steward actually asks for at the turnstile. No such
  columns exist in `Entrada` or `Sector`, so this is a schema change, not a query
  one. Until it is decided, the ticket cannot tell a fan which gate to walk to.
- Country flags for the 48 teams ship as static assets in `public/flags/`
  (vendored from `flag-icons` 7.5.0, MIT, licence retained alongside them).
  `src/data/equipos.js` maps `Equipo.nombre` to ISO codes and tolerates the
  seed's unaccented spellings; an unmapped team renders without a flag.

## Brand Commitments

Uses FIFA World Cup 2026 naming and a FIFA mark (`public/fifa-logo.png`,
`fifa-logo2.png`). These are third-party marks used in a non-commercial student
context; future work should not build claims of official affiliation.

## Evidence on Hand

- Real schema and seed data in `../DataBase/schema.sql` and `seed.sql`.
- A working Flask backend with pytest suites in `../Backend/tests/`.
- Logo assets in `public/`, a hero image in `src/assets/hero.png`, an icon
  sprite at `public/icons.svg`.
- **No** real fixture data, team crests, country flags, photography, stadium
  imagery, or copy beyond what the seed provides. `src/data/paises.js` holds 190
  country names in Spanish with no ISO codes and no flag mapping. Future work
  must not invent match results, attendance figures, or partner claims.

## Product Principles

1. **The gate is the product.** Purchase is a form; admission is the moment the
   system is judged on. Anything that makes a ticket harder to present, or a
   scan harder to read, outranks convenience elsewhere.
2. **Never leave ownership ambiguous.** Every state that answers "whose ticket is
   this right now" must be visible and current. Silence after an action is a
   defect, not a neutral outcome.
3. **Name the number before taking the money.** Amounts, fees, and limits are
   stated before the irreversible step, not on the receipt.
4. **The backend's error message is the user's error message.** Every message
   users read comes from a real system state; the interface adds recovery, not
   reassurance it cannot back up.
5. **Reachable by everyone, on the worst device in the worst light.** Keyboard,
   screen reader, one hand, sunlight, and one bar of signal are the operating
   envelope, not edge cases.

## Accessibility & Inclusion

**WCAG 2.1 AA is a binding requirement**, not a preference. Contrast ratios,
keyboard operability, focus visibility, and programmatic names are pass/fail.
The existing code already carries deliberate work toward this: a global
`:focus-visible` ring, a functioning skip link over a real `<main>` landmark,
1:1 label-to-field parity across all 19 form controls, `role="alert"` on error
messages, and considered `aria-live` politeness levels. Future work preserves
this floor and does not regress it.


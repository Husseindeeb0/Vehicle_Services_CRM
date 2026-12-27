# Vehicle Services CRM - backend

Laravel 13 API for one admin. The React frontend is in `../frontend`.

## Architecture
Feature-based: `app/Features/<Feature>/` holds Controllers, Requests, DTOs, Services, Models, Resources, Enums and its
own `routes.php`. `routes/api.php` loads every feature's `routes.php`.
Flow: route -> Form Request -> DTO -> Service -> Model -> Resource.
Features with two models have one subfolder per model in Requests, DTOs and Resources.
Code used by all features is in `app/Shared/<Topic>/`, only when it has one clear purpose (now: Pagination, Idempotency, SecurityHeaders).
Everything else stays in Laravel's standard folders. Delete a folder's `.gitkeep` once it has a real file.

## Comments (always, most of all in services)
- Every service method has a short comment: what it does, and when it refuses.
- Every important `if` says what it checks and why. The same for transactions, queries that are not obvious, and
  each step of a longer method (numbered).
- Simple words. Explain the reason, not the syntax; no comment on a line that is already clear.

## Before and after every feature
Read the `build-laravel-backend` skill again (the frontend: `build-frontend`), and check the result against it: security
(SQL injection, XSS, CSRF, mass assignment, IDOR, rate limits, leaked data), N+1, pagination, comments, tests.
Tell the user which points apply, how they are handled and what is still open.

## Pagination (one for all features)
- Every growing list uses `app/Shared/Pagination`. Never call `paginate()` or validate `page` inside a feature.
  - `PaginationService->paginate($query)`: the feature's service adds filters and order, this returns the page.
  - `PaginatedRequest`: `page` and `search`. A list with more filters extends it and adds `...parent::rules()`.
- One page size for everything, 10: `PAGINATION_PER_PAGE` in `.env`. No page size per feature, none from the client.
- The frontend uses the same endpoints in two ways: tables have page buttons; dropdowns load the next 10 while
  scrolling and add them to the list, until `meta.current_page` equals `meta.last_page`.
- Not paginated: `GET /statuses`, a short list, and `GET /reports/services`, whose chart and totals need every service.

## Duplicate requests (one for all features)
- `->middleware('idempotent')` (`app/Shared/Idempotency`) stops the same form from being saved twice. The frontend sends one UUID
  for each opened form in `Idempotency-Key` (`useIdempotencyKey`); the same key gives the first answer again.
- Used only where no other rule refuses a copy: clients, vehicles, reminders, message templates, WhatsApp messages, loss reasons.
  A lead, status, service or converted deal is already refused by its own rule. A new create endpoint: decide which it is.
- The key, the record and the answer are saved in one transaction; a failed request keeps no key. The same key with other
  data is a 409. Keys are deleted after 24 hours (`config/idempotency.php`).

## Rate limits (one for all features)
- All in `RateLimitServiceProvider`: `login`, `api` (every API route, for each admin) and `exports` (Excel, all reports together).
  A new Excel route needs `->middleware('throttle:exports')`.
- How many requests and how many seconds: `config/rate_limits.php`, from `.env`.
- The 429 answer has `message` (what happened and why) and `retry_after` (seconds). The frontend counts it down in one window
  (`store/index.ts` -> `RateLimitDialog`), so a component does nothing for it.

## Going online
- Settings: every line marked ONLINE in `.env.example`. `APP_ENV=production` alone also makes the login cookie HTTPS only
  (`config/session.php`). Then `php artisan config:cache`.
- `AddSecurityHeaders` (`app/Shared/SecurityHeaders`) covers what Laravel answers. The frontend's files (`dist`) come from the web
  server, which must send these with them:
  - `Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`,
    `Strict-Transport-Security: max-age=31536000`
- The web server: HTTPS only (HTTP redirects), its folder is `backend/public` and never `backend`, `/api` and `/sanctum` on the
  frontend's own address (no CORS), `expose_php=Off`, and the scheduler (`php artisan schedule:run` every minute).
- Behind a proxy: `TRUSTED_PROXIES`, or all visitors share one login limit.
- `composer audit` and `npm audit` right before. Not built, on purpose: backups and error alerts. A real client needs both.

## Features
- Auth: the admin account, login, logout, current admin, own profile (name, email) and password. No public registration.
- Clients: clients, their vehicles, follow-up date. Archived or blocked; deleted only when added by mistake.
- ServiceCatalog: services and optional sub-services.
- Statuses: one table for clients, leads and deals, separated by a type.
- LossReasons: editable reasons for lost leads, optionally linked to a service.
- WhatsApp: message templates (three fixed ones, welcome, follow-up and reminder, and the admin's own) and a record of sent messages.
- Leads, Deals, Reminders.
- Reports: reads the other features' data, no tables of its own. Built: deals, clients and services.

## Tables (table: feature)
admins: Auth. statuses: Statuses. clients, vehicles: Clients. services, sub_services: ServiceCatalog.
loss_reasons: LossReasons. message_templates, whatsapp_messages: WhatsApp. leads: Leads. deals: Deals.
reminders, admin_notifications: Reminders. idempotency_keys: Shared/Idempotency.
Columns, foreign keys and indexes are in the migrations; models have fillable, casts and relationships.
Enums: Statuses (StatusType, StatusKey), WhatsApp (MessagePurpose), Reminders (NotificationType).
Login uses `Auth/Models/Admin` (Laravel's `User` is removed). `sessions.user_id` keeps its name: Laravel requires it.

## Decisions
- A lead or deal is for one service; the vehicle is optional. Every deal comes from a lead.
- The expiry date is on the deal, optional, entered by hand.
- Blocked clients get no new leads, deals, messages or reminders.
- WhatsApp opens a `wa.me` link and the admin presses send. No WhatsApp API.
- Reminders notify the admin through a scheduled check every 5 minutes (a reminder has an exact hour), never the client.
- Reports are their own feature, one page per report, with every detail. The normal tables stay short because of them.
- Rules use `statuses.system_key` (blocked, won, lost, cancelled), never a status name. The seeder creates these rows; the
  admin can rename and recolor them, but never sees or sets the key. Statuses the admin adds have a null key.
- An admin cannot delete their own account, and the last admin account is never deleted.
- Cancelled deals get no expiry notifications.
- A lead's vehicle must belong to its client, and its sub-service to its service: checked in the service, not the database.
- Clients are archived (`archived_at`). `DELETE /clients/{id}/force` deletes one added by mistake: refused (409) with leads,
  vehicles, reminders or messages; the client's notifications are deleted too. Services, sub-services, loss reasons and
  templates are deleted only while unused, else `is_active = false`: old records must keep them. Statuses have no `is_active`.
- The welcome message sets `clients.welcome_sent_at`; a second one is refused.
- `admin_notifications.dedupe_key` is unique, so the scheduled check never repeats a notification.
- Amounts are US dollars, no currency column. Phone numbers are not unique (families share them).
- Database: MySQL `vehicle_services_crm`. Tests use in-memory SQLite (phpunit.xml).

## Status rules (built)
Every refusal is a 409 whose message tells the admin the reason and what to do instead.
- System statuses (with a `system_key`): rename and recolor only. Never deleted or made the default.
- The default status of a type: not deleted until another one is made the default.
- Deleting a status in use moves its records first: `changes` for single records, `replacement_status_id` for all the
  rest. Replacements are of the same type and not system statuses. One request, one transaction: if any record is left
  without a new status, nothing changes. `GET /statuses/{id}/records` lists them.
- Each type always has exactly one default. Making one the default removes it from the previous one.
- Changing the default never touches existing records: it is only used when a record is created.
- The type never changes after creation. A name is unique within its type.
- Color is optional, saved as a hexadecimal value such as `#22C55E`.
- `StatusSeeder` adds the 12 starting statuses. Every installation runs it, and running it again changes nothing.

## Service rules (built)
- Sub-services are saved inside their service. Their only own endpoint is `GET /services/{id}/sub-services`, the pages of
  the lead form's dropdown (`search`, `is_active`). A sent
  `sub_services` is the whole new list: with an ID = edit, without = add, left out = remove. Not sent = unchanged.
- A service is deleted only while no lead or loss reason uses it, a sub-service only while no lead does. Otherwise 409
  with the reason; the admin can deactivate it instead.
- Inactive: new leads cannot choose it, old leads and deals keep it. An inactive service also hides its sub-services,
  without changing them. LeadService checks this.
- Sub-services are optional for a service, but a lead must choose one when its service has active ones.
- Renaming is allowed and also shows on old leads and deals.
- No seeder: the list starts empty.

## Loss reason rules (built)
- `service_id` null = a general reason, for every service. `GET /loss-reasons?service_id=5` returns that service's own
  reasons and the general ones; the dropdown of a lost lead also sends `is_active=true`.
- A name never shows twice for one service: refused when the same service or a general reason has it, and a general one
  when any service has it. Two different services can have the same name.
- The service cannot change once a lead uses the reason. Renaming is always allowed and also shows on old leads.
- Deleted only while no lead uses it, else deactivated. Unlike statuses, its leads are never moved to another reason: why
  a lead was lost is history, and moving it would make reports wrong.
- `LossReasonSeeder` adds 6 general reasons to an empty list (the PDF asks for a predefined list). Running it again
  changes nothing.

## Lead rules (built)
- `closed_at` null = open. The system sets it when a lead is won or lost and clears it when reopened. `due_date` is the
  deadline, optional. A late open lead only shows `is_overdue` (filter `?overdue=true`; `?is_open=` true or false): it never becomes lost by itself.
- One open lead per vehicle, service and sub-service; without a vehicle, per client. Closed leads do not count, so next
  year's renewal is a new lead. Two different sub-services are two leads.
- The vehicle belongs to the client, the sub-service to the service. Both must be active when chosen; old leads keep them.
- Lost: needs an active reason of the lead's service or a general one. Reopened by giving another status, which clears
  the reason.
- Won: only through `POST /leads/{id}/convert`, one click, which creates the deal with the lead's amount and the default
  deal status. After that only the notes change. A lost lead must be reopened first.
- Blocked and archived clients: no new, reopened or converted leads.
- The client of a lead never changes.
- Deleted only without a deal and without WhatsApp messages sent from it (`whatsapp_messages.lead_id`, any purpose).
- Every change locks the client's row first, so two requests at once cannot save a duplicate or convert twice.

## Deal rules (built)
- No create endpoint (only `POST /leads/{id}/convert`) and no delete endpoint: a deal is cancelled instead.
- Editable: status, amount, invoice, `expires_at`, notes. The client, vehicle and service come from the lead.
- The invoice is one column, `invoice_sent_at`: null = not sent. The API has `is_invoice_sent` for the checkbox; ticking
  saves the time, unticking clears it. No second true/false column: the two could contradict each other.
- Cancelled needs a `cancel_reason` (free text, not a loss reason). Any other status clears it.
- An expired deal cannot become cancelled: its service was given, and its money stays in the reports. Every other status is
  allowed, because it may still wait for a payment. A wrong expiry date is corrected first.
- The lead stays won when its deal is cancelled. If the office wants it to become lost later, change
  `DealService->updateDeal`.
- Leads and deals share `Lead::matching()` (search) and `LeadResource::getClientAndService()`.

## Report rules (built: deals, clients, services)
- Services report: `GET /reports/services` and `/export` take the same filters: `records`, `period` (month, year), `from` and
  `to` (months, both included; by year always whole years; at most 60 periods), `service_id`. Default: the successful deals
  of the last 12 months.
- `records` (`ServiceReportRecords`): successful, cancelled or not renewed deals, all or lost leads. An expired deal is a
  successful one: the client paid. Not renewed = expired, and no later lead of the same client for the same service and car.
- A record counts in the month it was created, a not renewed deal in the month it expired.
- The money is called revenue, never profit: the system does not know what a service costs the office.
- Its Excel file has three sheets. First, because Excel opens on it, one row for each service in each period, with its clients
  and reasons in one cell. Then every deal or lead with its client and reason, and last the totals.
- Client report: all clients (`GET /clients`, not archived), or one with their deals and leads (`GET /deals` and `GET /leads`
  with `client_id`). `GET /reports/clients/{client}/services` counts all leads and deals of each service in the database,
  never from the rows of an open page.
- Its Excel files: `GET /reports/clients/export` (`search`, the same query as the list: `ClientService->filter`) and
  `GET /reports/clients/{client}/export`, with a sheet each for the client, vehicles, deals, leads and services.
- Excel files are always made by the backend, never in the browser, which knows only one page.
- `GET /reports/deals`, `/summary` and `/export` take the same filters and start from the same query
  (`DealReportService->filter`), so the screen, the totals and the file always agree.
- `date_type` says which date `date_from` and `date_to` are about: deal (converted, the default), expiry or invoice. Both
  days are included. Deals without that date are left out.
- Totals are of all matching deals. Cancelled deals count in `deals_count`, not in the two amounts.
- Excel: `ExcelService` (package `openspout/openspout`, needs PHP 8.4+) works for every report. All matching deals, not one
  page. Text is never read as a formula (`detectFormulas: false`): keep it, or a note could run code in Excel.

## WhatsApp message rules (built)
Checked in `WhatsAppService->checkMessage`, the same when WhatsApp opens (`prepare`) and when the message is saved.
- The template decides the rules, by `message_templates.system_key` (welcome, follow_up, reminder), never by its name or by a
  `purpose` from the client. The admin can rename and edit a fixed template, but not delete it. Every other template has
  no key and no special rule.
- Welcome: with or without a lead, once per client. Only the fixed template counts: a text the admin typed never does.
- Follow-up: once per client a day. Reminder: the same, counted separately.
- Every template except the welcome needs a lead (`lead_id`; a deal is chosen through its lead).
- A message can be about an open lead or an active deal (`Lead::openOrWithActiveDeal`, `Deal::active`: not cancelled, not
  expired). Lost leads and cancelled or expired deals are refused. `GET /whatsapp-messages/leads?client_id=` lists the
  allowed ones for the dropdown.
- "General" is no lead and a typed text. Its placeholders are filled from the newest open lead or active deal, never from a
  closed one, and it is saved without a lead.
- A placeholder without a value is refused, so a client never receives "{service}".

## Seeders
- `DatabaseSeeder` runs what every installation needs, also `MessageTemplateSeeder` (the three fixed templates). In a database
  from before the keys it gives the key to the existing template instead of adding a second one.
- `DemoDataSeeder` is sample data: 20 clients with a year of leads, deals, reminders and messages. Run alone with
  `php artisan db:seed --class=DemoDataSeeder`. It skips clients it already added and refuses to run in production.

## Auth, Clients, Reminders and WhatsApp (the teammate builds and fixes these)
Do not change these features without asking. Added to them, with permission:
- The shared pagination, and the filters the pages need because one page of a list no longer holds everything:
  clients `search`, `include_archived`, `follow_up_due`; vehicles `search`, `client_id`; reminders `search`, `client_id`,
  `state` (pending, overdue, done); templates `search`, `purpose`, `system_key`, `is_active`; messages `search`, `client_id`, `purpose`.
- There is no client details page: a client's name opens the client report (`/reports/clients?client=5`).
- Vehicles are saved inside their client's form, one request for everything. A sent `vehicles` is the whole new list: with an
  ID = edit, without = add, left out = remove. Not sent = unchanged. `VehicleService->saveVehicles` uses the same rules as
  the vehicle endpoints, and a refused vehicle also undoes the changes to the client.
- The login limits: 5 attempts from one address and 10 for one email from all addresses together.
- Profile page: `PATCH /auth/profile` and `PATCH /auth/password` (asks for the current password; the other devices are logged
  out). The password rule is `Password::defaults()` in `AppServiceProvider`: 8 to 72 characters, nothing else, because this is
  a demo. No forgotten password feature. For a real client: a stronger rule and a reset by email.
- `DatabaseSeeder` adds the test admin only outside production.
- Input limits equal to the database columns. Long texts: notes and templates 2000 characters, sent messages 4000.
- A vehicle that a lead uses cannot be deleted (409). A plate (letter + number) is registered only once (409).
- A client only takes a client status (422).
- Two expiry alerts per deal, `AdminNotificationService::DEAL_EXPIRY_ALERT_DAYS`. A deal that is already closer than 7
  days gets only the second one.

Rules the finished features must follow:
- Login uses the Sanctum session cookie, not a token: the frontend is set up for it.
- A **reminder** is a note the admin writes for themselves; a **notification** is an alert in the bell, created only by the
  scheduled check; a **reminder template** is a WhatsApp text for the client.
- The scheduled check creates `admin_notifications` for follow-up dates and open reminders whose day has come, and for deals
  30 and 7 days before `expires_at`. It never sends a message or saves one as sent. `dedupe_key` stops repeats.
- A row in `whatsapp_messages` means the admin confirmed the message was sent, with `lead_id` when sent from a lead. The
  admin can undo it: delete the row (and clear `clients.welcome_sent_at` for a welcome). Then the lead can be deleted again.
- Welcome once per client, a follow-up and a reminder once per day each, only active templates. Blocked (by `system_key`, not by name) and
  archived clients get no messages, new reminders or notifications.

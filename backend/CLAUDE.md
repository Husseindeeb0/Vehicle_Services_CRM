# Vehicle Services CRM - backend

Laravel 13 API for one admin. The React frontend is in `../frontend`.

## Architecture
Feature-based: `app/Features/<Feature>/` holds Controllers, Requests, DTOs, Services, Models, Resources, Enums and its
own `routes.php`. `routes/api.php` loads every feature's `routes.php`.
Flow: route -> Form Request -> DTO -> Service -> Model -> Resource.
Features with two models have one subfolder per model in Requests, DTOs and Resources.
Everything else stays in Laravel's standard folders. Delete a folder's `.gitkeep` once it has a real file.

## Features
- Auth: login, logout, current admin. Admins: the admin account, no public registration.
- Clients: clients, their vehicles, follow-up date. Never deleted, only hidden or blocked.
- ServiceCatalog: services and optional sub-services.
- Statuses: one table for clients, leads and deals, separated by a type.
- LossReasons: editable reasons for lost leads, optionally linked to a service.
- WhatsApp: message templates (welcome, follow-up, reminder) and a record of sent messages.
- Leads, Deals, Reminders.

## Tables (table: feature)
admins: Admins. statuses: Statuses. clients, vehicles: Clients. services, sub_services: ServiceCatalog.
loss_reasons: LossReasons. message_templates, whatsapp_messages: WhatsApp. leads: Leads. deals: Deals.
reminders, admin_notifications: Reminders.
Columns, foreign keys and indexes are in the migrations; models have fillable, casts and relationships.
Enums: Statuses (StatusType, StatusKey), WhatsApp (MessagePurpose), Reminders (NotificationType).
Login uses `Admins/Models/Admin` (Laravel's `User` is removed). `sessions.user_id` keeps its name: Laravel requires it.

## Decisions
- A lead or deal is for one service; the vehicle is optional. Every deal comes from a lead.
- The expiry date is on the deal, optional, entered by hand.
- Blocked clients get no new leads, deals, messages or reminders.
- WhatsApp opens a `wa.me` link and the admin presses send. No WhatsApp API.
- Reminders notify the admin through a daily scheduled task, never the client.
- Reports come later, as their own feature.
- Rules use `statuses.system_key` (blocked, won, lost), never a status name.
- A lead's vehicle must belong to its client, and its sub-service to its service: checked in the service, not the database.
- Clients are archived (`archived_at`), never deleted. Settings are deleted only while unused, else `is_active = false`.
- The welcome message sets `clients.welcome_sent_at`; a second one is refused.
- `admin_notifications.dedupe_key` is unique, so the daily check never repeats a notification.
- Amounts are US dollars, no currency column. Phone numbers are not unique (families share them).
- Database: MySQL `vehicle_services_crm`. Tests use in-memory SQLite (phpunit.xml).

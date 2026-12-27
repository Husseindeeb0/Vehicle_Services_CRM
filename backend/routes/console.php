<?php

use App\Shared\Idempotency\IdempotencyKey;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Often, because a reminder has an exact hour. An alert that was already created is never repeated.
Schedule::command('notifications:generate-daily')->everyFiveMinutes();

// Deletes old idempotency keys. Every hour and not at night, because the computer may be off then.
Schedule::command('model:prune', ['--model' => [IdempotencyKey::class]])->hourly();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

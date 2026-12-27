<?php

/*
 * The keys that stop the same request from saving twice, used only by App\Shared\Idempotency.
 */
return [
    // Hours a key is kept. After that, the same request would be saved as a new one.
    'keep_hours' => (int) env('IDEMPOTENCY_KEEP_HOURS', 24),
];

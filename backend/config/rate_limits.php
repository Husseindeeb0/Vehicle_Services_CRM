<?php

/*
 * The limits of app/Providers/RateLimitServiceProvider.php. Each one has:
 * - max_attempts: how many requests are allowed before the next one is refused.
 * - wait_seconds: how long they are counted, from the first one. After that the count starts again, so nobody waits longer.
 */
return [
    // Login attempts from one address (IP), right or wrong.
    'login_per_address' => [
        'max_attempts' => (int) env('RATE_LIMIT_LOGIN_MAX_ATTEMPTS', 5),
        'wait_seconds' => (int) env('RATE_LIMIT_LOGIN_WAIT_SECONDS', 60),
    ],
    // Login attempts for one email, from all addresses together.
    'login_per_email' => [
        'max_attempts' => (int) env('RATE_LIMIT_LOGIN_EMAIL_MAX_ATTEMPTS', 10),
        'wait_seconds' => (int) env('RATE_LIMIT_LOGIN_EMAIL_WAIT_SECONDS', 60),
    ],
    // All requests of one admin.
    'api' => [
        'max_attempts' => (int) env('RATE_LIMIT_API_MAX_ATTEMPTS', 300),
        'wait_seconds' => (int) env('RATE_LIMIT_API_WAIT_SECONDS', 60),
    ],
    // Excel files of one admin, all reports together.
    'exports' => [
        'max_attempts' => (int) env('RATE_LIMIT_EXPORTS_MAX_ATTEMPTS', 10),
        'wait_seconds' => (int) env('RATE_LIMIT_EXPORTS_WAIT_SECONDS', 60),
    ],
];

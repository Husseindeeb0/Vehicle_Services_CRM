<?php

/*
 * The limits of app/Providers/RateLimitServiceProvider.php.
 */
return [
    'login' => [
        // Login attempts from one address (IP), right or wrong.
        'max_per_minute' => (int) env('RATE_LIMIT_LOGIN_PER_MINUTE', 5),
        // Login attempts for one email, from all addresses together.
        'max_per_minute_per_email' => (int) env('RATE_LIMIT_LOGIN_PER_EMAIL_PER_MINUTE', 10),
    ],
];

<?php

/*
 * The limits of app/Providers/RateLimitServiceProvider.php.
 */
return [
    'login' => [
        // Login attempts from one address (IP), right or wrong.
        'max_per_minute' => (int) env('RATE_LIMIT_LOGIN_PER_MINUTE', 5),
    ],
];

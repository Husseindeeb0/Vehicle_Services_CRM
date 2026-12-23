<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/**
 * Every named rate limit. A route uses one with ->middleware('throttle:<name>').
 */
class RateLimitServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Stops a program from trying many passwords.
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(config('rate_limits.login.max_per_minute'))->by($request->ip()));
    }
}

<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

/**
 * Every named rate limit. A route uses one with ->middleware('throttle:<name>').
 */
class RateLimitServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Stops a program from trying many passwords. The first limit that is reached refuses the login.
        RateLimiter::for('login', function (Request $request) {
            // Written in one way, so "Admin@x.com" and "admin@x.com" are counted together. It is not validated yet, so it may
            // not be a text.
            $email = is_string($request->input('email')) ? Str::transliterate(Str::lower($request->input('email'))) : '';

            return [
                Limit::perMinute(config('rate_limits.login.max_per_minute'))->by('ip:'.$request->ip()),
                // From all addresses together: somebody with many addresses has the first limit once for each of them.
                Limit::perMinute(config('rate_limits.login.max_per_minute_per_email'))->by('email:'.$email),
            ];
        });
    }
}

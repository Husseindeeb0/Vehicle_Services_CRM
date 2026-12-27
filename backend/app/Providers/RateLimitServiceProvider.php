<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

/**
 * Every named rate limit. A route uses one with ->middleware('throttle:<name>'); "api" is on every API route
 * (bootstrap/app.php). The numbers are in config/rate_limits.php.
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
                $this->limit('login_per_address', $request->ip(), 'Too many login attempts from your network. This limit stops somebody from guessing passwords.'),
                // From all addresses together: somebody with many addresses has the first limit once for each of them.
                $this->limit('login_per_email', $email, 'Too many login attempts for this email. This limit stops somebody from guessing the password.'),
            ];
        });

        // Stops a mistake in the frontend, or somebody with a stolen session, from sending requests without end.
        RateLimiter::for('api', fn (Request $request) => $this->limit(
            'api', $this->getSender($request), 'Too many requests were sent in a short time. This limit keeps the system fast.'
        ));

        // Each Excel file reads every matching record, so it is the heaviest request.
        RateLimiter::for('exports', fn (Request $request) => $this->limit(
            'exports', $this->getSender($request), 'Too many Excel files were made in a short time. Each file is heavy work for the server, so there is a limit.'
        ));
    }

    /**
     * The message says what happened and why. The time to wait is separate (retry_after), because the frontend counts it down.
     */
    private function limit(string $name, string $countedFor, string $message): Limit
    {
        return Limit::perSecond(config("rate_limits.{$name}.max_attempts"), config("rate_limits.{$name}.wait_seconds"))
            ->by("{$name}:{$countedFor}")
            ->response(fn (Request $request, array $headers) => response()->json([
                'message' => $message,
                'retry_after' => (int) $headers['Retry-After'],
            ], 429, $headers));
    }

    /**
     * The logged-in admin, or the address before the login.
     */
    private function getSender(Request $request): string
    {
        $admin = $request->user();

        return $admin === null ? "address:{$request->ip()}" : "admin:{$admin->admin_id}";
    }
}

<?php

use App\Shared\Idempotency\PreventDuplicateRequests;
use App\Shared\SecurityHeaders\AddSecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // On every answer, also errors.
        $middleware->append(AddSecurityHeaders::class);
        // Requests from the frontend (SANCTUM_STATEFUL_DOMAINS) get session cookies and CSRF protection.
        $middleware->statefulApi();
        // The general limit of every API route. All limits are in RateLimitServiceProvider.
        $middleware->throttleApi('api');
        // The login page is in the frontend. Without this, a guest who opens an API address in the browser gets a 500, not a 401.
        $middleware->redirectGuestsTo(fn () => null);
        // For routes that must not save the same form twice.
        $middleware->alias(['idempotent' => PreventDuplicateRequests::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })
    ->create();

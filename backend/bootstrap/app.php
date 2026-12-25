<?php

use App\Shared\Idempotency\PreventDuplicateRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Requests from the frontend (SANCTUM_STATEFUL_DOMAINS) get session cookies and CSRF protection.
        $middleware->statefulApi();
        // For routes that must not save the same form twice.
        $middleware->alias(['idempotent' => PreventDuplicateRequests::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Every 429 has the same shape, with the seconds to wait.
        $exceptions->render(function (ThrottleRequestsException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            $headers = $exception->getHeaders();

            return response()->json([
                'message' => $exception->getMessage(),
                'retry_after' => (int) ($headers['Retry-After'] ?? 60),
            ], 429, $headers);
        });
    })->create();

<?php

namespace App\Shared\SecurityHeaders;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Adds headers to every answer that tell the browser what it must not do with it. The page of the frontend does not come from
 * Laravel, so its headers are set in the web server (CLAUDE.md, "Going online").
 */
class AddSecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // The browser trusts the type we send and does not guess, so an uploaded or typed text never runs as code.
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        // No other website can show our answers inside a hidden frame and trick the admin into clicking.
        $response->headers->set('X-Frame-Options', 'DENY');
        // Other websites never see which address of the CRM the admin came from.
        $response->headers->set('Referrer-Policy', 'same-origin');

        // Only over HTTPS: the browser then refuses plain HTTP for a year. Over HTTP it means nothing.
        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000');
        }

        return $response;
    }
}

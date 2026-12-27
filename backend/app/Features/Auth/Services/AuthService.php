<?php

namespace App\Features\Auth\Services;

use App\Features\Auth\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Authenticates an admin using the session-backed web guard (Sanctum SPA cookies).
     */
    public function login(Request $request, array $credentials): Admin
    {
        // Laravel's own check: a wrong email takes as long as a wrong password, so the time does not show which emails exist.
        if (! Auth::guard('web')->attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return Auth::guard('web')->user();
    }

    /**
     * Logs the admin out of the session guard and invalidates the cookie session.
     */
    public function logout(Request $request): void
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
    }
}

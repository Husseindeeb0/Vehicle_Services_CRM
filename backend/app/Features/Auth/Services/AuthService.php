<?php

namespace App\Features\Auth\Services;

use App\Features\Auth\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Authenticates an admin using the session-backed web guard (Sanctum SPA cookies).
     */
    public function login(Request $request, array $credentials): Admin
    {
        $admin = Admin::where('email', $credentials['email'])->first();

        if (! $admin || ! Hash::check($credentials['password'], $admin->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        Auth::guard('web')->login($admin);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return $admin;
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

<?php

namespace App\Features\Auth\Controllers;

use App\Features\Auth\Requests\ChangePasswordRequest;
use App\Features\Auth\Requests\LoginRequest;
use App\Features\Auth\Requests\UpdateProfileRequest;
use App\Features\Auth\Services\AdminService;
use App\Features\Auth\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController
{
    public function __construct(
        protected AuthService $authService,
        protected AdminService $adminService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $admin = $this->authService->login($request, $request->validated());

        return response()->json([
            'message' => 'Login successful',
            'data' => [
                'admin' => $admin,
            ],
        ], 200);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user(),
        ], 200);
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        return response()->json([
            'message' => 'Profile updated successfully',
            'data' => $this->adminService->update($request->user(), $request->validated()),
        ], 200);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        // The other devices are logged out by Sanctum: their sessions still hold the old password's hash.
        $this->adminService->update($request->user(), $request->safe()->only('password'));

        return response()->json([
            'message' => 'Password changed successfully',
        ], 200);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request);

        return response()->json([
            'message' => 'Logged out successfully',
        ], 200);
    }
}

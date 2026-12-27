<?php

namespace App\Features\Auth\Controllers;

use App\Features\Auth\Models\Admin;
use App\Features\Auth\Requests\StoreAdminRequest;
use App\Features\Auth\Services\AdminService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController
{
    public function __construct(
        protected AdminService $adminService
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->adminService->getAll(),
        ], 200);
    }

    public function store(StoreAdminRequest $request): JsonResponse
    {
        $admin = $this->adminService->create($request->validated());

        return response()->json([
            'message' => 'Admin created successfully',
            'data' => $admin,
        ], 201);
    }

    public function show(Admin $admin): JsonResponse
    {
        return response()->json([
            'data' => $admin,
        ], 200);
    }

    public function destroy(Request $request, Admin $admin): JsonResponse
    {
        $this->adminService->delete($admin, $request->user());

        return response()->json([
            'message' => 'Admin deleted successfully',
        ], 200);
    }
}

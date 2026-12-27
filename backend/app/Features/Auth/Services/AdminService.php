<?php

namespace App\Features\Auth\Services;

use App\Features\Auth\Models\Admin;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminService
{
    public function getAll(): Collection
    {
        return Admin::latest()->get(); //retrieve all admin records from the database, ordered by the latest created_at timestamp.
    }

    public function create(array $data): Admin //creating a new admin record in the database using the provided data. It hashes the password before storing it.
    {
        $data['password'] = Hash::make($data['password']);

        return Admin::create($data);
    }

    public function update(Admin $admin, array $data): Admin //updating an existing admin record in the database with the provided data. It hashes the password before storing it.
    {
        if (! empty($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $admin->update($data);

        return $admin->fresh();
    }

    /**
     * Deletes another admin's account. The last account always stays, or nobody could log in anymore.
     */
    public function delete(Admin $admin, Admin $loggedInAdmin): void
    {
        DB::transaction(function () use ($admin, $loggedInAdmin): void {
            // The lock makes a second delete wait, so two admins deleting each other cannot leave no account.
            if (Admin::query()->lockForUpdate()->count() <= 1) {
                abort(409, 'This is the only admin account, so it cannot be deleted.');
            }

            if ($admin->is($loggedInAdmin)) {
                abort(409, 'You cannot delete your own account. Another admin has to do it.');
            }

            $admin->delete();
        });
    }
}

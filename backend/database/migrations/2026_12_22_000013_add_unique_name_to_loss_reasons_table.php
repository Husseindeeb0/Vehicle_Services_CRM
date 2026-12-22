<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('loss_reasons', function (Blueprint $table) {
            // A database never sees two nulls as equal, so for general reasons only LossReasonService checks the name.
            $table->unique(['service_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::table('loss_reasons', function (Blueprint $table) {
            // MySQL needs an index for the foreign key, so its own one is back before the unique one is removed.
            $table->index('service_id', 'loss_reasons_service_id_foreign');
        });
        Schema::table('loss_reasons', function (Blueprint $table) {
            $table->dropUnique(['service_id', 'name']);
        });
    }
};

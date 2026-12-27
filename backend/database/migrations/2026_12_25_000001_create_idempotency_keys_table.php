<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('idempotency_keys', function (Blueprint $table) {
            $table->id('idempotency_key_id');
            $table->foreignId('admin_id')->constrained('admins', 'admin_id')->cascadeOnDelete();
            // The UUID the frontend made when the form opened.
            $table->uuid('key');
            // Shows whether the same key came with other data.
            $table->string('request_hash', 64);
            // The answer, sent again when the same request comes back. Empty only while the first one is running.
            $table->unsignedSmallInteger('response_status')->nullable();
            $table->longText('response_body')->nullable();
            // Old keys are deleted by this date.
            $table->timestamp('created_at')->nullable()->index();

            // The rule that makes a second save impossible.
            $table->unique(['admin_id', 'key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('idempotency_keys');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_notifications', function (Blueprint $table) {
            $table->id('admin_notification_id');
            // NotificationType: follow_up, reminder or deal_expiry.
            $table->string('type', 20);
            $table->foreignId('client_id')->constrained('clients', 'client_id')->restrictOnDelete();
            $table->foreignId('reminder_id')->nullable()->constrained('reminders', 'reminder_id')->cascadeOnDelete();
            $table->foreignId('deal_id')->nullable()->constrained('deals', 'deal_id')->restrictOnDelete();
            $table->string('message');
            $table->date('due_on')->index();
            // Such as deal_expiry:12:2027-12-21. Stops the daily check from creating the same notification twice.
            $table->string('dedupe_key', 100)->unique();
            $table->timestamp('read_at')->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_notifications');
    }
};

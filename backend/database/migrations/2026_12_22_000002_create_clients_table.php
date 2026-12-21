<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id('client_id');
            $table->string('full_name', 100)->index();
            // International digits for WhatsApp links, such as 96171123456. Not unique: a family may share one.
            $table->string('phone', 20)->index();
            $table->string('email', 150)->nullable();
            $table->string('address')->nullable();
            $table->foreignId('status_id')->constrained('statuses', 'status_id')->restrictOnDelete();
            // The next time to contact the client.
            $table->date('follow_up_date')->nullable()->index();
            // Set once; a second welcome message is refused.
            $table->timestamp('welcome_sent_at')->nullable();
            // Clients are never deleted: archived ones are hidden.
            $table->timestamp('archived_at')->nullable()->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};

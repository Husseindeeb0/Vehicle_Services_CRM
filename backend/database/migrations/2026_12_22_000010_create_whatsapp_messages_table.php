<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_messages', function (Blueprint $table) {
            $table->id('whatsapp_message_id');
            $table->foreignId('client_id')->constrained('clients', 'client_id')->restrictOnDelete();
            // Set when the message was sent from a lead.
            $table->foreignId('lead_id')->nullable()->constrained('leads', 'lead_id')->restrictOnDelete();
            $table->foreignId('message_template_id')->nullable()->constrained('message_templates', 'message_template_id')->nullOnDelete();
            // MessagePurpose: welcome, follow_up or reminder.
            $table->string('purpose', 20);
            // The number and text at the time of sending, kept even if the client or template changes.
            $table->string('phone', 20);
            $table->text('body');
            // Saved when the admin confirms the message was sent.
            $table->timestamps();

            $table->index(['client_id', 'purpose']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_messages');
    }
};

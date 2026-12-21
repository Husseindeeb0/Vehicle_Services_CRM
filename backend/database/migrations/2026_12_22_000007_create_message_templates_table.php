<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('message_templates', function (Blueprint $table) {
            $table->id('message_template_id');
            // MessagePurpose: welcome, follow_up or reminder.
            $table->string('purpose', 20)->index();
            $table->string('name', 100);
            // May contain placeholders such as {client_name}, {plate_number}, {service}, {expires_at}.
            $table->text('body');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('message_templates');
    }
};

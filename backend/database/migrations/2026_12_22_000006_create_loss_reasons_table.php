<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loss_reasons', function (Blueprint $table) {
            $table->id('loss_reason_id');
            // Null = the reason fits every service.
            $table->foreignId('service_id')->nullable()->constrained('services', 'service_id')->restrictOnDelete();
            $table->string('name', 150);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('loss_reasons');
    }
};

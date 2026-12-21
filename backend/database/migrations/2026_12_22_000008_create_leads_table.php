<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->id('lead_id');
            $table->foreignId('client_id')->constrained('clients', 'client_id')->restrictOnDelete();
            // Optional: a driving licence, for example, has no vehicle. Must belong to the client.
            $table->foreignId('vehicle_id')->nullable()->constrained('vehicles', 'vehicle_id')->restrictOnDelete();
            $table->foreignId('service_id')->constrained('services', 'service_id')->restrictOnDelete();
            // Optional. Must belong to the service.
            $table->foreignId('sub_service_id')->nullable()->constrained('sub_services', 'sub_service_id')->restrictOnDelete();
            $table->foreignId('status_id')->constrained('statuses', 'status_id')->restrictOnDelete();
            // Expected price, in US dollars.
            $table->decimal('amount', 10, 2)->nullable();
            $table->date('due_date')->nullable()->index();
            // Required when the lead is lost.
            $table->foreignId('loss_reason_id')->nullable()->constrained('loss_reasons', 'loss_reason_id')->restrictOnDelete();
            $table->timestamp('lost_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};

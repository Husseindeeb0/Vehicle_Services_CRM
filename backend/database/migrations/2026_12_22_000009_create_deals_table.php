<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deals', function (Blueprint $table) {
            $table->id('deal_id');
            // One deal per lead. The client, vehicle and service come from the lead.
            $table->foreignId('lead_id')->unique()->constrained('leads', 'lead_id')->restrictOnDelete();
            $table->foreignId('status_id')->constrained('statuses', 'status_id')->restrictOnDelete();
            // Final price in US dollars: copied from the lead, then editable.
            $table->decimal('amount', 10, 2)->nullable();
            // Null = the invoice has not been sent.
            $table->timestamp('invoice_sent_at')->nullable();
            // When the service runs out, such as the end of an insurance policy. Entered by hand.
            $table->date('expires_at')->nullable()->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deals');
    }
};

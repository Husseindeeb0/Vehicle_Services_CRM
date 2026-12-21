<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id('vehicle_id');
            $table->foreignId('client_id')->constrained('clients', 'client_id')->restrictOnDelete();
            // The plate's letter, such as B or M.
            $table->string('plate_code', 5)->nullable();
            $table->string('plate_number', 10)->index();
            $table->string('make', 50)->nullable();
            $table->string('model', 50)->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('color', 30)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['plate_code', 'plate_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};

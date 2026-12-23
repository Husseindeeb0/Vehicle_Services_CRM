<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('statuses', function (Blueprint $table) {
            $table->id('status_id');
            // StatusType: client, lead or deal.
            $table->string('type', 20)->index();
            $table->string('name', 50);
            // Hexadecimal, such as #22C55E.
            $table->string('color', 7)->nullable();
            // StatusKey: marks the statuses the code relies on (blocked, won, lost, cancelled), so renaming them changes nothing.
            $table->string('system_key', 20)->nullable()->unique();
            // The status given to new records of this type.
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->unique(['type', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('statuses');
    }
};

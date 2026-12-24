<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('message_templates', function (Blueprint $table) {
            $table->string('purpose', 20)->nullable()->change();
        });

        Schema::table('whatsapp_messages', function (Blueprint $table) {
            $table->string('purpose', 20)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('message_templates', function (Blueprint $table) {
            $table->string('purpose', 20)->nullable(false)->change();
        });

        Schema::table('whatsapp_messages', function (Blueprint $table) {
            $table->string('purpose', 20)->nullable(false)->change();
        });
    }
};

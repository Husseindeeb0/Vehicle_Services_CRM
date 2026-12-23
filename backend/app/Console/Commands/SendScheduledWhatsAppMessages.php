<?php

namespace App\Console\Commands;

use App\Features\Clients\Models\Client;
use App\Features\WhatsApp\Services\WhatsAppService;
use Illuminate\Console\Command;

class SendScheduledWhatsAppMessages extends Command
{
    protected $signature = 'whatsapp:send-scheduled';

    protected $description = 'Send welcome (once) and follow-up WhatsApp messages to eligible clients';

    public function handle(WhatsAppService $whatsAppService): int
    {
        // نجيب فقط العملاء غير المؤرشفين وغير المحظورين
        $eligibleClients = Client::with('status')
            ->whereNull('archived_at')
            ->whereDoesntHave('status', function ($q) {
                $q->where('name', 'Blocked');
            })
            ->get();

        $welcomeCount = 0;
        $followUpCount = 0;

        foreach ($eligibleClients as $client) {
            // 1) Welcome: مرة واحدة فقط
            if (is_null($client->welcome_sent_at)) {
                if ($whatsAppService->sendWelcomeMessage($client)) {
                    $welcomeCount++;
                }
            }

            // 2) Follow-up: كل ما يحين موعد المتابعة
            if ($client->follow_up_date && $client->follow_up_date->lte(today())) {
                if ($whatsAppService->sendFollowUpMessage($client)) {
                    $followUpCount++;
                }
            }
        }

        $this->info("Done! Welcome sent: {$welcomeCount}, Follow-up sent: {$followUpCount}");

        return self::SUCCESS;
    }
}

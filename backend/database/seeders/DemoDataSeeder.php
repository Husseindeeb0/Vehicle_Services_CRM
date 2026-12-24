<?php

namespace Database\Seeders;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\Reminders\Models\Reminder;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Models\SubService;
use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Features\WhatsApp\Services\WhatsAppService;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Sample data to try the system with: clients with a year of leads, deals, messages and reminders. Not part of an
 * installation, so DatabaseSeeder does not call it: php artisan db:seed --class=DemoDataSeeder
 *
 * It only adds. A client whose phone number already exists is skipped, so running it again changes nothing. The phone
 * numbers (961 00 ...) are not real, so no message can reach a stranger.
 */
class DemoDataSeeder extends Seeder
{
    /**
     * Service => its sub-services.
     */
    private const array SERVICES = [
        'Insurance' => ['Compulsory', 'Comprehensive', 'Third Party Plus'],
        'Mecanique' => [],
        'Technical Inspection' => [],
        'Ownership Transfer' => ['Sale', 'Inheritance'],
        'Driving License' => ['New License', 'Renewal'],
        'Plate Replacement' => [],
    ];

    private const array TEMPLATES = [
        'Missing Documents' => 'Hello {client_name}, we still need some documents to finish your {service}. Please send them to us here.',
        'Expiry Reminder' => 'Hello {client_name}, your {service} for the car {plate_number} ends on {expires_at}. Would you like us to renew it?',
        'Service Completed' => 'Hello {client_name}, your {service} is done. You can pass by the office to collect your papers.',
        'Payment Reminder' => 'Hello {client_name}, this is a kind reminder about the payment of your {service}. Thank you!',
    ];

    /**
     * Each client: name, status, address, vehicles (letter, number, make, model, year, color) and leads.
     *
     * A lead: service ("Insurance/Compulsory"), number of its vehicle or null, days ago, amount, and what became of it:
     * an open status, "Lost: reason", or "Deal: status", then for a deal the days until it expires (null = never) and
     * whether the invoice was sent.
     */
    private const array CLIENTS = [
        ['Cedar Delivery Services', 'VIP', 'Dora, Beirut', [
            ['B', '710201', 'Renault', 'Kangoo', 2021, 'White'], ['B', '710202', 'Renault', 'Kangoo', 2021, 'White'], ['B', '710203', 'Citroen', 'Berlingo', 2022, 'White'],
            ['B', '710204', 'Peugeot', 'Partner', 2020, 'White'], ['B', '710205', 'Toyota', 'Hiace', 2019, 'Silver'],
        ], [
            ['Insurance/Compulsory', 0, 352, '95.00', 'Deal: Completed', 13, true], ['Insurance/Compulsory', 1, 352, '95.00', 'Deal: Completed', 13, true],
            ['Insurance/Compulsory', 2, 340, '95.00', 'Deal: Completed', 25, true], ['Insurance/Compulsory', 3, 300, '95.00', 'Deal: Completed', 65, true],
            ['Insurance/Comprehensive', 4, 210, '890.00', 'Deal: Completed', 155, true], ['Mecanique', 0, 190, '240.00', 'Deal: Completed', 175, true],
            ['Mecanique', 1, 190, '240.00', 'Deal: Completed', 175, true], ['Mecanique', 2, 120, '265.00', 'Deal: Completed', 245, true],
            ['Mecanique', 3, 60, '235.00', 'Deal: In Progress', 305, false], ['Technical Inspection', 4, 45, '45.00', 'Deal: Completed', null, true],
            ['Technical Inspection', 3, 30, '45.00', 'Deal: In Progress', null, false], ['Plate Replacement', 2, 14, '70.00', 'Contacted'],
            ['Insurance/Comprehensive', 3, 6, '760.00', 'Negotiating'], ['Mecanique', 4, 3, '310.00', 'New'],
        ]],
        ['Jad Abou Khalil', 'Active', 'Achrafieh, Beirut', [['B', '482915', 'Audi', 'A4', 2019, 'Black']], [
            ['Insurance/Comprehensive', 0, 375, '1050.00', 'Deal: Completed', -10, true], ['Insurance/Comprehensive', 0, 8, '1080.00', 'Negotiating'],
        ]],
        ['Rana Itani', 'Active', 'Hamra, Beirut', [['B', '336710', 'Kia', 'Rio', 2020, 'Red']], [
            ['Insurance/Third Party Plus', 0, 340, '285.00', 'Deal: Completed', 25, true], ['Mecanique', 0, 95, '210.00', 'Deal: Completed', 270, true],
        ]],
        ['Bilal Hassoun', 'Active', 'Tripoli', [['T', '509344', 'Hyundai', 'Elantra', 2018, 'Gray']], [
            ['Ownership Transfer/Sale', 0, 80, '250.00', 'Lost: Too expensive'], ['Insurance/Compulsory', 0, 21, '95.00', 'Deal: In Progress', 344, false],
        ]],
        ['Christelle Najjar', 'VIP', 'Jounieh', [['M', '274458', 'Porsche', 'Macan', 2022, 'White'], ['M', '274459', 'Fiat', '500', 2021, 'Blue']], [
            ['Insurance/Comprehensive', 0, 250, '2150.00', 'Deal: Completed', 115, true], ['Insurance/Comprehensive', 1, 250, '640.00', 'Deal: Completed', 115, true],
            ['Mecanique', 0, 28, '620.00', 'Deal: In Progress', 337, false],
        ]],
        ['Ali Berri', 'Active', 'Tyre', [['S', '661027', 'Nissan', 'X-Trail', 2017, 'Brown']], [
            ['Technical Inspection', 0, 55, '45.00', 'Deal: Completed', null, true], ['Mecanique', 0, 52, '290.00', 'Deal: Completed', 313, true],
        ]],
        ['Joelle Tannous', 'Active', 'Zahle', [], [['Driving License/New License', null, 33, '350.00', 'Contacted']]],
        ['Mahmoud Kassem', 'Active', 'Nabatieh', [['N', '418863', 'Toyota', 'Land Cruiser', 2016, 'White']], [
            ['Insurance/Third Party Plus', 0, 150, '410.00', 'Lost: Chose another company'], ['Plate Replacement', 0, 110, '70.00', 'Deal: Completed', null, true],
        ]],
        ['Sandra Gemayel', 'Active', 'Bikfaya', [['M', '395521', 'Volkswagen', 'Tiguan', 2020, 'Gray']], [
            ['Insurance/Comprehensive', 0, 360, '820.00', 'Deal: Completed', 5, true], ['Insurance/Comprehensive', 0, 2, '840.00', 'New'],
        ]],
        ['Wissam Hariri', 'Active', 'Sidon', [['S', '207736', 'BMW', '320i', 2015, 'Blue'], ['S', '207737', 'Kia', 'Sorento', 2018, 'Black']], [
            ['Ownership Transfer/Sale', 1, 130, '250.00', 'Deal: Completed', null, true], ['Insurance/Compulsory', 1, 128, '95.00', 'Deal: Completed', 237, true],
            ['Insurance/Compulsory', 0, 70, '95.00', 'Deal: Cancelled', null, false],
        ]],
        ['Nadine Frem', 'Active', 'Kaslik', [['G', '583190', 'Mini', 'Countryman', 2021, 'Green']], [['Mecanique', 0, 12, '330.00', 'Negotiating']]],
        ['Hassan Jaber', 'Active', 'Baalbek', [['Z', '740065', 'Mitsubishi', 'Pajero', 2014, 'Silver']], [
            ['Technical Inspection', 0, 18, '45.00', 'Lost: Did not respond'], ['Mecanique', 0, 17, '380.00', 'Contacted'],
        ]],
        ['Lea Bou Chedid', 'Active', 'Batroun', [], [['Driving License/Renewal', null, 64, '120.00', 'Deal: Completed', null, true]]],
        ['Samer Khatib', 'Inactive', 'Aley', [['O', '152284', 'Opel', 'Astra', 2013, 'Gray']], [['Insurance/Compulsory', 0, 390, '95.00', 'Deal: Completed', -25, true]]],
        ['Mira Daou', 'Active', 'Broummana', [['M', '816609', 'Suzuki', 'Swift', 2019, 'Yellow']], [
            ['Insurance/Third Party Plus', 0, 90, '275.00', 'Deal: Completed', 275, true], ['Plate Replacement', 0, 9, '70.00', 'Deal: In Progress', null, false],
        ]],
        ['Karim Zgheib', 'Active', 'Zgharta', [['T', '928471', 'Jeep', 'Wrangler', 2018, 'Orange']], [['Ownership Transfer/Inheritance', 0, 26, '400.00', 'Negotiating']]],
        ['Dana Shehab', 'Active', 'Verdun, Beirut', [['B', '604433', 'Range Rover', 'Velar', 2021, 'Black']], [
            ['Insurance/Comprehensive', 0, 180, '1890.00', 'Deal: Completed', 185, true], ['Mecanique', 0, 175, '710.00', 'Deal: Completed', 190, true],
        ]],
        ['Toni Mouawad', 'Active', 'Byblos', [['G', '367782', 'Honda', 'CR-V', 2016, 'White']], [['Mecanique', 0, 41, '295.00', 'Lost: No longer needs the service']]],
        // New today: only welcomed, without a lead.
        ['Yara Salameh', 'Active', 'Hazmieh', [['B', '955218', 'Tesla', 'Model 3', 2023, 'White']], []],
        ['Ziad Barakat', 'Active', 'Chtaura', [], []],
    ];

    public function run(WhatsAppService $whatsAppService): void
    {
        if (app()->isProduction()) {
            $this->command?->error('Sample data does not belong in the real system.');

            return;
        }

        $this->call([StatusSeeder::class, LossReasonSeeder::class, MessageTemplateSeeder::class]);

        // All or nothing: a half-added client would be skipped the next time.
        DB::transaction(function () use ($whatsAppService) {
            $this->addServices();
            foreach (self::TEMPLATES as $name => $body) {
                MessageTemplate::firstOrCreate(['name' => $name], ['body' => $body, 'is_active' => true]);
            }

            foreach (self::CLIENTS as $index => $client) {
                $this->addClient('961000001'.str_pad((string) $index, 2, '0', STR_PAD_LEFT), $client, $whatsAppService);
            }
        });
    }

    private function addServices(): void
    {
        foreach (self::SERVICES as $name => $subServices) {
            $service = Service::firstOrCreate(['name' => $name], ['is_active' => true]);
            foreach ($subServices as $subService) {
                SubService::firstOrCreate(['service_id' => $service->service_id, 'name' => $subService], ['is_active' => true]);
            }
        }
    }

    /**
     * @param  array{0: string, 1: string, 2: string, 3: list<array<int, mixed>>, 4: list<array<int, mixed>>}  $values
     */
    private function addClient(string $phone, array $values, WhatsAppService $whatsAppService): void
    {
        [$name, $status, $address, $vehicles, $leads] = $values;
        if (Client::where('phone', $phone)->exists()) {
            return;
        }

        // The client came a day before their first lead.
        $joinedAt = today()->subDays($leads === [] ? 0 : max(array_column($leads, 2)) + 1)->setTime(9, 30);
        $client = $this->save(new Client, [
            'full_name' => $name,
            'phone' => $phone,
            'email' => str_replace(' ', '.', strtolower($name)).'@example.com',
            'address' => $address,
            'status_id' => $this->getStatusId(StatusType::Client, $status),
        ], $joinedAt);

        $vehicleIds = [];
        foreach ($vehicles as [$code, $number, $make, $model, $year, $color]) {
            $vehicleIds[] = $this->save(new Vehicle, [
                'client_id' => $client->client_id,
                'plate_code' => $code,
                'plate_number' => $number,
                'make' => $make,
                'model' => $model,
                'year' => $year,
                'color' => $color,
            ], $joinedAt)->vehicle_id;
        }

        // Everyone except the newest clients was welcomed, so the welcome can still be tried with those.
        if ($leads !== []) {
            $this->addMessage($client, null, MessageTemplate::where('system_key', MessagePurpose::Welcome)->firstOrFail(), $joinedAt, $whatsAppService);
            $client->update(['welcome_sent_at' => $joinedAt]);
        }

        foreach ($leads as $lead) {
            $this->addLead($client, $vehicleIds, $lead, $whatsAppService);
        }
    }

    /**
     * @param  list<int>  $vehicleIds
     * @param  array<int, mixed>  $values  as described at CLIENTS
     */
    private function addLead(Client $client, array $vehicleIds, array $values, WhatsAppService $whatsAppService): void
    {
        [$serviceName, $vehicle, $daysAgo, $amount, $result] = $values;
        [$service, $subService] = [...explode('/', $serviceName), null];
        [$state, $detail] = [...explode(': ', $result), null];
        $addedAt = today()->subDays($daysAgo)->setTime(11, 0);
        $closedAt = $addedAt->copy()->addDays(min(2, $daysAgo));
        $serviceId = Service::where('name', $service)->valueOrFail('service_id');

        // The same rules as in LeadService: lost has a reason, won has a deal, and both are closed.
        $lead = $this->save(new Lead, [
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle === null ? null : $vehicleIds[$vehicle],
            'service_id' => $serviceId,
            'sub_service_id' => $subService === null ? null : SubService::where('service_id', $serviceId)->where('name', $subService)->valueOrFail('sub_service_id'),
            'status_id' => $this->getStatusId(StatusType::Lead, ['Deal' => 'Won', 'Lost' => 'Lost'][$state] ?? $state),
            'loss_reason_id' => $state === 'Lost' ? LossReason::where('name', $detail)->value('loss_reason_id') ?? LossReason::whereNull('service_id')->value('loss_reason_id') : null,
            'amount' => $amount,
            'due_date' => $addedAt->copy()->addDays(14)->toDateString(),
            'closed_at' => in_array($state, ['Deal', 'Lost'], true) ? $closedAt : null,
        ], $addedAt);

        if ($state === 'Deal') {
            [$expiresIn, $isInvoiceSent] = [$values[5], $values[6]];
            $this->save(new Deal, [
                'lead_id' => $lead->lead_id,
                'status_id' => $this->getStatusId(StatusType::Deal, $detail),
                'amount' => $amount,
                'expires_at' => $expiresIn === null ? null : today()->addDays($expiresIn)->toDateString(),
                'invoice_sent_at' => $isInvoiceSent ? $closedAt->copy()->addDay() : null,
                'cancel_reason' => $detail === 'Cancelled' ? 'The client sold the car.' : null,
            ], $closedAt);
        }

        // An open lead that waits for more than a week was followed up, and has a note for the admin.
        if ($lead->closed_at === null && $daysAgo > 7) {
            $this->addMessage($client, $lead, MessageTemplate::where('system_key', MessagePurpose::FollowUp)->firstOrFail(), $addedAt->copy()->addDays(5), $whatsAppService);
            Reminder::create([
                'client_id' => $client->client_id,
                'title' => "Call about {$service}",
                'note' => 'Waiting for an answer since the last message.',
                'remind_at' => today()->addDays($daysAgo % 5 + 1)->setTime(10, 0),
            ]);
        }
    }

    private function addMessage(Client $client, ?Lead $lead, MessageTemplate $template, CarbonInterface $sentAt, WhatsAppService $whatsAppService): void
    {
        $body = $whatsAppService->renderBody($template->body, $client->load('vehicles'), $lead?->load(['vehicle', 'service', 'deal']));
        // Such as a driving license, which has no plate: the admin would write the text without it.
        if (str_contains($body, '{')) {
            $body = "Hello {$client->full_name}, just following up with you regarding your {$lead?->service->name}.";
        }

        $this->save(new WhatsAppMessage, [
            'client_id' => $client->client_id,
            'lead_id' => $lead?->lead_id,
            'message_template_id' => $template->message_template_id,
            'purpose' => $template->system_key,
            'phone' => $client->phone,
            'body' => $body,
        ], $sentAt);
    }

    /**
     * The status by name, or the default one when the admin renamed or deleted it.
     */
    private function getStatusId(StatusType $type, string $name): int
    {
        return Status::where('type', $type)->where('name', $name)->value('status_id')
            ?? Status::where('type', $type)->where('is_default', true)->valueOrFail('status_id');
    }

    /**
     * Saves a record as if it was added on that day. created_at is not mass-assignable, so forceFill.
     *
     * @template TModel of \Illuminate\Database\Eloquent\Model
     *
     * @param  TModel  $model
     * @param  array<string, mixed>  $values
     * @return TModel
     */
    private function save($model, array $values, CarbonInterface $createdAt)
    {
        $model->forceFill([...$values, 'created_at' => $createdAt, 'updated_at' => $createdAt])->save();

        return $model;
    }
}

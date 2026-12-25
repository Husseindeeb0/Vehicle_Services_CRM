<?php

namespace Tests\Feature\Reports;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use DateTimeInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use OpenSpout\Reader\XLSX\Reader;
use Tests\TestCase;

class ServicesReportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
        $this->travelTo('2026-12-25 10:00:00');
    }

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function getStatusId(string $type, string $name): int
    {
        return Status::query()->where('type', $type)->where('name', $name)->valueOrFail('status_id');
    }

    private function addService(string $name, bool $isActive = true): Service
    {
        return Service::firstOrCreate(['name' => $name], ['is_active' => $isActive]);
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function addLead(string $clientName, string $service, string $createdAt, array $values = []): Lead
    {
        $client = Client::firstOrCreate(['full_name' => $clientName], ['phone' => '96171123456', 'status_id' => $this->getStatusId('client', 'Active')]);
        // forceFill: created_at is not mass-assignable, but the report groups by it.
        $lead = (new Lead)->forceFill([
            'client_id' => $client->client_id,
            'service_id' => $this->addService($service)->service_id,
            'status_id' => $this->getStatusId('lead', 'New'),
            'created_at' => $createdAt,
            ...$values,
        ]);
        $lead->save();

        return $lead;
    }

    /**
     * @param  array<string, mixed>  $values  the deal's own columns
     * @param  array<string, mixed>  $leadValues
     */
    private function addDeal(string $clientName, string $service, string $createdAt, array $values = [], array $leadValues = []): Deal
    {
        $lead = $this->addLead($clientName, $service, $createdAt, ['status_id' => $this->getStatusId('lead', 'Won'), 'closed_at' => $createdAt, ...$leadValues]);
        $deal = (new Deal)->forceFill(['lead_id' => $lead->lead_id, 'status_id' => $this->getStatusId('deal', 'Completed'), 'created_at' => $createdAt, ...$values]);
        $deal->save();

        return $deal;
    }

    private function addCar(string $clientName, string $plate): int
    {
        return Vehicle::create(['client_id' => Client::firstWhere('full_name', $clientName)->client_id, 'plate_code' => 'B', 'plate_number' => $plate])->vehicle_id;
    }

    /**
     * @return array<string, list<list<mixed>>> sheet name => rows, the titles first
     */
    private function export(string $query): array
    {
        $response = $this->get("/api/reports/services/export?{$query}")->assertOk()->assertDownload('services-report-2026-12-25.xlsx');
        $path = $response->baseResponse->getFile()->getPathname();
        $reader = new Reader;
        $reader->open($path);
        $sheets = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $row) {
                $sheets[$sheet->getName()][] = array_map(fn ($value) => $value instanceof DateTimeInterface ? $value->format('Y-m-d') : $value, $row->toArray());
            }
        }
        $reader->close();
        unlink($path);

        return $sheets;
    }

    public function test_guests_are_refused(): void
    {
        $this->getJson('/api/reports/services')->assertUnauthorized();
        $this->getJson('/api/reports/services/export')->assertUnauthorized();
    }

    public function test_the_default_is_the_successful_deals_of_the_last_12_months(): void
    {
        $custom = Status::create(['type' => 'deal', 'name' => 'Waiting for Payment', 'color' => null, 'is_default' => false])->status_id;
        $this->addService('Towing');
        $this->addService('Old service', isActive: false);
        $this->addDeal('Ali', 'Insurance', '2025-12-31 23:59:59', ['amount' => '999']);
        // The first and the last moment of the 12 months. Expired is still a success.
        $this->addDeal('Ali', 'Insurance', '2026-01-01 00:00:00', ['amount' => '100.10', 'expires_at' => '2026-02-01']);
        $this->addDeal('Ali', 'Licence', '2026-12-31 23:59:59', ['amount' => '500']);
        // A status the admin added has no system key, and must still count. A deal without an amount counts as one deal.
        $this->addDeal('Sara', 'Insurance', '2026-01-31 12:00:00', ['amount' => '200.20', 'status_id' => $custom]);
        $this->addDeal('Sara', 'Insurance', '2026-03-05 12:00:00');
        $this->addDeal('Sara', 'Insurance', '2026-03-06 12:00:00', ['amount' => '70', 'status_id' => $this->getStatusId('deal', 'Cancelled')]);

        $data = $this->asAdmin()->getJson('/api/reports/services')->assertOk()->json('data');

        $this->assertSame([4, '800.30'], [$data['count'], $data['amount']]);
        $this->assertCount(12, $data['periods']);
        $this->assertSame(['2026-01', '2026-12'], [$data['periods'][0], $data['periods'][11]]);
        // The most money first. A service without deals is shown, an inactive one without deals is not.
        $this->assertSame(['Licence', 'Insurance', 'Towing'], array_column($data['services'], 'name'));
        [, $insurance, $towing] = $data['services'];
        $this->assertSame([3, '300.30'], [$insurance['count'], $insurance['amount']]);
        $this->assertSame(['period' => '2026-01', 'count' => 2, 'amount' => '300.30'], $insurance['periods'][0]);
        $this->assertSame(['period' => '2026-02', 'count' => 0, 'amount' => '0.00'], $insurance['periods'][1]);
        $this->assertSame(['period' => '2026-03', 'count' => 1, 'amount' => '0.00'], $insurance['periods'][2]);
        $this->assertSame([0, '0.00'], [$towing['count'], $towing['amount']]);
    }

    public function test_each_choice_counts_its_own_records(): void
    {
        $this->addDeal('Ali', 'Insurance', '2026-05-01', ['amount' => '100', 'status_id' => $this->getStatusId('deal', 'Cancelled')]);
        $this->addDeal('Ali', 'Insurance', '2026-05-02', ['amount' => '200']);
        $this->addLead('Ali', 'Insurance', '2026-05-03', ['amount' => '40', 'status_id' => $this->getStatusId('lead', 'Lost')]);
        $this->addLead('Ali', 'Insurance', '2026-05-04', ['amount' => '5']);
        $this->asAdmin();

        // The leads of the two deals have no amount of their own here.
        foreach (['successful_deals' => [1, '200.00'], 'cancelled_deals' => [1, '100.00'], 'not_renewed_deals' => [0, '0.00'], 'all_leads' => [4, '45.00'], 'lost_leads' => [1, '40.00']] as $records => $expected) {
            $data = $this->getJson("/api/reports/services?records={$records}")->assertOk()->json('data');
            $this->assertSame($expected, [$data['count'], $data['amount']], $records);
        }
    }

    public function test_not_renewed_means_expired_and_never_asked_again(): void
    {
        $expired = ['amount' => '10', 'expires_at' => '2026-11-30'];
        // Never came back. Counted in the month the service ended, not the year before when it was sold.
        $this->addDeal('Left', 'Insurance', '2025-11-30', $expired);
        // Came back for the same service: renewed, or lost later, which the lost leads show.
        $this->addDeal('Renewed', 'Insurance', '2025-11-30', $expired);
        $this->addLead('Renewed', 'Insurance', '2026-11-20');
        // Came back, but only for another service.
        $this->addDeal('Other service', 'Insurance', '2025-11-30', $expired);
        $this->addLead('Other service', 'Licence', '2026-11-20');
        // Has two cars and renewed only one of them.
        $this->addDeal('Two cars', 'Insurance', '2025-11-30', $expired);
        $first = $this->addCar('Two cars', '1');
        $second = $this->addCar('Two cars', '2');
        Lead::whereRelation('client', 'full_name', 'Two cars')->update(['vehicle_id' => $first]);
        $this->addDeal('Two cars', 'Insurance', '2025-11-30', $expired, ['vehicle_id' => $second]);
        $this->addLead('Two cars', 'Insurance', '2026-11-20', ['vehicle_id' => $second]);
        // Still valid today, cancelled, or without an expiry date.
        $this->addDeal('Today', 'Insurance', '2025-12-25', ['expires_at' => '2026-12-25']);
        $this->addDeal('Cancelled', 'Insurance', '2025-11-30', [...$expired, 'status_id' => $this->getStatusId('deal', 'Cancelled')]);
        $this->addDeal('No expiry', 'Insurance', '2025-11-30');
        $this->asAdmin();

        $data = $this->getJson('/api/reports/services?records=not_renewed_deals&from=2026-11&to=2026-12')->assertOk()->json('data');
        $this->assertSame([3, '30.00'], [$data['count'], $data['amount']]);
        $this->assertSame([3, 0], array_column($data['services'][0]['periods'], 'count'));

        $details = $this->export('records=not_renewed_deals&from=2026-11&to=2026-12')['Every deal'];
        $this->assertEqualsCanonicalizing(['Client', 'Left', 'Other service', 'Two cars'], array_column($details, 2));
        $this->assertSame('Expiry date', $details[0][10]);
        $this->assertSame('B 1', collect($details)->firstWhere(2, 'Two cars')[7]);
    }

    public function test_by_year_uses_whole_years_and_one_service_can_be_chosen(): void
    {
        $this->addDeal('Ali', 'Insurance', '2024-01-01', ['amount' => '1']);
        $this->addDeal('Ali', 'Insurance', '2025-12-31 23:00:00', ['amount' => '2']);
        $this->addDeal('Ali', 'Insurance', '2026-01-01', ['amount' => '4']);
        $this->addDeal('Ali', 'Licence', '2024-06-01', ['amount' => '8']);
        $service = $this->addService('Insurance');

        $data = $this->asAdmin()->getJson("/api/reports/services?period=year&from=2024-06&to=2025-02&service_id={$service->service_id}")->assertOk()->json('data');

        $this->assertSame(['2024', '2025'], $data['periods']);
        $this->assertSame(['Insurance'], array_column($data['services'], 'name'));
        $this->assertSame(['1.00', '2.00'], array_column($data['services'][0]['periods'], 'amount'));
    }

    public function test_the_filters_are_validated(): void
    {
        $this->asAdmin();
        foreach (['', '/export'] as $path) {
            $this->getJson("/api/reports/services{$path}?records=x&period=week&from=2026-13&to=soon&service_id=x")
                ->assertJsonValidationErrors(['records', 'period', 'from', 'to', 'service_id']);
            $this->getJson("/api/reports/services{$path}?from=2026-03&to=2026-02")
                ->assertJsonValidationErrors(['to' => 'The "to" date must be the same as the "from" date or after it.']);
            $this->getJson("/api/reports/services{$path}?from=2021-12&to=2026-12")->assertJsonValidationErrors(['to' => 'at most 5 years']);
        }
        $this->getJson('/api/reports/services?from=2022-01&to=2026-12')->assertOk()->assertJsonCount(60, 'data.periods');
        $this->getJson('/api/reports/services?period=year&from=2010-01&to=2026-12')->assertOk()->assertJsonCount(17, 'data.periods');
    }

    public function test_excel_has_the_periods_with_their_clients_every_record_and_the_totals(): void
    {
        $reason = LossReason::create(['name' => 'Too expensive', 'is_active' => true])->loss_reason_id;
        $lost = ['status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $reason];
        $this->addService('Towing');
        $this->addLead('Ali', 'Insurance', '2026-02-01', [...$lost, 'amount' => '150.50', 'notes' => '=1+1']);
        $this->addLead('Sara', 'Insurance', '2026-04-01', $lost);
        $this->addLead('Sara', 'Insurance', '2026-04-01', $lost);
        $this->addLead('Ali', 'Insurance', '2026-04-01', $lost);
        $this->addLead('Omar', 'Licence', '2026-04-02', [...$lost, 'amount' => '20']);
        $this->addLead('Not lost', 'Insurance', '2026-04-02');
        $this->addDeal('Lina', 'Licence', '2026-04-03', ['status_id' => $this->getStatusId('deal', 'Cancelled'), 'cancel_reason' => 'Sold the car']);
        $this->asAdmin();

        $sheets = $this->export('records=lost_leads&from=2026-02&to=2026-04');

        $this->assertSame(['By month', 'Every lead', 'Totals'], array_keys($sheets));
        $this->assertSame([
            ['Service', 'From', 'To', 'Lost leads', 'Lost amount'],
            ['Insurance', '2026-02', '2026-04', 4, 150.5],
            ['Licence', '2026-02', '2026-04', 1, 20.0],
            ['Towing', '2026-02', '2026-04', 0, 0.0],
            ['Total', '2026-02', '2026-04', 5, 170.5],
        ], $this->withFloats($sheets['Totals'], 4));
        // Every month of a service, also the empty one. Nothing for a service without records.
        $this->assertSame([
            ['Service', 'Month', 'Lost leads', 'Lost amount', 'Clients', 'Reasons'],
            ['Insurance', '2026-02', 1, 150.5, 'Ali', 'Too expensive'],
            ['Insurance', '2026-03', 0, 0.0, '', ''],
            // The one with more leads first.
            ['Insurance', '2026-04', 3, 0.0, 'Sara (2), Ali', 'Too expensive (3)'],
            ['Licence', '2026-02', 0, 0.0, '', ''],
            ['Licence', '2026-03', 0, 0.0, '', ''],
            ['Licence', '2026-04', 1, 20.0, 'Omar', 'Too expensive'],
        ], array_map(fn (array $row) => array_pad($row, 6, ''), $this->withFloats($sheets['By month'], 3)));
        $this->assertSame(['Client', 'Omar', 'Ali', 'Sara', 'Sara', 'Ali'], array_column($sheets['Every lead'], 2));
        $ali = array_combine($sheets['Every lead'][0], $sheets['Every lead'][5]);
        $this->assertSame(['2026-02-01', '96171123456', 'Too expensive', '=1+1'], [$ali['Date'], $ali['Phone'], $ali['Reason'], $ali['Notes']]);

        $sheets = $this->export('records=cancelled_deals&period=year&from=2026-01&to=2026-12');
        $this->assertSame(['By year', 'Every deal', 'Totals'], array_keys($sheets));
        $this->assertSame(['Licence', '2026', 1, 0, 'Lina', 'Sold the car'], $sheets['By year'][1]);
        $this->assertSame('Sold the car', array_combine($sheets['Every deal'][0], array_pad($sheets['Every deal'][1], 13, null))['Reason']);
    }

    /**
     * The reader gives a whole amount such as 20.00 back as an integer.
     *
     * @param  list<list<mixed>>  $rows
     * @return list<list<mixed>>
     */
    private function withFloats(array $rows, int $column): array
    {
        return array_map(fn (array $row) => is_int($row[$column]) ? array_replace($row, [$column => (float) $row[$column]]) : $row, $rows);
    }

    public function test_more_records_do_not_mean_more_queries(): void
    {
        $this->asAdmin();
        $this->addDeal('Ali', 'Insurance', '2026-05-01');
        $count = function (string $path): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $response = $this->get("/api/reports/services{$path}")->assertOk();
            if ($path === '/export') {
                unlink($response->baseResponse->getFile()->getPathname());
            }

            return count(DB::getQueryLog());
        };
        $before = [$count(''), $count('/export')];
        foreach (['Sara', 'Omar', 'Lina'] as $name) {
            $this->addDeal($name, $name, '2026-06-01');
        }

        $this->assertSame($before, [$count(''), $count('/export')]);
    }
}

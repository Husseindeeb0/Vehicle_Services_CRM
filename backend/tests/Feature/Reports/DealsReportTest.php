<?php

namespace Tests\Feature\Reports;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use DateTimeInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use OpenSpout\Reader\XLSX\Reader;
use Tests\TestCase;
use ZipArchive;

class DealsReportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
    }

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function getStatusId(string $type, string $name): int
    {
        return Status::query()->where('type', $type)->where('name', $name)->valueOrFail('status_id');
    }

    /**
     * @param  array<string, mixed>  $values  the deal's own columns
     */
    private function addDeal(string $clientName, string $service, array $values = [], bool $hasVehicle = true): Deal
    {
        $client = Client::firstOrCreate(
            ['full_name' => $clientName],
            ['phone' => '96171123456', 'email' => 'client@example.test', 'status_id' => $this->getStatusId('client', 'Active')],
        );
        $vehicle = $hasVehicle
            ? Vehicle::create(['client_id' => $client->client_id, 'plate_code' => 'B', 'plate_number' => (string) (1000 + Vehicle::count()), 'make' => 'Kia', 'model' => 'Rio', 'year' => 2020])
            : null;
        $lead = Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle?->vehicle_id,
            'service_id' => Service::firstOrCreate(['name' => $service], ['is_active' => true])->service_id,
            'status_id' => $this->getStatusId('lead', 'Won'),
            'closed_at' => now(),
        ]);
        // forceFill: created_at is not mass-assignable, but the report filters by it.
        $deal = (new Deal)->forceFill(['lead_id' => $lead->lead_id, 'status_id' => $this->getStatusId('deal', 'In Progress'), ...$values]);
        $deal->save();

        return $deal;
    }

    /**
     * @return list<list<mixed>> all rows of the downloaded file, the titles first
     */
    private function readExcel(TestResponse $response): array
    {
        $reader = new Reader;
        $reader->open($response->baseResponse->getFile()->getPathname());
        $rows = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $row) {
                $rows[] = array_map(fn ($value) => $value instanceof DateTimeInterface ? $value->format('Y-m-d') : $value, $row->toArray());
            }
        }
        $reader->close();

        return $rows;
    }

    public function test_guests_are_refused(): void
    {
        foreach (['', '/summary', '/export'] as $path) {
            $this->getJson("/api/reports/deals{$path}")->assertUnauthorized();
        }
    }

    public function test_the_report_shows_every_detail(): void
    {
        $deal = $this->addDeal('Ali', 'Insurance', ['amount' => '250', 'expires_at' => '2027-06-30', 'notes' => 'Call first']);
        $this->addDeal('Sara', 'Licence', hasVehicle: false);

        $this->asAdmin()->getJson('/api/reports/deals')->assertOk()
            // Newest first.
            ->assertJsonPath('data.0.vehicle', null)
            ->assertJsonPath('data.0.amount', null)
            ->assertJsonPath('data.1.deal_id', $deal->deal_id)
            ->assertJsonPath('data.1.client.email', 'client@example.test')
            ->assertJsonPath('data.1.vehicle.make', 'Kia')
            ->assertJsonPath('data.1.vehicle.year', 2020)
            ->assertJsonPath('data.1.service.name', 'Insurance')
            ->assertJsonPath('data.1.expires_at', '2027-06-30')
            ->assertJsonPath('data.1.notes', 'Call first')
            ->assertJsonStructure(['data' => [['lead_created_at', 'created_at', 'cancel_reason', 'invoice_sent_at']]]);
    }

    public function test_from_and_to_use_the_chosen_date_and_include_both_days(): void
    {
        $this->addDeal('Early', 'Insurance', ['created_at' => '2026-01-31 23:59:59', 'expires_at' => '2026-03-31', 'invoice_sent_at' => '2026-02-10 12:00:00']);
        $this->addDeal('First', 'Insurance', ['created_at' => '2026-02-01 00:00:00', 'expires_at' => '2026-02-28']);
        $this->addDeal('Last', 'Insurance', ['created_at' => '2026-02-28 23:59:59', 'expires_at' => '2026-02-01']);
        $this->addDeal('Late', 'Insurance', ['created_at' => '2026-03-01 00:00:00']);
        $this->asAdmin();
        $february = 'date_from=2026-02-01&date_to=2026-02-28';

        $expected = [
            // The deal date is the default.
            $february => ['Last', 'First'],
            "date_type=deal&{$february}" => ['Last', 'First'],
            "date_type=expiry&{$february}" => ['Last', 'First'],
            "date_type=invoice&{$february}" => ['Early'],
            'date_from=2026-02-28' => ['Late', 'Last'],
            'date_to=2026-01-31' => ['Early'],
            // Without dates the type changes nothing.
            'date_type=invoice&date_from=&date_to=' => ['Late', 'Last', 'First', 'Early'],
        ];
        foreach ($expected as $query => $names) {
            $this->assertSame($names, $this->getJson("/api/reports/deals?{$query}")->assertOk()->json('data.*.client.full_name'), $query);
        }
    }

    public function test_the_filters_work_together_and_are_validated(): void
    {
        $sent = $this->addDeal('Ali', 'Insurance', ['invoice_sent_at' => now()]);
        $this->addDeal('Ali', 'Licence');
        $this->addDeal('Sara', 'Insurance', ['status_id' => $this->getStatusId('deal', 'Completed')]);
        $this->asAdmin();
        ['client_id' => $clientId, 'service_id' => $serviceId] = $sent->lead->only(['client_id', 'service_id']);

        $this->getJson("/api/reports/deals?client_id={$clientId}")->assertJsonPath('meta.total', 2);
        $this->getJson("/api/reports/deals?service_id={$serviceId}")->assertJsonPath('meta.total', 2);
        $this->getJson("/api/reports/deals?client_id={$clientId}&service_id={$serviceId}&is_invoice_sent=true")
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.deal_id', $sent->deal_id);
        $this->getJson("/api/reports/deals?status_id={$this->getStatusId('deal', 'Completed')}")->assertJsonPath('data.0.client.full_name', 'Sara');

        foreach (['', '/summary', '/export'] as $path) {
            $this->getJson("/api/reports/deals{$path}?date_type=notes&date_from=2026-02-30&client_id=x&is_invoice_sent=maybe")
                ->assertJsonValidationErrors(['date_type', 'date_from', 'client_id', 'is_invoice_sent']);
        }
        $this->getJson('/api/reports/deals?date_from=2026-02-02&date_to=2026-02-01')
            ->assertJsonValidationErrors(['date_to' => 'The "to" date must be the same as the "from" date or after it.']);
    }

    public function test_the_totals_follow_the_filters_and_leave_cancelled_money_out(): void
    {
        config(['pagination.per_page' => 1]);
        $custom = Status::create(['type' => 'deal', 'name' => 'Waiting for Payment', 'color' => null, 'is_default' => false])->status_id;
        $this->addDeal('Ali', 'Insurance', ['amount' => '100.10', 'invoice_sent_at' => now()]);
        // A status the admin added has no system key, and must still count.
        $this->addDeal('Ali', 'Insurance', ['amount' => '200.20', 'status_id' => $custom]);
        $this->addDeal('Ali', 'Licence', ['amount' => '1000', 'status_id' => $this->getStatusId('deal', 'Cancelled'), 'cancel_reason' => 'Sold']);
        $this->addDeal('Sara', 'Licence');
        $this->asAdmin();

        $this->getJson('/api/reports/deals/summary')->assertOk()
            ->assertExactJson(['data' => ['deals_count' => 4, 'total_amount' => '300.30', 'not_invoiced_amount' => '200.20']]);
        $this->getJson('/api/reports/deals/summary?is_invoice_sent=true')
            ->assertExactJson(['data' => ['deals_count' => 1, 'total_amount' => '100.10', 'not_invoiced_amount' => '0.00']]);
        $this->getJson('/api/reports/deals/summary?date_from=2030-01-01')
            ->assertExactJson(['data' => ['deals_count' => 0, 'total_amount' => '0.00', 'not_invoiced_amount' => '0.00']]);
    }

    public function test_excel_has_every_filtered_deal_and_not_only_one_page(): void
    {
        config(['pagination.per_page' => 1]);
        // 23:30 in Beirut is still the same day in the file.
        $this->addDeal('Ali', 'Insurance', ['amount' => '1250.50', 'created_at' => '2026-02-01 23:30:00', 'expires_at' => '2027-02-01', 'notes' => '=1+1']);
        $this->addDeal('Sara', 'Insurance', ['created_at' => '2026-02-02', 'invoice_sent_at' => '2026-02-03 10:00:00'], hasVehicle: false);
        $this->addDeal('Not in the file', 'Insurance', ['created_at' => '2026-03-01']);

        $response = $this->asAdmin()->get('/api/reports/deals/export?date_from=2026-02-01&date_to=2026-02-28')->assertOk()
            ->assertDownload('deals-report-'.today()->toDateString().'.xlsx');
        $rows = $this->readExcel($response);

        $this->assertCount(3, $rows);
        [$titles, $sara, $ali] = $rows;
        $this->assertCount(19, $titles);
        $ali = array_combine($titles, array_pad($ali, 19, null));
        $sara = array_combine($titles, array_pad($sara, 19, null));
        $this->assertSame('Sara', $sara['Client']);
        $this->assertSame(['Yes', '2026-02-03'], [$sara['Invoice sent'], $sara['Invoice date']]);
        $this->assertSame('Ali', $ali['Client']);
        // Text, a number, a date, and a note that must not become a formula.
        $this->assertSame('96171123456', $ali['Phone']);
        $this->assertSame(1250.5, $ali['Amount']);
        $this->assertSame('2026-02-01', $ali['Deal date']);
        $this->assertSame('2027-02-01', $ali['Expiry date']);
        $this->assertSame('B 1000', $ali['Plate']);
        $this->assertSame('=1+1', $ali['Notes']);
        // Checked in the file itself (<f> is a formula): the reader shows any text with "=" as a formula.
        $path = $response->baseResponse->getFile()->getPathname();
        $zip = new ZipArchive;
        $zip->open($path);
        $this->assertStringNotContainsString('<f>', $zip->getFromName('xl/worksheets/sheet1.xml'));
        $zip->close();
        unlink($path);
    }

    public function test_more_deals_do_not_mean_more_queries(): void
    {
        $this->asAdmin();
        $this->addDeal('Ali', 'Insurance');
        $count = function (string $path): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $response = $this->get("/api/reports/deals{$path}")->assertOk();
            if ($path === '/export') {
                unlink($response->baseResponse->getFile()->getPathname());
            }

            return count(DB::getQueryLog());
        };
        $before = [$count(''), $count('/export')];
        foreach (['Sara', 'Omar', 'Lina'] as $name) {
            $this->addDeal($name, $name);
        }

        $this->assertSame($before, [$count(''), $count('/export')]);
    }
}

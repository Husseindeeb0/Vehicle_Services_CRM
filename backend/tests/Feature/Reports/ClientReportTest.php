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
use OpenSpout\Reader\XLSX\Reader;
use Tests\TestCase;

class ClientReportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
    }

    private function getStatusId(string $type, string $name): int
    {
        return Status::query()->where('type', $type)->where('name', $name)->valueOrFail('status_id');
    }

    private function addClient(string $name): Client
    {
        return Client::create(['full_name' => $name, 'phone' => '1', 'status_id' => $this->getStatusId('client', 'Active')]);
    }

    private function addLead(Client $client, string $service, string $createdAt, ?string $dealCreatedAt = null): void
    {
        // forceFill: created_at is not mass-assignable.
        $lead = (new Lead)->forceFill([
            'client_id' => $client->client_id,
            'service_id' => Service::firstOrCreate(['name' => $service])->service_id,
            'status_id' => $this->getStatusId('lead', 'New'),
            'created_at' => $createdAt,
        ]);
        $lead->save();
        if ($dealCreatedAt !== null) {
            (new Deal)->forceFill(['lead_id' => $lead->lead_id, 'status_id' => $this->getStatusId('deal', 'In Progress'), 'created_at' => $dealCreatedAt])->save();
        }
    }

    /**
     * @return array<string, list<array<string, mixed>>> sheet name => rows, each value under its title
     */
    private function export(string $path, string $fileName): array
    {
        $response = $this->get("/api/reports/clients/{$path}")->assertOk()->assertDownload($fileName.'-'.today()->toDateString().'.xlsx');
        $file = $response->baseResponse->getFile()->getPathname();
        $reader = new Reader;
        $reader->open($file);
        $sheets = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            $rows = [];
            foreach ($sheet->getRowIterator() as $row) {
                $rows[] = array_map(fn ($value) => $value instanceof DateTimeInterface ? $value->format('Y-m-d') : $value, $row->toArray());
            }
            $titles = array_shift($rows);
            $sheets[$sheet->getName()] = array_map(fn (array $row) => array_combine($titles, array_pad($row, count($titles), null)), $rows);
        }
        $reader->close();
        unlink($file);

        return $sheets;
    }

    public function test_the_file_of_all_clients_has_every_page_and_follows_the_search(): void
    {
        config(['pagination.per_page' => 1]);
        $ali = $this->addClient('Ali');
        $ali->update(['notes' => '=1+1', 'follow_up_date' => '2027-01-05']);
        Vehicle::create(['client_id' => $ali->client_id, 'plate_code' => 'B', 'plate_number' => '1001', 'make' => 'Kia', 'model' => 'Rio']);
        Vehicle::create(['client_id' => $ali->client_id, 'plate_number' => '1002']);
        $this->addLead($ali, 'Insurance', '2026-01-01 10:00:00', '2026-04-20 10:00:00');
        $this->addLead($ali, 'Towing', '2026-02-01 10:00:00');
        $this->addClient('Sara');
        $this->addClient('Archived')->update(['archived_at' => now()]);
        $this->getJson('/api/reports/clients/export')->assertUnauthorized();
        $this->actingAs(Admin::factory()->create(), 'web');

        $clients = $this->export('export', 'clients-report')['Clients'];
        $this->assertSame(['Sara', 'Ali'], array_column($clients, 'Full name'));
        $this->assertSame(['B 1001 Kia Rio, 1002', '2027-01-05', 2, 1, '=1+1'], [$clients[1]['Vehicles'], $clients[1]['Follow-up date'], $clients[1]['Leads'], $clients[1]['Deals'], $clients[1]['Notes']]);

        // The same search as the table on the screen.
        $this->assertSame(['Ali'], array_column($this->export('export?search=1002', 'clients-report')['Clients'], 'Full name'));
    }

    public function test_the_file_of_one_client_has_everything_about_them_only(): void
    {
        config(['pagination.per_page' => 1]);
        $ali = $this->addClient('Ali');
        Vehicle::create(['client_id' => $ali->client_id, 'plate_number' => '1001', 'color' => 'Red']);
        $this->addLead($ali, 'Insurance', '2026-01-01 10:00:00', '2026-04-20 10:00:00');
        $this->addLead($ali, 'Towing', '2026-02-01 10:00:00');
        $this->addLead($this->addClient('Sara'), 'Mecanique', '2026-12-01 10:00:00', '2026-12-02 10:00:00');
        $path = "{$ali->client_id}/export";
        $this->getJson("/api/reports/clients/{$path}")->assertUnauthorized();
        $this->actingAs(Admin::factory()->create(), 'web');

        $sheets = $this->export($path, "client-{$ali->client_id}-report");

        $this->assertSame(['Client', 'Vehicles', 'Deals', 'Leads', 'Services'], array_keys($sheets));
        $this->assertSame(['Ali'], array_column($sheets['Client'], 'Full name'));
        $this->assertSame([['Plate' => '1001', 'Make' => null, 'Model' => null, 'Year' => null, 'Color' => 'Red', 'Notes' => null]], array_map(fn (array $row) => array_map(fn ($value) => $value === '' ? null : $value, $row), $sheets['Vehicles']));
        $this->assertSame(['Insurance'], array_column($sheets['Deals'], 'Service'));
        $this->assertSame(['Towing', 'Insurance'], array_column($sheets['Leads'], 'Service'));
        $this->assertSame([
            ['Service' => 'Insurance', 'Leads' => 1, 'Deals' => 1, 'Last activity' => '2026-04-20'],
            ['Service' => 'Towing', 'Leads' => 1, 'Deals' => 0, 'Last activity' => '2026-02-01'],
        ], $sheets['Services']);
        $this->getJson('/api/reports/clients/999/export')->assertNotFound();
    }

    public function test_more_records_do_not_mean_more_queries(): void
    {
        $this->actingAs(Admin::factory()->create(), 'web');
        $ali = $this->addClient('Ali');
        $add = function (Client $client, string $plate): void {
            Vehicle::create(['client_id' => $client->client_id, 'plate_number' => $plate]);
            $this->addLead($client, "Service {$plate}", '2026-01-01 10:00:00', '2026-01-02 10:00:00');
        };
        $count = function (string $path): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            unlink($this->get("/api/reports/clients/{$path}")->assertOk()->baseResponse->getFile()->getPathname());

            return count(DB::getQueryLog());
        };
        $add($ali, '1');
        $before = [$count('export'), $count("{$ali->client_id}/export")];
        foreach (['2', '3', '4'] as $plate) {
            $add($ali, $plate);
            $add($this->addClient("Client {$plate}"), "9{$plate}");
        }

        $this->assertSame($before, [$count('export'), $count("{$ali->client_id}/export")]);
    }

    public function test_the_services_count_everything_of_this_client_only(): void
    {
        config(['pagination.per_page' => 2]);
        $ali = $this->addClient('Ali');
        $sara = $this->addClient('Sara');
        $url = "/api/reports/clients/{$ali->client_id}/services";
        $this->getJson($url)->assertUnauthorized();

        // More leads than one page of the lists holds.
        foreach (range(1, 5) as $day) {
            $this->addLead($ali, 'Mecanique', "2026-03-0{$day} 10:00:00");
        }
        $this->addLead($ali, 'Insurance', '2026-01-01 10:00:00', '2026-04-20 10:00:00');
        $this->addLead($ali, 'Towing', '2026-02-01 10:00:00');
        $this->addLead($sara, 'Mecanique', '2026-12-01 10:00:00', '2026-12-02 10:00:00');
        Service::create(['name' => 'Never asked for']);
        $this->actingAs(Admin::factory()->create(), 'web');

        $this->getJson($url)->assertOk()->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0', ['service_id' => Service::firstWhere('name', 'Insurance')->service_id, 'name' => 'Insurance', 'leads_count' => 1, 'deals_count' => 1, 'last_activity_on' => '2026-04-20'])
            ->assertJsonPath('data.1.leads_count', 5)->assertJsonPath('data.1.deals_count', 0)->assertJsonPath('data.1.last_activity_on', '2026-03-05');
        $this->getJson("{$url}?page=2")->assertOk()->assertJsonPath('data.0.name', 'Towing');
        $this->getJson("{$url}?search=mec")->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("{$url}?service_id=".Service::firstWhere('name', 'Towing')->service_id)->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/reports/clients/999/services')->assertNotFound();
    }
}

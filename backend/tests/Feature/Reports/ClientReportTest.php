<?php

namespace Tests\Feature\Reports;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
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

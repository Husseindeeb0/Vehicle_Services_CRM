<?php

namespace App\Shared\Idempotency;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;

/**
 * The key of a request that saved something, with its answer. Used only by PreventDuplicateRequests.
 */
class IdempotencyKey extends Model
{
    use MassPrunable;

    // Only created_at: a key is never edited later.
    public const UPDATED_AT = null;

    protected $table = 'idempotency_keys';

    protected $primaryKey = 'idempotency_key_id';

    protected $fillable = [
        'admin_id',
        'key',
        'request_hash',
        'response_status',
        'response_body',
    ];

    /**
     * The old keys, which "php artisan model:prune" deletes (scheduled in routes/console.php).
     *
     * @return Builder<self>
     */
    public function prunable(): Builder
    {
        return self::query()->where('created_at', '<', now()->subHours(config('idempotency.keep_hours')));
    }
}

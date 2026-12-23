<?php

namespace App\Features\Statuses\DTOs;

use App\Features\Statuses\Requests\DeleteStatusRequest;

/**
 * Where the records of a deleted status go.
 */
final readonly class DeleteStatusData
{
    /**
     * @param  array<int, list<int>>  $recordIdsByStatus  new status ID => the records that get it
     * @param  ?int  $replacementStatusId  for every record not listed above
     */
    public function __construct(
        public array $recordIdsByStatus,
        public ?int $replacementStatusId,
    ) {}

    public static function fromRequest(DeleteStatusRequest $request): self
    {
        $recordIdsByStatus = [];
        foreach ($request->validated('changes', []) as $change) {
            $recordIdsByStatus[(int) $change['status_id']][] = (int) $change['record_id'];
        }

        $replacementStatusId = $request->validated('replacement_status_id');

        return new self(
            recordIdsByStatus: $recordIdsByStatus,
            replacementStatusId: $replacementStatusId === null ? null : (int) $replacementStatusId,
        );
    }
}

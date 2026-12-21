<?php

namespace App\Features\Statuses\Enums;

/**
 * Which records a status belongs to.
 */
enum StatusType: string
{
    case Client = 'client';
    case Lead = 'lead';
    case Deal = 'deal';
}

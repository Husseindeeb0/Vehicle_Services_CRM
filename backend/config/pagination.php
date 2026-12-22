<?php

/*
 * Items per page of every paginated list, used only by App\Shared\Pagination\PaginationService.
 */
return [
    'per_page' => (int) env('PAGINATION_PER_PAGE', 10),
];

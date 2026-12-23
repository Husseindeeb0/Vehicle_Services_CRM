<?php

namespace App\Shared\Pagination;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Cuts every growing list into pages, the same way for all features.
 *
 * Tables and dropdowns use the same answer: a table opens the page the admin clicks, a dropdown asks for the next
 * page while scrolling and adds it to the items it already shows.
 */
class PaginationService
{
    /**
     * Returns the page asked for in the address (?page=2, or the first one). The feature's service gives the query
     * with its filters and order already added.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @return LengthAwarePaginator<int, TModel>
     */
    public function paginate(Builder $query): LengthAwarePaginator
    {
        return $query
            // The ID as the last order. Without it, rows with equal values could change places between two requests,
            // and a scrolling dropdown would show one twice and miss another.
            ->orderBy($query->getModel()->getQualifiedKeyName())
            ->paginate(config('pagination.per_page'))
            // Keeps the search and filters in the links to the other pages.
            ->withQueryString();
    }
}

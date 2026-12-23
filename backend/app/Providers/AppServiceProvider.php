<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Schema;


class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Schema::defaultStringLength(191);
        Model::shouldBeStrict(! app()->isProduction());
        // While developing: report N+1 queries and columns that are not fillable, instead of hiding them.
        Model::shouldBeStrict(! $this->app->isProduction());
    }
}

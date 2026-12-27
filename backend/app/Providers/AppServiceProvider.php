<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rules\Password;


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
        // The rule of every new password. 72 is the most that bcrypt reads.
        Password::defaults(fn () => Password::min(8)->max(72));
    }
}

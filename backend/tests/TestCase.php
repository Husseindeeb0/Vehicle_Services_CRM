<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

abstract class TestCase extends BaseTestCase
{
    /**
     * Sends a new Idempotency-Key with every request, like a newly opened form. A test can give its own in $headers.
     */
    public function json($method, $uri, array $data = [], array $headers = [], $options = 0): TestResponse
    {
        return parent::json($method, $uri, $data, ['Idempotency-Key' => (string) Str::uuid(), ...$headers], $options);
    }
}

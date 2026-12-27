<?php

namespace Tests\Feature\Shared;

use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    public function test_every_answer_has_the_security_headers_also_an_error(): void
    {
        foreach (['/api/auth/me' => 401, '/api/does-not-exist' => 404] as $address => $status) {
            $this->getJson($address)
                ->assertStatus($status)
                ->assertHeader('X-Content-Type-Options', 'nosniff')
                ->assertHeader('X-Frame-Options', 'DENY')
                ->assertHeader('Referrer-Policy', 'same-origin')
                ->assertHeaderMissing('Strict-Transport-Security');
        }
    }

    public function test_https_is_remembered_also_behind_a_trusted_proxy(): void
    {
        // Anyone can send this header, so it counts only when it comes from the proxy named in the settings.
        $throughProxy = fn () => $this->getJson('/api/auth/me', ['X-Forwarded-Proto' => 'https']);
        $throughProxy()->assertHeaderMissing('Strict-Transport-Security');
        config(['trustedproxy.proxies' => '127.0.0.1']);
        $throughProxy()->assertHeader('Strict-Transport-Security');

        // Without a proxy.
        config(['trustedproxy.proxies' => null]);
        $this->getJson('https://localhost/api/auth/me')->assertHeader('Strict-Transport-Security');
    }
}

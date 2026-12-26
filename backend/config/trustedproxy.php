<?php

/*
 * Laravel reads this file by its name. Behind a proxy (Nginx in front, Cloudflare, a load balancer) every request seems to come
 * from the proxy. Naming the proxy here gives Laravel the visitor's real address, which the login limit counts by, and
 * tells it that the visitor uses HTTPS.
 */
return [
    // IP addresses with commas between them. Empty: no proxy.
    'proxies' => env('TRUSTED_PROXIES') ?: null,
];

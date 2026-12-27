<?php

namespace App\Shared\Idempotency;

use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Saves something only once when the same request comes twice: after a double click, or when the answer was lost and the
 * admin clicks Save again. A route uses it with ->middleware('idempotent'), after auth:sanctum.
 *
 * The frontend sends one key for each opened form in the Idempotency-Key header, the same one with every try.
 */
class PreventDuplicateRequests
{
    public function handle(Request $request, Closure $next): Response
    {
        $key = $request->header('Idempotency-Key');
        // Refused and not ignored, so a form that forgets the key is noticed while developing.
        if (! Str::isUuid($key)) {
            abort(400, 'This request needs an Idempotency-Key header with a UUID.');
        }

        $adminId = $request->user()->admin_id;
        $requestHash = $this->hashRequest($request);

        try {
            return $this->saveOnce($request, $next, ['admin_id' => $adminId, 'key' => $key, 'request_hash' => $requestHash]);
        } catch (UniqueConstraintViolationException) {
            // The key is already in the table: this request was saved before.
            return $this->repeatAnswer($adminId, $key, $requestHash);
        }
    }

    /**
     * Runs the request and keeps its key and answer. The key, the new record and the answer are saved together, or none of
     * them.
     *
     * @param  array{admin_id: int, key: string, request_hash: string}  $keyData
     */
    private function saveOnce(Request $request, Closure $next, array $keyData): Response
    {
        DB::beginTransaction();

        try {
            // 1. Save the key first. If the same request is running at this moment, the database makes this one wait here.
            $savedKey = IdempotencyKey::create($keyData);

            // 2. A new key: the controller works as usual. Laravel turns its errors into a response, also a failed one.
            $response = $next($request);

            // 3. Nothing was saved, such as a wrong field. The key is not kept, so the corrected form can be sent again.
            if (! $response->isSuccessful()) {
                DB::rollBack();

                return $response;
            }

            // 4. Keep the answer, for the same request later.
            $savedKey->update(['response_status' => $response->getStatusCode(), 'response_body' => $response->getContent()]);
            DB::commit();

            return $response;
        } catch (Throwable $exception) {
            DB::rollBack();

            throw $exception;
        }
    }

    /**
     * Returns the answer of the first request. Refused when the form was changed after it: the first version is already
     * saved, and answering "saved" would lose the change without a word.
     */
    private function repeatAnswer(int $adminId, string $key, string $requestHash): Response
    {
        $savedKey = IdempotencyKey::query()->where('admin_id', $adminId)->where('key', $key)->firstOrFail();

        if ($savedKey->request_hash !== $requestHash) {
            abort(409, 'This was already saved. Reload the page to see it.');
        }

        return response($savedKey->response_body, $savedKey->response_status, ['Content-Type' => 'application/json']);
    }

    /**
     * A short text that is only equal for the same address and the same data.
     */
    private function hashRequest(Request $request): string
    {
        return hash('sha256', $request->path().$request->getContent());
    }
}

<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyAgentSecret
{
    public function handle(Request $request, Closure $next): Response
    {
        $expected = (string) config('agent.internal_secret', '');
        if ($expected === '') {
            abort(503, 'Agent internal secret chưa cấu hình.');
        }

        $provided = (string) $request->header('X-Agent-Secret', '');
        if (!hash_equals($expected, $provided)) {
            abort(403, 'Forbidden');
        }

        return $next($request);
    }
}

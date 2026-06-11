<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class AgentHealthCommand extends Command
{
    protected $signature = 'agent:health';

    protected $description = 'Kiểm tra kết nối FastAPI agent (driver=fastapi)';

    public function handle(): int
    {
        $driver = config('agent.driver');
        $this->line("Driver: {$driver}");

        if ($driver !== 'fastapi') {
            $this->info('Agent không dùng FastAPI — không cần kiểm tra URL.');
            return self::SUCCESS;
        }

        $url = rtrim((string) config('agent.fastapi.url', ''), '/');
        if ($url === '') {
            $this->error('AGENT_FASTAPI_URL chưa cấu hình.');
            return self::FAILURE;
        }

        try {
            $res = Http::timeout(5)->get("{$url}/health");
            if (!$res->successful()) {
                $this->error("FastAPI không phản hồi (HTTP {$res->status()}).");
                $this->line("Chạy: cd agent && .\\run.ps1");
                return self::FAILURE;
            }
            $data = $res->json();
            $this->info('FastAPI OK — deployment: ' . ($data['deployment'] ?? '?'));
            $this->line('Laravel callback: ' . ($data['laravel'] ?? '?'));
            return self::SUCCESS;
        } catch (\Throwable $e) {
            $this->error('Không kết nối được FastAPI tại ' . $url);
            $this->line($e->getMessage());
            $this->line('Chạy: cd agent && .\\run.ps1');
            return self::FAILURE;
        }
    }
}

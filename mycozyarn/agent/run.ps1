# CozyYarn Agent - FastAPI (Windows)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".venv")) {
    Write-Host "Tao virtualenv..."
    python -m venv .venv
}

Write-Host "Cai dependencies..."
.\.venv\Scripts\pip install -q -r requirements.txt

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Da tao agent/.env - dien AZURE_API_KEY va AGENT_INTERNAL_SECRET."
}

$port = "8012"
if (Test-Path ".env") {
    Get-Content ".env" -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^\s*AGENT_PORT=(.+)$') { $port = $matches[1].Trim() }
    }
}
if ($env:AGENT_PORT) { $port = $env:AGENT_PORT }

Write-Host "Khoi dong agent: http://127.0.0.1:$port"
Write-Host "Laravel port 8000 | Agent port $port (khong trung port)"

.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port $port --reload

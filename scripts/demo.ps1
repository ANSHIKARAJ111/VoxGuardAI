$ErrorActionPreference = "Stop"

$root = "D:\VoxGuardAI"
Set-Location $root

$python = Join-Path $root "ml\.venv\Scripts\python.exe"
$logs = Join-Path $root "logs\demo"

New-Item -ItemType Directory -Force -Path $logs | Out-Null

$mlProc = $null
$apiProc = $null
$webProc = $null
$existingBackend = $false
$existingML = $false

function Wait-Endpoint($url, $name) {
    for ($i = 0; $i -lt 60; $i++) {
        try {
            return Invoke-RestMethod -Uri $url -TimeoutSec 3
        }
        catch {
            Start-Sleep -Seconds 1
        }
    }
    throw "$name did not become healthy: $url"
}

try {
    Write-Host "`n[1/7] Checking prerequisites..." -ForegroundColor Cyan

    if (!(Test-Path $python)) {
        throw "ML Python environment not found: $python"
    }
    if (!(Test-Path "node_modules")) {
        throw "Backend dependencies missing. Run npm ci."
    }
    if (!(Test-Path "frontend\node_modules")) {
        throw "Frontend dependencies missing. Run npm ci --prefix frontend."
    }

    # Reuse an existing VoxGuard backend when its health endpoint responds.
    try {
        $null = Invoke-RestMethod "http://127.0.0.1:5000/api/v1/health" -TimeoutSec 3
        $existingBackend = $true
        Write-Host "Existing VoxGuard backend detected. Reusing it." -ForegroundColor Green
    }
    catch {
        $listener = Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue
        if ($listener) {
            throw "Port 5000 is occupied by another application."
        }
    }

    # Reuse the existing ML service only if its model is loaded.
    try {
        $mlHealth = Invoke-RestMethod "http://127.0.0.1:8000/health" -TimeoutSec 3
        if ($mlHealth.success -and $mlHealth.model_loaded) {
            $existingML = $true
            Write-Host "Existing ML service detected. Reusing it." -ForegroundColor Green
        }
        else {
            throw "ML service is not healthy or its model is not loaded."
        }
    }
    catch {
        $listener = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
        if ($listener) {
            throw "Port 8000 is occupied by an unhealthy or unrelated service."
        }
    }

    # The preview server is always started by this script.
    $listener = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue
    if ($listener) {
        throw "Port 4173 is already in use. Close that service and retry."
    }

    Write-Host "`n[2/7] Building backend..." -ForegroundColor Cyan
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) {
        throw "Backend build failed."
    }

    Write-Host "`n[3/7] Building frontend..." -ForegroundColor Cyan
    & npm.cmd --prefix frontend run build
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend build failed."
    }

    Write-Host "`n[4/7] Starting or reusing ML service..." -ForegroundColor Cyan
    if ($existingML) {
        Write-Host "Reusing existing ML service on port 8000." -ForegroundColor Green
    }
    else {
        $mlProc = Start-Process -FilePath $python `
            -ArgumentList "-m uvicorn ml_api:app --app-dir ml --host 127.0.0.1 --port 8000" `
            -WorkingDirectory $root `
            -PassThru `
            -WindowStyle Hidden `
            -RedirectStandardOutput "$logs\ml.log" `
            -RedirectStandardError "$logs\ml-error.log"

        Wait-Endpoint "http://127.0.0.1:8000/health" "ML service" | Out-Null
    }

    Write-Host "`n[5/7] Starting or reusing backend..." -ForegroundColor Cyan
    if ($existingBackend) {
        Write-Host "Reusing existing backend on port 5000." -ForegroundColor Green
    }
    else {
        $env:NODE_ENV = "production"
        $env:PORT = "5000"
        $env:VOXGUARD_ML_BASE_URL = "http://127.0.0.1:8000"
        $env:VOXGUARD_AI_API_KEY = ""
        $env:VOXGUARD_AI_MODEL = ""

        $apiProc = Start-Process -FilePath "node.exe" `
            -ArgumentList "dist/server.js" `
            -WorkingDirectory $root `
            -PassThru `
            -WindowStyle Hidden `
            -RedirectStandardOutput "$logs\backend.log" `
            -RedirectStandardError "$logs\backend-error.log"

        Wait-Endpoint "http://127.0.0.1:5000/api/v1/health" "Backend" | Out-Null
    }

    Write-Host "`n[6/7] Starting frontend preview..." -ForegroundColor Cyan
    $webProc = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c npm.cmd --prefix frontend run preview -- --host 127.0.0.1 --port 4173 --strictPort" `
        -WorkingDirectory $root `
        -PassThru `
        -WindowStyle Hidden `
        -RedirectStandardOutput "$logs\frontend.log" `
        -RedirectStandardError "$logs\frontend-error.log"

    Wait-Endpoint "http://127.0.0.1:4173/" "Frontend" | Out-Null

    Write-Host "`n[7/7] Running sample security evaluation..." -ForegroundColor Cyan
    $base = "http://127.0.0.1:5000/api/v1"
    $callId = "VG-DEMO-" + [Guid]::NewGuid().ToString()

    $payload = @{
        callId = $callId
        agentId = "DEMO-AGENT"
        transcript = "Your bank account will be blocked in 5 minutes. Tell me your OTP immediately to prevent account blockage."
        timestamp = [DateTime]::UtcNow.ToString("o")
    } | ConvertTo-Json

    $ingest = Invoke-RestMethod `
        -Method Post `
        -Uri "$base/calls" `
        -ContentType "application/json" `
        -Body $payload `
        -TimeoutSec 15

    if (!$ingest.success) {
        throw "Sample call ingestion failed."
    }

    Write-Host "Sample call ingested successfully." -ForegroundColor Green

    $analysis = Invoke-RestMethod `
        -Method Post `
        -Uri "$base/calls/$callId/analyze" `
        -ContentType "application/json" `
        -Body "{}" `
        -TimeoutSec 150

    if (!$analysis.success) {
        throw "Sample analysis failed."
    }

    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host "       VOXGUARD AI DEMO SUCCESS" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Call ID:    $callId"
    Write-Host "Risk Level: $($analysis.data.riskLevel)"
    Write-Host "Risk Score: $($analysis.data.riskScore)"
    Write-Host "ML Status:  $($analysis.data.mlAnalysisStatus)"
    Write-Host "`nDashboard: http://127.0.0.1:4173"
    Write-Host "Backend:   http://127.0.0.1:5000"
    Write-Host "ML Health: http://127.0.0.1:8000/health"
    Write-Host "Logs:      $logs"
    Write-Host "`nServices are running in the background." -ForegroundColor Green
}
catch {
    Write-Host "`nDEMO FAILED: $_" -ForegroundColor Red

    foreach ($proc in @($webProc, $apiProc, $mlProc)) {
        if ($null -ne $proc) {
            try {
                if (!$proc.HasExited) {
                    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
                }
            }
            catch {
                # Ignore cleanup errors; preserve the original failure.
            }
        }
    }

    Write-Host "Check logs in $logs"
    exit 1
}

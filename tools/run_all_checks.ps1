$root = Split-Path -Parent $PSScriptRoot
$report = Join-Path $root "docs\test_report.txt"
$results = @()
$log = @()

function Run-Step($name, $dir, $cmd) {
    Write-Host "`n=== $name ===" -ForegroundColor Cyan
    Push-Location (Join-Path $root $dir)
    $out = cmd /c "$cmd 2>&1"
    $code = $LASTEXITCODE
    Pop-Location
    $tail = ($out | Select-Object -Last 15) -join "`n"
    Write-Host $tail
    $status = if ($code -eq 0) { "PASSED" } else { "FAILED (exit $code)" }
    $script:results += [pscustomobject]@{ Step = $name; Result = $status }
    $script:log += "=== $name : $status ===`n$tail`n"
}

Run-Step "Backend pytest"        "backend"  ".venv\Scripts\python.exe -m pytest -q"
Run-Step "Alembic single head"   "backend"  ".venv\Scripts\python.exe -m alembic heads"
Run-Step "Alembic current"       "backend"  ".venv\Scripts\python.exe -m alembic current"
Run-Step "Backend pip check"     "backend"  ".venv\Scripts\python.exe -m pip check"
Run-Step "Frontend lint"         "frontend" "npm run lint"
Run-Step "Frontend build"        "frontend" "npm run build"
Run-Step "Frontend npm audit"    "frontend" "npm audit --omit=dev --audit-level=high"

$date = Get-Date -Format "yyyy-MM-dd HH:mm"
$summary = ($results | Format-Table -AutoSize | Out-String)
"MysticAI test report - $date`n`n$summary`n`n" + ($log -join "`n") | Set-Content -Path $report -Encoding UTF8

$readme = Join-Path $root "README.md"
$rows = ($results | ForEach-Object { "| 13F | $($_.Step) | $($_.Result) |" }) -join "`n"
Add-Content -Path $readme -Value "`n## Full testing pass (Phase 13F) - $date`n| Phase | Test | Result |`n|---|---|---|`n$rows`nFull output: docs/test_report.txt"

Write-Host "`n`nSUMMARY" -ForegroundColor Green
$results | Format-Table -AutoSize
Write-Host "Report saved: docs\test_report.txt"

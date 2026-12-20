$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "docs\_info_for_claude.txt"
$lines = @()
function Add($t) { $script:lines += $t }

Add "##### backend file list"
Get-ChildItem "$root\backend\app" -Recurse -Filter *.py | Where-Object { $_.FullName -notmatch "tests|__pycache__" } | ForEach-Object { Add $_.FullName.Replace($root, "") }

foreach ($f in @("backend\requirements.txt", "backend\.env.example", "frontend\package.json")) {
    Add "`n##### $f"
    if (Test-Path "$root\$f") { Add (Get-Content "$root\$f" -Raw) } else { Add "NOT FOUND" }
}

Add "`n##### next.config"
Get-ChildItem "$root\frontend" -Filter "next.config.*" | ForEach-Object { Add (Get-Content $_.FullName -Raw) }

Add "`n##### config.py (settings)"
Get-ChildItem "$root\backend\app" -Recurse -Filter "config*.py" | ForEach-Object { Add "--- $($_.Name)"; Add (Get-Content $_.FullName -Raw) }

Add "`n##### cookie / CORS usage"
Select-String -Path "$root\backend\app\*.py", "$root\backend\app\**\*.py" -Pattern "set_cookie|samesite|CORSMiddleware|allow_origins" -ErrorAction SilentlyContinue | ForEach-Object { Add "$($_.Path.Replace($root,'')):$($_.LineNumber): $($_.Line.Trim())" }

Add "`n##### frontend env / api base usage"
Select-String -Path "$root\frontend\**\*.ts", "$root\frontend\**\*.tsx" -Pattern "NEXT_PUBLIC|credentials:" -ErrorAction SilentlyContinue | Where-Object { $_.Path -notmatch "node_modules|\.next" } | ForEach-Object { Add "$($_.Path.Replace($root,'')):$($_.LineNumber): $($_.Line.Trim())" }

$lines | Set-Content -Path $out -Encoding UTF8
Write-Host "Done: docs\_info_for_claude.txt"

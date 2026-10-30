$ErrorActionPreference = 'Stop'
$tursoNames = @(Get-ChildItem Env: | Where-Object Name -Like 'TURSO_*')
if ($tursoNames.Count) { throw 'TURSO process variables are present; no run permitted.' }
if (Test-Path .env.prod) { throw 'Production environment file present; do not read it.' }
$environmentFiles = @(Get-ChildItem -Force -File .env* | Where-Object { $_.Name -notlike '*.example' -and $_.Name -ne '.env.prod' })
foreach ($environmentFile in $environmentFiles) {
  if (Select-String -LiteralPath $environmentFile.FullName -Pattern '^\s*TURSO_' -Quiet) { throw 'TURSO configuration key present; no run permitted.' }
}
if ((Get-Location).Path -ne 'C:\Users\wiecz\.t3\worktrees\vlcHousing\feat-64-shorter-german-route') { throw 'Unexpected workspace.' }
Write-Output 'Local-only guard passed: no TURSO process/config keys; correct isolated workspace.'
$batchBinPath = Join-Path (Get-Location) '.scratch/adjustable-road-trip-next/bin'
$env:PATH = "$batchBinPath;$env:PATH"

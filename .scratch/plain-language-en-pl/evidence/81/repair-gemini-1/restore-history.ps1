$ErrorActionPreference = 'Stop'
$repairRoot = Join-Path $PWD '.scratch/plain-language-en-pl/evidence/81/repair-gemini-1'
$snapshot = Get-Content (Join-Path $repairRoot 'historical-before.json') -Raw | ConvertFrom-Json
$workspaceRoot = [IO.Path]::GetFullPath($PWD.Path) + [IO.Path]::DirectorySeparatorChar
$restored = @()
foreach ($file in $snapshot.files) {
    $target = [IO.Path]::GetFullPath((Join-Path $PWD $file.path))
    if (-not $target.StartsWith($workspaceRoot, [StringComparison]::OrdinalIgnoreCase)) { throw 'Historical target is outside the workspace.' }
    $backup = Join-Path $snapshot.backup $file.path
    if ((Get-FileHash -LiteralPath $backup -Algorithm SHA256).Hash.ToLower() -ne $file.sha256) { throw ('Backup mismatch: ' + $file.path) }
    if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLower() -ne $file.sha256) {
        $generated = Join-Path (Join-Path $snapshot.backup 'generated-after-tests') $file.path
        New-Item -ItemType Directory -Force ([IO.Path]::GetDirectoryName($generated)) | Out-Null
        [IO.File]::Copy($target, $generated)
        [IO.File]::Copy($backup, $target, $true)
        $restored += $file.path
    }
    if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLower() -ne $file.sha256) { throw ('Restore mismatch: ' + $file.path) }
}
@{ checkedAt = (Get-Date -Format o); checkedFiles = $snapshot.files.Count; restoredFiles = $restored; generatedBackup = (Join-Path $snapshot.backup 'generated-after-tests'); allMatchOriginalBytes = $true } | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $repairRoot 'historical-restored.json')

$ErrorActionPreference = 'Stop'
$repairRoot = Join-Path $PWD '.scratch/plain-language-en-pl/evidence/81/repair-gemini-1'
$env:PATH = "$PWD/.scratch/plain-language-en-pl/bin;$env:PATH"
$env:E2E_PORT = '3181'
$receipts = @()
$checks = @(
    @{ name = 'unit-final'; args = @('test', 'src/components/workspaces/cargo/cargo_language.test.tsx') },
    @{ name = 'typecheck-final'; args = @('exec', 'tsc', '--noEmit') },
    @{ name = 'verify-final'; args = @('verify') },
    @{ name = 'e2e-final'; args = @('test:e2e') }
)
node --version | Set-Content (Join-Path $repairRoot 'versions.txt')
pnpm --version | Add-Content (Join-Path $repairRoot 'versions.txt')
foreach ($check in $checks) {
    $tursoNames = @(Get-ChildItem Env:TURSO* | Select-Object -ExpandProperty Name)
    if ($tursoNames.Count) { throw ('Unexpected environment variable names: ' + ($tursoNames -join ', ')) }
    if ($check.name -eq 'e2e-final' -and (Get-NetTCPConnection -LocalPort 3181 -State Listen -ErrorAction SilentlyContinue)) {
        throw 'Port 3181 is already in use.'
    }
    $startedAt = Get-Date -Format o
    Write-Output ($check.name + ' started ' + $startedAt)
    $checkArgs = $check.args
    & pnpm @checkArgs *> (Join-Path $repairRoot ($check.name + '.txt'))
    $checkExit = $LASTEXITCODE
    $receipts += @{ check = $check.name; args = $checkArgs; startedAt = $startedAt; endedAt = (Get-Date -Format o); exitCode = $checkExit; tursoVariableNames = $tursoNames }
    $receipts | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $repairRoot 'final-receipts.json')
    Write-Output ($check.name + ' exit ' + $checkExit)
    if ($checkExit -ne 0) { exit $checkExit }
}

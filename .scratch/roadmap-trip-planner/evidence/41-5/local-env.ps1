if (Test-Path Env:TURSO_DATABASE_URL) { throw 'TURSO_DATABASE_URL must be unset' }
if (Select-String -LiteralPath .env.local -Pattern '^TURSO_' -Quiet) { throw 'Remote DB settings are forbidden in this worktree' }
$expectedRoot = 'C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-45522f71'
if ((Resolve-Path .).Path.Replace('\','/') -ne $expectedRoot) { throw 'Wrong worktree' }
$env:PATH = (Join-Path $PSScriptRoot 'bin') + [IO.Path]::PathSeparator + $env:PATH

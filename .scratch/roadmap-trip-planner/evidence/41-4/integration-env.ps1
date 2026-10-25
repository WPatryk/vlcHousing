if (Test-Path Env:TURSO_DATABASE_URL) { throw 'TURSO_DATABASE_URL must be unset' }
if (Select-String -LiteralPath .env.local -Pattern '^TURSO_' -Quiet) { throw 'Remote DB settings forbidden' }
if ((Resolve-Path .).Path.Replace('\','/') -ne 'C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-03b2182c') { throw 'Wrong worktree' }
$node20 = 'C:/Users/wiecz/AppData/Local/pnpm-cache/dlx/azsw6zw4ru3dxmk6djcmf7vmye/1a173629690-8bfc/node_modules/node/bin'
$env:PATH = $node20 + [IO.Path]::PathSeparator + (Join-Path $PSScriptRoot 'bin') + [IO.Path]::PathSeparator + $env:PATH
if ((node -v) -notlike 'v20.*') { throw 'Node 20 required' }

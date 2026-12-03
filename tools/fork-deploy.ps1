# fork (wakare): put this fork's own changes onto an installed MeguLit without a full build.
# The installed MeguLit.exe embeds web/; it reads the web folder next to it instead only while data/hot-update.json names
# this exe (desktop/src/hot_assets.rs). services/ and core/ always run from disk. So the fork's diff against upstream is
# applied to the installed files (originals kept in cache/fork-backup/<version>), and hot-update.json is written.
# Restart MeguLit afterwards. A MeguLit update replaces these files: run this again after updating.
param(
 [string]$Install = 'E:\MeguLit',
 [string]$Base = '',          # upstream commit the fork changes start from; default: merge-base with upstream/main, else origin's first fork commit parent
 [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
if (-not $Base) {
 $Base = git -C $repo merge-base HEAD upstream/main 2>$null
 if (-not $Base) { $Base = (Get-Content -LiteralPath (Join-Path $repo 'FORK.md') -Raw | Select-String -Pattern 'upstream base: ([0-9a-f]{7,40})').Matches[0].Groups[1].Value }
}
$paths = 'web','services','core'
$patch = Join-Path $env:TEMP ('megulit-fork-' + $PID + '.patch')
git -C $repo diff --binary $Base HEAD -- $paths | Set-Content -LiteralPath $patch -Encoding utf8NoBOM
$files = @(git -C $repo diff --name-only $Base HEAD -- $paths)
if (-not $files.Count) { Write-Output 'No fork changes under web/services/core.'; exit 0 }
$version = (Get-Content -LiteralPath (Join-Path $Install 'data\update-installed.json') -Raw | ConvertFrom-Json).version
# files the fork adds itself (not upstream's): never staged from the install, where an earlier deploy left a copy (an update keeps
# files it does not ship), so the patch always creates them fresh, and never backed up as originals
$added = @(git -C $repo diff --name-only --diff-filter=A $Base HEAD -- $paths)
$backup = Join-Path $Install "cache\fork-backup\$version"
$stage = Join-Path $env:TEMP ('megulit-fork-stage-' + $PID)
New-Item -ItemType Directory -Force $stage | Out-Null
foreach ($f in $files) {
 if ($added -contains $f) { continue }
 # the untouched upstream file: the backup of this version when an earlier run made one (a second run then patches the original,
 # not its own output), else the installed file
 $src = Join-Path $backup $f; if (-not (Test-Path -LiteralPath $src)) { $src = Join-Path $Install $f }
 if (Test-Path -LiteralPath $src) { New-Item -ItemType Directory -Force (Split-Path -Parent (Join-Path $stage $f)) | Out-Null; Copy-Item -LiteralPath $src (Join-Path $stage $f) }
}
Push-Location $stage
try { git apply --ignore-whitespace --check $patch; if ($LASTEXITCODE) { throw "Fork patch does not apply to installed $version" }; if ($DryRun) { Write-Output "Applies cleanly to $version`: $($files -join ', ')"; exit 0 }; git apply --ignore-whitespace $patch; if ($LASTEXITCODE) { throw 'git apply failed' } } finally { Pop-Location }
foreach ($f in $files) {
 $dst = Join-Path $Install $f
 if (($added -notcontains $f) -and (Test-Path -LiteralPath $dst) -and -not (Test-Path -LiteralPath (Join-Path $backup $f))) { New-Item -ItemType Directory -Force (Split-Path -Parent (Join-Path $backup $f)) | Out-Null; Copy-Item -LiteralPath $dst (Join-Path $backup $f) }
 New-Item -ItemType Directory -Force (Split-Path -Parent $dst) | Out-Null
 Copy-Item -LiteralPath (Join-Path $stage $f) $dst -Force
}
# a file the fork no longer changes (a reverted change) goes back to its upstream original from the backup
foreach ($d in 'web', 'services', 'core') {
 $bd = Join-Path $backup $d; if (-not (Test-Path -LiteralPath $bd)) { continue }
 Get-ChildItem -LiteralPath $bd -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($backup.Length + 1).Replace('\', '/')
  if ($files -notcontains $rel) { Copy-Item -LiteralPath $_.FullName (Join-Path $Install $rel) -Force; Write-Output "Restored upstream $rel" }
 }
}$exe = Get-Item -LiteralPath (Join-Path $Install 'MeguLit.exe')
$stamp = '{0}-{1}' -f $exe.Length, [Math]::Floor(([DateTimeOffset]$exe.LastWriteTimeUtc).ToUnixTimeMilliseconds())
@{ version = "$version-fork"; from = $version; exe = $stamp; files = $files.Count; at = [DateTime]::UtcNow.ToString('o') } | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $Install 'data\hot-update.json') -Encoding utf8NoBOM
# hand-found hook codes for engines MeguLit does not detect (native/HookBridge.cs InsertFixedCodes)
Copy-Item -LiteralPath (Join-Path $repo 'tools\fork-hook-codes.json') (Join-Path $Install 'data\hook-codes.json') -Force
# the fork's HookBridge (fixed hook codes, pinned streams): an update ships upstream's; rebuilt from the fork's source when the installed
# one is not built from the current fork source (stamp = hash of native/*.cs next to it). The running bridge is renamed aside
# (Windows allows that), so MeguLit need not be closed.
$bridge = Join-Path $Install 'native\HookBridge.exe'
$stampFile = Join-Path $Install 'native\HookBridge.fork-stamp'
$stamp = ((Get-ChildItem (Join-Path $repo 'native') -Filter *.cs | Sort-Object Name | ForEach-Object { (Get-FileHash -LiteralPath $_.FullName).Hash }) -join '')
$stamp = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::ASCII.GetBytes($stamp))).Replace('-', '')
$hasFork = (Test-Path -LiteralPath $bridge) -and (Test-Path -LiteralPath $stampFile) -and ((Get-Content -LiteralPath $stampFile -Raw).Trim() -eq $stamp)
if (-not $hasFork) {
 $built = Join-Path $env:TEMP ('megulit-bridge-' + $PID + '\HookBridge.exe'); New-Item -ItemType Directory -Force (Split-Path $built) | Out-Null
 & (Join-Path $repo 'native\Build-HookBridge.ps1') -OutputPath $built | Out-Null
 if ($LASTEXITCODE) { throw 'HookBridge build failed' }
 if (-not (Test-Path -LiteralPath (Join-Path $backup 'native\HookBridge.exe')) -and (Test-Path -LiteralPath $bridge)) { New-Item -ItemType Directory -Force (Join-Path $backup 'native') | Out-Null; Copy-Item -LiteralPath $bridge (Join-Path $backup 'native\HookBridge.exe') }
 if (Test-Path -LiteralPath $bridge) { Rename-Item -LiteralPath $bridge ('HookBridge.exe.old-' + (Get-Date -Format 'yyyyMMddHHmmss')) }
 Copy-Item -LiteralPath $built $bridge
 Set-Content -LiteralPath $stampFile $stamp
 Write-Output 'HookBridge rebuilt from the fork source.'
}
# hold MeguLit's own updates (services/update.cjs): an update would replace the fork's files; take updates by hand (FORK.md)
'{"hold":true}' | Set-Content -LiteralPath (Join-Path $Install 'data\fork-hold-updates.json') -Encoding utf8NoBOM
Remove-Item -Recurse -Force $stage, $patch
Write-Output "Deployed $($files.Count) fork file(s) onto $version; originals in $backup. Restart MeguLit."

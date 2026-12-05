<#
Aurora 本地发布器

学自 E:\HansMathPublisher：版本号 → 构建 → 签名 → 生成 latest.json → 本机直接推 GitHub Release，
不走 GitHub Actions，几十秒内完成上传。

用法：
  .\scripts\publish-aurora.ps1                      # 用 config/build.json 里的版本发布
  .\scripts\publish-aurora.ps1 -Bump patch           # 先升版本再发布（patch/minor/major）
  .\scripts\publish-aurora.ps1 -Notes "本次说明"      # 覆盖发布说明
  .\scripts\publish-aurora.ps1 -SkipBuild            # 只发布 target 里已有的产物
#>
[CmdletBinding()]
param(
  [ValidateSet('none', 'patch', 'minor', 'major')]
  [string]$Bump = 'none',
  [string]$Notes = '',
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$nodeDir = 'C:\Users\zhang\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'
$node = Join-Path $nodeDir 'node.exe'
$pnpm = 'C:\Users\zhang\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs'
$vcvars = 'C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat'
$keys = 'D:\dev\keys'
$repoSlug = 'GLZY200834610712/aurora'
$prefix = 'aurora'

$env:PATH = "$nodeDir;D:\dev\rust\cargo\bin;C:\Program Files\GitHub CLI;$env:PATH"
$env:CARGO_HOME = 'D:\dev\rust\cargo'
$env:RUSTUP_HOME = 'D:\dev\rust\rustup'
$env:CARGO_TARGET_DIR = 'D:\dev\aurora-target'
$env:CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_LINKER = 'link.exe'
$env:HTTP_PROXY = 'http://127.0.0.1:7890'
$env:HTTPS_PROXY = 'http://127.0.0.1:7890'

function Get-Version {
  (Get-Content -Raw (Join-Path $root 'config/build.json') | ConvertFrom-Json).version
}

function Step($text) { Write-Host "→ $text" -ForegroundColor Cyan }

if ($Bump -ne 'none') {
  Step "升级版本 ($Bump)"
  $current = [version](Get-Version)
  $major = $current.Major
  $minor = $current.Minor
  $build = $current.Build
  $nextMajor = $major + 1
  $nextMinor = $minor + 1
  $nextBuild = $build + 1
  $next = if ($Bump -eq 'major') {
    "$nextMajor.0.0"
  } elseif ($Bump -eq 'minor') {
    "$major.$nextMinor.0"
  } else {
    "$major.$minor.$nextBuild"
  }
  $configPath = Join-Path $root 'config/build.json'
  $config = Get-Content -Raw $configPath | ConvertFrom-Json
  $config.version = $next
  $json = ($config | ConvertTo-Json -Depth 10) + "`n"
  [IO.File]::WriteAllText($configPath, $json, (New-Object System.Text.UTF8Encoding($false)))
}

$version = Get-Version
$tag = "v$version"
Step "版本 $version（$tag）"

Step '同步配置'
& $node (Join-Path $root 'scripts/sync-config.mjs')
if ($LASTEXITCODE -ne 0) { throw 'sync-config 失败' }

if (-not $SkipBuild) {
  Step '构建 MSI + 便携版（签名更新包）'
  $signKey = (Get-Content -Raw (Join-Path $keys 'aurora.key')).Trim()
  $signPassword = (Get-Content -Raw (Join-Path $keys 'password.txt')).Trim()
  $cmdFile = Join-Path $root '.toolchain/build-release.cmd'
  $lines = @(
    '@echo off',
    "call `"$vcvars`" >NUL",
    "set `"PATH=$nodeDir;D:\dev\bin;D:\dev\rust\cargo\bin;%PATH%`"",
    "set `"CARGO_TARGET_DIR=$env:CARGO_TARGET_DIR`"",
    "set `"CARGO_HOME=$env:CARGO_HOME`"",
    "set `"RUSTUP_HOME=$env:RUSTUP_HOME`"",
    'set "CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_LINKER=link.exe"',
    "set `"TAURI_SIGNING_PRIVATE_KEY=$signKey`"",
    "set `"TAURI_SIGNING_PRIVATE_KEY_PASSWORD=$signPassword`"",
    "cd /d `"$root`"",
    "node node_modules\@tauri-apps\cli\tauri.js build --bundles msi"
  )
  Set-Content -Path $cmdFile -Value ($lines -join "`r`n") -Encoding OEM
  & cmd.exe /c $cmdFile
  if ($LASTEXITCODE -ne 0) { throw '构建失败' }
}

$exe = Join-Path $env:CARGO_TARGET_DIR 'release/aurora.exe'
$msi = Get-ChildItem (Join-Path $env:CARGO_TARGET_DIR "release/bundle/msi/*$version*.msi") -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not (Test-Path $exe)) { throw "缺少便携版：$exe" }
if (-not $msi) { throw '缺少 MSI 产物' }
$sig = "$($msi.FullName).sig"
if (-not (Test-Path $sig)) { throw '缺少更新签名（.msi.sig）' }

$release = Join-Path $root 'release'
New-Item -ItemType Directory -Force -Path $release | Out-Null
Get-ChildItem $release -File -ErrorAction SilentlyContinue | Remove-Item -Force
$exeName = "$prefix-$version-win-x64.exe"
$msiName = "$prefix-$version-win-x64.msi"
Copy-Item $exe (Join-Path $release $exeName)
Copy-Item $msi.FullName (Join-Path $release $msiName)
Copy-Item $sig (Join-Path $release "$msiName.sig")

Step '生成 latest.json'
$notesFile = Join-Path $root ".github/release-notes/$tag.md"
if (-not $Notes) {
  $Notes = if (Test-Path $notesFile) { Get-Content -Raw $notesFile } else { "Aurora $tag" }
}
$base = "https://github.com/$repoSlug/releases/download/$tag"
$manifest = [ordered]@{
  version  = $version
  notes    = $Notes
  pub_date = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
  platforms = @{
    'windows-x86_64' = @{
      url       = "$base/$msiName"
      signature = (Get-Content -Raw $sig).Trim()
    }
  }
}
$manifestPath = Join-Path $release 'latest.json'
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))

Step '上传 GitHub Release'
# gh 把 "release not found" 写到 stderr，5.1 在 Stop 模式下会当成异常，这里放宽。
$ErrorActionPreference = 'Continue'
$assets = @(
  (Join-Path $release $exeName),
  (Join-Path $release $msiName),
  (Join-Path $release "$msiName.sig"),
  $manifestPath
)
$releaseExists = $false
gh release view $tag --repo $repoSlug *> $null
if ($LASTEXITCODE -eq 0) { $releaseExists = $true }
if ($releaseExists) {
  gh release upload $tag $assets --repo $repoSlug --clobber
} else {
  $ghArgs = @('release', 'create', $tag) + $assets + @('--repo', $repoSlug, '--title', "Aurora $tag")
  if (Test-Path $notesFile) { $ghArgs += @('--notes-file', $notesFile) } else { $ghArgs += @('--generate-notes') }
  gh @ghArgs
}
if ($LASTEXITCODE -ne 0) { throw 'Release 上传失败' }
$ErrorActionPreference = 'Stop'

Step '刷新 updates 分支清单'
$content = [Convert]::ToBase64String([IO.File]::ReadAllBytes($manifestPath))
$sha = gh api "repos/$repoSlug/contents/latest.json?ref=updates" --jq .sha 2>$null
if (-not $sha) {
  $baseSha = gh api "repos/$repoSlug/git/ref/heads/main" --jq .object.sha
  gh api -X POST "repos/$repoSlug/git/refs" -f ref='refs/heads/updates' -f sha=$baseSha *> $null
}
$body = @{ message = "chore: manifest $tag"; content = $content; branch = 'updates' }
if ($sha) { $body.sha = $sha }
$bodyPath = Join-Path $env:TEMP 'aurora-manifest-body.json'
[IO.File]::WriteAllText($bodyPath, ($body | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))
gh api -X PUT "repos/$repoSlug/contents/latest.json" --input $bodyPath *> $null

Step '完成'
Write-Host "Release: https://github.com/$repoSlug/releases/tag/$tag" -ForegroundColor Green
Get-ChildItem $release | Select-Object Name, @{n = 'MB'; e = { [math]::Round($_.Length / 1MB, 2) } } | Format-Table -AutoSize

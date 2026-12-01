# 构建 Aurora（uXueScript 苹果风界面版）
#
#   .\scripts\build-aurora.ps1                  # 直接构建（缺工具链会提示）
#   .\scripts\build-aurora.ps1 -InstallToolchain # 先用 winget 安装 Node/Rust/VS Build Tools
#   .\scripts\build-aurora.ps1 -Dev             # 只起开发模式
#
#requires -Version 7
[CmdletBinding()]
param(
  [switch]$InstallToolchain,
  [switch]$Dev,
  [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Find-Tool([string]$name, [string[]]$fallbacks = @()) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($path in $fallbacks) {
    if (Test-Path $path) { return $path }
  }
  return $null
}

function Ensure-WingetPackage([string]$id, [string]$label) {
  Write-Host "→ 安装 $label ($id)" -ForegroundColor Cyan
  winget install --id $id --accept-package-agreements --accept-source-agreements --silent
  if ($LASTEXITCODE -ne 0) {
    throw "安装 $label 失败（退出码 $LASTEXITCODE）。可手动安装后重跑本脚本。"
  }
}

$nodeFallback = @(
  "$env:ProgramFiles\nodejs\node.exe",
  "${env:ProgramFiles(x86)}\nodejs\node.exe",
  "$env:LOCALAPPDATA\Programs\nodejs\node.exe"
)
$cargoFallback = @("$env:USERPROFILE\.cargo\bin\cargo.exe")

$node = Find-Tool 'node' $nodeFallback
$cargo = Find-Tool 'cargo' $cargoFallback
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$hasMsvc = $false
if (Test-Path $vswhere) {
  $installPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  $hasMsvc = [bool]$installPath
}

if ($InstallToolchain) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw 'winget 不可用。请从 Microsoft Store 安装「应用安装程序」，或手动安装 Node.js、Rustup 与 VS Build Tools。'
  }
  if (-not $node) { Ensure-WingetPackage 'OpenJS.NodeJS.LTS' 'Node.js LTS' }
  if (-not $cargo) { Ensure-WingetPackage 'Rustlang.Rustup' 'Rustup' }
  if (-not $hasMsvc) {
    Ensure-WingetPackage 'Microsoft.VisualStudio.2022.BuildTools' 'VS Build Tools'
    Write-Host '  提示：还需勾选「使用 C++ 的桌面开发」工作负载（含 MSVC 与 Windows SDK）。' -ForegroundColor Yellow
  }
  Write-Host '工具链安装完成，请关闭并重新打开终端后重跑本脚本（不带 -InstallToolchain）。' -ForegroundColor Green
  return
}

if (-not $node) { throw '未找到 Node.js。用 -InstallToolchain 自动安装，或手动安装 Node.js LTS。' }
if (-not $cargo) { throw '未找到 Rust（cargo）。用 -InstallToolchain 自动安装，或手动安装 Rustup。' }
if (-not $hasMsvc) { throw '未找到 MSVC 生成工具。用 -InstallToolchain 自动安装，或在 VS Installer 勾选「使用 C++ 的桌面开发」。' }

$nodeDir = Split-Path -Parent $node
$env:PATH = "$nodeDir;$env:USERPROFILE\.cargo\bin;$env:PATH"

$pnpm = Find-Tool 'pnpm'
if (-not $pnpm) {
  Write-Host '→ 启用 corepack 以获取 pnpm' -ForegroundColor Cyan
  & $node (Join-Path $nodeDir 'node_modules\corepack\dist\corepack.js') enable pnpm 2>$null
  if ($LASTEXITCODE -ne 0) {
    & $node -e "require('child_process')" 2>$null
    corepack enable pnpm
  }
  $pnpm = Find-Tool 'pnpm'
}
if (-not $pnpm) { throw '未找到 pnpm。执行 corepack enable pnpm 或 npm i -g pnpm 后重试。' }

if (-not $SkipInstall -and -not (Test-Path (Join-Path $root 'node_modules'))) {
  Write-Host '→ pnpm install' -ForegroundColor Cyan
  & $pnpm install
  if ($LASTEXITCODE -ne 0) { throw 'pnpm install 失败。' }
}

if ($Dev) {
  Write-Host '→ pnpm tauri dev' -ForegroundColor Cyan
  & $pnpm tauri dev
  return
}

Write-Host '→ 构建前端（typecheck + vite build + 注入脚本）' -ForegroundColor Cyan
& $node scripts/sync-config.mjs 2>$null
& $pnpm build
if ($LASTEXITCODE -ne 0) { throw '前端构建失败。' }

Write-Host '→ 构建 Windows 安装包（首次编译 Rust 依赖需要较长时间）' -ForegroundColor Cyan
& $pnpm build:windows
if ($LASTEXITCODE -ne 0) { throw 'Tauri 构建失败。' }

Write-Host "`n完成，产物在 target/release/bundle/" -ForegroundColor Green
Get-ChildItem (Join-Path $root 'target\release\bundle') -Recurse -Include *.exe, *.msi -ErrorAction SilentlyContinue |
  Select-Object FullName, @{n = 'MB'; e = { [math]::Round($_.Length / 1MB, 1) } } |
  Format-Table -AutoSize

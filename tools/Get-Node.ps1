# tools/Get-Node.ps1 - dapatkan Node.js untuk app ini.
# 1) guna runtime\node.exe jika ada  2) guna node dalam PATH jika versi >= 20
# 3) jika tiada, muat turun Node LTS (zip mudah alih, tanpa admin) ke folder runtime\
param([switch]$Force)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $root "runtime"
$portable = Join-Path $runtime "node.exe"

function Test-NodeOk($exe) {
  try { $v = & $exe -v 2>$null; if ($v -match '^v(\d+)\.' -and [int]$Matches[1] -ge 20) { return $true } } catch {}
  return $false
}

if (-not $Force) {
  if (Test-Path $portable) { Write-Output "NODE=$portable"; exit 0 }
  $sys = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($sys -and (Test-NodeOk $sys.Source)) { Write-Output "NODE=$($sys.Source)"; exit 0 }
}

Write-Host "Node.js tidak dijumpai. Memuat turun Node LTS (mudah alih)..."
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$index = Invoke-RestMethod "https://nodejs.org/dist/index.json"
$lts = $index | Where-Object { $_.lts -and ($_.files -contains "win-x64-zip") } | Select-Object -First 1
if (-not $lts) { throw "Tidak jumpa versi Node LTS" }
$ver = $lts.version
$zipName = "node-$ver-win-x64.zip"
$url = "https://nodejs.org/dist/$ver/$zipName"
$tmp = Join-Path $env:TEMP $zipName
Write-Host "  $url"
Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing
$extract = Join-Path $env:TEMP ("node-extract-" + [guid]::NewGuid().ToString("N"))
Expand-Archive -Path $tmp -DestinationPath $extract -Force
$inner = Get-ChildItem $extract -Directory | Select-Object -First 1
if (Test-Path $runtime) { Remove-Item $runtime -Recurse -Force }
Move-Item $inner.FullName $runtime
Remove-Item $extract -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $tmp -Force -ErrorAction SilentlyContinue
Write-Host "  Node $ver dipasang dalam $runtime"
Write-Output "NODE=$portable"

# Build-Package.ps1 - bina zip untuk dipasang pada laptop lain (tanpa node_modules, data, .env, runtime)
param([string]$OutDir = [Environment]::GetFolderPath("Desktop"))
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$name = "Marketing-AI-Agents_" + (Get-Date -Format "yyyy-MM-dd")
$stage = Join-Path $env:TEMP ("pkg-" + [guid]::NewGuid().ToString("N"))
$dest = Join-Path $stage "Marketing-AI-Agents"
New-Item -ItemType Directory -Force $dest | Out-Null
$exclude = @("node_modules", "data", "runtime", "dist", ".git", ".env", "package-lock.json")
Get-ChildItem $root -Force | Where-Object { $exclude -notcontains $_.Name } | ForEach-Object {
  Copy-Item $_.FullName -Destination $dest -Recurse -Force
}
New-Item -ItemType Directory -Force (Join-Path $dest "data") | Out-Null
$zip = Join-Path $OutDir ($name + ".zip")
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path $dest -DestinationPath $zip -CompressionLevel Optimal
Remove-Item $stage -Recurse -Force
Write-Host "Pakej siap: $zip  ($([math]::Round((Get-Item $zip).Length/1KB)) KB)"
Write-Host "Hantar zip ini. Pada laptop lain: extract, kemudian klik dua kali Install.cmd"

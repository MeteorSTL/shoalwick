# Renders every scene in shots.json with headless Edge/Chrome and saves screenshots/ as JPEGs
# (1280x720, each at most 256 KiB). Run `node serve.ts --port 8123` first, then:
#   powershell -ExecutionPolicy Bypass -File tools/take-screenshots.ps1
param(
  [string]$Base = 'http://localhost:8123/',
  [string]$Browser = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
if (-not $Browser) {
  $Browser = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $Browser) { throw 'No Chrome or Edge found; pass -Browser <path>.' }

$work = Join-Path $env:TEMP 'shoalwick-shots'
New-Item -ItemType Directory -Force $work | Out-Null
$outDir = Join-Path $root 'screenshots'
New-Item -ItemType Directory -Force $outDir | Out-Null
Get-ChildItem $outDir -File | Remove-Item

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$limit = 256 * 1024

foreach ($shot in (Get-Content (Join-Path $root 'shots.json') -Raw | ConvertFrom-Json)) {
  $png = Join-Path $work ($shot.name + '.png')
  if (Test-Path $png) { Remove-Item $png }
  # The browser logs to stderr; Windows PowerShell would treat that as an error, so let it pass.
  $ErrorActionPreference = 'Continue'
  & $Browser --headless=new --disable-gpu --hide-scrollbars --mute-audio "--user-data-dir=$work\profile" `
    --window-size=1280,720 --virtual-time-budget=10000 "--screenshot=$png" ($Base + $shot.query) 2>&1 | Out-Null
  $ErrorActionPreference = 'Stop'
  if (-not (Test-Path $png)) { throw "No render for $($shot.name)" }

  $image = [System.Drawing.Image]::FromFile($png)
  $target = Join-Path $outDir $shot.name
  foreach ($quality in 90, 86, 82, 78, 74, 70, 65, 60) {
    $params = New-Object System.Drawing.Imaging.EncoderParameters 1
    $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$quality)
    $image.Save($target, $codec, $params)
    if ((Get-Item $target).Length -le $limit) { break }
  }
  $image.Dispose()
  '{0,-22} {1,4}x{2} q{3} {4,7:N0} bytes' -f $shot.name, 1280, 720, $quality, (Get-Item $target).Length
}

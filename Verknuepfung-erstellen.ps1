# Legt eine Verknüpfung "Wolters Trucking" auf dem Desktop an.
# Das Spiel öffnet sich damit in einem eigenen Fenster (wie ein normales Programm).
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$index = Join-Path $dir 'index.html'
$url = ([System.Uri]$index).AbsoluteUri

$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $edge) {
  Write-Host 'Microsoft Edge wurde nicht gefunden. Bitte index.html einfach per Doppelklick im Browser öffnen.'
  Read-Host 'Enter zum Schließen'
  exit 1
}

$desktop = [Environment]::GetFolderPath('Desktop')
$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut((Join-Path $desktop 'Wolters Trucking.lnk'))
$lnk.TargetPath = $edge
$lnk.Arguments = "--app=`"$url`" --window-size=1400,900"
$lnk.WorkingDirectory = $dir
$lnk.IconLocation = (Join-Path $dir 'icon.ico')
$lnk.Description = 'Wolters Trucking – Die Speditions-Simulation'
$lnk.Save()
Write-Host 'Fertig! Auf dem Desktop liegt jetzt "Wolters Trucking". Viel Spaß!'

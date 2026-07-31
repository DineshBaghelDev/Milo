#!/usr/bin/env pwsh
#Requires -Version 7
<#
.SYNOPSIS
    Creates a desktop shortcut for the Milo Emergency Stop script.
.NOTES
    Run this script once during setup to place the shortcut on the desktop.
#>

$scriptPath = (Resolve-Path "$PSScriptRoot\..\recovery\emergency-stop.ps1").Path
$shortcutPath = [System.IO.Path]::Combine([System.Environment]::GetFolderPath('Desktop'), 'Milo Emergency Stop.lnk')

$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut($shortcutPath)
$shortcut.TargetPath = 'pwsh.exe'
$shortcut.Arguments = "-NonInteractive -File `"$scriptPath`""
$shortcut.Description = 'MILO: Kill all operator processes immediately'
$shortcut.IconLocation = 'imageres.dll,50'  # Red shield icon
$shortcut.WorkingDirectory = Split-Path $scriptPath
$shortcut.Save()

Write-Host "Emergency stop shortcut created at: $shortcutPath" -ForegroundColor Green
Write-Host "You can also assign a hotkey via the shortcut's Properties → Shortcut Key." -ForegroundColor Yellow

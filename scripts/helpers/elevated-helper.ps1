# elevated-helper.ps1
# UAC-gated helper for R3 Windows admin operations.
# Called by the Milo operator after receiving owner approval.
# Only commands in the ALLOWLIST are executable.
#
# Usage (from a non-elevated session):
#   Start-Process powershell.exe -ArgumentList "-File elevated-helper.ps1 -Op <op> -Arg <arg>" -Verb RunAs
#
# Or for operations that don't need interactive UAC, call directly when already elevated.

param(
  [Parameter(Mandatory)][string]$Op,
  [string]$Arg = "",
  [string]$Arg2 = ""
)

$ALLOWLIST = @(
  "install-winget",          # winget install <package>
  "restart-service",         # Restart-Service <name>
  "start-service",           # Start-Service <name>
  "stop-service",            # Stop-Service <name>
  "add-scheduled-task",      # Register-ScheduledTask (arg = XML path)
  "remove-scheduled-task",   # Unregister-ScheduledTask <name>
  "firewall-allow-port",     # New-NetFirewallRule for a specific port
  "firewall-deny-port",      # Remove-NetFirewallRule for a specific port
  "env-set-machine"          # [System.Environment]::SetEnvironmentVariable machine scope
)

if ($Op -notin $ALLOWLIST) {
  Write-Error "Operation '$Op' is not in the elevated-helper allowlist. Denied."
  exit 1
}

# Check elevation
$currentPrincipal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
$isAdmin = $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Write-Error "elevated-helper must run as Administrator. Use -Verb RunAs."
  exit 1
}

$result = @{ Op = $Op; Arg = $Arg; Ok = $false; Output = ""; Error = "" }

switch ($Op) {
  "install-winget" {
    if (-not $Arg) { $result.Error = "Arg required: package id"; exit 1 }
    $out = winget install --id $Arg --accept-package-agreements --accept-source-agreements 2>&1
    $result.Ok = ($LASTEXITCODE -eq 0)
    $result.Output = $out -join "`n"
  }
  "restart-service" {
    Restart-Service -Name $Arg -Force -ErrorAction Stop
    $result.Ok = $true; $result.Output = "Service '$Arg' restarted"
  }
  "start-service" {
    Start-Service -Name $Arg -ErrorAction Stop
    $result.Ok = $true; $result.Output = "Service '$Arg' started"
  }
  "stop-service" {
    Stop-Service -Name $Arg -Force -ErrorAction Stop
    $result.Ok = $true; $result.Output = "Service '$Arg' stopped"
  }
  "add-scheduled-task" {
    # $Arg = path to XML task definition
    if (-not (Test-Path $Arg)) { $result.Error = "XML file not found: $Arg"; exit 1 }
    $taskName = [System.IO.Path]::GetFileNameWithoutExtension($Arg)
    Register-ScheduledTask -Xml (Get-Content $Arg -Raw) -TaskName $taskName -Force | Out-Null
    $result.Ok = $true; $result.Output = "Scheduled task '$taskName' registered"
  }
  "remove-scheduled-task" {
    Unregister-ScheduledTask -TaskName $Arg -Confirm:$false -ErrorAction Stop
    $result.Ok = $true; $result.Output = "Scheduled task '$Arg' removed"
  }
  "firewall-allow-port" {
    # $Arg = port number, $Arg2 = rule name
    $ruleName = if ($Arg2) { $Arg2 } else { "Milo-Allow-$Arg" }
    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Protocol TCP -LocalPort $Arg -Action Allow | Out-Null
    $result.Ok = $true; $result.Output = "Firewall rule '$ruleName' added (allow TCP $Arg inbound)"
  }
  "firewall-deny-port" {
    $ruleName = if ($Arg2) { $Arg2 } else { "Milo-Allow-$Arg" }
    Remove-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    $result.Ok = $true; $result.Output = "Firewall rule '$ruleName' removed"
  }
  "env-set-machine" {
    # $Arg = NAME=VALUE
    $parts = $Arg -split "=", 2
    if ($parts.Count -ne 2) { $result.Error = "Arg must be NAME=VALUE"; exit 1 }
    [System.Environment]::SetEnvironmentVariable($parts[0], $parts[1], "Machine")
    $result.Ok = $true; $result.Output = "Machine env var '$($parts[0])' set"
  }
}

$result | ConvertTo-Json -Depth 3

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

# Start both server and client via root scripts
npm start

Write-Host "Launched server and client via root npm script."


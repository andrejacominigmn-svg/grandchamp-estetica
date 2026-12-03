param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9]+(-[a-z0-9]+)*$')][string]$Nome)
$ErrorActionPreference = 'Stop'
$basePath = [IO.Path]::GetFullPath($PSScriptRoot)
$parentPath = Split-Path -Parent $basePath
$clientPath = [IO.Path]::GetFullPath((Join-Path $parentPath "site-$Nome"))
if ((Split-Path -Parent $clientPath) -ne $parentPath) { throw 'Destino inválido' }
if (Test-Path -LiteralPath $clientPath) { throw "A pasta já existe: $clientPath. Nenhum arquivo foi alterado." }
New-Item -ItemType Directory -Path $clientPath | Out-Null
Get-ChildItem -LiteralPath $basePath -Force | Where-Object { $_.Name -notin @('.git','node_modules','dist','.vercel','.checks') } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination $clientPath -Recurse
}
Write-Host "Cópia independente criada: $clientPath"
Write-Host 'Preencha BRIEFING-NOVO-CLIENTE.md e config/cliente.json. O remoto do GitHub não foi herdado.'

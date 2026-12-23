param(
  [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  Write-Host 'Checking Cloudflare login...' -ForegroundColor Cyan
  if ($env:CLOUDFLARE_API_TOKEN) {
    Write-Host 'Using CLOUDFLARE_API_TOKEN from environment.' -ForegroundColor Green
  } else {
    $whoami = npx wrangler whoami 2>&1 | Out-String
    Write-Output $whoami
    if ($whoami -match 'not authenticated') {
      Write-Host 'Please complete Cloudflare login in your browser.' -ForegroundColor Yellow
      npx wrangler login
      if ($LASTEXITCODE -ne 0) {
        Write-Host 'Browser login failed; trying device authorization.' -ForegroundColor Yellow
        npx wrangler login --device
        if ($LASTEXITCODE -ne 0) { throw 'Cloudflare login failed.' }
      }
      $whoami = npx wrangler whoami 2>&1 | Out-String
      Write-Output $whoami
      if ($whoami -match 'not authenticated') { throw 'Cloudflare login did not persist.' }
    }
  }

  $secure = Read-Host 'GitHub OAuth Client Secret' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    $secret = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
  if ([string]::IsNullOrWhiteSpace($secret)) { throw 'Client Secret cannot be empty.' }

  Write-Host 'Saving GITHUB_CLIENT_SECRET to Cloudflare Worker...' -ForegroundColor Cyan
  $secret | npx wrangler secret put GITHUB_CLIENT_SECRET
  if ($LASTEXITCODE -ne 0) { throw 'Failed to save Worker secret.' }
  $secret = $null

  Write-Host 'Deploying Worker...' -ForegroundColor Cyan
  $output = npx wrangler deploy 2>&1 | Out-String
  Write-Output $output
  if ($LASTEXITCODE -ne 0) { throw 'Worker deployment failed.' }

  $match = [regex]::Match($output, 'https://[a-z0-9-]+\.workers\.dev')
  if (!$match.Success) { throw 'Could not detect workers.dev URL from deployment output.' }
  $workerUrl = $match.Value.TrimEnd('/')

  $configPath = Join-Path $RepoRoot 'assets\sync-config.js'
  $config = @(
    '/* Cloudflare Worker URL for GitHub OAuth + Gist proxy. */',
    'window.EEIDX_SYNC_CONFIG = {',
    "  workerUrl: '$workerUrl'",
    '};',
    ''
  ) -join "`n"
  Set-Content -Path $configPath -Value $config -Encoding utf8

  Write-Host ''
  Write-Host "Worker deployed: $workerUrl" -ForegroundColor Green
  Write-Host "GitHub OAuth callback URL: $workerUrl/auth/callback" -ForegroundColor Green
  Write-Host 'Updated assets/sync-config.js.' -ForegroundColor Green
  Write-Host 'Next: set the callback URL in your GitHub OAuth App, then rebuild and push the site.' -ForegroundColor Yellow
} finally {
  Pop-Location
}

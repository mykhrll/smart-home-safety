$ErrorActionPreference = "Stop"
$apiKey = [Environment]::GetEnvironmentVariable("ELEVENLABS_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($apiKey)) {
  throw "ELEVENLABS_API_KEY belum ada di environment User Windows."
}

Push-Location $PSScriptRoot
try {
  $apiKey | npx --yes wrangler@4.157.0 secret put ELEVENLABS_API_KEY --config wrangler.toml
  if ($LASTEXITCODE -ne 0) { throw "Gagal menyimpan secret ke Cloudflare Worker." }

  npx --yes wrangler@4.157.0 deploy --config wrangler.toml
  if ($LASTEXITCODE -ne 0) { throw "Deploy Cloudflare Worker gagal." }
}
finally {
  Remove-Variable apiKey -ErrorAction SilentlyContinue
  Pop-Location
}

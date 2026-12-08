$ErrorActionPreference = "Stop"
$secureToken = Read-Host "Masukkan token API Fonnte (input tersembunyi)" -AsSecureString
$pointer = [IntPtr]::Zero
try {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
    $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if ([string]::IsNullOrWhiteSpace($token)) { throw "Token tidak boleh kosong." }
    [Environment]::SetEnvironmentVariable("FONNTE_API_TOKEN", $token, "User")
    Write-Host "Token tersimpan di variabel lingkungan User Windows. Mulai ulang Node-RED agar dipakai."
}
finally {
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    if ($secureToken) { $secureToken.Dispose() }
    Remove-Variable token -ErrorAction SilentlyContinue
}

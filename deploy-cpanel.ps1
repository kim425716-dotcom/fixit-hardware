param(
    [string]$FtpHost = "logictech.co.ke",
    [string]$FtpUsername,
    [string]$FtpPassword,
    [string]$RemoteDir = "/public_html/fixit",
    [string]$LocalDir = (Join-Path $PSScriptRoot "dist")
)

# ==============================================================================
# Fixit Hardware — Direct FTP Upload to cPanel Subdomain
# ==============================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Fixit Hardware — cPanel Subdomain FTP Uploader          " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $LocalDir)) {
    Write-Host "Building production dist/..." -ForegroundColor Yellow
    Push-Location $PSScriptRoot
    & npm.cmd run build
    $buildExit = $LASTEXITCODE
    Pop-Location
    if ($buildExit -ne 0 -or -not (Test-Path $LocalDir)) {
        Write-Host "[!] Build failed or dist directory missing: $LocalDir" -ForegroundColor Red
        exit 1
    }
}

if ([string]::IsNullOrWhiteSpace($FtpUsername)) {
    $FtpUsername = Read-Host "Enter cPanel FTP Username"
}

if ([string]::IsNullOrWhiteSpace($FtpPassword)) {
    $securePass = Read-Host "Enter cPanel FTP Password" -AsSecureString
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePass)
    $FtpPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
}

$cleanRemoteDir = $RemoteDir.Trim("/")

function Create-FtpDirectory([string]$dirPath) {
    try {
        $uri = "ftp://${FtpHost}/${dirPath}/"
        $req = [System.Net.FtpWebRequest]::Create($uri)
        $req.Credentials = New-Object System.Net.NetworkCredential($FtpUsername, $FtpPassword)
        $req.Method = [System.Net.WebRequestMethods+Ftp]::MakeDirectory
        $req.UseBinary = $true
        $req.KeepAlive = $false
        $resp = $req.GetResponse()
        $resp.Close()
        Write-Host "  [+] Created folder: $dirPath" -ForegroundColor DarkCyan
    } catch {
        # Directory already exists
    }
}

function Upload-FtpFile([string]$localFile, [string]$remoteFile) {
    $uri = "ftp://${FtpHost}/${remoteFile}"
    $req = [System.Net.FtpWebRequest]::Create($uri)
    $req.Credentials = New-Object System.Net.NetworkCredential($FtpUsername, $FtpPassword)
    $req.Method = [System.Net.WebRequestMethods+Ftp]::UploadFile
    $req.UseBinary = $true
    $req.KeepAlive = $false

    $content = [System.IO.File]::ReadAllBytes($localFile)
    $req.ContentLength = $content.Length
    $stream = $req.GetRequestStream()
    $stream.Write($content, 0, $content.Length)
    $stream.Close()
    $resp = $req.GetResponse()
    $resp.Close()
    Write-Host "  [OK] Uploaded: $remoteFile" -ForegroundColor Green
}

Write-Host "Connecting to ftp://${FtpHost}/${cleanRemoteDir}..." -ForegroundColor Yellow

$parts = $cleanRemoteDir.Split("/")
$currentPath = ""
foreach ($part in $parts) {
    $currentPath = if ($currentPath -eq "") { $part } else { "$currentPath/$part" }
    Create-FtpDirectory $currentPath
}

$files = Get-ChildItem -Path $LocalDir -Recurse -File -Force
Write-Host "Uploading $($files.Count) files..." -ForegroundColor Cyan

foreach ($file in $files) {
    $relPath = $file.FullName.Substring($LocalDir.Length).TrimStart("\").Replace("\", "/")
    $targetRemotePath = "${cleanRemoteDir}/${relPath}"

    $subDir = [System.IO.Path]::GetDirectoryName($relPath).Replace("\", "/")
    if (-not [string]::IsNullOrWhiteSpace($subDir)) {
        $subAccum = $cleanRemoteDir
        foreach ($dp in $subDir.Split("/")) {
            $subAccum = "$subAccum/$dp"
            Create-FtpDirectory $subAccum
        }
    }

    Upload-FtpFile $file.FullName $targetRemotePath
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  Deployment Complete!                                    " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Remote folder: /${cleanRemoteDir}/" -ForegroundColor White

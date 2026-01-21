<#
PowerShell helper: set remote to algo-ritmik and push current repo.
Run from repository root in PowerShell:
    .\push-to-algo-ritmik.ps1
#>

$repoUrl = 'https://github.com/keremozkar/algo-ritmikk.git'

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Error 'git is not installed or not in PATH. Install Git and rerun this script.'
    exit 1
}

Write-Output "Using remote: $repoUrl"

$hasOrigin = $false
try {
    git remote get-url origin > $null 2>&1
    if ($LASTEXITCODE -eq 0) { $hasOrigin = $true }
} catch {
}

if ($hasOrigin) {
    Write-Output 'Updating existing origin URL...'
    git remote set-url origin $repoUrl
} else {
    Write-Output 'Adding origin remote...'
    git remote add origin $repoUrl
}

Write-Output 'Ensuring branch name is `main`...'
git branch -M main

Write-Output 'Staging changes...'
git add .

Write-Output 'Committing...'
git commit -m "Prepare for Vercel deploy: ignore build/local files" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Output 'No changes to commit.'
}

Write-Output 'Pushing to origin main...'
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Output 'Push succeeded.'
} else {
    Write-Error 'Push failed. Check remote URL, network access, and authentication.'
}

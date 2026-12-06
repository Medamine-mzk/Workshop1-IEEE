# Builds three distributables from the extracted kit:
#   release/student-kit.zip     - app, verify, tools, student docs (NO solution, NO answer key)
#   release/instructor-kit.zip  - solution, instructor guide, answer key, test report
#   release/offline-bundle.zip  - node_modules, gitleaks.exe, Python requirements
# Run: powershell -ExecutionPolicy Bypass -File pack.ps1
$ErrorActionPreference = 'Stop'

$root    = Split-Path -Parent $PSCommandPath
$kit     = Join-Path $root 'pfe-security-workshop'
$release = Join-Path $root 'release'
$tools   = Join-Path $root 'tools-bin'
$student = Join-Path $release 'stage-student'
$inst    = Join-Path $release 'stage-instructor'
$offline = Join-Path $release 'stage-offline'

foreach ($d in @($release, $student, $inst, $offline)) {
  if (Test-Path $d) { Remove-Item -Recurse -Force $d }
  New-Item -ItemType Directory -Path $d -Force | Out-Null
}

function Copy-Tree($from, $to) {
  Copy-Item -Recurse -Force -Path $from -Destination $to
}

# ---------- student kit ----------
Copy-Tree (Join-Path $kit 'app')    (Join-Path $student 'app')
Copy-Tree (Join-Path $kit 'verify') (Join-Path $student 'verify')
Copy-Tree (Join-Path $kit 'tools')  (Join-Path $student 'tools')

$studentDocs = @(
  '02-student-worksheet.md',
  '03-tools-runbook-student.md',
  '05-fix-recipes.md',
  '06-glossaire-fr-en.md',
  '07-verify-card.md',
  '08-ai-claim-check.md',
  '09-pfe-clinic.md',
  '10-rules-of-engagement.md'
)
New-Item -ItemType Directory -Path (Join-Path $student 'docs') -Force | Out-Null
foreach ($d in $studentDocs) { Copy-Item (Join-Path $kit "docs\$d") (Join-Path $student "docs\$d") }
Copy-Item (Join-Path $kit 'README-student.md') (Join-Path $student 'README.md')

# Belt and braces: no instructor material in the student package.
foreach ($forbidden in @('solution','04-answer-key.md','01-instructor-guide.md','node_modules')) {
  Get-ChildItem -Recurse -Force $student -Filter $forbidden -ErrorAction SilentlyContinue |
    ForEach-Object { Remove-Item -Recurse -Force $_.FullName }
}

# ---------- instructor kit ----------
Copy-Tree (Join-Path $kit 'solution') (Join-Path $inst 'solution')
Get-ChildItem -Recurse -Force $inst -Filter 'node_modules' | ForEach-Object { Remove-Item -Recurse -Force $_.FullName }
New-Item -ItemType Directory -Path (Join-Path $inst 'docs') -Force | Out-Null
Copy-Item (Join-Path $kit 'docs\01-instructor-guide.md') (Join-Path $inst 'docs\01-instructor-guide.md')
Copy-Item (Join-Path $kit 'docs\04-answer-key.md')       (Join-Path $inst 'docs\04-answer-key.md')
if (Test-Path (Join-Path $kit 'WORKSHOP-TEST-REPORT.md')) {
  Copy-Item (Join-Path $kit 'WORKSHOP-TEST-REPORT.md') (Join-Path $inst 'WORKSHOP-TEST-REPORT.md')
}

# ---------- offline bundle ----------
New-Item -ItemType Directory -Path (Join-Path $offline 'node_modules') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $offline 'bin') -Force | Out-Null
$modules = @(
  @{ src = 'app\backend\node_modules';    name = 'app-backend.zip' },
  @{ src = 'app\frontend\node_modules';   name = 'app-frontend.zip' },
  @{ src = 'solution\backend\node_modules';  name = 'solution-backend.zip' },
  @{ src = 'solution\frontend\node_modules'; name = 'solution-frontend.zip' }
)
foreach ($m in $modules) {
  $sourceDir = Join-Path $kit $m.src
  if (Test-Path $sourceDir) {
    Compress-Archive -Path (Join-Path $sourceDir '*') -DestinationPath (Join-Path $offline "node_modules\$($m.name)") -Force
  }
}
Copy-Item (Join-Path $tools 'gitleaks.exe') (Join-Path $offline 'bin\gitleaks.exe')
Copy-Item (Join-Path $kit 'python-requirements.txt') (Join-Path $offline 'python-requirements.txt')

$offlineReadme = @'
# Offline bundle

Unzip each `node_modules/*.zip` into the matching folder, e.g.:

    Expand-Archive node_modules\app-backend.zip -DestinationPath app\backend\node_modules
    Expand-Archive node_modules\app-frontend.zip -DestinationPath app\frontend\node_modules
    Expand-Archive node_modules\solution-backend.zip -DestinationPath solution\backend\node_modules
    Expand-Archive node_modules\solution-frontend.zip -DestinationPath solution\frontend\node_modules

`bin/gitleaks.exe` can be used directly (`.\bin\gitleaks.exe dir app`).

For the Python tools, on a connected machine run:

    pip download -r python-requirements.txt -d wheels
    pip install --no-index --find-links=wheels -r python-requirements.txt

Playwright's browser download (`playwright install chromium`) still needs a network
connection; run it at home or skip the optional XSS browser test.
'@
Set-Content -Path (Join-Path $offline 'README.md') -Value $offlineReadme -Encoding UTF8

# ---------- zip everything ----------
Compress-Archive -Path (Join-Path $student '*') -DestinationPath (Join-Path $release 'student-kit.zip') -Force
Compress-Archive -Path (Join-Path $inst '*')    -DestinationPath (Join-Path $release 'instructor-kit.zip') -Force
Compress-Archive -Path (Join-Path $offline '*') -DestinationPath (Join-Path $release 'offline-bundle.zip') -Force

foreach ($z in @('student-kit.zip','instructor-kit.zip','offline-bundle.zip')) {
  $f = Get-Item (Join-Path $release $z)
  Write-Output ("{0}  {1} MB" -f $f.Name, [math]::Round($f.Length / 1MB, 1))
}

# Clean staging
foreach ($d in @($student, $inst, $offline)) { Remove-Item -Recurse -Force $d }
Write-Output 'Done. Distribute ONLY student-kit.zip (+ offline-bundle.zip if Wi-Fi is unreliable).'

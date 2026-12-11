# Frontend ERP Batch 1 — Restoration Guide

## 1. Backup Directory & Manifest Details

- **Backup Root**: `F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854\`
- **Manifest File**: `F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854\manifest.txt`
- **Workspace Root**: `F:\Chatbox\nexora-assistance\`
- **Manifest Entry Count**: `2,638` files
- **Manifest Format**: Tab-delimited lines (`<relative_path>\t<size_bytes>\t<sha256_hex>`)
  - Example: `Frontend\src\app\sales\sales-routing.module.ts	3747	9777631A0CD9C4DAB4CB51947D9A80F046E36DADAF05CB2EE5F273AD3D8E26C3`
- **Backup Integrity Status (Verified)**:
  - `2,638 / 2,638` backup files present (`MissingBackup = 0`)
  - `2,638 / 2,638` SHA-256 hashes match `manifest.txt` (`HashMismatch = 0`)
  - Original relative paths are preserved under the backup root.
  - Previous cleanup backup (`F:\Chatbox\nexora-assistance\_CleanupBackups\20261210_161454\`) is separate and untouched.

---

## 2A. Pre-Restoration Source Backup Validation (Run Before Any Copy)

Before restoring any files, validate the **backup source** itself to confirm all `2,638` backup copies exist and match their recorded SHA-256 hashes in `manifest.txt`:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$manifestPath = Join-Path $backupRoot "manifest.txt"

$checked = 0; $missingSrc = 0; $hashMismatch = 0

foreach ($line in Get-Content $manifestPath) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $parts = $line -split "`t"
  if ($parts.Count -lt 3) { continue }

  $relPath = $parts[0]
  $expectedHash = $parts[2].Trim().ToUpper()
  $srcFile = Join-Path $backupRoot $relPath

  $checked++
  if (-not (Test-Path -LiteralPath $srcFile)) {
    $missingSrc++
    Write-Warning "MISSING BACKUP SOURCE: $relPath"
    continue
  }

  $actualHash = (Get-FileHash -LiteralPath $srcFile -Algorithm SHA256).Hash.ToUpper()
  if ($actualHash -ne $expectedHash) {
    $hashMismatch++
    Write-Warning "BACKUP HASH MISMATCH: $relPath"
  }
}

Write-Host "Pre-restore backup validation: Checked=$checked MissingSource=$missingSrc HashMismatch=$hashMismatch"
```

Proceed to restoration only when `MissingSource=0` and `HashMismatch=0`.

---

## 2B. Rollback Precautions (Read Before Restoring)

1. **Do not blindly overwrite existing files**: Some files may have been intentionally retained or modified after Batch 1 (notably the 4 notification component files listed in Section 5).
2. **Run a dry-run check first**: Always inspect which target paths already exist in `F:\Chatbox\nexora-assistance\` before copying.
3. **Preserve current state before overwriting**: If any target file already exists in the workspace and differs from the backup hash, copy the existing workspace file to a temporary holding folder before overwriting.
4. **Stop running dev/build watchers**: Pause `ng serve` or build watchers if restoring a large batch of files to avoid partial rebuilds during copy.
5. **Keep the backup untouched**: Always use `Copy-Item` (never `Move-Item`) from `_CleanupBackups\Frontend_ERP_Batch1_20261210_162854\` so the backup and `manifest.txt` remain intact.

---

## 3. Restore All Removed Files (Full Rollback)

Run the following PowerShell script from `F:\Chatbox\nexora-assistance\`. It skips any file that already exists in the workspace (protecting newer/retained files) and logs every restored file:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$workspaceRoot = "F:\Chatbox\nexora-assistance"
$manifestPath = Join-Path $backupRoot "manifest.txt"

$restored = 0
$skippedExisting = 0

foreach ($line in Get-Content $manifestPath) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $parts = $line -split "`t"
  if ($parts.Count -lt 3) { continue }

  $relPath = $parts[0]
  $src = Join-Path $backupRoot $relPath
  $dst = Join-Path $workspaceRoot $relPath

  if (Test-Path -LiteralPath $dst) {
    $skippedExisting++
    Write-Host "SKIP (already exists): $relPath"
    continue
  }

  $dstDir = Split-Path -Parent $dst
  if (-not (Test-Path -LiteralPath $dstDir)) {
    New-Item -ItemType Directory -Path $dstDir -Force | Out-Null
  }

  Copy-Item -LiteralPath $src -Destination $dst
  $restored++
}

Write-Host "Restore complete. Restored=$restored, SkippedExisting=$skippedExisting"
```

> **Tip (Dry-Run):** Replace `Copy-Item -LiteralPath $src -Destination $dst` with `Copy-Item -LiteralPath $src -Destination $dst -WhatIf` to preview every operation without writing to disk.

---

## 4. Restore Individual Files

To restore a single file (or a specific module folder) while preserving its relative path:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$workspaceRoot = "F:\Chatbox\nexora-assistance"
$relPath = "Frontend\src\app\sales\sales.module.ts"

$src = Join-Path $backupRoot $relPath
$dst = Join-Path $workspaceRoot $relPath

if (Test-Path -LiteralPath $dst) {
  Write-Warning "Target already exists: $dst. Back it up or verify before overwriting."
} else {
  New-Item -ItemType Directory -Path (Split-Path -Parent $dst) -Force | Out-Null
  Copy-Item -LiteralPath $src -Destination $dst
  Write-Host "Restored: $relPath"
}
```

---

## 5. Handling the Four Notification Files Remaining in the Workspace

During Stage C verification, the following **4 files** listed in `manifest.txt` were found **still present** in the active workspace:

1. `Frontend\src\app\alertmanagement\notification\notification.component.html`
2. `Frontend\src\app\alertmanagement\notification\notification.component.scss`
3. `Frontend\src\app\alertmanagement\notification\notification.component.spec.ts`
4. `Frontend\src\app\alertmanagement\notification\notification.component.ts`

**Recommended handling:**
- **Do not overwrite them blindly** during a rollback—the full-restore script in Section 3 automatically skips existing files.
- Before deciding whether to replace them with the Batch 1 backup copies, compare their current SHA-256 hashes against `manifest.txt`:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$workspaceRoot = "F:\Chatbox\nexora-assistance"
$targets = @(
  "Frontend\src\app\alertmanagement\notification\notification.component.html",
  "Frontend\src\app\alertmanagement\notification\notification.component.scss",
  "Frontend\src\app\alertmanagement\notification\notification.component.spec.ts",
  "Frontend\src\app\alertmanagement\notification\notification.component.ts"
)

foreach ($relPath in $targets) {
  $wsFile = Join-Path $workspaceRoot $relPath
  $bkFile = Join-Path $backupRoot $relPath
  $wsHash = (Get-FileHash -LiteralPath $wsFile -Algorithm SHA256).Hash
  $bkHash = (Get-FileHash -LiteralPath $bkFile -Algorithm SHA256).Hash
  Write-Host "$relPath | Workspace==Backup: $($wsHash -eq $bkHash)"
}
```

- If `Workspace==Backup` is `True`, no overwrite is needed.
- If `Workspace==Backup` is `False`, inspect the diff before deciding whether to keep the workspace version or restore the backup copy.

---

## 6. Verify Restored Files Using SHA-256 Hashes

Choose the verification mode that matches your restoration scope:

### 6A. Full-Rollback Verification (All 2,638 Manifest Entries)

Use this **only after a full rollback** of all Batch 1 files. It checks that every entry in `manifest.txt` is present in `F:\Chatbox\nexora-assistance\` and matches its recorded SHA-256 hash:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$workspaceRoot = "F:\Chatbox\nexora-assistance"
$manifestPath = Join-Path $backupRoot "manifest.txt"

$checked = 0; $missing = 0; $mismatch = 0

foreach ($line in Get-Content $manifestPath) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $parts = $line -split "`t"
  if ($parts.Count -lt 3) { continue }

  $relPath = $parts[0]
  $expectedHash = $parts[2].Trim().ToUpper()
  $wsFile = Join-Path $workspaceRoot $relPath

  $checked++
  if (-not (Test-Path -LiteralPath $wsFile)) {
    $missing++
    Write-Warning "MISSING: $relPath"
    continue
  }

  $actualHash = (Get-FileHash -LiteralPath $wsFile -Algorithm SHA256).Hash.ToUpper()
  if ($actualHash -ne $expectedHash) {
    $mismatch++
    Write-Warning "HASH MISMATCH: $relPath"
  }
}

Write-Host "Full-rollback verification: Checked=$checked Missing=$missing Mismatch=$mismatch"
```

Expected result: `Missing=0` and `Mismatch=0`.

### 6B. Individual / Partial Restoration Verification (Selected Files Only)

Use this **after restoring one file or a subset of files**. Do **not** run the full-manifest workspace check (6A) for a partial restore, because un-restored Batch 1 files will intentionally report as `MISSING`. Instead, verify only the specific relative paths you restored:

```powershell
$backupRoot = "F:\Chatbox\nexora-assistance\_CleanupBackups\Frontend_ERP_Batch1_20261210_162854"
$workspaceRoot = "F:\Chatbox\nexora-assistance"
$manifestPath = Join-Path $backupRoot "manifest.txt"
$restoredRelPaths = @(
  "Frontend\src\app\sales\sales.module.ts"
  # Add other restored relative paths here
)

$manifestMap = @{}
foreach ($line in Get-Content $manifestPath) {
  $parts = $line -split "`t"
  if ($parts.Count -ge 3) { $manifestMap[$parts[0]] = $parts[2].Trim().ToUpper() }
}

foreach ($relPath in $restoredRelPaths) {
  $wsFile = Join-Path $workspaceRoot $relPath
  $expectedHash = $manifestMap[$relPath]
  if (-not $expectedHash) { Write-Warning "NOT IN MANIFEST: $relPath"; continue }
  if (-not (Test-Path -LiteralPath $wsFile)) { Write-Warning "MISSING IN WORKSPACE: $relPath"; continue }
  $actualHash = (Get-FileHash -LiteralPath $wsFile -Algorithm SHA256).Hash.ToUpper()
  Write-Host "$relPath | Match=$($actualHash -eq $expectedHash)"
}
```

---

## 7. Recovery Verification Steps

Before running any build or startup commands, **inspect the actual `package.json` scripts** in both projects so you use the exact configured commands:

```powershell
(Get-Content "F:\Chatbox\nexora-assistance\Frontend\package.json" | ConvertFrom-Json).scripts
(Get-Content "F:\Chatbox\nexora-assistance\Backend\package.json" | ConvertFrom-Json).scripts
```

After confirming the scripts and passing SHA-256 verification (Section 6A for full rollback, or Section 6B for partial restore):

1. **Frontend Typecheck & Build**:
   Run the configured build script (e.g., `npm run build` inside `F:\Chatbox\nexora-assistance\Frontend\`) and confirm zero TypeScript/template compilation errors.
2. **Runtime Startup**:
   Start Backend (e.g., `npm start` in `Backend\`) and Frontend (e.g., `npm start` in `Frontend\`) using the verified `package.json` scripts, then open `http://localhost:4200`.
3. **Smoke Test**:
   Verify login, dashboard loading, restored routes/components, DataMesh, database connections, and chatbot queries without console or 4xx/5xx network errors.

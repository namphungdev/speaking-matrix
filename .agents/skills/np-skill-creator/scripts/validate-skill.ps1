param(
    [Parameter(Mandatory = $true)]
    [string]$Path,

    [string]$RequiredPrefix = "np-"
)

$ErrorActionPreference = "Stop"
$errors = [System.Collections.Generic.List[string]]::new()
$warnings = [System.Collections.Generic.List[string]]::new()

# 1. Kiểm tra thư mục và file SKILL.md
if (-not (Test-Path -Path $Path -PathType Container)) {
    Write-Host "[FAIL] Directory not found: $Path" -ForegroundColor Red
    exit 1
}

$skillDir = (Resolve-Path $Path).Path
$folderName = Split-Path -Path $skillDir -Leaf
$skillFile = Join-Path -Path $skillDir -ChildPath "SKILL.md"

if (-not (Test-Path -Path $skillFile -PathType Leaf)) {
    Write-Host "[FAIL] Missing required file: SKILL.md in $skillDir" -ForegroundColor Red
    exit 1
}

$lines = Get-Content -Path $skillFile -Encoding UTF8

# 2. Kiểm tra giới hạn độ dài (Progressive Disclosure <= 500 dòng)
if ($lines.Count -gt 500) {
    $errors.Add("SKILL.md has $($lines.Count) lines (max 500). Move details into references/ or assets/.")
}

# 3. Tách và parse YAML Frontmatter
if ($lines.Count -lt 3 -or $lines[0].Trim() -ne "---") {
    $errors.Add("SKILL.md must start with YAML frontmatter delimiter '---' on line 1.")
    $endIdx = -1
} else {
    $endIdx = -1
    for ($i = 1; $i -lt $lines.Count; $i++) {
        if ($lines[$i].Trim() -eq "---") {
            $endIdx = $i
            break
        }
    }
    if ($endIdx -eq -1) {
        $errors.Add("Missing closing YAML frontmatter delimiter '---'.")
    }
}

$meta = @{}
if ($endIdx -gt 1) {
    $currentKey = $null
    $isMultiline = $false

    for ($i = 1; $i -lt $endIdx; $i++) {
        $line = $lines[$i]

        if ($line -match '^\s*#' -or [string]::IsNullOrWhiteSpace($line)) {
            continue
        }

        if ($line -match '^([a-zA-Z0-9_-]+):\s*(.*)$') {
            $currentKey = $Matches[1]
            $val = $Matches[2].Trim()

            if ($val -in @("|", "|-", ">", ">-")) {
                $meta[$currentKey] = ""
                $isMultiline = $true
            } else {
                # Bỏ dấu ngoặc kép/đơn bọc ngoài nếu có
                if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
                    $val = $val.Substring(1, $val.Length - 2)
                }
                $meta[$currentKey] = $val
                $isMultiline = $false
            }
        } elseif ($isMultiline -and $null -ne $currentKey -and $line -match '^\s+(.+)$') {
            $chunk = $Matches[1].Trim()
            if ([string]::IsNullOrEmpty($meta[$currentKey])) {
                $meta[$currentKey] = $chunk
            } else {
                $meta[$currentKey] = "$($meta[$currentKey]) $chunk"
            }
        }
    }
}

# 4. Kiểm tra trường bắt buộc: name
if (-not $meta.ContainsKey("name") -or [string]::IsNullOrWhiteSpace($meta["name"])) {
    $errors.Add("Frontmatter missing required field: 'name'.")
} else {
    $name = $meta["name"]
    if ($name.Length -lt 1 -or $name.Length -gt 64) {
        $errors.Add("Field 'name' must be 1-64 characters (actual: $($name.Length)).")
    }
    if ($name -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$') {
        $errors.Add("Field 'name' ('$name') must use lowercase a-z, 0-9, single hyphens only, and not start/end with '-'.")
    }
    if ($name -cne $folderName) {
        $errors.Add("Field 'name' ('$name') must exactly match parent folder name ('$folderName').")
    }
    if (-not [string]::IsNullOrEmpty($RequiredPrefix) -and -not $name.StartsWith($RequiredPrefix)) {
        $errors.Add("Field 'name' ('$name') must start with project prefix '$RequiredPrefix'.")
    }
}

# 5. Kiểm tra trường bắt buộc: description
if (-not $meta.ContainsKey("description") -or [string]::IsNullOrWhiteSpace($meta["description"])) {
    $errors.Add("Frontmatter missing required field: 'description'.")
} else {
    $desc = $meta["description"]
    if ($desc.Length -gt 1024) {
        $errors.Add("Field 'description' exceeds 1024 characters (actual: $($desc.Length)).")
    }
    if ($desc.Length -lt 20) {
        $warnings.Add("Field 'description' is very short ($($desc.Length) chars). Include both what it does and when to trigger.")
    }
}

# 6. Kiểm tra trường tùy chọn: compatibility
if ($meta.ContainsKey("compatibility") -and $meta["compatibility"].Length -gt 500) {
    $errors.Add("Field 'compatibility' exceeds 500 characters (actual: $($meta['compatibility'].Length)).")
}

# 7. Kiểm tra file references trong body (bỏ qua nội dung trong code fence ```)
if ($endIdx -gt 0) {$inFence = $false$linkRegex = '\[[^\]]+\]\(([^)\s]+)\)'

    for ($i =$endIdx + 1; $i -lt$lines.Count; $i++) {$line = $lines[$i]
        if ($line.TrimStart().StartsWith('```')) {
            $inFence = -not $inFence
            continue
        }
        if ($inFence) { continue }

        $matchesList = [regex]::Matches($line, $linkRegex)
        foreach ($m in $matchesList) {
            $target = $m.Groups[1].Value
            if ($target -match '^(https?://|mailto:|#)') { continue }

            $cleanTarget = ($target -split '#')[0]
            if ([string]::IsNullOrWhiteSpace($cleanTarget)) { continue }

            $resolvedTarget = Join-Path -Path $skillDir -ChildPath $cleanTarget
            if (-not (Test-Path -Path $resolvedTarget)) {
                $errors.Add("Broken relative reference on line $($i + 1): '$target'")
            }

            $depth = ($cleanTarget.TrimStart('./') -split '[/\\]').Count
            if ($depth -gt 2) {
                $warnings.Add("Reference '$target' (line $($i + 1)) is nested deeper than 1 folder level.")
            }
        }
    }
}

# 8. In kết quả và trả Exit Code
Write-Host "=== Agent Skill Validation: $folderName ===" -ForegroundColor Cyan
Write-Host "Lines: $($lines.Count)/500"

foreach ($w in $warnings) {
    Write-Host "[WARN] $w" -ForegroundColor Yellow
}

if ($errors.Count -gt 0) {
    foreach ($e in $errors) {
        Write-Host "[FAIL] $e" -ForegroundColor Red
    }
    Write-Host "Result: FAILED ($($errors.Count) error(s))." -ForegroundColor Red
    exit 1
}

Write-Host "Result: PASSED (0 errors)." -ForegroundColor Green
exit 0
$root = "C:\Users\Ramstore\Desktop\embroiderysystem"
$exclude = @('node_modules', '.git', 'dist', 'build', '__pycache__', '.next', 'venv', '.venv', '.cache', 'coverage')

function Show-Tree {
    param([string]$Path, [string]$Indent = "")

    $items = Get-ChildItem -LiteralPath $Path -Force -ErrorAction SilentlyContinue |
             Where-Object { $exclude -notcontains $_.Name } |
             Sort-Object @{Expression={$_.PSIsContainer}; Descending=$true}, Name

    for ($i = 0; $i -lt $items.Count; $i++) {
        $item = $items[$i]
        $isLast = ($i -eq $items.Count - 1)
        $branch = if ($isLast) { "└── " } else { "├── " }
        $displayName = if ($item.PSIsContainer) { "$($item.Name)/" } else { $item.Name }
        Write-Output "$Indent$branch$displayName"

        if ($item.PSIsContainer) {
            $newIndent = $Indent + $(if ($isLast) { "    " } else { "│   " })
            Show-Tree -Path $item.FullName -Indent $newIndent
        }
    }
}

$output = @()
$output += (Split-Path $root -Leaf) + "/"
$output += Show-Tree -Path $root
$output | Out-File -FilePath "$root\project_tree.txt" -Encoding UTF8
Write-Host "✅ Tree saved to: $root\project_tree.txt" -ForegroundColor Green

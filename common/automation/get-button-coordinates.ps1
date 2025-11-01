Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class Win32 {
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
        public struct RECT {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }
    }
"@

Write-Host "=== Button Coordinate Finder ===" -ForegroundColor Green
Write-Host "This script will help you find button coordinates in CapCut" -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop" -ForegroundColor Red
Write-Host ""

try {
    while ($true) {
        $mousePos = [System.Windows.Forms.Cursor]::Position
        $x = $mousePos.X
        $y = $mousePos.Y

        # Lấy tất cả process CapCut có MainWindowHandle
        $capcutProcesses = Get-Process | Where-Object { 
            ($_.ProcessName -like "*capcut*") -and ($_.MainWindowHandle -ne 0) -and ($_.MainWindowTitle -ne "")
        }

        if ($capcutProcesses.Count -gt 0) {
            # Chọn process có cửa sổ lớn nhất (thường là main window)
            $process = $capcutProcesses | Sort-Object { 
                $rect = New-Object Win32+RECT
                [Win32]::GetWindowRect($_.MainWindowHandle, [ref]$rect) | Out-Null
                ($rect.Right - $rect.Left) * ($rect.Bottom - $rect.Top)
            } -Descending | Select-Object -First 1

            $rect = New-Object Win32+RECT
            Write-Host "DEBUG: Try GetWindowRect for process $($process.Id) handle $($process.MainWindowHandle)" -NoNewline
$success = [Win32]::GetWindowRect($process.MainWindowHandle, [ref]$rect)
Write-Host " => Success: $success" -NoNewline
Write-Host "`r" -NoNewline

if ($success) {
    $relativeX = $x - $rect.Left
    $relativeY = $y - $rect.Top
    Write-Host "Mouse: ($x, $y) | CapCut: ($($rect.Left), $($rect.Top)) | Relative: ($relativeX, $relativeY)" -NoNewline
    Write-Host "`r" -NoNewline
} else {
    Write-Host "Mouse position: ($x, $y) | CapCut window not accessible" -NoNewline
    Write-Host "`r" -NoNewline
}
        } else {
            Write-Host "Mouse position: ($x, $y) | CapCut main window not found" -NoNewline
            Write-Host "`r" -NoNewline
        }

        Start-Sleep -Milliseconds 100
    }
}
catch {
    Write-Host "`nScript stopped." -ForegroundColor Yellow
} 
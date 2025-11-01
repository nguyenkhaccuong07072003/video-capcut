# Complete CapCut automation script
# Includes: Open CapCut, resize window, get button coordinates, and click

param(
    [string]$CapCutPath = "",
    [string]$ProjectPath = "",
    [string]$StepsJson = "",
    [int]$MainWindowWidth = 1280,
    [int]$MainWindowHeight = 720,
    [string]$ApiUrl = "http://api-greenbox-http.onegreen.cloud/image-extractor/compare-images"
)

# Import Windows Forms
Add-Type -AssemblyName System.Windows.Forms

# Import Windows API
Add-Type -TypeDefinition @"
    using System;
    using System.Runtime.InteropServices;
    
    public class Win32 {
        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
        
        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);
        
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
        
        [DllImport("user32.dll")]
        public static extern bool SetCursorPos(int x, int y);
        
        [DllImport("user32.dll")]
        public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
        
        [DllImport("user32.dll")]
        public static extern bool GetCursorPos(out POINT lpPoint);
        
        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        public static extern bool SetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT lpwndpl);
        
        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        public static extern bool GetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT lpwndpl);
        
        public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
        public const uint MOUSEEVENTF_LEFTUP = 0x0004;
        
        // Window placement constants
        public const int SW_SHOWNORMAL = 1;
        public const int SW_SHOWMAXIMIZED = 3;
        public const int SW_RESTORE = 9;
        
        [StructLayout(LayoutKind.Sequential)]
        public struct RECT {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }
        
        [StructLayout(LayoutKind.Sequential)]
        public struct POINT {
            public int X;
            public int Y;
        }
        
        [StructLayout(LayoutKind.Sequential)]
        public struct WINDOWPLACEMENT {
            public int length;
            public int flags;
            public int showCmd;
            public POINT ptMinPosition;
            public POINT ptMaxPosition;
            public RECT rcNormalPosition;
        }
    }
"@

# Make all errors terminating and trap them to exit immediately
$ErrorActionPreference = 'Stop'
trap {
    try { $host.SetShouldExit(1) } catch {}
    exit 1
}

# Detect if running in production (from Electron build)
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$expectedProdPath = Join-Path $scriptDir 'run-automation.ps1'

if (Test-Path $expectedProdPath) {
    Write-Host "[INFO] Running in production mode. Script path: $expectedProdPath" -ForegroundColor Cyan
} else {
    Write-Host "[INFO] Running in development mode. Script path: $scriptDir" -ForegroundColor Yellow
}

# Utility: ensure the parent directory of a target file exists
function Check-TemplateScreenShort {
    param(
        [string]$FilePath
    )
    try {
        $dir = Split-Path -Parent $FilePath
        if (-not (Test-Path $dir)) {
            New-Item -ItemType Directory -Path $dir -Force | Out-Null
        }
        return $true
    } catch {
        Write-Host "Failed to ensure directory for: $FilePath - $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Terminate script reliably with non-zero exit
function Stop-Script {
    param(
        [string]$Message
    )
    Write-Host $Message -ForegroundColor Red
    try { $host.SetShouldExit(1) } catch {}
    throw $Message
}

# Function to find CapCut executable
function Find-CapCutExecutable {
    if ($CapCutPath -and (Test-Path $CapCutPath)) {
        Write-Host "Using CapCut path from parameter: $CapCutPath" -ForegroundColor Green
        return $CapCutPath
    }
    $possiblePaths = @(
        "${env:ProgramFiles}\CapCut\CapCut.exe",
        "${env:ProgramFiles(x86)}\CapCut\CapCut.exe",
        "${env:LOCALAPPDATA}\Programs\CapCut\CapCut.exe",
        "${env:APPDATA}\CapCut\CapCut.exe"
    )
    foreach ($path in $possiblePaths) {
        if (Test-Path $path) {
            Write-Host "Found CapCut at: $path" -ForegroundColor Green
            return $path
        }
    }
    Write-Error "CapCut not found. Please install CapCut first."
    return $null
}

# Function to kill all CapCut processes
function Kill-AllCapCut {
     $procs = Get-Process | Where-Object { $_.ProcessName -eq "CapCut" }
    foreach ($p in $procs) {
        try { $p.CloseMainWindow() | Out-Null } catch {}
        Start-Sleep -Milliseconds 500
        try { $p.Kill() | Out-Null } catch {}
    }
    Write-Host "Đã tắt tất cả CapCut process" -ForegroundColor Yellow
}

# Function to wait for window to appear
function Wait-ForCapCutWindow {
    $maxAttempts = 30
    $attempt = 0
    
    Write-Host "Waiting for CapCut window to appear..." -ForegroundColor Yellow
    
    while ($attempt -lt $maxAttempts) {
        $capcutWindow = Get-Process | Where-Object { $_.ProcessName -eq "CapCut" -and $_.MainWindowTitle -ne "" }
        
        if ($capcutWindow) {
            Write-Host "CapCut window has appeared!" -ForegroundColor Green
            return $capcutWindow
        }
        
        Start-Sleep -Seconds 2
        $attempt++
        Write-Host "Waiting... ($attempt/$maxAttempts)"
    }
    
    Write-Error "Could not find CapCut window after $maxAttempts seconds"
    return $null
}

# Function to resize and center window
function Resize-AndCenterWindow {
    param(
        $Process,
        [int]$WindowWidth = 1280,
        [int]$WindowHeight = 720
    )
    
    $maxAttempts = 5
    $attempt = 0
    
    while ($attempt -lt $maxAttempts) {
        try {
            $window = Get-Process -Id $Process.Id | Where-Object { $_.MainWindowTitle -ne "" }
            
            if (-not $window) {
                Write-Host "Window not found yet, retrying... ($attempt/$maxAttempts)"
                Start-Sleep -Seconds 2
                $attempt++
                continue
            }
            
            # Restore window from full screen if needed
            Write-Host "Checking if window needs to be restored from full screen..." -ForegroundColor Yellow
            $restoreResult = Restore-WindowFromFullScreen -Process $Process
            if (-not $restoreResult) {
                Write-Host "Warning: Could not restore window from full screen, but continuing..." -ForegroundColor Yellow
            }
            
            # Get screen size
            $screenWidth = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Width
            $screenHeight = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Height
            
            # Calculate center position
            $centerX = 0
            $centerY = 0
            
            # Flags for SetWindowPos
            $SWP_SHOWWINDOW = 0x0040
            
            # Resize and center window
            $result = [Win32]::SetWindowPos($window.MainWindowHandle, [IntPtr]::Zero, [int]$centerX, [int]$centerY, $WindowWidth, $WindowHeight, $SWP_SHOWWINDOW)
            
            if ($result) {
                Write-Host "Successfully resized and centered window!" -ForegroundColor Green
                
                # Verify centering
                Start-Sleep -Seconds 1
                $rect = New-Object Win32+RECT
                [Win32]::GetWindowRect($window.MainWindowHandle, [ref]$rect)
                
                $actualX = $rect.Left
                $actualY = $rect.Top
                
                Write-Host "Window position: X=$actualX, Y=$actualY, Width=$WindowWidth, Height=$WindowHeight"
                
                # Check accuracy
                $tolerance = 5
                if ([Math]::Abs($actualX - $centerX) -le $tolerance -and [Math]::Abs($actualY - $centerY) -le $tolerance) {
                    Write-Host "Window is perfectly centered!" -ForegroundColor Green
                    return $true
                } else {
                    Write-Host "Window not centered accurately, retrying..."
                }
            }
            
        } catch {
            Write-Host "Error resizing window: $($_.Exception.Message)"
        }
        
        Start-Sleep -Seconds 3
        $attempt++
    }
    
    Write-Error "Could not resize window after $maxAttempts attempts"
    return $false
}

# Function to resize export window (larger size)
function Resize-ExportWindow {
    param(
        $Process,
        [int]$WindowWidth = 1280,
        [int]$WindowHeight = 720
    )
    
    $maxAttempts = 5
    $attempt = 0
    
    while ($attempt -lt $maxAttempts) {
        try {
            $window = Get-Process -Id $Process.Id | Where-Object { $_.MainWindowTitle -ne "" }
            
            if (-not $window) {
                Write-Host "Export window not found yet, retrying... ($attempt/$maxAttempts)"
                Start-Sleep -Seconds 2
                $attempt++
                continue
            }
            
            # Restore window from full screen if needed
            Write-Host "Checking if export window needs to be restored from full screen..." -ForegroundColor Yellow
            $restoreResult = Restore-WindowFromFullScreen -Process $Process
            if (-not $restoreResult) {
                Write-Host "Warning: Could not restore export window from full screen, but continuing..." -ForegroundColor Yellow
            }
            
            # Get screen size
            $screenWidth = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Width
            $screenHeight = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Height
            
            # Calculate center position for export window (larger size)
            $centerX = 0
            $centerY = 0
            
            # Flags for SetWindowPos
            $SWP_SHOWWINDOW = 0x0040
            
            # Resize and center export window
            $result = [Win32]::SetWindowPos($window.MainWindowHandle, [IntPtr]::Zero, [int]$centerX, [int]$centerY, $WindowWidth, $WindowHeight, $SWP_SHOWWINDOW)
            
            if ($result) {
                Write-Host "Successfully resized export window to ${WindowWidth}x${WindowHeight}!" -ForegroundColor Green
                
                # Verify centering
                Start-Sleep -Seconds 1
                $rect = New-Object Win32+RECT
                [Win32]::GetWindowRect($window.MainWindowHandle, [ref]$rect)
                
                $actualX = $rect.Left
                $actualY = $rect.Top
                
                Write-Host "Export window position: X=$actualX, Y=$actualY, Width=$WindowWidth, Height=$WindowHeight"
                
                # Check accuracy
                $tolerance = 10
                if ([Math]::Abs($actualX - $centerX) -le $tolerance -and [Math]::Abs($actualY - $centerY) -le $tolerance) {
                    Write-Host "Export window is perfectly centered!" -ForegroundColor Green
                    return $true
                } else {
                    Write-Host "Export window not centered accurately, but continuing..."
                    return $true  # Vẫn return true vì resize thành công
                }
            }
            
        } catch {
            Write-Host "Error resizing export window: $($_.Exception.Message)"
        }
        
        Start-Sleep -Seconds 3
        $attempt++
    }
    
    Write-Error "Could not resize export window after $maxAttempts attempts"
    return $false
}

### Coordinate helpers removed

# Function to restore window from full screen state
function Restore-WindowFromFullScreen {
    param($Process)
    
    try {
        $window = Get-Process -Id $Process.Id | Where-Object { $_.MainWindowTitle -ne "" }
        
        if (-not $window) {
            Write-Host "Window not found for restore operation" -ForegroundColor Yellow
            return $false
        }
        
        # Get current window placement
        $placement = New-Object Win32+WINDOWPLACEMENT
        $placement.length = [System.Runtime.InteropServices.Marshal]::SizeOf($placement)
        
        $getResult = [Win32]::GetWindowPlacement($window.MainWindowHandle, [ref]$placement)
        
        if ($getResult) {
            Write-Host "Current window state: $($placement.showCmd)" -ForegroundColor Cyan
            
            # Check if window is maximized or full screen
            if ($placement.showCmd -eq [Win32]::SW_SHOWMAXIMIZED) {
                Write-Host "Window is maximized. Restoring to normal state..." -ForegroundColor Yellow
                
                # Set window to normal state
                $placement.showCmd = [Win32]::SW_SHOWNORMAL
                
                # Set window placement to restore
                $setResult = [Win32]::SetWindowPlacement($window.MainWindowHandle, [ref]$placement)
                
                if ($setResult) {
                    Write-Host "Successfully restored window from full screen!" -ForegroundColor Green
                    
                    # Wait a bit for window to fully restore
                    Start-Sleep -Seconds 2
                    return $true
                } else {
                    Write-Host "Failed to restore window placement" -ForegroundColor Red
                    return $false
                }
            } else {
                Write-Host "Window is already in normal state" -ForegroundColor Green
                return $true
            }
        } else {
            Write-Host "Failed to get window placement" -ForegroundColor Red
            return $false
        }
        
    } catch {
        Write-Host "Error restoring window from full screen: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Function to find and click search box using image recognition
function Find-AndClickSearchBox {
    param(
        [string]$ProjectName,
        [object]$TargetWindow
    )
    
    try {
        Write-Host "Finding search box using image recognition..." -ForegroundColor Yellow
        
        # Get search template directory
        $searchTemplateDir = Join-Path $PSScriptRoot "..\automation\search"
        $searchTemplateDir = [System.IO.Path]::GetFullPath($searchTemplateDir)
        
        # Check if search template directory exists
        if (-not (Test-Path $searchTemplateDir)) {
            Stop-Script "Search template directory not found: $searchTemplateDir"
        }
        
        # Get all search template images
        $searchTemplateFiles = Get-ChildItem -Path $searchTemplateDir -Filter "*.png"
        
        if ($searchTemplateFiles.Count -eq 0) {
            Stop-Script "No search template images found in: $searchTemplateDir"
        }
        
        Write-Host "Found $($searchTemplateFiles.Count) search template images" -ForegroundColor Cyan

        for ($attempt = 1; $attempt -le 5; $attempt++) {
            # Get window position
            $rect = New-Object Win32+RECT
            [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
            $Xwin = $rect.Left
            $Ywin = $rect.Top
            $Width = $MainWindowWidth
            $Height = $MainWindowHeight

            # Capture screenshot for search
            Add-Type -AssemblyName System.Drawing
            $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
            $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
            $searchScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot_${script:RUN_ID}.png"
            $searchScreenshotPath = [System.IO.Path]::GetFullPath($searchScreenshotPath)
            Check-TemplateScreenShort -FilePath $searchScreenshotPath | Out-Null
            $bitmap.Save($searchScreenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
            $graphics.Dispose()
            $bitmap.Dispose()
            Write-Host "[Attempt $attempt/5] Search screenshot saved at: $searchScreenshotPath" -ForegroundColor Cyan

            $found = $false
            foreach ($templateFile in $searchTemplateFiles) {
                $templatePath = $templateFile.FullName
                Write-Host "Trying search template: $($templateFile.Name)" -ForegroundColor Yellow
                
                # Call API to compare images
                $url = $ApiUrl
                $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$searchScreenshotPath`" $url"
                Write-Host "Running: $curlCmd"
                $response = Invoke-Expression $curlCmd
                Write-Host "Server response: $response" -ForegroundColor Yellow
                
                # Parse JSON response
                $json = $null
                try { $json = $response | ConvertFrom-Json } catch {}
                
                if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                    # Found search box! Get coordinates
                    $searchX = $json.matches[0].x
                    $searchY = $json.matches[0].y
                    $searchWidth = $json.matches[0].width
                    $searchHeight = $json.matches[0].height
                    
                    # Calculate center coordinates of the search box
                    $centerX = $searchX + ($searchWidth / 2)
                    $centerY = $searchY + ($searchHeight / 2)
                    
                    Write-Host "Found search box at relative coordinates: ($searchX, $searchY)" -ForegroundColor Green
                    Write-Host "Search box size: ${searchWidth}x${searchHeight}" -ForegroundColor Green
                    Write-Host "Clicking at center coordinates: ($centerX, $centerY)" -ForegroundColor Green
                    
                    # Calculate absolute coordinates
                    $absoluteX = $Xwin + $centerX
                    $absoluteY = $Ywin + $centerY
                    
                    Write-Host "Absolute coordinates: ($absoluteX, $absoluteY)" -ForegroundColor Green
                    
                    # Click on search box center
                    [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                    Start-Sleep -Milliseconds 500
                    [Win32]::SetCursorPos($absoluteX, $absoluteY)
                    Start-Sleep -Milliseconds 500
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 50
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
                    
                    Write-Host "Successfully clicked search box center!" -ForegroundColor Green
                    
                    # Input project name
                    if ($ProjectName -ne "") {
                        Start-Sleep -Milliseconds 300
                        [System.Windows.Forms.SendKeys]::SendWait($ProjectName)
                        Write-Host "Entered project name: $ProjectName" -ForegroundColor Green
                    }
                    
                    return $true
                }
            }

            if (-not $found) {
                if ($attempt -lt 5) {
                    Write-Host "[Attempt $attempt/5] No match found, retrying..." -ForegroundColor Gray
                    Start-Sleep -Seconds 1
                }
            }
        }

        Stop-Script "Failed to find search box after 5 attempts"
        
    } catch {
        Stop-Script "Error finding search box: $($_.Exception.Message)"
    }
}

# Function to find and click select project button using image recognition
function Find-AndClickSelectProject {
    param(
        [object]$TargetWindow,
        [string]$ScreenshotPath
    )
    
    try {
        Write-Host "Finding select project button using image recognition..." -ForegroundColor Yellow

        # Get select project template directory
        $selectTemplateDir = Join-Path $PSScriptRoot "..\\automation\\select_prj"
        $selectTemplateDir = [System.IO.Path]::GetFullPath($selectTemplateDir)
        
        # Check if select template directory exists
        if (-not (Test-Path $selectTemplateDir)) {
            Stop-Script "Select project template directory not found: $selectTemplateDir"
        }
        
        # Get all select project template images
        $selectTemplateFiles = Get-ChildItem -Path $selectTemplateDir -Filter "*.png"
        
        if ($selectTemplateFiles.Count -eq 0) {
            Stop-Script "No select project template images found in: $selectTemplateDir"
        }
        
        Write-Host "Found $($selectTemplateFiles.Count) select project template images" -ForegroundColor Cyan

        for ($attempt = 1; $attempt -le 5; $attempt++) {
            # Get window position each attempt
            $rect = New-Object Win32+RECT
            [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
            $Xwin = $rect.Left
            $Ywin = $rect.Top

            foreach ($templateFile in $selectTemplateFiles) {
                $templatePath = $templateFile.FullName
                Write-Host "[Attempt $attempt/5] Trying select project template: $($templateFile.Name)" -ForegroundColor Yellow
                
                # Call API to compare images
                $url = $ApiUrl
                $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$ScreenshotPath`" $url"
                Write-Host "Running: $curlCmd"
                $response = Invoke-Expression $curlCmd
                Write-Host "Server response: $response" -ForegroundColor Yellow
                
                # Parse JSON response
                $json = $null
                try { $json = $response | ConvertFrom-Json } catch {}
                
                if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                    # Found select project button! Get coordinates
                    $selectX = $json.matches[0].x
                    $selectY = $json.matches[0].y
                    $selectWidth = $json.matches[0].width
                    $selectHeight = $json.matches[0].height
                    
                    # Calculate center coordinates of the select project button
                    $centerX = $selectX + ($selectWidth / 2)
                    $centerY = $selectY + ($selectHeight / 2)
                    
                    # Add offset as requested
                    $offsetX = 35
                    $offsetY = 100
                    $clickX = $centerX + $offsetX
                    $clickY = $centerY + $offsetY
                    
                    Write-Host "Found select project button at relative coordinates: ($selectX, $selectY)" -ForegroundColor Green
                    Write-Host "Select button size: ${selectWidth}x${selectHeight}" -ForegroundColor Green
                    Write-Host "Center coordinates: ($centerX, $centerY)" -ForegroundColor Green
                    Write-Host "Clicking at offset coordinates: ($clickX, $clickY)" -ForegroundColor Green
                    
                    # Calculate absolute coordinates
                    $absoluteX = $Xwin + $clickX
                    $absoluteY = $Ywin + $clickY
                    
                    Write-Host "Absolute coordinates: ($absoluteX, $absoluteY)" -ForegroundColor Green
                    
                    # Click on select project button with offset
                    [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                    Start-Sleep -Milliseconds 500
                    [Win32]::SetCursorPos($absoluteX, $absoluteY)
                    Start-Sleep -Milliseconds 500
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 50
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
                    
                    Write-Host "Successfully clicked select project button with offset!" -ForegroundColor Green
                    
                    return $true
                }
            }

            if ($attempt -lt 5) {
                Write-Host "[Attempt $attempt/5] No match found, retrying..." -ForegroundColor Gray
                Start-Sleep -Seconds 1
            }
        }

        Stop-Script "Failed to find select project button after 5 attempts"
        
    } catch {
        Stop-Script "Error finding select project button: $($_.Exception.Message)"
    }
}

# Function to find and click export button using image recognition
function Find-AndClickExportButton {
    param(
        [object]$TargetWindow
    )
    
    try {
        Write-Host "Finding export button using image recognition..." -ForegroundColor Yellow

        # Get export template directory
        $exportTemplateDir = Join-Path $PSScriptRoot "..\\automation\\export"
        $exportTemplateDir = [System.IO.Path]::GetFullPath($exportTemplateDir)
        
        # Check if export template directory exists
        if (-not (Test-Path $exportTemplateDir)) {
            Stop-Script "Export template directory not found: $exportTemplateDir"
        }
        
        # Get all export template images
        $exportTemplateFiles = Get-ChildItem -Path $exportTemplateDir -Filter "*.png"
        
        if ($exportTemplateFiles.Count -eq 0) {
            Stop-Script "No export template images found in: $exportTemplateDir"
        }
        
        Write-Host "Found $($exportTemplateFiles.Count) export template images" -ForegroundColor Cyan

        for ($attempt = 1; $attempt -le 5; $attempt++) {
            # Get window position
            $rect = New-Object Win32+RECT
            [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
            $Xwin = $rect.Left
            $Ywin = $rect.Top
            $Width = $MainWindowWidth
            $Height = $MainWindowHeight

            # Capture screenshot for export button search
            Add-Type -AssemblyName System.Drawing
            $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
            $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
            $exportScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_export_${script:RUN_ID}.png"
            $exportScreenshotPath = [System.IO.Path]::GetFullPath($exportScreenshotPath)
            Check-TemplateScreenShort -FilePath $exportScreenshotPath | Out-Null
            $bitmap.Save($exportScreenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
            $graphics.Dispose()
            $bitmap.Dispose()
            Write-Host "[Attempt $attempt/5] Export screenshot saved at: $exportScreenshotPath" -ForegroundColor Cyan

            foreach ($templateFile in $exportTemplateFiles) {
                $templatePath = $templateFile.FullName
                Write-Host "Trying export template: $($templateFile.Name)" -ForegroundColor Yellow
                
                # Call API to compare images
                $url = $ApiUrl
                $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$exportScreenshotPath`" $url"
                Write-Host "Running: $curlCmd"
                $response = Invoke-Expression $curlCmd
                Write-Host "Server response: $response" -ForegroundColor Yellow
                
                # Parse JSON response
                $json = $null
                try { $json = $response | ConvertFrom-Json } catch {}
                
                if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                    # Found export button! Get coordinates
                    $exportX = $json.matches[0].x
                    $exportY = $json.matches[0].y
                    $exportWidth = $json.matches[0].width
                    $exportHeight = $json.matches[0].height
                    
                    # Calculate center coordinates of the export button
                    $centerX = $exportX + ($exportWidth / 2)
                    $centerY = $exportY + ($exportHeight / 2)
                    
                    Write-Host "Found export button at relative coordinates: ($exportX, $exportY)" -ForegroundColor Green
                    Write-Host "Export button size: ${exportWidth}x${exportHeight}" -ForegroundColor Green
                    Write-Host "Clicking at center coordinates: ($centerX, $centerY)" -ForegroundColor Green
                    
                    # Calculate absolute coordinates
                    $absoluteX = $Xwin + $centerX
                    $absoluteY = $Ywin + $centerY
                    
                    Write-Host "Absolute coordinates: ($absoluteX, $absoluteY)" -ForegroundColor Green
                    
                    # Click on export button center
                    [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                    Start-Sleep -Milliseconds 500
                    [Win32]::SetCursorPos($absoluteX, $absoluteY)
                    Start-Sleep -Milliseconds 500
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 50
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
                    
                    Write-Host "Successfully clicked export button center!" -ForegroundColor Green
                    
                    return $true
                }
            }

            if ($attempt -lt 5) {
                Write-Host "[Attempt $attempt/5] No match found, retrying..." -ForegroundColor Gray
                Start-Sleep -Seconds 1
            }
        }

        Stop-Script "Failed to find export button after 5 attempts"
        
    } catch {
        Stop-Script "Error finding export button: $($_.Exception.Message)"
    }
}

# Function to find and click confirm export button using image recognition
function Find-AndClickConfirmExportButton {
    param(
        [object]$TargetWindow
    )
    
    try {
        Write-Host "Finding confirm export button using image recognition..." -ForegroundColor Yellow

        # Get confirm export template directory
        $confirmExportTemplateDir = Join-Path $PSScriptRoot "..\\automation\\confirm_export"
        $confirmExportTemplateDir = [System.IO.Path]::GetFullPath($confirmExportTemplateDir)
        
        # Check if confirm export template directory exists
        if (-not (Test-Path $confirmExportTemplateDir)) {
            Stop-Script "Confirm export template directory not found: $confirmExportTemplateDir"
        }
        
        # Get all confirm export template images
        $confirmExportTemplateFiles = Get-ChildItem -Path $confirmExportTemplateDir -Filter "*.png"
        
        if ($confirmExportTemplateFiles.Count -eq 0) {
            Stop-Script "No confirm export template images found in: $confirmExportTemplateDir"
        }
        
        Write-Host "Found $($confirmExportTemplateFiles.Count) confirm export template images" -ForegroundColor Cyan

        for ($attempt = 1; $attempt -le 5; $attempt++) {
            # Get window position
            $rect = New-Object Win32+RECT
            [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
            $Xwin = $rect.Left
            $Ywin = $rect.Top
            $Width = $MainWindowWidth
            $Height = $MainWindowHeight

            # Capture screenshot for confirm export button search
            Add-Type -AssemblyName System.Drawing
            $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
            $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
            $confirmExportScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_confirm_export_${script:RUN_ID}.png"
            $confirmExportScreenshotPath = [System.IO.Path]::GetFullPath($confirmExportScreenshotPath)
            Check-TemplateScreenShort -FilePath $confirmExportScreenshotPath | Out-Null
            $bitmap.Save($confirmExportScreenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
            $graphics.Dispose()
            $bitmap.Dispose()
            Write-Host "[Attempt $attempt/5] Confirm export screenshot saved at: $confirmExportScreenshotPath" -ForegroundColor Cyan

            foreach ($templateFile in $confirmExportTemplateFiles) {
                $templatePath = $templateFile.FullName
                Write-Host "Trying confirm export template: $($templateFile.Name)" -ForegroundColor Yellow
                
                # Call API to compare images
                $url = $ApiUrl
                $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$confirmExportScreenshotPath`" $url"
                Write-Host "Running: $curlCmd"
                $response = Invoke-Expression $curlCmd
                Write-Host "Server response: $response" -ForegroundColor Yellow
                
                # Parse JSON response
                $json = $null
                try { $json = $response | ConvertFrom-Json } catch {}
                
                if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                    # Found confirm export button! Get coordinates
                    $confirmExportX = $json.matches[0].x
                    $confirmExportY = $json.matches[0].y
                    $confirmExportWidth = $json.matches[0].width
                    $confirmExportHeight = $json.matches[0].height
                    
                    # Calculate center coordinates of the confirm export button
                    $centerX = $confirmExportX + ($confirmExportWidth / 2)
                    $centerY = $confirmExportY + ($confirmExportHeight / 2)
                    
                    Write-Host "Found confirm export button at relative coordinates: ($confirmExportX, $confirmExportY)" -ForegroundColor Green
                    Write-Host "Confirm export button size: ${confirmExportWidth}x${confirmExportHeight}" -ForegroundColor Green
                    Write-Host "Clicking at center coordinates: ($centerX, $centerY)" -ForegroundColor Green
                    
                    # Calculate absolute coordinates
                    $absoluteX = $Xwin + $centerX
                    $absoluteY = $Ywin + $centerY
                    
                    Write-Host "Absolute coordinates: ($absoluteX, $absoluteY)" -ForegroundColor Green
                    
                    # Click on confirm export button center
                    [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                    Start-Sleep -Milliseconds 500
                    [Win32]::SetCursorPos($absoluteX, $absoluteY)
                    Start-Sleep -Milliseconds 500
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 50
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
                    
                    Write-Host "Successfully clicked confirm export button center!" -ForegroundColor Green
                    
                    return $true
                }
            }

            if ($attempt -lt 5) {
                Write-Host "[Attempt $attempt/5] No match found, retrying..." -ForegroundColor Gray
                Start-Sleep -Seconds 1
            }
        }

        Stop-Script "Failed to find confirm export button after 5 attempts"
        
    } catch {
        Stop-Script "Error finding confirm export button: $($_.Exception.Message)"
    }
}

# Main function
function Start-CompleteAutomation {
    Write-Host "=== STARTING CAPCUT AUTOMATION ===" -ForegroundColor Green
    
    # 1. Kill all CapCut processes first
    Write-Host "=== STEP 1: KILLING ALL CAPCUT PROCESSES ===" -ForegroundColor Magenta
    Kill-AllCapCut
    Start-Sleep -Seconds 2
    
    # 2. Find CapCut executable
    Write-Host "=== STEP 2: FINDING CAPCUT EXECUTABLE ===" -ForegroundColor Magenta
    $capcutPath = Find-CapCutExecutable
    if (-not $capcutPath) {
        return $false
    }
    
    # 3. Start CapCut
    Write-Host "=== STEP 3: STARTING CAPCUT ===" -ForegroundColor Magenta
    Write-Host "Starting CapCut..." -ForegroundColor Yellow
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $capcutPath
    
    if ($ProjectPath -and (Test-Path $ProjectPath)) {
        $startInfo.Arguments = "`"$ProjectPath`""
        Write-Host "Opening project: $ProjectPath"
    }
    
    $process = [System.Diagnostics.Process]::Start($startInfo)
    
    # 4. Wait for window to appear
    Write-Host "=== STEP 4: WAITING FOR WINDOW ===" -ForegroundColor Magenta
    $capcutWindow = Wait-ForCapCutWindow
    if (-not $capcutWindow) {
        return $false
    }
    
    # 5. Resize and center window
    Write-Host "=== STEP 5: RESIZING WINDOW ===" -ForegroundColor Magenta
    $resizeSuccess = Resize-AndCenterWindow -Process $capcutWindow -WindowWidth $MainWindowWidth -WindowHeight $MainWindowHeight
    if (-not $resizeSuccess) {
        Write-Warning "Could not resize window, but continuing..."
    }
    
    # 6. Wait for UI to fully load
    Write-Host "=== STEP 6: WAITING FOR UI TO LOAD ===" -ForegroundColor Magenta
    Write-Host "Waiting for UI to fully load..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5

    # Thêm delay 2s để tránh lag
    Write-Host "Extra delay before automation steps..." -ForegroundColor Yellow
    Start-Sleep -Seconds 2
    
    # 6. Nếu có StepsJson thì thực hiện automation nhiều bước
    if ($StepsJson -ne "") {
        $steps = ConvertFrom-Json $StepsJson
        $currentWindow = $capcutWindow  # Lưu cửa sổ hiện tại
        
        # Tạo RUN_ID cho phiên chạy này để tránh reuse ảnh cũ
        $script:RUN_ID = [DateTime]::Now.ToString("yyyyMMdd_HHmmss_fff")
        
        # Xoá các ảnh screenshot cũ để tránh dùng nhầm
        try {
            $imgDir = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\automation\img"))
            if (Test-Path $imgDir) {
                Get-ChildItem -Path $imgDir -Filter "capcut_search_screenshot*.png" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
                Get-ChildItem -Path $imgDir -Filter "capcut_search_export*.png" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
                Get-ChildItem -Path $imgDir -Filter "capcut_search_confirm_export*.png" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
                Get-ChildItem -Path $imgDir -Filter "capcut_fullwindow*.png" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
            }
        } catch {}
        
        # Sau khi thực hiện các bước automation
        $clickedConfirmExport = $false
        $searchScreenshotPath = $null  # Lưu đường dẫn ảnh để dùng lại
        
        foreach ($step in $steps) {
            $x = [int]$step.X
            $y = [int]$step.Y
            $name = $step.Name
            $text = $step.Text
            Write-Host "Processing step: $name"
            
            # Special handling for search step - use image recognition
            if ($name -eq "search") {
                Write-Host "Using image recognition for search box..."
                $result = Find-AndClickSearchBox -ProjectName $text -TargetWindow $currentWindow
                if ($result) {
                    # Lưu đường dẫn ảnh để dùng cho bước select project
                    $searchScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot_${script:RUN_ID}.png"
                    $searchScreenshotPath = [System.IO.Path]::GetFullPath($searchScreenshotPath)
                } else {
                    Stop-Script "Failed to find search box after 5 attempts"
                }
            } elseif ($name -eq "select-project") {
                # Special handling for select project step - use image recognition with existing screenshot
                if ($searchScreenshotPath -and (Test-Path $searchScreenshotPath)) {
                    Write-Host "Using image recognition for select project button with existing screenshot..."
                    $result = Find-AndClickSelectProject -TargetWindow $currentWindow -ScreenshotPath $searchScreenshotPath
                    if (-not $result) {
                        Stop-Script "Failed to find select project button after 5 attempts"
                    }
                } else {
                    Stop-Script "No search screenshot available; cannot perform select-project"
                }
            } elseif ($name -eq "export") {
                # Special handling for export step - use image recognition
                Write-Host "Using image recognition for export button..."
                $result = Find-AndClickExportButton -TargetWindow $currentWindow
                if (-not $result) {
                    Stop-Script "Failed to find export button after 5 attempts"
                }
            } elseif ($name -eq "confirm-export") {
                # Special handling for confirm export step - use image recognition
                Write-Host "Using image recognition for confirm export button..."
                $result = Find-AndClickConfirmExportButton -TargetWindow $currentWindow
                if (-not $result) {
                    Stop-Script "Failed to find confirm export button after 5 attempts"
                }
            } else {
                Write-Host "Unsupported step '$name'. Coordinate clicking is disabled." -ForegroundColor Red
                exit 1
            }
            
            Start-Sleep -Seconds 1
            if ($name -eq "confirm-export" -and $result) {
                $clickedConfirmExport = $true
            }
            # Nếu là bước select-project, chờ cửa sổ mới và cập nhật currentWindow
            if ($name -eq "select-project") {
                Write-Host "Waiting for new CapCut window after selecting project..." -ForegroundColor Yellow
                Start-Sleep -Seconds 5  # Chờ cửa sổ mới mở
                
                # Lưu thời gian hiện tại để so sánh
                $currentTime = Get-Date
                $currentWindowStartTime = $currentWindow.StartTime
                
                Write-Host "Current window start time: $currentWindowStartTime" -ForegroundColor Cyan
                
                # Tìm cửa sổ CapCut mới nhất
                $allCapCutWindows = @(Get-Process | Where-Object { $_.ProcessName -eq "CapCut" -and $_.MainWindowTitle -ne "" })
                Write-Host "Found $($allCapCutWindows.Count) CapCut windows" -ForegroundColor Cyan
                
                # Log thông tin tất cả cửa sổ
                foreach ($window in $allCapCutWindows) {
                    Write-Host "  - Window ID: $($window.Id), Title: $($window.MainWindowTitle), Start: $($window.StartTime)" -ForegroundColor Gray
                }
                
                # Tìm cửa sổ mới nhất dựa trên thời gian khởi tạo
                $newWindow = $allCapCutWindows | Where-Object { $_.StartTime -gt $currentWindowStartTime } | Sort-Object StartTime -Descending | Select-Object -First 1
                
                if ($newWindow) {
                    Write-Host "Found newer window! Current window ID: $($currentWindow.Id), New window ID: $($newWindow.Id)" -ForegroundColor Green
                    Write-Host "New window start time: $($newWindow.StartTime)" -ForegroundColor Green
                    
                    $currentWindow = $newWindow
                    Write-Host "Switched to new CapCut window: $($newWindow.MainWindowTitle)" -ForegroundColor Green
                    
                    # Resize cửa sổ mới với kích thước lớn hơn cho export
                    Write-Host "Resizing export window to ${MainWindowWidth}x${MainWindowHeight}..." -ForegroundColor Yellow
                    $resizeSuccess = Resize-ExportWindow -Process $currentWindow -WindowWidth $MainWindowWidth -WindowHeight $MainWindowHeight
                    if ($resizeSuccess) {
                        Write-Host "Successfully resized export window!" -ForegroundColor Green
                    }
                    
                    # Chờ UI load
                    Start-Sleep -Seconds 3
                } else {
                    Write-Host "No newer window detected - CapCut might be using same window" -ForegroundColor Yellow
                    
                    # Thử phương pháp khác: lấy cửa sổ cuối cùng trong danh sách
                    if ($allCapCutWindows.Count -gt 1) {
                        $newWindow = $allCapCutWindows | Select-Object -Last 1
                        if ($newWindow.Id -ne $currentWindow.Id) {
                            $currentWindow = $newWindow
                            Write-Host "Switched to last window in list: $($newWindow.MainWindowTitle)" -ForegroundColor Green
                            
                            # Resize cửa sổ mới
                            Write-Host "Resizing export window to ${MainWindowWidth}x${MainWindowHeight}..." -ForegroundColor Yellow
                            $resizeSuccess = Resize-ExportWindow -Process $currentWindow -WindowWidth $MainWindowWidth -WindowHeight $MainWindowHeight
                            if ($resizeSuccess) {
                                Write-Host "Successfully resized export window!" -ForegroundColor Green
                            }
                            
                            Start-Sleep -Seconds 3
                        } else {
                            Write-Host "Same window - will resize current window for export" -ForegroundColor Yellow
                            
                            # Resize cửa sổ hiện tại cho export
                            Write-Host "Resizing current window to ${MainWindowWidth}x${MainWindowHeight} for export..." -ForegroundColor Yellow
                            $resizeSuccess = Resize-ExportWindow -Process $currentWindow -WindowWidth $MainWindowWidth -WindowHeight $MainWindowHeight
                            if ($resizeSuccess) {
                                Write-Host "Successfully resized current window for export!" -ForegroundColor Green
                            }
                            
                            Start-Sleep -Seconds 3
                        }
                    } else {
                        Write-Host "Only found $($allCapCutWindows.Count) CapCut window(s) - resizing current window for export" -ForegroundColor Yellow
                        
                        # Resize cửa sổ hiện tại cho export
                        Write-Host "Resizing current window to ${MainWindowWidth}x${MainWindowHeight} for export..." -ForegroundColor Yellow
                        $resizeSuccess = Resize-ExportWindow -Process $currentWindow -WindowWidth $MainWindowWidth -WindowHeight $MainWindowHeight
                        if ($resizeSuccess) {
                            Write-Host "Successfully resized current window for export!" -ForegroundColor Green
                        }
                        
                        Start-Sleep -Seconds 3
                    }
                }
            }
        }
        # Nếu vừa click confirm-export thì bắt đầu vòng lặp kiểm tra OCR
        if ($clickedConfirmExport) {
            while ($true) {
                # Lấy vị trí và kích thước cửa sổ CapCut (full window)
                $rect = New-Object Win32+RECT
                [Win32]::GetWindowRect($currentWindow.MainWindowHandle, [ref]$rect)
                $Xwin = $rect.Left
                $Ywin = $rect.Top
                $Width = $MainWindowWidth
                $Height = $MainWindowHeight
                # Chụp full cửa sổ CapCut
                Add-Type -AssemblyName System.Drawing
                $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
                $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
                $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
                $filePath = Join-Path $PSScriptRoot "..\automation\img\capcut_fullwindow_${script:RUN_ID}.png"
                $filePath = [System.IO.Path]::GetFullPath($filePath)
                Check-TemplateScreenShort -FilePath $filePath | Out-Null
                $bitmap.Save($filePath, [System.Drawing.Imaging.ImageFormat]::Png)
                $graphics.Dispose()
                $bitmap.Dispose()
                Write-Host "Full CapCut window image saved at: $filePath" -ForegroundColor Cyan
                
                # Lấy đường dẫn thư mục template
                $templateDir = Join-Path $PSScriptRoot "..\automation\check_export_complete"
                $templateDir = [System.IO.Path]::GetFullPath($templateDir)
                $sourcePath = $filePath
                $url = $ApiUrl
                
                # Kiểm tra xem thư mục template có tồn tại không
                if (-not (Test-Path $templateDir)) {
                    Write-Host "Template directory not found: $templateDir" -ForegroundColor Red
                    break
                }
                
                # Lấy tất cả file ảnh trong thư mục template
                $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png" | Where-Object { $_.Name -ne "capcut_fullwindow.png" }
                
                if ($templateFiles.Count -eq 0) {
                    Write-Host "No template images found in: $templateDir" -ForegroundColor Red
                    break
                }
                
                Write-Host "Found $($templateFiles.Count) template images to compare" -ForegroundColor Cyan
                
                # Biến để kiểm tra xem có template nào match không
                $anyTemplateMatched = $false
                
                # So sánh với từng template
                foreach ($templateFile in $templateFiles) {
                    $templatePath = $templateFile.FullName
                    Write-Host "Comparing with template: $($templateFile.Name)" -ForegroundColor Yellow
                    
                    # Gửi ảnh lên server bằng curl.exe (form-data)
                    $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$sourcePath`" $url"
                    Write-Host "Running: $curlCmd"
                    $response = Invoke-Expression $curlCmd
                    Write-Host "Server response: $response" -ForegroundColor Yellow
                    
                    # Parse JSON response
                    $json = $null
                    try { $json = $response | ConvertFrom-Json } catch {}
                    
                    if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                        Write-Host "Found $($json.matches.Count) matches with template $($templateFile.Name)" -ForegroundColor Red
                        $anyTemplateMatched = $true
                        break  # Nếu có match với bất kỳ template nào thì thoát vòng lặp
                    } else {
                        Write-Host "No matches found with template $($templateFile.Name)" -ForegroundColor Green
                    }
                }
                
                # Nếu không có template nào match thì export đã thành công
                if (-not $anyTemplateMatched) {
                    Write-Host "No matches found with any template - export completed successfully!" -ForegroundColor Green
                    break
                }
                
                Write-Host "Still waiting for export to complete..." -ForegroundColor Yellow
                Start-Sleep -Seconds 5
            }
        }
        # Sau khi vòng lặp kiểm tra OCR kết thúc, mới đóng CapCut
        Write-Host "Export finished, preparing to close CapCut..." -ForegroundColor Green
        $capcutProcs = Get-Process | Where-Object { $_.ProcessName -eq "CapCut" }
        foreach ($proc in $capcutProcs) {
            try { $proc.CloseMainWindow() | Out-Null } catch {}
            Start-Sleep -Milliseconds 500
            try { $proc.Kill() | Out-Null } catch {}
        }
        return $true
    }
    
    # Coordinate-based clicking has been removed
    
    return $true
}

# Run automation
# Run automation (image-based only)
Start-CompleteAutomation 
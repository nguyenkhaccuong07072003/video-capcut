# Complete CapCut automation script
# Includes: Open CapCut, resize window, get button coordinates, and click

param(
    [string]$CapCutPath = "",
    [string]$ProjectName = "",
    [string]$InputText = "",
    [string]$MainWindowWidth = "1280",
    [string]$MainWindowHeight = "720",
    [string]$StepsJson = "",
    [string]$CaptionTemplate = "",
    [string]$ApiUrl = "http://api-greenbox-http.onegreen.cloud/image-extractor/compare-images"
)

# Global variable to store Select Caption button position
$global:SelectCaptionButtonPosition = @{
    X = 0
    Y = 0
    Width = 0
    Height = 0
    WindowX = 0
    WindowY = 0
}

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
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
        [DllImport("user32.dll")]
        public static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")]
        public static extern void mouse_event(uint dwFlags, uint dx, uint dy, int dwData, UIntPtr dwExtraInfo);
        [StructLayout(LayoutKind.Sequential)]
        public struct RECT {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }
        
        // Mouse wheel constants
        public const uint MOUSEEVENTF_WHEEL = 0x0800;
        public const int WHEEL_DELTA = 120;
    }
"@

function Kill-AllCapCut {
    $procs = Get-Process | Where-Object { $_.ProcessName -like "*capcut*" }
    foreach ($p in $procs) {
        try { $p.CloseMainWindow() | Out-Null } catch {}
        Start-Sleep -Milliseconds 500
        try { $p.Kill() | Out-Null } catch {}
    }
}

function Find-CapCutExecutable {
    if ($CapCutPath -and (Test-Path $CapCutPath)) {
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
            return $path
        }
    }
    Write-Error "CapCut not found. Please install CapCut first."
    return $null
}

function Wait-ForCapCutWindow {
    $maxAttempts = 30
    $attempt = 0
    while ($attempt -lt $maxAttempts) {
        $capcutWindow = Get-Process | Where-Object { $_.ProcessName -eq "CapCut" -and $_.MainWindowTitle -ne "" }
        if ($capcutWindow) {
            return $capcutWindow
        }
        Start-Sleep -Seconds 2
        $attempt++
    }
    Write-Error "Could not find CapCut window after $maxAttempts seconds"
    return $null
}

function Restore-Window {
    param(
        $Process
    )
    $window = Get-Process -Id $Process.Id | Where-Object { $_.MainWindowTitle -ne "" }
    if (-not $window) {
        return
    }
    # SW_RESTORE = 9, restores a window if it is maximized or minimized.
    $SW_RESTORE = 9
    [Win32]::ShowWindow($window.MainWindowHandle, $SW_RESTORE)
}

function Resize-AndMoveWindow {
    param(
        [object]$Process,
        [int]$WindowWidth = 1280,
        [int]$WindowHeight = 720
    )
    $window = Get-Process -Id $Process.Id | Where-Object { $_.MainWindowTitle -ne "" }
    if (-not $window) {
        return $false
    }
    $SWP_SHOWWINDOW = 0x0040
    $result = [Win32]::SetWindowPos($window.MainWindowHandle, [IntPtr]::Zero, 0, 0, $WindowWidth, $WindowHeight, $SWP_SHOWWINDOW)
    if ($result) {
        return $true
    } else {
        return $false
    }
}

function Find-AndClickSearchBox {
    param(
        [string]$ProjectName,
        [object]$TargetWindow
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        $searchTemplateDir = Join-Path $PSScriptRoot "..\automation\search"
        $searchTemplateDir = [System.IO.Path]::GetFullPath($searchTemplateDir)
        if (-not (Test-Path $searchTemplateDir)) {
            return $false
        }
        $searchTemplateFiles = Get-ChildItem -Path $searchTemplateDir -Filter "*.png"
        foreach ($templateFile in $searchTemplateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            $json = $null
            try { $json = $response | ConvertFrom-Json } catch {}
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $searchX = $json.matches[0].x
                $searchY = $json.matches[0].y
                $searchWidth = $json.matches[0].width
                $searchHeight = $json.matches[0].height
                $centerX = $searchX + ($searchWidth / 2)
                $centerY = $searchY + ($searchHeight / 2)
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                if ($ProjectName -ne "") {
                    Start-Sleep -Milliseconds 300
                    [System.Windows.Forms.SendKeys]::SendWait($ProjectName)
                }
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Find-AndClickProject {
    param(
        [object]$TargetWindow,
        [string]$ProjectName
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        $templateDir = Join-Path $PSScriptRoot "..\automation\select_prj"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            $json = $null
            try { $json = $response | ConvertFrom-Json } catch {}
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $prjX = $json.matches[0].x
                $prjY = $json.matches[0].y
                $prjWidth = $json.matches[0].width
                $prjHeight = $json.matches[0].height
                $centerX = $prjX + ($prjWidth / 2)
                $centerY = $prjY + ($prjHeight / 2)
                # Add offset as requested
                $offsetX = 35
                $offsetY = 100
                $clickX = $centerX + $offsetX
                $clickY = $centerY + $offsetY   
                $absoluteX = $Xwin + $clickX
                $absoluteY = $Ywin + $clickY
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Find-AndClickDocument {
    param(
        [object]$TargetWindow
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        $templateDir = Join-Path $PSScriptRoot "..\automation\document"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            $json = $null
            try { $json = $response | ConvertFrom-Json } catch {}
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $docX = $json.matches[0].x
                $docY = $json.matches[0].y
                $docWidth = $json.matches[0].width
                $docHeight = $json.matches[0].height
                $centerX = $docX + ($docWidth / 2)
                $centerY = $docY + ($docHeight / 2)
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)      
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Find-AndClickSubTitle {
    param(
        [object]$TargetWindow
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        $templateDir = Join-Path $PSScriptRoot "..\automation\sub_title"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            $json = $null
            try { $json = $response | ConvertFrom-Json } catch {}
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $subtitleX = $json.matches[0].x
                $subtitleY = $json.matches[0].y
                $subtitleWidth = $json.matches[0].width
                $subtitleHeight = $json.matches[0].height
                $centerX = $subtitleX + ($subtitleWidth / 2)
                $centerY = $subtitleY + ($subtitleHeight / 2)
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Find-AndClickGenerate {
    param(
        [object]$TargetWindow
    )
    try {           
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        $templateDir = Join-Path $PSScriptRoot "..\automation\generate"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            $json = $null
            try { $json = $response | ConvertFrom-Json } catch {}
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $generateX = $json.matches[0].x
                $generateY = $json.matches[0].y
                $generateWidth = $json.matches[0].width
                $generateHeight = $json.matches[0].height
                $centerX = $generateX + ($generateWidth / 2)
                $centerY = $generateY + ($generateHeight / 2)
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Check-GenerateComplete {
    param(
        [object]$TargetWindow
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        
        $templateDir = Join-Path $PSScriptRoot "..\automation\check_generate"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        $sourcePath = $screenshotPath
        $url = $ApiUrl
        
        if (-not (Test-Path $templateDir)) {
            return [bool]$false
        }
        
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        
        if ($templateFiles.Count -eq 0) {   
            return [bool]$false
        }
        
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$sourcePath`" $url"
            $response = Invoke-Expression $curlCmd
            
            $json = $null
            try { 
                $json = $response | ConvertFrom-Json 
            } catch {
                continue
            }
            
            # Logic kiểm tra mới - trực tiếp và rõ ràng hơn
            if (($null -ne $json) -and ($json.PSObject.Properties.Match('matches').Count -gt 0) -and ($json.matches.Count -eq 0)) {
                return [bool]$true
            } else {
                $matchCount = "N/A"
                if (($null -ne $json) -and ($json.PSObject.Properties.Match('matches').Count -gt 0)) {
                    $matchCount = $json.matches.Count
                }
            }
        }
        
        # Nếu tất cả template đều có matches thì generate chưa xong
        return [bool]$false
        
    } catch {
        return [bool]$false
    }
}

function Find-ButtonSelectCaption {
    param(
        [object]$TargetWindow
    )
    try {
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
        $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()               
        
        $templateDir = Join-Path $PSScriptRoot "..\automation\button_select_caption"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        
        $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png"
        
        foreach ($templateFile in $templateFiles) {
            $templatePath = $templateFile.FullName
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$screenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            
            $json = $null
            try { 
                $json = $response | ConvertFrom-Json 
            } catch {
            }
            
            if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
                $buttonX = $json.matches[0].x
                $buttonY = $json.matches[0].y
                $buttonWidth = $json.matches[0].width
                $buttonHeight = $json.matches[0].height
                $centerX = $buttonX + ($buttonWidth / 2)
                $centerY = $buttonY + ($buttonHeight / 2)
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                
                # Save the position for later use
                $global:SelectCaptionButtonPosition.X = $buttonX
                $global:SelectCaptionButtonPosition.Y = $buttonY
                $global:SelectCaptionButtonPosition.Width = $buttonWidth
                $global:SelectCaptionButtonPosition.Height = $buttonHeight
                $global:SelectCaptionButtonPosition.WindowX = $Xwin
                $global:SelectCaptionButtonPosition.WindowY = $Ywin

                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                
                return $true
            }
        }
        return $false
    } catch {
        return $false
    }
}

function Find-AndClickCaptionTemplate {
    param(
        [object]$TargetWindow
    )
    try {
        # Kiểm tra nếu không có CaptionTemplate
        if ([string]::IsNullOrEmpty($CaptionTemplate)) {
            return $false
        }
        
        # Lấy đường dẫn thư mục caption templates
        $templateDir = Join-Path $PSScriptRoot "..\automation\caption"
        $templateDir = [System.IO.Path]::GetFullPath($templateDir)
        
        if (-not (Test-Path $templateDir)) {
            return $false
        }
        
        # Tìm file template cụ thể
        $templatePath = Join-Path $templateDir $CaptionTemplate
        
        if (-not (Test-Path $templatePath)) {
            return $false
        }
        
        # Lấy thông tin cửa sổ
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        
        # Thử tìm caption template với scroll, tối đa 5 lần
        $maxScrollAttempts = 5
        $scrollAttempt = 0
        
        while ($scrollAttempt -lt $maxScrollAttempts) {
            $scrollAttempt++
            
            # Chụp màn hình mới cho mỗi lần thử
            Add-Type -AssemblyName System.Drawing
            $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
            $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
            $screenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
            $screenshotPath = [System.IO.Path]::GetFullPath($screenshotPath)
            $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
            $graphics.Dispose()
            $bitmap.Dispose()
            
            # So sánh với template
            $sourcePath = $screenshotPath
            $url = $ApiUrl
            
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$sourcePath`" $url"
            $response = Invoke-Expression $curlCmd
            
            # Parse JSON response
            $json = $null
            try { 
                $json = $response | ConvertFrom-Json 
            } catch {
                continue
            }
            
            # Kiểm tra có matches không
            if (($null -ne $json) -and ($json.PSObject.Properties.Match('matches').Count -gt 0) -and ($json.matches.Count -gt 0)) {
                $captionX = $json.matches[0].x
                $captionY = $json.matches[0].y
                $captionWidth = $json.matches[0].width
                $captionHeight = $json.matches[0].height
                $centerX = $captionX + ($captionWidth / 2)
                $centerY = $captionY + ($captionHeight / 2)
                
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                
                # Wait for UI to update after clicking caption template
                Start-Sleep -Seconds 3
                
                return $true
            } else {
                
                # Nếu chưa phải lần thử cuối, thực hiện scroll để tiếp tục tìm
                if ($scrollAttempt -lt $maxScrollAttempts) {
                    
                    # Di chuyển chuột đến vị trí 150px dưới nút Select Caption
                    $scrollX = $global:SelectCaptionButtonPosition.WindowX + ($global:SelectCaptionButtonPosition.X + $global:SelectCaptionButtonPosition.Width / 2)
                    $scrollY = $global:SelectCaptionButtonPosition.WindowY + ($global:SelectCaptionButtonPosition.Y + $global:SelectCaptionButtonPosition.Height / 2) + 150
                    
                    [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                    Start-Sleep -Milliseconds 300
                    [Win32]::SetCursorPos($scrollX, $scrollY)
                    Start-Sleep -Milliseconds 300
                    
                    # Thực hiện scroll xuống (negative value = scroll down)
                    $scrollAmount = -2 * [Win32]::WHEEL_DELTA
                    [Win32]::mouse_event([Win32]::MOUSEEVENTF_WHEEL, 0, 0, $scrollAmount, [UIntPtr]::Zero)
                    
                    # Đợi UI cập nhật sau khi scroll
                    Start-Sleep -Seconds 2
                    
                }
            }
        }
        
        # If caption template not found after all scroll attempts
        return $false
        
    } catch {
        return $false
    }
}

# Function to find and click export button
function Find-AndClickExportButton {
    param(
        [object]$TargetWindow
    )
    
    try {
        
        # Get window position
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        
        # Capture screenshot for export button search
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $exportScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $exportScreenshotPath = [System.IO.Path]::GetFullPath($exportScreenshotPath)
        $bitmap.Save($exportScreenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        
        # Get export template directory
        $exportTemplateDir = Join-Path $PSScriptRoot "..\automation\export"
        $exportTemplateDir = [System.IO.Path]::GetFullPath($exportTemplateDir)
        
        # Check if export template directory exists
        if (-not (Test-Path $exportTemplateDir)) {
            return $false
        }
        
        # Get all export template images
        $exportTemplateFiles = Get-ChildItem -Path $exportTemplateDir -Filter "*.png"
        
        if ($exportTemplateFiles.Count -eq 0) {
            return $false
        }
        
        # Try to find export button with each template
        foreach ($templateFile in $exportTemplateFiles) {
            $templatePath = $templateFile.FullName
            
            # Call API to compare images
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$exportScreenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            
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
                
                # Calculate absolute coordinates
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                
                # Click on export button center
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                
                return $true
            }
        }
        
        return $false
        
    } catch {
        return $false
    }
}

# Function to find and click confirm export button
function Find-AndClickConfirmExportButton {
    param(
        [object]$TargetWindow
    )
    
    try {
        
        # Get window position
        $rect = New-Object Win32+RECT
        [Win32]::GetWindowRect($TargetWindow.MainWindowHandle, [ref]$rect)
        $Xwin = $rect.Left
        $Ywin = $rect.Top
        $Width = 1280
        $Height = 720
        
        # Capture screenshot for confirm export button search
        Add-Type -AssemblyName System.Drawing
        $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
        $confirmExportScreenshotPath = Join-Path $PSScriptRoot "..\automation\img\capcut_search_screenshot.png"
        $confirmExportScreenshotPath = [System.IO.Path]::GetFullPath($confirmExportScreenshotPath)
        $bitmap.Save($confirmExportScreenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $graphics.Dispose()
        $bitmap.Dispose()
        
        # Get confirm export template directory
        $confirmExportTemplateDir = Join-Path $PSScriptRoot "..\automation\confirm_export"
        $confirmExportTemplateDir = [System.IO.Path]::GetFullPath($confirmExportTemplateDir)
        
        # Check if confirm export template directory exists
        if (-not (Test-Path $confirmExportTemplateDir)) {
            return $false
        }
        
        # Get all confirm export template images
        $confirmExportTemplateFiles = Get-ChildItem -Path $confirmExportTemplateDir -Filter "*.png"
        
        if ($confirmExportTemplateFiles.Count -eq 0) {
            return $false
        }
        
        # Try to find confirm export button with each template
        foreach ($templateFile in $confirmExportTemplateFiles) {
            $templatePath = $templateFile.FullName
            
            # Call API to compare images
            $url = $ApiUrl
            $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$confirmExportScreenshotPath`" $url"
            $response = Invoke-Expression $curlCmd
            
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
                
                # Calculate absolute coordinates
                $absoluteX = $Xwin + $centerX
                $absoluteY = $Ywin + $centerY
                
                # Click on confirm export button center
                [Win32]::SetForegroundWindow($TargetWindow.MainWindowHandle)
                Start-Sleep -Milliseconds 500
                [Win32]::SetCursorPos($absoluteX, $absoluteY)
                Start-Sleep -Milliseconds 500
                [Win32]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
                Start-Sleep -Milliseconds 50
                [Win32]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
                
                return $true
            }
        }
        
        return $false
        
    } catch {
        return $false
    }
}

# === MAIN SCRIPT EXECUTION ===

# 1. Kill all CapCut process
Kill-AllCapCut
Start-Sleep -Seconds 2

# 2. Find CapCut executable
$capcutPath = Find-CapCutExecutable
if (-not $capcutPath) { 
    exit 1 
}

# 3. Start CapCut
$startInfo = New-Object System.Diagnostics.ProcessStartInfo
$startInfo.FileName = $capcutPath
$process = [System.Diagnostics.Process]::Start($startInfo)

# Wait for CapCut to start
Start-Sleep -Seconds 3

# 4. Wait for window to appear
$capcutWindow = Wait-ForCapCutWindow
if (-not $capcutWindow) { 
    exit 1 
}

# 5. Wait a few seconds
Start-Sleep -Seconds 3

# Restore window state (exit fullscreen)
Restore-Window -Process $capcutWindow
Start-Sleep -Seconds 1

# 6. Resize and move window to (0,0)    
$resizeSuccess = Resize-AndMoveWindow -Process $capcutWindow -WindowWidth 1280 -WindowHeight 720
if (-not $resizeSuccess) {
    Write-Warning "Could not resize/move window, but continuing..."
}

# Wait after resize
Start-Sleep -Seconds 2

# 7. Find and click search box, then input project name
$result = Find-AndClickSearchBox -ProjectName $ProjectName -TargetWindow $capcutWindow
if (-not $result) {
    exit 1
}

# Wait after clicking search box
Start-Sleep -Seconds 2

# 8. Find and click project (bạn cần hoàn thiện hàm Find-AndClickProject)
$result = Find-AndClickProject -TargetWindow $capcutWindow -ProjectName $ProjectName
if (-not $result) {
    exit 1
}

# Wait after clicking project
Start-Sleep -Seconds 2

# 9. Wait for new CapCut window and update reference
Start-Sleep -Seconds 5  # Chờ cửa sổ mới mở

# Lưu thời gian hiện tại để so sánh
$currentTime = Get-Date
$currentWindowStartTime = $capcutWindow.StartTime

# Tìm cửa sổ CapCut mới nhất
$allCapCutWindows = @(Get-Process | Where-Object { $_.ProcessName -eq "CapCut" -and $_.MainWindowTitle -ne "" })

# Tìm cửa sổ mới nhất dựa trên thời gian khởi tạo
$newWindow = $allCapCutWindows | Where-Object { $_.StartTime -gt $currentWindowStartTime } | Sort-Object StartTime -Descending | Select-Object -First 1

if ($newWindow) {
    $capcutWindow = $newWindow
} else {
    # Thử phương pháp khác: lấy cửa sổ cuối cùng trong danh sách
    if ($allCapCutWindows.Count -gt 1) {
        $newWindow = $allCapCutWindows | Select-Object -Last 1
        if ($newWindow.Id -ne $capcutWindow.Id) {
            $capcutWindow = $newWindow
        } else {
        }
    } else {
    }
}

# Restore window state (exit fullscreen)
Restore-Window -Process $capcutWindow
Start-Sleep -Seconds 1

# 10. Resize window to 1280x720 and move to (0,0)
$resizeSuccess = Resize-AndMoveWindow -Process $capcutWindow -WindowWidth 1280 -WindowHeight 720
if ($resizeSuccess) {
} else {
}

# Wait for resize to complete
Start-Sleep -Seconds 3

# 11. Find and click document button
$result = Find-AndClickDocument -TargetWindow $capcutWindow
if (-not $result) {
    exit 1
}

# Wait for UI to update after clicking document
Start-Sleep -Seconds 3

# 12. Find and click sub_title button
$result = Find-AndClickSubTitle -TargetWindow $capcutWindow
if (-not $result) {
    exit 1
}

# Wait for UI to update after clicking sub_title
Start-Sleep -Seconds 3

# 13. Find and click generate button
$result = Find-AndClickGenerate -TargetWindow $capcutWindow
if (-not $result) {
    exit 1
}

# Đợi 5 giây sau khi click generate trước khi bắt đầu check
Start-Sleep -Seconds 5

# 14. Wait for generate to complete (polling every 5s, max 50 times)
$maxAttempts = 50
$attempt = 0
$generateComplete = $false

while ($attempt -lt $maxAttempts -and -not $generateComplete) {
    $attempt++
    
    # Chụp màn hình mới mỗi lần
    $result = Check-GenerateComplete -TargetWindow $capcutWindow
    
    # Xử lý trường hợp result là array
    if ($result -is [System.Array]) {
        $generateComplete = [bool]$result[-1]
    } else {
        $generateComplete = [bool]$result
    }
    
    if (-not $generateComplete) {
        Start-Sleep -Seconds 5
    } else {
    }
}
    
if ($generateComplete) {
    
    # Đợi 5 giây để UI cập nhật sau khi generate hoàn thành
    Start-Sleep -Seconds 5
    
    # 15. Find and click button select caption (polling every 5s, max 50 times)
    $maxAttemptsButton = 50
    $attemptButton = 0
    $buttonFound = $false

    while ($attemptButton -lt $maxAttemptsButton -and -not $buttonFound) {
        $attemptButton++    
        $buttonFound = Find-ButtonSelectCaption -TargetWindow $capcutWindow
        
        if (-not $buttonFound) {
            Start-Sleep -Seconds 5
        }
    }

    if (-not $buttonFound) {
        exit 1
    }

            
            # Đợi UI cập nhật sau khi click button select caption
            Start-Sleep -Seconds 3
            
            # 16. Find and click caption template
            $result = Find-AndClickCaptionTemplate -TargetWindow $capcutWindow
            if (-not $result) {
                exit 1
            }

    # 17. Find and click export button
    $result = Find-AndClickExportButton -TargetWindow $capcutWindow
    if (-not $result) {
        exit 1
    }
    
    # Wait for export dialog to appear
    Start-Sleep -Seconds 3
    
    # 18. Find and click confirm export button
    $result = Find-AndClickConfirmExportButton -TargetWindow $capcutWindow
    if (-not $result) {
        exit 1
    }

    # Wait for export dialog to appear and UI to load
    Start-Sleep -Seconds 3

} else {
    exit 1
}

# 19. Wait for export to complete using OCR template matching

# Wait a bit more before starting monitoring
Start-Sleep -Seconds 2

while ($true) {
    # Lấy vị trí và kích thước cửa sổ CapCut (full window)
    $rect = New-Object Win32+RECT
    [Win32]::GetWindowRect($capcutWindow.MainWindowHandle, [ref]$rect)
    $Xwin = $rect.Left
    $Ywin = $rect.Top
    $Width = 1280
    $Height = 720
    # Chụp full cửa sổ CapCut
    Add-Type -AssemblyName System.Drawing
    $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.CopyFromScreen($Xwin, $Ywin, 0, 0, $bitmap.Size)
    $filePath = Join-Path $PSScriptRoot "..\automation\img\capcut_fullwindow.png"
    $filePath = [System.IO.Path]::GetFullPath($filePath)
    $bitmap.Save($filePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bitmap.Dispose()
    
    # Lấy đường dẫn thư mục template
    $templateDir = Join-Path $PSScriptRoot "..\automation\check_export_complete"
    $templateDir = [System.IO.Path]::GetFullPath($templateDir)
    $sourcePath = $filePath
    $url = $ApiUrl
    
    # Kiểm tra xem thư mục template có tồn tại không
    if (-not (Test-Path $templateDir)) {
        break
    }
    
    # Lấy tất cả file ảnh trong thư mục template
    $templateFiles = Get-ChildItem -Path $templateDir -Filter "*.png" | Where-Object { $_.Name -ne "capcut_fullwindow.png" }
    
    if ($templateFiles.Count -eq 0) {
        break
    }
    
    
    # Biến để kiểm tra xem có template nào match không
    $anyTemplateMatched = $false
    
    # So sánh với từng template
    foreach ($templateFile in $templateFiles) {
        $templatePath = $templateFile.FullName      
        
        # Gửi ảnh lên server bằng curl.exe (form-data)
        $curlCmd = "curl.exe -X POST -F `"template=@$templatePath`" -F `"source=@$sourcePath`" $url"
        $response = Invoke-Expression $curlCmd
        
        # Parse JSON response
        $json = $null
        try { 
            $json = $response | ConvertFrom-Json 
        } catch {
            continue
        }
        
        if ($json -and $json.matches -is [System.Collections.IEnumerable] -and $json.matches.Count -gt 0) {
            $anyTemplateMatched = $true
            break  # Nếu có match với bất kỳ template nào thì thoát vòng lặp
        }
    }
    
    # Nếu không có template nào match thì export đã thành công
    if (-not $anyTemplateMatched) {
        break
    }
    
}


Start-Sleep -Seconds 2
# 20. Close CapCut after completing all steps
try {
    # Get all CapCut processes
    $capcutProcs = Get-Process | Where-Object { $_.ProcessName -like "*capcut*" -or $_.ProcessName -like "*CapCut*" }
    
    if ($capcutProcs.Count -gt 0) {
        
        foreach ($proc in $capcutProcs) {
            try {
                
                # Try graceful close first
                $proc.CloseMainWindow() | Out-Null
                Start-Sleep -Milliseconds 1000
                
                # Check if process is still running
                if (-not $proc.HasExited) {
                    $proc.Kill() | Out-Null
                }
            } catch {
                Write-Host "❌ Failed to close CapCut process ID: $($proc.Id) - $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    }
} catch {
    Write-Host "❌ Error during CapCut closing operation: $($_.Exception.Message)" -ForegroundColor Red
}



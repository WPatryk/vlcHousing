param(
    [switch]$IsDryRun
)

$languageIdleWaitSeconds = 600
$languageMinimumIdleMilliseconds = 600000

if (-not $IsDryRun) {
    Start-Sleep -Seconds $languageIdleWaitSeconds
}

try {
    Add-Type @"
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class LanguageRunIdle {
    [StructLayout(LayoutKind.Sequential)]
    public struct LastInput { public uint Size; public uint Tick; }
    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetLastInputInfo(ref LastInput input);
    public static uint Milliseconds() {
        var input = new LastInput();
        input.Size = (uint)Marshal.SizeOf(input);
        if (!GetLastInputInfo(ref input)) throw new Win32Exception();
        return unchecked((uint)Environment.TickCount - input.Tick);
    }
}
"@
    $languageIdleMilliseconds = [LanguageRunIdle]::Milliseconds()
    $isIdleLongEnough = $languageIdleMilliseconds -ge $languageMinimumIdleMilliseconds

    if ($IsDryRun) {
        [pscustomobject]@{
            IsDryRun = $true
            IdleMilliseconds = $languageIdleMilliseconds
            RequiredIdleMilliseconds = $languageMinimumIdleMilliseconds
            WouldSuspend = $isIdleLongEnough
        }
        return
    }

    if ($isIdleLongEnough) {
        Add-Type -AssemblyName System.Windows.Forms
        $isSuspended = [System.Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false)
        if (-not $isSuspended) { Write-Warning 'Windows did not accept the sleep request.' }
    }
}
catch {
    Write-Warning 'Could not verify idle state or suspend safely. The PC was not deliberately forced to sleep.'
}


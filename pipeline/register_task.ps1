# Task-04: 一键注册 / 查看 / 删除本地每日抓取任务
#
# 时区说明：
#   北京时间 (UTC+8) 06:30  ->  本机系统时区为 UTC+8 时使用 -Time '06:30'
#   东京时间 (UTC+9) 07:30  ->  若系统时区为 UTC+9，需传 -Time '07:30' 才对应北京时间 06:30
# 任务按“本机本地时间”触发，请按系统时区换算。
#
# 用法（在 PowerShell 中）：
#   .\pipeline\register_task.ps1 -Action Create
#   .\pipeline\register_task.ps1 -Action Query
#   .\pipeline\register_task.ps1 -Action Delete

param(
    [ValidateSet('Create', 'Query', 'Delete')]
    [string]$Action = 'Create',
    [string]$TaskName = 'FrontierDaily-0630',
    [string]$Time = '06:30'
)

$ErrorActionPreference = 'Stop'
$bat = 'E:\Joker\pipeline\run_daily.bat'
$workDir = 'E:\Joker'

switch ($Action) {
    'Create' {
        if (-not (Test-Path -LiteralPath $bat)) {
            throw "找不到入口脚本：$bat"
        }
        $trigger = New-ScheduledTaskTrigger -Daily -At $Time
        $taskAction = New-ScheduledTaskAction -Execute $bat -WorkingDirectory $workDir
        $principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
        Register-ScheduledTask -TaskName $TaskName -Trigger $trigger -Action $taskAction -Principal $principal -Settings $settings -Description '前沿日报：每日抓取、加工并推送到 GitHub' -Force | Out-Null
        Write-Host "已注册任务 $TaskName，每天本机时间 $Time 运行 $bat"
        Write-Host "查看：schtasks /query /tn $TaskName /v /fo LIST"
    }
    'Query' {
        Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue | Format-List TaskName, State, Triggers, Actions
        schtasks /query /tn $TaskName /v /fo LIST 2>$null
    }
    'Delete' {
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
        Write-Host "已删除任务 $TaskName"
    }
}

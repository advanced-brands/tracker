@echo off
setlocal

net session >nul 2>&1
if errorlevel 1 (
  echo Administrator privileges are required.
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

sc.exe stop BeaconRecoveryAgent >nul 2>&1
sc.exe delete BeaconRecoveryAgent >nul 2>&1

set "INSTALL_DIR=%ProgramFiles%\BeaconRecoveryAgent"
if exist "%INSTALL_DIR%" rmdir /S /Q "%INSTALL_DIR%"

echo Beacon Recovery Agent removed.
endlocal

@echo off
setlocal

net session >nul 2>&1
if errorlevel 1 (
  echo Administrator privileges are required.
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

set "INSTALL_DIR=%ProgramFiles%\BeaconRecoveryAgent"
set "SOURCE_EXE=%~dp0Agent.exe"

if not exist "%SOURCE_EXE%" (
  if exist "%~dp0agent.cpp" (
    echo Building Agent.exe...
    where cl.exe >nul 2>&1
    if not errorlevel 1 (
      cl.exe /nologo /EHsc /std:c++17 /W4 "%~dp0agent.cpp" /Fe:"%~dp0Agent.exe" /link ws2_32.lib advapi32.lib
    ) else (
      where g++.exe >nul 2>&1
      if not errorlevel 1 (
        g++ -std=c++17 -O2 -static "%~dp0agent.cpp" -lws2_32 -ladvapi32 -o "%~dp0Agent.exe"
      ) else (
        echo No C++ compiler found. Install Visual Studio Build Tools, then run this installer again.
        exit /b 1
      )
    )
  )
)

if not exist "%SOURCE_EXE%" (
  echo Agent.exe was not found and could not be built.
  exit /b 1
)

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
copy /Y "%SOURCE_EXE%" "%INSTALL_DIR%\Agent.exe" >nul

sc.exe stop BeaconRecoveryAgent >nul 2>&1
sc.exe delete BeaconRecoveryAgent >nul 2>&1
sc.exe create BeaconRecoveryAgent binPath= "\"%INSTALL_DIR%\Agent.exe\"" start= auto DisplayName= "Beacon Recovery Agent" >nul
if errorlevel 1 (
  echo Failed to create the Beacon Recovery Agent Windows service.
  exit /b 1
)

sc.exe description BeaconRecoveryAgent "Local loopback status agent for the Beacon Recovery portal." >nul
sc.exe failure BeaconRecoveryAgent reset= 30 actions= restart/5000/restart/5000/restart/5000 >nul
sc.exe start BeaconRecoveryAgent

echo.
echo Beacon Recovery Agent installed.
echo Status endpoint: http://127.0.0.1:47831/health
endlocal

@echo off
setlocal
set "ELECTRON_RUN_AS_NODE="
pushd "%~dp0"
call npm.cmd start
popd
endlocal

@echo off
echo Starting local server for Battle of Bros...
start "" "index.html"
python -m http.server 8080
pause

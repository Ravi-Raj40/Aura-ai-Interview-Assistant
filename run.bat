@echo off
title AURA AI Interview Simulator
echo ==========================================
echo Starting AURA AI Interview Assistant Server...
echo ==========================================
echo.
echo Launching browser at http://localhost:8000/ ...
start "" "http://localhost:8000/"
echo.
echo Server active on port 8000. Keep this window open while practicing.
echo To close, press Ctrl+C or close this console.
echo.
python -m http.server 8000

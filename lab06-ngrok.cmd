@echo off
echo This starts a public ngrok link to FET Studio. Press Ctrl+C to stop sharing.
"%~dp0lab06.cmd" --ngrok %*

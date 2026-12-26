@echo off
cd /d "%~dp0"
start "" http://127.0.0.1:4820/
node tool\serve.mjs dist 4820

@echo off
setlocal EnableDelayedExpansion

set "ROOT=%~dp0"
set "BE=%ROOT%ktx-backend"
set "FE_ADMIN=%ROOT%ktx-admin-frontend"
set "FE_STUDENT=%ROOT%ktx-student-frontend"
set "DEV=%ROOT%.dev"
set "PGHOME=%DEV%\pgsql"
set "PGDATA=%DEV%\pgdata"
set "STATE=%DEV%\state.bat"
set "PG_URL=https://get.enterprisedb.com/postgresql/postgresql-16.14-1-windows-x64-binaries.zip"
set "CURL=%SystemRoot%\System32\curl.exe"
set "TAR=%SystemRoot%\System32\tar.exe"
set "SERVICES=auth-service:8081 student-service:8082 room-service:8083 contract-service:8084 billing-service:8085"
set "RESERVED=8761 8081 8082 8083 8084 8085"

if /i "%~1"=="stop" goto :stop

if not exist "%DEV%" mkdir "%DEV%"

set "PG_MODE="
set "DB_PORT="
set "GW_PORT="
set "ADMIN_PORT="
set "STUDENT_PORT="
if exist "%STATE%" call "%STATE%"
set "OLD_PG_MODE=!PG_MODE!"
set "OLD_DB_PORT=!DB_PORT!"
set "PG_MODE="
set "DB_PORT="

echo [1/7] Khoi dong PostgreSQL...
if /i "%~1"=="docker" (
    set "PG_MODE=docker"
    goto :pg_docker
)

set "PG_MODE=portable"
if not exist "%PGHOME%\bin\pg_ctl.exe" (
    echo   Chua co PostgreSQL portable, dang tai ve khoang 325 MB...
    "%CURL%" -L --fail --retry 3 -o "%DEV%\pgsql.zip" "%PG_URL%"
    if errorlevel 1 (
        echo   [x] Tai PostgreSQL that bai. Kiem tra ket noi mang roi chay lai.
        del "%DEV%\pgsql.zip" >nul 2>&1
        pause
        exit /b 1
    )
    echo   Dang giai nen...
    "%TAR%" -xf "%DEV%\pgsql.zip" -C "%DEV%"
    if errorlevel 1 (
        echo   [x] Giai nen PostgreSQL that bai.
        del "%DEV%\pgsql.zip" >nul 2>&1
        rmdir /s /q "%PGHOME%" >nul 2>&1
        pause
        exit /b 1
    )
    del "%DEV%\pgsql.zip" >nul 2>&1
)
if not exist "%PGHOME%\bin\pg_ctl.exe" (
    echo   [x] Khong tim thay pg_ctl.exe sau khi giai nen.
    pause
    exit /b 1
)

if not exist "%PGDATA%" (
    echo   Khoi tao du lieu PostgreSQL...
    <nul set /p "=postgres" >"%DEV%\pgpass.tmp"
    "%PGHOME%\bin\initdb.exe" -D "%PGDATA%" -U postgres --pwfile="%DEV%\pgpass.tmp" -A scram-sha-256 -E UTF8 --locale=C
    set "_rc=!errorlevel!"
    del "%DEV%\pgpass.tmp" >nul 2>&1
    del "%DEV%\init.done" >nul 2>&1
    if not "!_rc!"=="0" (
        echo   [x] initdb that bai.
        rmdir /s /q "%PGDATA%" >nul 2>&1
        pause
        exit /b 1
    )
)

"%PGHOME%\bin\pg_ctl.exe" status -D "%PGDATA%" >nul 2>&1
if not errorlevel 1 goto :pg_reuse

call :free_port DB_PORT 5432
echo   Khoi dong PostgreSQL o cong !DB_PORT!...
"%PGHOME%\bin\pg_ctl.exe" -D "%PGDATA%" -o "-p !DB_PORT!" -l "%DEV%\pg.log" -w start
if errorlevel 1 (
    echo   [x] Khong khoi dong duoc PostgreSQL. Xem log: %DEV%\pg.log
    pause
    exit /b 1
)
goto :pg_init

:pg_reuse
set "DB_PORT="
if /i "!OLD_PG_MODE!"=="portable" if defined OLD_DB_PORT set "DB_PORT=!OLD_DB_PORT!"
if not defined DB_PORT for /f "usebackq skip=3 tokens=1" %%L in ("%PGDATA%\postmaster.pid") do if not defined DB_PORT set "DB_PORT=%%L"
if not defined DB_PORT set "DB_PORT=5432"
echo   PostgreSQL dang chay o cong !DB_PORT!, dung lai.

:pg_init
if exist "%DEV%\init.done" goto :pg_done
echo   Tao database tu init.sql...
set "PGPASSWORD=postgres"
"%PGHOME%\bin\psql.exe" -h localhost -p !DB_PORT! -U postgres -f "%BE%\docker\postgres\init.sql"
set "_rc=!errorlevel!"
set "PGPASSWORD="
if not "!_rc!"=="0" (
    echo   [x] Chay init.sql that bai.
    pause
    exit /b 1
)
> "%DEV%\init.done" echo ok
goto :pg_done

:pg_docker
echo   Docker kha dung, dung docker compose...
docker compose -f "%BE%\docker-compose.yml" up -d
if errorlevel 1 (
    echo   [x] docker compose that bai.
    pause
    exit /b 1
)
set "DB_PORT=5432"
call :wait_port 5432 PostgreSQL

:pg_done

echo [2/7] Build backend (mvnw install -DskipTests)...
pushd "%BE%"
call "%BE%\mvnw.cmd" -q -DskipTests install
if errorlevel 1 (
    echo   [x] Build backend that bai.
    popd
    pause
    exit /b 1
)
popd

echo [3/7] Khoi dong discovery-server...
call :is_listening 8761
if not errorlevel 1 (
    echo   discovery-server dang chay o cong 8761, dung lai.
) else (
    start "KTX discovery-server" /D "%BE%" cmd /k call "%BE%\mvnw.cmd" -pl discovery-server spring-boot:run
    call :wait_port 8761 discovery-server
)

echo [4/7] Khoi dong cac service...
for %%S in (%SERVICES%) do (
    for /f "tokens=1,2 delims=:" %%A in ("%%S") do (
        call :is_listening %%B
        if not errorlevel 1 (
            echo   %%A dang chay o cong %%B, dung lai.
        ) else (
            start "KTX %%A" /D "%BE%" cmd /k call "%BE%\mvnw.cmd" -pl %%A spring-boot:run
        )
    )
)

echo [5/7] Chon cong cho api-gateway va frontend...
set "GW_REUSE=0"
set "ADMIN_REUSE=0"
set "STUDENT_REUSE=0"
if defined GW_PORT (
    call :is_listening !GW_PORT!
    if not errorlevel 1 set "GW_REUSE=1"
)
if defined ADMIN_PORT (
    call :is_listening !ADMIN_PORT!
    if not errorlevel 1 set "ADMIN_REUSE=1"
)
if defined STUDENT_PORT (
    call :is_listening !STUDENT_PORT!
    if not errorlevel 1 set "STUDENT_REUSE=1"
)
if "!GW_REUSE!"=="0" (
    set "_start=8080"
    if defined GW_PORT set "_start=!GW_PORT!"
    call :free_port GW_PORT !_start!
)
set "RESERVED=!RESERVED! !GW_PORT!"
if "!ADMIN_REUSE!"=="0" (
    set "_start=5173"
    if defined ADMIN_PORT set "_start=!ADMIN_PORT!"
    call :free_port ADMIN_PORT !_start!
)
set "RESERVED=!RESERVED! !ADMIN_PORT!"
if "!STUDENT_REUSE!"=="0" (
    set "_start=5174"
    if defined STUDENT_PORT set "_start=!STUDENT_PORT!"
    call :free_port STUDENT_PORT !_start!
)
echo   Gateway cong !GW_PORT!, Admin cong !ADMIN_PORT!, Sinh vien cong !STUDENT_PORT!

echo [6/7] Khoi dong api-gateway...
if "!GW_REUSE!"=="1" (
    echo   api-gateway dang chay o cong !GW_PORT!, dung lai.
) else (
    start "KTX api-gateway" /D "%BE%" cmd /k call "%BE%\mvnw.cmd" -pl api-gateway spring-boot:run "-Dspring-boot.run.arguments=--server.port=!GW_PORT! --spring.cloud.gateway.server.webflux.globalcors.cors-configurations.[/**].allowed-origins[0]=http://localhost:!ADMIN_PORT! --spring.cloud.gateway.server.webflux.globalcors.cors-configurations.[/**].allowed-origins[1]=http://localhost:!STUDENT_PORT!"
)

echo [7/7] Khoi dong frontend...
call :start_fe "KTX admin-frontend" "%FE_ADMIN%" !ADMIN_PORT! !ADMIN_REUSE!
if errorlevel 1 (
    pause
    exit /b 1
)
call :start_fe "KTX student-frontend" "%FE_STUDENT%" !STUDENT_PORT! !STUDENT_REUSE!
if errorlevel 1 (
    pause
    exit /b 1
)

> "%STATE%" (
    echo set "PG_MODE=!PG_MODE!"
    echo set "DB_PORT=!DB_PORT!"
    echo set "GW_PORT=!GW_PORT!"
    echo set "ADMIN_PORT=!ADMIN_PORT!"
    echo set "STUDENT_PORT=!STUDENT_PORT!"
)

echo.
echo Cho frontend san sang...
call :wait_port !ADMIN_PORT! admin-frontend
call :wait_port !STUDENT_PORT! student-frontend
start "" http://localhost:!ADMIN_PORT!
start "" http://localhost:!STUDENT_PORT!

echo.
echo Da khoi dong tat ca:
echo   Eureka    http://localhost:8761
echo   Gateway   http://localhost:!GW_PORT!
echo   Quan ly   http://localhost:!ADMIN_PORT!
echo   Sinh vien http://localhost:!STUDENT_PORT!
echo   Postgres  localhost:!DB_PORT! [!PG_MODE!]
if "!PG_MODE!"=="docker" echo   pgAdmin   http://localhost:5050
echo Dung tat ca: dev.bat stop
echo.
pause
exit /b 0

:start_fe
if "%~4"=="1" (
    echo   %~1 dang chay o cong %~3, dung lai.
    exit /b 0
)
if not exist "%~2\.env" if exist "%~2\.env.example" copy "%~2\.env.example" "%~2\.env" >nul
if not exist "%~2\node_modules" (
    pushd "%~2"
    call bun install
    if errorlevel 1 (
        echo   [x] bun install that bai: %~2
        popd
        exit /b 1
    )
    popd
)
set "VITE_API_BASE_URL=http://localhost:!GW_PORT!/api"
start "%~1" /D "%~2" cmd /k bun run dev --port %~3 --strictPort
exit /b 0

:is_listening
netstat -ano | findstr /R /C:":%~1 .*LISTENING" >nul
exit /b %errorlevel%

:free_port
set "_p=%~2"
:free_loop
set "_busy=0"
call :is_listening !_p!
if not errorlevel 1 set "_busy=1"
for %%R in (%RESERVED%) do if "%%R"=="!_p!" set "_busy=1"
if "!_busy!"=="1" set /a "_p+=1" & goto :free_loop
set "%~1=!_p!"
exit /b 0

:wait_port
set /a "_tries=0"
:wait_loop
call :is_listening %~1
if not errorlevel 1 (
    echo   %~2 san sang.
    exit /b 0
)
set /a "_tries+=1"
if !_tries! geq 60 (
    echo   Het thoi gian cho %~2, tiep tuc...
    exit /b 0
)
ping -n 4 127.0.0.1 >nul
goto :wait_loop

:stop
echo Dung cac cua so KTX...
taskkill /F /T /FI "WINDOWTITLE eq KTX*" >nul 2>&1
set "PG_MODE="
set "DB_PORT="
set "GW_PORT="
set "ADMIN_PORT="
set "STUDENT_PORT="
if exist "%STATE%" call "%STATE%"
set "KILL_PORTS=8761 8081 8082 8083 8084 8085"
if defined GW_PORT set "KILL_PORTS=%KILL_PORTS% !GW_PORT!"
if defined ADMIN_PORT set "KILL_PORTS=%KILL_PORTS% !ADMIN_PORT!"
if defined STUDENT_PORT set "KILL_PORTS=%KILL_PORTS% !STUDENT_PORT!"
for %%P in (!KILL_PORTS!) do (
    for /f "tokens=5" %%I in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do taskkill /F /T /PID %%I >nul 2>&1
)
if /i "!PG_MODE!"=="docker" (
    docker compose -f "%BE%\docker-compose.yml" stop
) else (
    if exist "%PGHOME%\bin\pg_ctl.exe" (
        "%PGHOME%\bin\pg_ctl.exe" status -D "%PGDATA%" >nul 2>&1
        if not errorlevel 1 "%PGHOME%\bin\pg_ctl.exe" -D "%PGDATA%" -m fast stop
    )
)
echo Da dung.
exit /b 0

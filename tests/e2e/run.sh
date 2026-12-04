#!/usr/bin/env bash
# [GenAI Use] Prompt "I need repeatable order-completion tests for our React, Express, and MySQL app. Set up a fresh MySQL database for each 
# Playwright run using our existing schema. Make it possible for test fixtures to create two students in the same group with neither pickup confirmed. 
# Keep changes limited to database setup. Use a private socket, wait for MySQL to be ready, and clean up even if the tests fail. 
# I should be able to run it twice and verify the first run’s confirmations do not carry over."
# [GenAI Use] LLM Response Start
set -euo pipefail
cd "$(dirname "$0")/../.."

for program in mysqld mysql mysqladmin; do
    if ! command -v "$program" >/dev/null; then
        echo "Install MySQL Server and put mysqld, mysql, and mysqladmin on PATH." >&2
        exit 1
    fi
done

# Use a private data directory and socket. The app's normal database is untouched.
test_dir=$(mktemp -d /tmp/bruinbitez-e2e.XXXXXX)
export MYSQL_SOCKET_PATH="$test_dir/mysql.sock"
mysql_pid=
cleanup() {
    if [[ -n "$mysql_pid" ]]; then
        kill "$mysql_pid" 2>/dev/null || true
        wait "$mysql_pid" 2>/dev/null || true
    fi
    rm -rf "$test_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

mysqld --no-defaults --initialize-insecure --datadir="$test_dir/data" \
    >"$test_dir/mysql.log" 2>&1 || { cat "$test_dir/mysql.log" >&2; exit 1; }
mysqld --no-defaults --datadir="$test_dir/data" --socket="$MYSQL_SOCKET_PATH" \
    --pid-file="$test_dir/mysql.pid" --skip-networking --mysqlx=OFF \
    >>"$test_dir/mysql.log" 2>&1 &
mysql_pid=$!

for ((attempt = 0; attempt < 60; attempt++)); do
    if mysqladmin --no-defaults --socket="$MYSQL_SOCKET_PATH" --user=root ping --silent; then
        break
    fi
    if ! kill -0 "$mysql_pid" 2>/dev/null; then
        break
    fi
    sleep 1
done

if ! mysqladmin --no-defaults --socket="$MYSQL_SOCKET_PATH" --user=root ping --silent; then
    cat "$test_dir/mysql.log" >&2
    exit 1
fi
mysql --no-defaults --socket="$MYSQL_SOCKET_PATH" --user=root < db/schema.sql

npx --no-install playwright test "$@"
# [GenAI Use] LLM Response End
# [GenAI Use] Reflection: I read through the code and feel this is exactly what I needed. I thought about what happens 
# if MySQL starts slowly, a test fails, or I run the suite twice. I checked that the runner waits for MySQL, uses a 
# fresh database, and cleans it up when it exits. 

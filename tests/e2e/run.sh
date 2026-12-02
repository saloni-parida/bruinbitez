#!/usr/bin/env bash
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

#!/usr/bin/env bash
set -euo pipefail
sql() { docker exec khatma-db psql -U postgres -v ON_ERROR_STOP=1 -Atq -c "$1"; }
owner=$(sql "select gen_random_uuid()")
operation=$(sql "select gen_random_uuid()")
logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT
sql "select public.khatma_create_once('Concurrent','Explicit key',array[1,2,3],'$owner','$operation')" > "$logs/first" 2> "$logs/first.err" & a=$!
sql "select public.khatma_create_once('Concurrent','Explicit key',array[3,2,1],'$owner','$operation')" > "$logs/second" 2> "$logs/second.err" & b=$!
first=0; second=0
wait "$a" || first=$?
wait "$b" || second=$?
if [[ "$first" != 0 || "$second" != 0 ]]; then
 cat "$logs/first.err" "$logs/second.err"
 exit 1
fi
test -s "$logs/first"
cmp "$logs/first" "$logs/second"
test "$(sql "select count(*) from khatma_private.requests where owner_token='$owner' and client_operation_id='$operation'")" = 1
test "$(sql "select count(*) from khatma_private.parts p join khatma_private.requests r on p.request_id=r.id where r.owner_token='$owner'")" = 3
sql "delete from khatma_private.requests where owner_token='$owner'"

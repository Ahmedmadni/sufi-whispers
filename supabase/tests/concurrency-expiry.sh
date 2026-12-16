#!/usr/bin/env bash
set -euo pipefail
sql() { docker exec khatma-db psql -U postgres -v ON_ERROR_STOP=1 -Atq -c "$1"; }
rid=$(sql "select public.khatma_create('test','concurrency',array[1,2,3],gen_random_uuid())")
sql "select public.khatma_claim('$rid',4,'first',gen_random_uuid())" > /tmp/khatma-first.log 2>&1 & a=$!
sql "select public.khatma_claim('$rid',4,'second',gen_random_uuid())" > /tmp/khatma-second.log 2>&1 & b=$!
first=0; second=0
wait "$a" || first=$?
wait "$b" || second=$?
if [[ "$first" == 0 && "$second" == 0 ]] || [[ "$first" != 0 && "$second" != 0 ]]; then
 cat /tmp/khatma-first.log /tmp/khatma-second.log
 exit 1
fi
test "$(sql "select count(*) from khatma_private.parts where request_id='$rid' and part=4")" = 1
# Two concurrent retries by the same capability must both succeed, with one row.
reader=$(sql "select gen_random_uuid()")
sql "select public.khatma_claim('$rid',5,'reader','$reader')" > /tmp/khatma-replay-first.log 2>&1 & a=$!
sql "select public.khatma_claim('$rid',5,'reader','$reader')" > /tmp/khatma-replay-second.log 2>&1 & b=$!
first=0; second=0
wait "$a" || first=$?
wait "$b" || second=$?
if [[ "$first" != 0 || "$second" != 0 ]]; then
 cat /tmp/khatma-replay-first.log /tmp/khatma-replay-second.log
 exit 1
fi
test "$(sql "select count(*) from khatma_private.parts where request_id='$rid' and part=5 and token='$reader'")" = 1
sql "select public.khatma_complete('$rid',5,'$reader')" > /tmp/khatma-complete-first.log 2>&1 & a=$!
sql "select public.khatma_complete('$rid',5,'$reader')" > /tmp/khatma-complete-second.log 2>&1 & b=$!
first=0; second=0
wait "$a" || first=$?
wait "$b" || second=$?
if [[ "$first" != 0 || "$second" != 0 ]]; then
 cat /tmp/khatma-complete-first.log /tmp/khatma-complete-second.log
 exit 1
fi
test "$(sql "select count(*) from khatma_private.parts where request_id='$rid' and part=5 and completed and token='$reader'")" = 1
sql "update khatma_private.requests set expires_at=now()-interval '1 second' where id='$rid'"
test "$(sql "select public.khatma_list('$rid')")" = '[]'
for i in $(seq 1 30); do
 if [[ "$(sql "select count(*) from khatma_private.requests where id='$rid'")" == 0 ]]; then
  test "$(sql "select count(*) from khatma_private.parts where request_id='$rid'")" = 0
  exit 0
 fi
 sleep 5
done
sql "select status,return_message from cron.job_run_details order by start_time desc limit 5"
exit 1

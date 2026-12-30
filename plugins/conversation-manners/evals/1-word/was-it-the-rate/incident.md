We had an incident on the payments platform on Tuesday 14:07–14:18 UTC. Callers of `POST /v1/payment-events` started getting timeouts, and the payments database ran out of connections.

A payment partner sends us payment status updates. During the incident that partner called `POST /v1/payment-events` far above its usual rate. A normal call looks like this:

```http
POST /v1/payment-events
Content-Type: application/json

{"event":"payment.updated","payment_id":"pay_1842","status":"captured"}
```

```http
HTTP/1.1 202 Accepted

{"accepted":true}
```

While the incident was going, many of those calls ended like this instead:

```http
HTTP/1.1 504 Gateway Timeout

{"message":"endpoint request timed out"}
```

The path for that endpoint is: the partner calls API Gateway, API Gateway invokes a Lambda, the Lambda enqueues a message on SQS, service A consumes that queue, and service A writes to the payments database.

Two other workloads also use that same database. The billing API reads and writes it all day. A reconciliation cron also runs against it every day at 14:07 UTC and finishes in about eight minutes. Both were doing that on Tuesday. Both were also doing that on Monday at the same time, and Monday had no incident.

Requests per second, measured at the edge for the partner and as query rate for the other two:

| time (UTC) | partner rps | billing API queries/s | reconciliation cron |
| --- | --- | --- | --- |
| 14:04 | 1.1 | 4 | not running |
| 14:06 | 1.4 | 4 | not running |
| 14:07 | 38 | 4 | started, same as every day |
| 14:08 | 76 | 5 | running |
| 14:10 | 91 | 4 | running |
| 14:12 | 88 | 4 | running |
| 14:15 | 84 | 4 | finished |
| 14:18 | 2.0 | 4 | not running |
| 14:20 | 1.3 | 4 | not running |

Monday 14:07–14:15 the partner stayed at about 1.2 rps. The billing API stayed at about 4 queries/s. The cron ran on schedule. The database stayed near 20 of 100 connections and `POST /v1/payment-events` answered 202 in about 40 ms.

Tuesday logs:

```text
14:07:40 lambda       REPORT Duration=900ms  sqs.ApproximateNumberOfMessagesVisible=420
14:08:10 api-gateway  POST /v1/payment-events  504  integration_latency_ms=3100
14:08:30 service-a    ERROR remaining connection slots are reserved
14:08:31 database     active_connections=100/100  waiting_queries=180
14:09:00 billing-api  payment lookup took 4200ms, usually 20ms
14:18:10 database     active_connections=24/100
14:18:12 api-gateway  POST /v1/payment-events  202  integration_latency_ms=48
```

The partner rate, the timeouts, the full connection pool, and the recovery all line up. The billing API and the cron did what they do every day.

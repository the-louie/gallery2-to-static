#!/bin/sh
# lanbilder uptime check (UPTIME-01, 2026-12-03): pings Healthchecks only when every part of the site
# answers; a failed part is reported at once with its name, a dead VM by the missing ping.
# Run as root every 5 min by lanbilder-uptime.timer. The ping URL is in /etc/lanbilder-uptime.env
# (HC_URL=https://hc.phetast.nu/ping/<uuid>, mode 600); it is never in the repo.
# Dry run without a ping: HC_URL= sh uptime.sh
SITE=${SITE:-lanbilder.se}
fail=""
bad() { fail="$fail$1
"; }
code() { curl -s -m 10 -o /dev/null -w '%{http_code}' "$@" 2>/dev/null; }

# 1 nginx: the public vhost on the address cloudflared forwards to
[ "$(code -H "Host: $SITE" http://127.0.0.1/)" = 200 ] || bad "nginx: / on the $SITE vhost is not 200"
[ "$(code -H "Host: $SITE" http://127.0.0.1/data/index.json)" = 200 ] || bad "nginx: /data/index.json is not 200"
# 2 the admin service (view counts, admin API)
curl -s -m 10 http://127.0.0.1:3100/healthz 2>/dev/null | grep -q '"ok":true' || bad "lanbilder-admin: /healthz does not answer ok"
# 3 the tunnel: the service, and one request the whole way round through Cloudflare
systemctl is-active --quiet cloudflared || bad "cloudflared: service not active"
[ "$(code --retry 2 --retry-delay 5 "https://$SITE/data/index.json")" = 200 ] || bad "tunnel: https://$SITE/data/index.json is not 200 from outside"
# 4 the nightly run: timer armed, last run ok
systemctl is-active --quiet lanbilder-nightly.timer || bad "nightly: timer not active"
[ "$(systemctl show lanbilder-nightly.service -p Result --value)" = success ] || bad "nightly: last run failed"

if [ -z "$fail" ]; then
    [ -n "$HC_URL" ] && curl -fsS -m 10 --retry 2 -o /dev/null "$HC_URL"
    exit 0
fi
printf '%s' "$fail" >&2
[ -n "$HC_URL" ] && printf '%s' "$fail" | curl -fsS -m 10 --retry 2 -o /dev/null --data-binary @- "$HC_URL/fail"
exit 1

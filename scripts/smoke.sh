#!/bin/sh
# Production smoke and safety checks. Usage: sh scripts/smoke.sh [base-url]
B=${1:-https://orvanta-blush.vercel.app}; fail=0
check() { got=$(curl -s -m 60 -o /dev/null -w '%{http_code}' "$B$2"); [ "$got" = "$1" ] && echo "ok   $got $2" || { echo "FAIL $got (want $1) $2"; fail=1; }; }
for p in / /about /privacy /terms /cookies /contact /data-attribution /methods /licenses /research /library /sitemap.xml /robots.txt /manifest.json /sw.js; do check 200 "$p"; done
for p in /account /auth/sign-in /explore; do check 307 "$p"; done
# switched-off features
check 404 "/api/news?topic=fire"; check 404 "/api/chronicle?date=2026-12-01"
# input validation
check 400 "/api/around?type=hospital&lat=999&lon=0&km=5"; check 400 "/api/disasters?start=x&end=y"; check 400 "/api/places?lang=xx"
check 400 "/api/event?id=../../etc/passwd"
for u in "/api/temperature" "/api/earthquakes" "/api/events" "/api/space" "/api/geocode?q=Samarkand" "/api/met?lat=41.31&lon=69.28" "/api/places?lang=en"; do check 200 "$u"; done
h=$(curl -sI "$B/")
for k in content-security-policy strict-transport-security x-content-type-options x-frame-options referrer-policy permissions-policy; do echo "$h" | grep -qi "^$k:" && echo "ok   header $k" || { echo "FAIL header $k"; fail=1; }; done
echo "$h" | grep -i '^content-security-policy' | grep -q "nonce-" || { echo "FAIL no script nonce"; fail=1; }
curl -s "$B/contact" | grep -q "mailto:" && echo "ok   contact link" || { echo "FAIL contact link"; fail=1; }
exit $fail

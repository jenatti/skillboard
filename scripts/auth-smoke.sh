#!/usr/bin/env bash
set -e

API=http://localhost:3001
EMAIL="test+$RANDOM@example.com"
PASS="P@ssw0rd!"
CJ=cookies.txt

echo "Register"
curl -sf -c $CJ -b $CJ -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"orgName\":\"Smoke Org\"}" \
  $API/auth/register >/dev/null || { echo "register failed"; exit 1; }

echo "Login"
LOGIN=$(curl -sf -c $CJ -b $CJ -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}" $API/auth/login) || { echo "login failed"; exit 1; }

ACCESS=$(echo "$LOGIN" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);console.log(j.accessToken||'');}catch{}})")
if [ -n "$ACCESS" ]; then
  echo "Me (bearer)"
  curl -sf -H "Authorization: Bearer $ACCESS" $API/auth/me >/dev/null || { echo "me bearer failed"; exit 1; }
else
  echo "Me (cookie)"
  curl -sf -b $CJ $API/auth/me >/dev/null || { echo "me cookie failed"; exit 1; }
fi

echo "Refresh"
curl -sf -X POST -c $CJ -b $CJ $API/auth/refresh >/dev/null || { echo "refresh failed"; exit 1; }

echo "Logout"
curl -sf -X POST -b $CJ -c $CJ $API/auth/logout >/dev/null || { echo "logout failed"; exit 1; }

echo "Post-logout refresh should fail"
curl -s -o /dev/null -w "%{http_code}" -b $CJ $API/auth/refresh | grep -qE "401|403" || { echo "refresh did not fail"; exit 1; }

echo "All good ✅"
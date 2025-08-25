#!/usr/bin/env bash
set -euo pipefail

# =========================
# Config (override via env)
# =========================
API="${API:-http://localhost:3001}"           # or http://localhost:3000/api
MAILHOG="${MAILHOG:-http://localhost:8026}"   # MailHog UI/API
EMAIL="${EMAIL:-test+$RANDOM@example.com}"
PASS="${PASS:-P@ssw0rd!}"
ORG="${ORG:-Smoke Org}"
CJ="${CJ:-cookies.txt}"

cleanup() { rm -f "$CJ" login.out >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "API: $API"
echo "MAILHOG: $MAILHOG"
echo "EMAIL: $EMAIL"
echo

jcurl() { curl -sf -H "Content-Type: application/json" "$@"; }

# =============
# 1) Register
# =============
echo "Register"
jcurl -c "$CJ" -b "$CJ" -X POST "$API/auth/register" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"orgName\":\"$ORG\"}" >/dev/null

# ===========================
# 2) Login (with auto-verify)
# ===========================
echo "Login"
LOGIN_STATUS=$(curl -s -o login.out -w "%{http_code}" -c "$CJ" -b "$CJ" -H "Content-Type: application/json" \
  -X POST "$API/auth/login" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")

if ! echo "$LOGIN_STATUS" | grep -qE "200|201"; then
  if grep -qi "verify" login.out; then
    echo "Email verification required — fetching verify link from MailHog..."
    # Pull messages (scan all; decode quoted-printable/base64; find /verify?token=)
    MSGS="$(curl -sf "$MAILHOG/api/v2/messages")" || { echo "MailHog not reachable"; exit 1; }

    VERIFY_URL=$(node -e "
      function qpDecode(s=''){ try{ s=s.replace(/=\r?\n/g,''); return s.replace(/=([A-Fa-f0-9]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16))); }catch{ return s||''; } }
      function decodeBody(body='', enc=''){ enc=(enc||'').toLowerCase(); if(enc==='base64'){ try{ return Buffer.from(body,'base64').toString('utf8'); }catch{} } if(enc.includes('quoted-printable')) return qpDecode(body); return body||''; }
      function urls(t=''){ const m=t.match(/https?:\/\/[^\s\"'<>]+/g); return m||[]; }
      const target=(process.env.EMAIL||'').toLowerCase();
      let raw=''; process.stdin.on('data',d=>raw+=d).on('end',()=>{
        try{
          const j=JSON.parse(raw);
          for(const it of (j.items||[])){
            const to=(it.To||[]).map(t=>t.Mailbox+'@'+t.Domain).map(s=>s.toLowerCase());
            if(!(to.includes(target) || (it.Content?.Body||'').toLowerCase().includes(target))) continue;
            const enc=(it.Content?.Headers?.['Content-Transfer-Encoding']||[''])[0]||'';
            const parts=[ decodeBody(it.Content?.Body||'', enc) ];
            if(it.MIME?.Parts){ for(const p of it.MIME.Parts){ const e=(p.Headers?.['Content-Transfer-Encoding']||[''])[0]||''; parts.push(decodeBody(p.Body||'', e)); } }
            const blob=parts.join('\n');
            const u=urls(blob).find(u=>u.toLowerCase().includes('/verify') && u.toLowerCase().includes('token='));
            if(u){ console.log(u); return; }
          }
        }catch(e){}
        process.exit(1);
      });
    " <<<"$MSGS" EMAIL="$EMAIL") || { echo "Could not find verify link for $EMAIL in MailHog"; exit 1; }

    VTOKEN=$(node -e "const u=process.argv[1];const m=u.match(/[?&]token=([^&]+)/); if(m) console.log(m[1]); else process.exit(1)" "$VERIFY_URL") \
      || { echo "No token found in verify URL"; exit 1; }

    echo "Verifying..."
    # Try GET first, then POST variant
    curl -sf -X GET "$API/auth/verify?token=$VTOKEN" -b "$CJ" -c "$CJ" >/dev/null || \
    jcurl -c "$CJ" -b "$CJ" -X POST "$API/auth/verify" -d "{\"token\":\"$VTOKEN\"}" >/dev/null || \
    { echo "Verify call failed"; exit 1; }

    echo "Retry login after verify"
    LOGIN_STATUS=$(curl -s -o login.out -w "%{http_code}" -c "$CJ" -b "$CJ" -H "Content-Type: application/json" \
      -X POST "$API/auth/login" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
    if ! echo "$LOGIN_STATUS" | grep -qE "200|201"; then
      echo "Login failed after verify"; cat login.out; exit 1;
    fi
  else
    echo "Login failed"; cat login.out; exit 1;
  fi
fi

LOGIN="$(cat login.out)"
ACCESS="$(echo "$LOGIN" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);console.log(j.accessToken||'');}catch{}})")"

# ============
# 3) /auth/me
# ============
if [ -n "$ACCESS" ]; then
  echo "Me (bearer)"
  curl -sf -H "Authorization: Bearer $ACCESS" "$API/auth/me" >/dev/null || { echo "me bearer failed"; exit 1; }
else
  echo "Me (cookie)"
  curl -sf -b "$CJ" "$API/auth/me" >/dev/null || { echo "me cookie failed"; exit 1; }
fi

# ==========================
# 4) Refresh + Logout checks
# ==========================
echo "Refresh"
curl -sf -X POST -c "$CJ" -b "$CJ" "$API/auth/refresh" >/dev/null || { echo "refresh failed"; exit 1; }

echo "Logout"
curl -sf -X POST -c "$CJ" -b "$CJ" "$API/auth/logout"  >/dev/null || { echo "logout failed"; exit 1; }

echo "Post-logout refresh should fail"
curl -s -o /dev/null -w "%{http_code}" -b "$CJ" "$API/auth/refresh" | grep -qE "401|403" || { echo "refresh did not fail"; exit 1; }

echo "All good ✅"
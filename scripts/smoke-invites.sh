#!/usr/bin/env bash
set -euo pipefail

# Config (override by exporting before running)
API="${API:-http://localhost:3000/api}"     # or http://localhost:3001
MAILHOG="${MAILHOG:-http://localhost:8026}"
OWNER_EMAIL="owner+$RANDOM@example.com"
INVITEE_EMAIL="invitee+$RANDOM@example.com"
PASS="P@ssw0rd!"
ORG_NAME="Invite Smoke Org"
CJ_OWNER="${CJ_OWNER:-owner.cookies.txt}"
CJ_INVITEE="${CJ_INVITEE:-invitee.cookies.txt}"

echo "API: $API"
echo "MAILHOG: $MAILHOG"
echo "Owner:   $OWNER_EMAIL"
echo "Invitee: $INVITEE_EMAIL"
echo

cleanup() {
  rm -f "$CJ_OWNER" "$CJ_INVITEE" || true
}
trap cleanup EXIT

# Helper: curl JSON with sane defaults
jcurl() {
  curl -sf -H "Content-Type: application/json" "$@"
}

# 1) Register OWNER (creates org) and login
echo "==> Register OWNER & create org"
jcurl -c "$CJ_OWNER" -b "$CJ_OWNER" -X POST "$API/auth/register" \
  -d "{\"email\":\"$OWNER_EMAIL\",\"password\":\"$PASS\",\"orgName\":\"$ORG_NAME\"}" >/dev/null

echo "==> Login OWNER"
jcurl -c "$CJ_OWNER" -b "$CJ_OWNER" -X POST "$API/auth/login" \
  -d "{\"email\":\"$OWNER_EMAIL\",\"password\":\"$PASS\"}" >/dev/null

echo "==> Fetch ORG_ID from /auth/me"
ME_JSON=$(curl -sf -b "$CJ_OWNER" "$API/auth/me")
ORG_ID=$(node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{
  try{
    const j=JSON.parse(s);
    // try common shapes: memberships[0].orgId or j.org?.id
    const m=j.memberships || j.members || [];
    if(m.length && m[0].orgId){ console.log(m[0].orgId); return; }
    if(j.org && j.org.id){ console.log(j.org.id); return; }
  }catch(e){}
  process.exit(1);
});' <<<"$ME_JSON") || { echo "Could not derive ORG_ID from /auth/me"; exit 1; }
echo "ORG_ID: $ORG_ID"

# 2) OWNER sends invite
echo "==> OWNER creates invite for $INVITEE_EMAIL"
jcurl -b "$CJ_OWNER" -X POST "$API/orgs/$ORG_ID/invites" \
  -d "{\"email\":\"$INVITEE_EMAIL\",\"role\":\"MEMBER\"}" >/dev/null

# 3) Poll MailHog for the invite email and extract accept link
echo "==> Waiting for invite email in MailHog (scan all messages)..."
INVITE_URL=""
for i in {1..45}; do
  MSGS=$(curl -sf "$MAILHOG/api/v2/messages" || true)

  INVITE_URL=$(node -e "
    function qpDecode(str=''){
      try{
        str = str.replace(/=\\r?\\n/g,'');              // soft breaks
        return str.replace(/=([A-Fa-f0-9]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
      }catch{ return str||''; }
    }
    function decodePartBody(body='', enc=''){
      enc = (enc||'').toLowerCase();
      if (enc === 'base64') {
        try { return Buffer.from(body,'base64').toString('utf8'); } catch { return body||''; }
      }
      if (enc.includes('quoted-printable')) return qpDecode(body||'');
      return body||'';
    }
    function extractUrls(text=''){
      const re=/https?:\\/\\/[^\\s\"'<>]+/g;
      return text.match(re)||[];
    }

    const target=(process.env.TARGET||'').toLowerCase();
    let s=''; process.stdin.on('data',d=>s+=d).on('end',()=>{
      try{
        const j=JSON.parse(s);
        const items=(j.items||[]);
        // Scan newest first
        for(let idx=0; idx<items.length; idx++){
          const it=items[idx];
          const tos=(it.To||[]).map(t=>(t.Mailbox+'@'+t.Domain).toLowerCase());
          // Accept message even if To isn't populated with full email; fallback to body scan
          const toMatches = target && tos.includes(target);

          const parts=[];
          // Plain body + encoding awareness
          const bodyEnc = (it.Content?.Headers?.['Content-Transfer-Encoding']||[''])[0]||'';
          parts.push(decodePartBody(it.Content?.Body||'', bodyEnc));
          // MIME parts
          if (it.MIME?.Parts) {
            for (const p of it.MIME.Parts) {
              const enc=(p.Headers?.['Content-Transfer-Encoding']||[''])[0]||'';
              parts.push(decodePartBody(p.Body||'', enc));
            }
          }
          const blob = parts.join('\\n');
          const urls = extractUrls(blob);
          const candidate = urls.find(u=>{
            const low=u.toLowerCase();
            const hostOk = low.includes('localhost:3000') || low.includes('127.0.0.1:3000');
            const pathOk = (low.includes('/invite')||low.includes('/invites')) && low.includes('accept');
            const hasToken = low.includes('token=' ) || low.includes('invitetoken=');
            // Require either explicit recipient match OR the body clearly looks like our invite
            return hostOk && pathOk && hasToken && (toMatches || blob.toLowerCase().includes(target));
          });
          if (candidate) { console.log(candidate); return; }
        }
      }catch(e){}
      process.exit(1);
    });
  " <<<"$MSGS" TARGET="$INVITEE_EMAIL") && break || true

  sleep 1
done

if [ -z "$INVITE_URL" ]; then
  echo "Invite email not found (or link not matched) for $INVITEE_EMAIL after 45s."
  echo "Dumping latest message (decoded preview) for debugging:"
  curl -sf "$MAILHOG/api/v2/messages" | node -e "
    function qpDecode(str=''){ try{ str=str.replace(/=\\r?\\n/g,''); return str.replace(/=([A-Fa-f0-9]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16))); }catch{ return str||''; } }
    function decodePartBody(body='', enc=''){ enc=(enc||'').toLowerCase(); if(enc==='base64'){ try{ return Buffer.from(body,'base64').toString('utf8'); }catch{} } if(enc.includes('quoted-printable')) return qpDecode(body||''); return body||''; }
    let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{
      try{
        const j=JSON.parse(s); const it=(j.items||[])[0]||{};
        console.log('To:', (it.To||[]).map(t=>t.Mailbox+'@'+t.Domain).join(', '));
        console.log('Subject:', (it.Content?.Headers?.Subject||[''])[0]);
        const enc=(it.Content?.Headers?.['Content-Transfer-Encoding']||[''])[0]||'';
        let text=decodePartBody(it.Content?.Body||'', enc);
        console.log('Body preview:', text.slice(0,400).replace(/\\n/g,' '));
        if (it.MIME?.Parts) {
          for (const p of it.MIME.Parts) {
            const penc=(p.Headers?.['Content-Transfer-Encoding']||[''])[0]||'';
            const body=decodePartBody(p.Body||'', penc);
            console.log('Part preview:', body.slice(0,400).replace(/\\n/g,' '));
          }
        }
      }catch(e){ console.log('Failed to parse messages JSON'); }
    });
  "
  exit 1
fi

echo "Invite URL: $INVITE_URL"

# Extract the token from the URL
TOKEN=$(node -e 'const u=process.argv[1];const m=u.match(/[?&]token=([^&]+)/); if(m){console.log(m[1])} else process.exit(1)' "$INVITE_URL") \
  || { echo "Failed to parse token from invite URL"; exit 1; }

# 4) Invitee registers (or logs in) and accepts invite
echo "==> Register INVITEE (or login if already exists)"
# Try register; if 409/400, fall back to login
if ! jcurl -c "$CJ_INVITEE" -b "$CJ_INVITEE" -X POST "$API/auth/register" \
     -d "{\"email\":\"$INVITEE_EMAIL\",\"password\":\"$PASS\"}" >/dev/null 2>/dev/null; then
  jcurl -c "$CJ_INVITEE" -b "$CJ_INVITEE" -X POST "$API/auth/login" \
     -d "{\"email\":\"$INVITEE_EMAIL\",\"password\":\"$PASS\"}" >/dev/null
fi

echo "==> INVITEE accepts invite"
jcurl -c "$CJ_INVITEE" -b "$CJ_INVITEE" -X POST "$API/invites/accept" \
  -d "{\"token\":\"$TOKEN\"}" >/dev/null

# 5) OWNER lists members and verifies invitee presence
echo "==> OWNER lists members"
MEMBERS=$(curl -sf -b "$CJ_OWNER" "$API/orgs/$ORG_ID/members")
echo "$MEMBERS" | grep -q "$INVITEE_EMAIL" || { echo "Invitee not found in members list"; exit 1; }
echo "Invitee present in members ✅"

# 6) Negative: second accept should fail
echo "==> Second accept should fail"
if jcurl -c "$CJ_INVITEE" -b "$CJ_INVITEE" -X POST "$API/invites/accept" \
  -d "{\"token\":\"$TOKEN\"}" >/dev/null 2>/dev/null; then
  echo "Re-accept unexpectedly succeeded"; exit 1;
else
  echo "Re-accept correctly failed ✅"
fi

echo
echo "All good ✅  (org=$ORG_ID, owner=$OWNER_EMAIL, invitee=$INVITEE_EMAIL)"
// Provider-only smoke check. No real funds, secrets, personal data or card data.
const { loadEnvConfig } = require('@next/env');
const { randomUUID } = require('node:crypto');
loadEnvConfig(process.cwd());
async function main() {
  if (process.env.CASHFREE_ENV !== 'sandbox') throw Error('Sandbox configuration required');
  const headers = {
    'x-client-id': process.env.CASHFREE_APP_ID,
    'x-client-secret': process.env.CASHFREE_SECRET_KEY,
    'x-api-version': '2025-01-01', 'Content-Type':'application/json'
  };
  if (!headers['x-client-id'] || !headers['x-client-secret']) throw Error('Sandbox keys missing');
  const uuid = randomUUID();
  const id = 'zevi_' + uuid.replaceAll('-','');
  const base = 'https://sandbox.cashfree.com/pg/orders';
  const body = JSON.stringify({ order_id:id, order_amount:1, order_currency:'INR',
    customer_details:{customer_id:'zevi_sandbox_smoke',customer_phone:'9999999999'},
    order_note:'Zevi integration smoke test; sandbox only'
  });
  const first=await fetch(base,{method:'POST',headers:{...headers,'x-idempotency-key':uuid},body,signal:AbortSignal.timeout(15000)});
  if(!first.ok) {
    const detail=await first.json().catch(()=>({}));
    // Only provider's categorical code, never the raw payload or credentials.
    const safeMessage=String(detail.message ?? '').replaceAll(headers['x-client-id'],'[redacted]').replaceAll(headers['x-client-secret'],'[redacted]').slice(0,300);
    console.log(JSON.stringify({stage:'create',status:first.status,code:detail.code,message:safeMessage}));
    process.exitCode=1; return;
  }
  const order=await first.json();
  if (process.argv.includes('--checkout')) {
    require('node:fs').mkdirSync('.next', {recursive:true});
    require('node:fs').writeFileSync('.next/cashfree-test-session.json',JSON.stringify({orderId:id,paymentSessionId:order.payment_session_id}));
  }
  const replay=await fetch(base,{method:'POST',headers:{...headers,'x-idempotency-key':uuid},body,signal:AbortSignal.timeout(15000)});
  const again=await replay.json();
  const lookup=await fetch(base+'/'+id,{headers,signal:AbortSignal.timeout(15000)});
  const saved=await lookup.json();
  const attempts=await fetch(base+'/'+id+'/payments',{headers,signal:AbortSignal.timeout(15000)});
  const payments=await attempts.json();
  const result={created:first.ok,sessionPresent:Boolean(order.payment_session_id),reused:replay.ok&&again.order_id===id,
    verified:lookup.ok&&saved.order_id===id&&saved.order_amount===1&&saved.order_currency==='INR',
    attemptsReadable:attempts.ok&&Array.isArray(payments),orderStatus:saved.order_status};
  console.log(JSON.stringify(result));
  if(!result.created||!result.sessionPresent||!result.reused||!result.verified||!result.attemptsReadable)process.exitCode=1;
}
main().catch(error=>{console.error('Cashfree sandbox check failed: '+error.name);process.exitCode=1;});

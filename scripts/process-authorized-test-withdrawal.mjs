// Manual post-deployment TEST action only. No login, payment or migration.
// Supply the existing synthetic owner's short-lived JWT through secure env.
import {AUTHORIZED_TEST_OPERATION as scope} from "../lib/test-contract-scope.js";
const execute=process.argv.includes("--execute-authorized-test-only");
if(!execute&&!process.argv.includes("--status")){
  console.error("Use --status or --execute-authorized-test-only after manual TEST deployment.");
  process.exit(2);
}
const token=process.env.WARBOOST_TEST_OPERATOR_ACCESS_TOKEN;
if(!token){console.error("BLOCKED: WARBOOST_TEST_OPERATOR_ACCESS_TOKEN missing");process.exit(2)}
const query=new URLSearchParams({action:"contract_test_operations",contract_id:scope.contract_id});
try{
  const r=await fetch(`https://checkout-test.warboost.fr/api/pro${execute?"":`?${query}`}`,{
    method:execute?"POST":"GET",redirect:"error",signal:AbortSignal.timeout(90000),
    headers:{authorization:`Bearer ${token}`,...(execute?{"content-type":"application/json"}:{})},
    ...(execute?{body:JSON.stringify({action:"contract_test_execute_withdrawal",
      contract_id:scope.contract_id,confirmed:true})}:{})
  });
  const result=await r.json();
  if(!r.ok||result.ok!==true||result.test!==true)throw new Error("TEST_ACTION_NOT_CONFIRMED");
  const op=execute?result:result.operation;
  console.log(JSON.stringify({state:op?.state||"not_started",refunded:op?.refunded===true,
    cancellation_verified:op?.cancellation_verified===true,
    schema_ready:result.schema_ready,email_sent:false,email_received:false}));
  if(execute&&op?.state!=="completed")process.exitCode=3;
}catch{
  console.error("TEST_ACTION_NOT_CONFIRMED: reconcile with --status; do not infer success or start another payment.");
  process.exitCode=1;
}

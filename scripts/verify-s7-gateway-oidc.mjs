import assert from "node:assert/strict";
import {seasonGatewayEnabled,seasonGatewayToken,seasonGatewayVision} from "../api/scan.js";

const envKeys=["WARBOOST_S7_GATEWAY_TEST","VERCEL_URL","VERCEL_OIDC_TOKEN"];
const priorEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
const priorFetch=globalThis.fetch;
const requestToken="synthetic-runtime-oidc-token-never-log";
const runtimeRequest={headers:{"x-vercel-oidc-token":requestToken}};
try{
  for(const key of envKeys)delete process.env[key];
  process.env.WARBOOST_S7_GATEWAY_TEST="1";
  process.env.VERCEL_URL="warboost-staging-isolated-preview.vercel.app";

  assert.equal(process.env.VERCEL_OIDC_TOKEN,undefined);
  assert.equal(seasonGatewayEnabled("season"),true);
  assert.equal(seasonGatewayToken("season",runtimeRequest),requestToken,
    "a valid per-request Vercel OIDC header enables S7 when no token environment variable exists");
  console.log("PASS runtime OIDC header works without VERCEL_OIDC_TOKEN");

  assert.equal(seasonGatewayEnabled("season"),true);
  assert.equal(seasonGatewayToken("season",{headers:{}}),null,
    "no Gateway credential is accepted when neither runtime nor environment token exists");
  console.log("PASS absent OIDC header fails closed without falling back to another provider");

  process.env.VERCEL_URL="warboost.fr";
  assert.equal(seasonGatewayEnabled("season"),false);
  assert.equal(seasonGatewayToken("season",runtimeRequest),null,
    "a valid runtime token cannot activate the Gateway outside isolated staging");
  process.env.VERCEL_URL="warboost-staging-isolated-preview.vercel.app";
  process.env.WARBOOST_S7_GATEWAY_TEST="0";
  assert.equal(seasonGatewayEnabled("season"),false);
  assert.equal(seasonGatewayToken("season",runtimeRequest),null,
    "the explicit staging opt-in is required");
  process.env.WARBOOST_S7_GATEWAY_TEST="1";
  assert.equal(seasonGatewayToken("squad1",runtimeRequest),null,
    "the Gateway remains limited to season scans");
  console.log("PASS staging host, explicit opt-in, and season-only scope remain enforced");

  const requests=[];
  globalThis.fetch=async(url,init={})=>{
    requests.push({url:String(url),init});
    return {ok:true,status:200,json:async()=>({output_text:'{"season":{"number":7,"lifecycle":"active"}}'})};
  };
  const timing={measure:(_stage,work)=>work()};
  const extracted=await seasonGatewayVision({
    image:"data:image/png;base64,c3ludGhldGljLWltYWdl",
    locale:"fr-FR",
    timing,
    oidcToken:seasonGatewayToken("season",runtimeRequest)
  });
  assert.deepEqual(extracted,{season:{number:7,lifecycle:"active"}});
  assert.equal(requests.length,1,"exactly one mocked request is made");
  assert.equal(requests[0].url,"https://ai-gateway.vercel.sh/v1/responses");
  assert.equal(requests[0].init.headers.authorization,`Bearer ${requestToken}`);
  assert.equal(JSON.parse(requests[0].init.body).store,false);
  console.log("PASS Gateway receives runtime token in mocked request; no provider call was made");
}finally{
  globalThis.fetch=priorFetch;
  for(const key of envKeys){
    if(priorEnv[key]===undefined)delete process.env[key];
    else process.env[key]=priorEnv[key];
  }
}

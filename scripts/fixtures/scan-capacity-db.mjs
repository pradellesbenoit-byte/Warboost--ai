// Isolated in-process PostgreSQL (PGlite) running the real shared scan
// capacity migration. No network, no real database, no provider call.
import {PGlite} from "@electric-sql/pglite";
import fs from "node:fs";

// v2_5_35 (shared leases) then v2_5_37 (no daily quota, burst guard, cost measure).
export const SCAN_CAPACITY_MIGRATIONS=["supabase/migration_v2_5_35_shared_scan_capacity.sql","supabase/migration_v2_5_37_free_unlimited_scans.sql"];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json"}});

export async function scanCapacityDb({policy={},migrations=SCAN_CAPACITY_MIGRATIONS}={}){
  const pg=new PGlite();
  await pg.exec("create role anon;create role authenticated;create role service_role bypassrls;");
  for(const file of migrations)await pg.exec(fs.readFileSync(new URL(`../../${file}`,import.meta.url),"utf8"));
  const db={pg,calls:[],
    async setPolicy(values){
      const keys=Object.keys(values);if(!keys.length)return;
      await pg.query(`update public.wb1_free_budget_policy set ${keys.map((k,i)=>`${k}=$${i+1}`).join(",")} where singleton`,Object.values(values));
    },
    async count(sql){return Number((await pg.query(sql)).rows[0]?.n||0)},
    // Returns a Response for capacity RPCs, or null for any other URL.
    async handle(input,init={}){
      const url=new URL(String(input)),match=url.pathname.match(/^\/rest\/v1\/rpc\/(wb1_begin_scan|wb1_finish_scan)$/);
      if(!match)return null;
      db.calls.push(match[1]);
      const args=JSON.parse(init.body||"{}"),names=Object.keys(args);
      try{
        const result=await pg.query(`select public.${match[1]}(${names.map((n,i)=>`${n} => $${i+1}`).join(",")}) as result`,Object.values(args));
        return json(result.rows[0]?.result);
      }catch(error){return json({code:error.code||"P0001",message:"fixture rpc error"},400)}
    }};
  await db.setPolicy(policy);
  return db;
}

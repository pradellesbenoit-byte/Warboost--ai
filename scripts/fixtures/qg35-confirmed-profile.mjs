import {sanitize} from "../../api/scan.js";
import {createScanReviewDraft,applyOwnedScanReview} from "../../lib/scan-review.js";
import {finalizeTechnologyReview} from "../../lib/technology-scan.js";
import {applyReviewedSquad} from "../../lib/squad-scan-review.js";
import {normalizeState,mergeNewest} from "../../lib/normalize.js";
import {stampConfirmedRecord} from "../../lib/field-freshness.js";
import {confirmPlayerHq} from "../../lib/player-hq.js";

export const AT="2026-11-26T12:00:00.000Z";
export const NAMES={
  tank:["Murphy","Williams","Kimberly","Marshall","Stetmann"],
  aircraft:["Carlie","Lucius","Morrison","DVA","Skyler"],
  missile:["Adam","Fiona","Tesla","Swift","McGregor"]
};
export function confirmedProfile(type="aircraft"){
  const owner="synthetic-owner",names=NAMES[type];
  const hq=confirmPlayerHq({},35,{source:"confirmed_scan",confirmedAt:AT});
  let state=normalizeState({player_id:owner,player:hq.player});
  const heroes=names.map((name,i)=>({name,level:[175,175,170,165,150][i],stars:[5,5,5,4,4][i],
    gear:`count=4;level=${i===4?30:40};rarity=orange`,exclusive:[10,10,7,5,5][i]}));
  // This is the same explicit five-slot application called by the scan review UI.
  state=applyReviewedSquad(state,{squadId:1,heroes,updatedAt:AT,evidenceAt:AT,
    powerConfirmed:true,identityReviewConfirmed:true}).state;
  state=mergeNewest(state,stampConfirmedRecord({player_id:owner,
    drone:{level:180,power_m:25},
    season:{number:6,day:12,total_days:30,lifecycle:"active"}
  },{at:AT}));
  const card=(name,value,status="percent")=>({name,name_evidence:"visible_text",name_confidence:.99,
    value_evidence:"same_card",value_confidence:.99,...(status==="percent"?{percent:value}:{state:status})});
  const scan=sanitize({technology:{cards:[
    card("Heroes","65 %"),card("Team 1","55 %"),card("Tank Specialization","42 %"),
    card("Aircraft Specialization","38 %"),card("Missile Specialization","35 %"),
    card("Development",null,"max"),card("Tactical Weapon",null,"locked")
  ]}},AT,"technology");
  const reviewDraft={owner,patch:createScanReviewDraft("technology",scan)};
  const reviewed=applyOwnedScanReview(reviewDraft,owner,[]);
  if(reviewed.errors.length)throw Error("synthetic_review_failed");
  reviewed.patch.technology=finalizeTechnologyReview(reviewed.patch.technology,AT);
  const confirmed=stampConfirmedRecord(reviewed.patch,{at:AT});
  state=mergeNewest(state,{...confirmed,player_id:owner});
  // A receipt/evidence archive is provenance, not an unresolved identity alert.
  state.squads[0].composition_conflict={identity_history:[{
    reason:"scan_identity_review",names:[...names],confirmed_at:AT,
    observed_at:"2026-10-20T12:00:00Z",reviewed_at:"2026-10-20T13:00:00Z"
  }]};
  return {state:normalizeState(state),reviewDraft,scan,heroes};
}

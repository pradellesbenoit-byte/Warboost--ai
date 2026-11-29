// WarBoost - explicit, owner-confirmed resolution of HISTORICAL local/cloud markers.
// This module never invents scan evidence, does not overwrite heroes, and only edits
// the selected squad inside a fresh cloud snapshot that is written with CAS.
const clone = value => structuredClone(value);
const canonical=value=>Array.isArray(value)?value.map(canonical):
  value&&typeof value==="object"?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
// PostgreSQL JSONB may reorder object keys in the returned write receipt.
// Ordering of hero/squad arrays remains significant.
export const reviewStatesEqual = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const equals = reviewStatesEqual;
const fieldKey = field => `${field.category}:${field.slot ?? 0}`;
const permitted = field => (field.category === "power" || field.category === "weapons") &&
  Number.isInteger(field.slot) && field.slot >= 1 && field.slot <= 5;
const asError = (status, code) => Object.assign(new Error(code), {status,code});
const allowedIssues = new Set(["field_confirmation_missing"]);

// A separate metadata-only review, never a field attestation or scan.
export function isConfirmationDateOnlyReview(result) {
  const different=(result?.fields||[]).filter(f=>f.state==="different");
  const identities=(result?.fields||[]).filter(f=>f.category==="composition");
  return Boolean(result&&[1,2].includes(result.id)&&result.counts?.different===1&&
    result.counts?.unknown===0&&different.length===1&&different[0].category==="confirmation"&&
    different[0].confirmed===true&&equals(result.confirmationChanges,["at"])&&
    identities.length===5&&identities.every(f=>f.state==="same"&&f.confirmed===true)&&
    (result.issues||[]).every(issue=>allowedIssues.has(issue.reason))&&
    (result.fields||[]).filter(f=>f.state==="same"&&f.confirmed!==true)
      .every(f=>permitted(f)||f.category==="power"&&f.slot===null));
}
const dateEvidence=squad=>({at:squad.composition_confirmed_at,source:squad.composition_source});
function appendDateReview(squad,record) {
  const conflict={...squad.composition_conflict},history=conflict.identity_history;
  conflict.identity_history=[...(Array.isArray(history)?history:history==null?[]:[history]),clone(record)];
  return {...squad,composition_conflict:conflict};
}

export function clearHistoricalSquadMarker(input) {
  const squad=clone(input);
  if(squad?.composition_conflict?.reason!=="squad_freshness_ambiguous")return squad;
  const conflict={...squad.composition_conflict};
  delete conflict.reason;
  if(conflict.status==="needs_verification")delete conflict.status;
  squad.composition_conflict=Object.keys(conflict).length?conflict:null;
  if(squad.needs_rescan===true&&!conflict.status)squad.needs_rescan=false;
  return squad;
}

export function planSquadReview({cloudState, owner, revision, expectedRevision, squadId,
  localSquad, reviewedFields, now, compare,reviewMode="strict"}) {
  if (!owner || cloudState?.player_id !== owner) throw asError(403,"review_owner_mismatch");
  if (!revision || expectedRevision !== revision) throw asError(409,"review_revision_changed");
  if (!Number.isInteger(squadId) || squadId < 1 || squadId > 3 ||
      localSquad?.id !== squadId || !Array.isArray(reviewedFields))
    throw asError(400,"review_invalid_selection");
  if (!Array.isArray(cloudState.squads) || cloudState.squads.length !== 4 ||
    cloudState.squads.some((s,i) => !s || s.id !== i+1))
    throw asError(409,"review_cloud_structure_ambiguous");
  const cloudSquad = cloudState.squads[squadId-1];
  const cloudMarked = cloudSquad?.composition_conflict?.reason === "squad_freshness_ambiguous";
  const localMarked = localSquad?.composition_conflict?.reason === "squad_freshness_ambiguous";
  if (!cloudMarked && !localMarked)
    throw asError(409,"review_marker_not_current");
  if ([localSquad,cloudSquad].some(s=>{
    const conflict=s?.composition_conflict;
    return (Array.isArray(conflict?.scan_pending)&&conflict.scan_pending.length>0)||
      (Array.isArray(conflict?.heroes)&&conflict.heroes.length>0)||
      (conflict?.reason&&conflict.reason!=="squad_freshness_ambiguous")||
      (conflict?.status&&conflict.status!=="needs_verification");
  }))
    throw asError(409,"review_identity_evidence_pending");
  if (!Number.isFinite(Date.parse(now || ""))) throw asError(503,"review_clock_unavailable");
  // Compare only the matching own-account slot. Never trust a client-reported count.
  const result = compare(localSquad, cloudSquad, squadId);
  if(reviewMode==="confirmation_date"){
    if(!isConfirmationDateOnlyReview(result)||reviewedFields.length!==0)
      throw asError(409,"review_date_only_required");
    // Nonempty or malformed pending evidence must not be hidden by metadata.
    if([localSquad,cloudSquad].some(s=>
      ["scan_pending","heroes"].some(key=>{
        const value=s.composition_conflict?.[key];
        return value!=null&&!(Array.isArray(value)&&value.length===0);
      })||s.heroes?.some(h=>["pending","conflict","needs_confirmation","needs_verification","ambiguous"].includes(h?.field_status?.name))))
      throw asError(409,"review_identity_evidence_pending");
    if([localSquad,cloudSquad].some(s=>[s,...(s.heroes||[])].some(h=>h?.power_sync_status==="pending"||
      Object.values(h?.field_status||{}).some(status=>["conflict","ambiguous","unreadable","not_detected","illisible"].includes(status)))))
      throw asError(409,"review_field_unresolved");
    const dateReview={reason:"confirmation_date_review",squad_id:squadId,
      local:dateEvidence(localSquad),cloud:dateEvidence(cloudSquad),
      cloud_revision:revision,reviewed_at:now,
      unconfirmed_fields:result.fields.filter(f=>f.state==="same"&&f.confirmed!==true).map(fieldKey).sort()};
    const candidate=clone(cloudState);
    candidate.squads[squadId-1]=appendDateReview(clearHistoricalSquadMarker(cloudSquad),dateReview);
    return {candidate,squad:clone(candidate.squads[squadId-1]),confirmedFields:[],dateReview};
  }
  if(reviewMode!=="strict")throw asError(400,"review_invalid_request");
  if (!result || result.id !== squadId || result.kind === "unknown" || result.kind === "empty" ||
      result.counts?.different !== 0 || result.counts?.unknown !== 0 ||
      (result.issues || []).some(issue => !allowedIssues.has(issue.reason)))
    throw asError(409,"review_comparison_incomplete");
  const pending = (result.fields || []).filter(f=>f.state === "same" && f.confirmed !== true);
  if (pending.some(f=>!permitted(f))) throw asError(409,"review_unverified_field_unsupported");
  // Require the exact set of values the UI explicitly showed and the user attested to.
  const expectedKeys = pending.map(fieldKey).sort();
  const offeredKeys = reviewedFields.map(f => typeof f === "object" && f !== null ? fieldKey(f) : "INVALID").sort();
  if (new Set(offeredKeys).size !== offeredKeys.length || !equals(expectedKeys,offeredKeys))
    throw asError(409,"review_fields_changed");
  const candidate = clone(cloudState);
  const squad = candidate.squads[squadId-1];
  for (const field of pending) {
    const hero = squad.heroes?.[field.slot-1];
    if (!hero || typeof hero !== "object" || Array.isArray(hero))
      throw asError(409,"review_hero_missing");
    const property = field.category === "weapons" ? "exclusive" : "power";
    if (hero[property] == null || hero[property] === "") throw asError(409,"review_field_missing");
    if ((property === "power" && hero.power_sync_status === "pending") ||
        ["conflict","ambiguous","unreadable","not_detected","illisible"].includes(hero.field_status?.[property]))
      throw asError(409,"review_field_unresolved");
    hero.field_source = {...hero.field_source, [property]:"confirmed_manual"};
    hero.field_updated_at = {...hero.field_updated_at, [property]:now};
    if (hero.field_status?.[property] === "pending" ||
        hero.field_status?.[property] === "needs_confirmation" ||
        hero.field_status?.[property] === "needs_verification")
      hero.field_status = {...hero.field_status, [property]:"confirmed"};
  }
  // The marker is stale and the player explicitly reviewed all comparable
  // fields. Preserve identity_history, never manufacture scan confirmation.
  // With a local-only marker, do not even add a null property to the cloud.
  // An absent property and null have the same meaning but are not a write.
  if(cloudMarked)candidate.squads[squadId-1]=clearHistoricalSquadMarker(squad);
  // All unrelated profile fields and three other squads are taken ONLY from
  // the latest cloud state, without any values from the phone's local profile.
  if (!equals(candidate.squads.filter(s=>s.id!==squadId),cloudState.squads.filter(s=>s.id!==squadId)))
    throw asError(500,"review_unrelated_squad_changed");
  for (const key of Object.keys(cloudState).filter(key=>key!=="squads"))
    if (!equals(candidate[key],cloudState[key])) throw asError(500,"review_unrelated_profile_changed");
  return {candidate, squad:clone(candidate.squads[squadId-1]), confirmedFields:expectedKeys};
}

// Apply only the selected, attested marker/provenance to the current device.
// Cloud profile fields must never replace unrelated local gameplay or history.
export function applySquadReviewReceipt({json,localSquad,squadId,revision,reviewedFields,compare,reviewMode="strict"}) {
  const expected=reviewedFields.map(fieldKey).sort();
  if(json?.ok!==true||json.squad_id!==squadId||json.squad?.id!==squadId||
    !Number.isFinite(Date.parse(json.updated_at||""))||
    !equals(json.confirmed_fields,expected)||
    !(json.write_confirmed===true&&json.cloud_verified!==true&&json.updated_at!==revision||
      json.cloud_verified===true&&json.write_confirmed===false&&json.updated_at===revision))
    throw asError(503,"review_write_not_confirmed");
  const result=compare(localSquad,json.squad,squadId);
  if(reviewMode==="confirmation_date"){
    const record=json.date_review;
    if(json.review_mode!=="confirmation_date"||json.write_confirmed!==true||
      reviewedFields.length!==0||!isConfirmationDateOnlyReview(result)||
      record?.reason!=="confirmation_date_review"||record.squad_id!==squadId||
      record.cloud_revision!==revision||!Number.isFinite(Date.parse(record.reviewed_at||""))||
      !equals(record.local,dateEvidence(localSquad))||!equals(record.cloud,dateEvidence(json.squad))||
      !equals(record.unconfirmed_fields,result.fields.filter(f=>f.state==="same"&&f.confirmed!==true).map(fieldKey).sort())||
      !Array.isArray(json.squad.composition_conflict?.identity_history)||
      !json.squad.composition_conflict.identity_history.some(item=>equals(item,record))||
      json.squad.composition_conflict?.reason)
      throw asError(503,"review_write_not_confirmed");
    return appendDateReview(clearHistoricalSquadMarker(localSquad),record);
  }
  if(!result||result.id!==squadId||["unknown","empty"].includes(result.kind)||
    result.counts?.different!==0||result.counts?.unknown!==0||
    (result.issues||[]).some(issue=>!allowedIssues.has(issue.reason)))
    throw asError(409,"review_comparison_incomplete");
  if(json.squad.composition_conflict?.reason==="squad_freshness_ambiguous")
    throw asError(503,"review_write_not_confirmed");
  const next=clearHistoricalSquadMarker(localSquad);
  for(const field of reviewedFields){
    if(!permitted(field))throw asError(400,"review_invalid_request");
    const property=field.category==="weapons"?"exclusive":"power";
    const source=json.squad.heroes?.[field.slot-1],target=next.heroes?.[field.slot-1];
    if(!source||!target||source.field_source?.[property]!=="confirmed_manual"||
      !Number.isFinite(Date.parse(source.field_updated_at?.[property]||"")))
      throw asError(503,"review_write_not_confirmed");
    target.field_source={...target.field_source,[property]:source.field_source[property]};
    target.field_updated_at={...target.field_updated_at,[property]:source.field_updated_at[property]};
    if(source.field_status?.[property])target.field_status={...target.field_status,[property]:source.field_status[property]};
  }
  return next;
}

export function isReviewReceiptValid({saved,previousRevision,expectedSquad,candidate,owner,squadId}) {
  return Boolean(saved?.updated_at && saved.updated_at !== previousRevision &&
    saved?.state?.player_id===owner &&
    equals(saved?.state?.squads?.[squadId-1],expectedSquad) &&
    equals(saved?.state?.squads,candidate?.squads) &&
    Object.keys(candidate || {}).every(key=>equals(saved.state[key],candidate[key])));
}

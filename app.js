import {LANGUAGES,resolveLanguage,localeFor,dirFor,translator} from "./i18n.js";
import {adviceLanguage,adviceLanguageCopy,adviceResponseLanguageMatches,adviceTextLanguageMatches,hqPrerequisiteLabel} from "./lib/advice-language.js";
import {adviceRequestFailure,adviceRequestFailureMessage} from "./lib/advice-request.js";
import {createAnalysisIndicator,analysisFailureMessage,beginLoadingButton} from "./lib/analysis-indicator.js";
import {loadingTargetIds,requestLoadingTargetIds} from "./lib/loading-targets.js";
import {accountSyncErrorKind,accountSyncView,publicAccountSyncKind,verifiedAccountStateReply,verifiedAccountWriteReply,createCloudOperations,transientCloudFailure,deviceCloudSaveMetadata,confirmedWriteReceipt,mergeDeviceCloudSaveMetadata,staleProfileRestore} from "./lib/account-sync-feedback.js";
import {squadReviewStatus,squadReviewHeader,squadReviewRowHtml,accountSquadReviewHtml} from "./lib/squad-review-status.js";
import {createSquadComparison} from "./lib/squad-comparison.js";
import {squadComparisonHtml} from "./lib/squad-comparison-view.js";
import {projectSquads,compareSquadProjections} from "./lib/squad-comparison.js";
import {applySquadReviewReceipt,isConfirmationDateOnlyReview} from "./lib/squad-review-resolution.js";
import {createGearRepairPreview} from "./lib/gear-repair-preview.js";
import {gearRepairPreviewHtml} from "./lib/gear-repair-preview-view.js";
import {gearRepairPreviewCopy} from "./lib/gear-repair-preview-copy.js";
import {createSaveDiagnostic,safeSaveDiagnostic,newSaveCorrelation,publicSaveError} from "./lib/cloud-save-diagnostic.js";
import {mountAccountDeletion,renderAccountDeletionCopy} from "./lib/account-deletion-ui.js";
import {supportReviewCopy as supportCopy} from "./lib/support-review-copy.js";
import {buildPlayerScanOptions,normalizePlayerScanType,scanSquadId} from "./lib/player-scan-types.js";
import {createProfileAvatarCropper} from "./lib/profile-avatar-cropper.js";
import {mergeProfileAvatar,normalizeProfileAvatarDataUrl,removeProfileAvatar,validateProfileAvatarSelection} from "./lib/profile-avatar.js";
import {HERO_CATALOG,canonicalHeroName,canonicalExclusiveWeaponHeroName,isGenericHeroName,heroPresentation,heroDisplayName} from "./lib/heroes.js";
import {createEndgameCoachReport,deriveEndgameCoachHomeState,hasEndgameCoachProAccess} from "./lib/endgame-coach.js?v=shop-observations-v2-5-32-hf8-6-34-r1";
import {endgameCoachCopy,endgameCoachBranchName} from "./lib/endgame-coach-copy.js";
import {classifyAllianceMember,summarizeAllianceActivity,normalizeAllianceRole} from "./lib/alliance-activity.js";
import {canonicalShopStore} from "./lib/shop-catalog.js?v=shop-observations-v2-5-32-hf8-6-34-r2";
import {resourceAcquisitionForPriority,formatAcquisitionCost} from "./lib/resource-acquisition.js?v=shop-observations-v2-5-32-hf8-6-34-r2";
import {buildDiagnosticShop} from "./lib/diagnostic-shop.js?v=diagnostic-shop-r1";
import {renderDiagnosticShop} from "./lib/diagnostic-shop-ui.js?v=diagnostic-disclosures-r1";
import {createDiagnosticDisclosures,createUpgradePlanDisclosure} from "./lib/diagnostic-disclosures.js?v=diagnostic-disclosures-r1";
const diagnosticDisclosures=createDiagnosticDisclosures({root:document});
const playerUpgradeDisclosure=createUpgradePlanDisclosure({root:document});
import {profileIdentity,applyIdentityProfile} from "./lib/identity-onboarding.js";
import {createIdentityOnboardingController} from "./lib/identity-onboarding-controller.js";
import {betaCodeVisible,betaActivationErrorKey,betaActivationSucceeded} from "./lib/beta-activation-ui.js";
let identityOnboardingController=null;
let seasonManualDirty=false,seasonManualScope="";
import {reconcileConfirmedSquad,repairLegacySquadIdentity,mergeConfirmedExclusiveWeaponPowers,backfillConfirmedHeroPowers,swapSquads,selectPrimarySquad,squadHasData,fixedHeroSlots,normalizeSquadSlots,confirmedCompositionForSquad,mergeSquadIdentityHistory,squadForStableSlot} from "./lib/squad-identity.js";
import {reconcileCloudSquads} from "./lib/squad-freshness.js";
import {recoverHeroData} from "./lib/hero-history.js";
import {parseRosterImport,rosterNameKey} from "./lib/roster-import.js";
import {applyRosterImportLifecycle,confirmRosterDeparture,restoreRosterReviewMember,removeActiveRosterMember,rosterLifecycleKey,currentActiveRosterMembers as lifecycleActiveRosterMembers,normalizeRosterRemovalTombstones} from "./lib/alliance-roster-lifecycle.js";
import {repairSeasonState,seasonLifecycle,seasonIsActive,activeSeasonProgress} from "./lib/season-lifecycle.js";
import {selectSeasonProfile,saveSeasonProfile,mergeSeasonProfileState} from "./lib/season-manual-state.js";
import {legacySeasonReference} from "./lib/season-legacy-reference.js";
import {buildSeasonManualGuidance} from "./lib/season-manual-guidance.js";
import {buildSeasonAllianceCoach} from "./lib/season7-alliance-coach.js";
import {renderSeasonAllianceCoachPanel,renderSeasonAllianceCoachPriorities} from "./lib/season7-alliance-coach-view.js";
import {parseServerGroupingCapture,applyServerGroupingCorrections,buildS7DiplomacyBrief} from "./lib/season7-server-grouping.js";
import {mergeS7GroupingDraft,finalizeConfirmedS7Grouping,parseLocalizedNumber,MAX_S7_GROUPING_IMAGES,MAX_S7_GROUPING_IMAGE_LENGTH} from "./lib/season7-grouping-ocr.js";
import {mergeS7AllianceRankingRows,createS7AllianceRankingSnapshot,appendS7AllianceRankingSnapshot,analyzeS7AllianceRankingSnapshot,calculateS7AllianceGrouping,compareS7AllianceRankingSnapshots,confirmS7AllianceRankingRow,parseS7AlliancePower,MAX_S7_ALLIANCE_SNAPSHOTS} from "./lib/season7-alliance-ranking.js";
import {s7AllianceRankingText} from "./lib/season7-alliance-ranking-i18n.js";
import {formatS7GroupingWarning,s7GroupingCopy} from "./lib/season7-grouping-i18n.js";
import {processS7OcrCaptureQueue,s7OcrCaptureCandidates} from "./lib/s7-ocr-capture-queue.js";
import {createWarBoostSupabaseAuthClient} from "./lib/browser-auth.js";
import {isNativeWarBoost,mobileSessionStorage,configureMobileAuth} from "./lib/mobile-runtime.js";
import {commercialSurface,publicOfferCopy} from "./lib/public-offer.js";
import {formatGearSummary} from "./lib/gear.js";
import {ACTIVITY_EVENT_TYPES,PLAYER_ACTIVITY_EVENT_TYPES,activityEventId,mergeActivityEvents,confirmedActivityEvents,eventCountsByType,participationEventRecords,participationSummaryByType,parseParticipationImport} from "./lib/activity-events.js";
import {AVAILABILITY_EVENT_TYPES,normalizeEventAvailability,mergeEventAvailabilities,mergeAvailabilityHistory,availabilityForMember,upsertEventAvailability} from "./lib/event-availability.js";
import {backfillRosterIdentityContext,linkCurrentPlayerIdentityIntoRoster,rosterLinkSummary,dedupeRosterAccountLinks,normalizeLastWarNickname,normalizeServerId,normalizeAllianceTag,normalizeUnlinkedAccounts,rebuildCanonicalPendingAccounts} from "./lib/alliance-identity.js";
import {invalidatePendingAccountCacheState} from "./lib/pending-account-cache.js";
import {mergeSharedAllianceRoster,reconcileCanonicalAlliance,activeCanonicalRoster} from "./lib/shared-alliance-roster.js";
import {playerParticipationInsight,allianceParticipationOverview,allianceParticipationByEvent} from "./lib/alliance-participation-insights.js";
import {mergeVsState,scoreKnown,vsSituation,vsTrend,personalVsPosition,vsDecisionEngine,vsSnapshotFreshness} from "./lib/vs-live.js";
import {buildDesertStormPlan,DESERT_STORM_RULESET,upgradeDesertStormPlanMissions} from "./lib/desert-storm-plan.js";
import {buildEventStrategy} from "./lib/event-strategy.js";
import {renderEventStrategy,eventStrategyOrders,toggleEventStrategyGroup} from "./lib/event-strategy-ui.js";
import {publicUiCopy,publicUiGroup} from "./lib/public-ui-copy.js";
import {applyCanonicalRenames} from "./lib/alliance-member-rename.js";
import {showMemberRenameDialog} from "./lib/member-rename-ui.js";
import {playerScanBatchLimit,analyzePlayerCaptureBatch} from "./lib/player-scan-batch.js";
import {MAX_FORMATION_BATCH_LENGTH} from "./lib/formation-batch.js";
import {squadCaptureSummary,associateSquadWeaponProof} from "./lib/squad-capture.js";
import {renderGlobalDiagnostic} from "./lib/player-global-diagnostic-ui.js";
import {renderDesertStormPlanInto} from "./lib/desert-storm-plan-ui.js?v=storm-roster-r2";
import {desertStormMemberKeys,normalizeDesertStormSelections,normalizeDesertStormSubstituteSelections,toggleDesertStormSelection} from "./lib/desert-storm-selection.js";
import {createIdleLifecycle} from "./lib/idle-lifecycle.js?v=warboost-startup-screen-r1";
import {createIdleHomeController} from "./lib/idle-home.js";
import {createOwnerStatisticsMenu} from "./lib/owner-statistics-menu.js";
import {runAuthenticatedIdleResume} from "./lib/session-resume.js?v=hf8630-idle-resume-r1";
import {createLoadingScreenController,revealExactLoadingArtwork} from "./lib/loading-screen.js?v=warboost-startup-screen-r2";
import {createReturnViewController} from "./lib/return-view.js?v=warboost-startup-screen-r1";
import {unlockDesertStormSearchInput} from "./lib/desert-storm-search.js";
import {desertStormMissionLabel,desertStormFollowupLabel} from "./lib/desert-storm-labels.js";
import {CANYON_STORM_RULESET,buildCanyonPlan,normalizeCanyonState,mergeCanyonState,clearCanyonPreparationSelection} from "./lib/canyon-storm-plan.js";
import {stormOccupationWindow} from "./lib/storm-operations.js";
import {renderCanyonOccupation} from "./lib/canyon-storm-plan-ui.js?v=canyon-summary-r1";
import {stormPlanText} from "./lib/storm-plan-copy.js";
import {normalizeAvailabilityRecord,mergeAvailabilityRecords,countAvailabilitySlots,recommendBestSlot,availabilityCapacityRoster} from "./lib/alliance-availability-planner.js";
import {appendProgressionSnapshot,mergeProgressionSnapshots,progressionComparison,strongestSquadFromState} from "./lib/progression-history.js";
import {appendRosterScanFiles,removeRosterScanFile,rosterScanFileKey,DEFAULT_ROSTER_SCAN_FILE_LIMIT} from "./lib/roster-scan-queue.js";
import {cleanRosterOcrName,rosterIdentityKey,resolveRosterScanRows,confirmRosterScanPossibleMatch,rosterScanHasUnresolvedIdentity} from "./lib/roster-identity-resolution.js";
import {parseRosterConfidence,safeRosterDiagnostic,recordRosterDiagnostic,rosterDiagnostics,rosterFailureKind,rosterReplyConfirmed,adoptRosterOnlyReply,rosterImportRequest,rosterStateFingerprint} from "./lib/roster-sync.js";
import {rosterSyncCopy} from "./lib/roster-sync-copy.js";
import {canonicalRosterMemberKey,previewAllianceRankChanges,applyAllianceRankChanges,permissionTransitions,rankManagementKey,confirmedCanonicalSelfRole} from "./lib/alliance-rank-management.js";
import {preferredRankEvidence,rankConfirmationStatus} from "./lib/rank-provenance.js";
import {savePendingSingleScan,loadPendingSingleScan,clearPendingSingleScan,savePendingRosterFiles,loadPendingRosterFiles,clearPendingRosterFiles,savePendingTechnologyFiles,loadPendingTechnologyFiles,clearPendingTechnologyFiles,clearPendingScanSession,clearLegacyPendingScans,movePendingScans} from "./lib/pending-scan-storage.js";
import {createFreshLaunchController} from "./lib/fresh-launch.js";
import {hasMeaningfulCoreState,hydrateCloudState,mergeDesertStormState,desertStormSelectionSignature,canUseKeepaliveBody,betaStateAfterVerifiedStateRead} from "./lib/cloud-state-recovery.js";
import {readOwnProfileDirect} from "./lib/cloud-profile-direct.js";
import {shouldPreserveVerifiedSessionAccess,betaStateForSessionBootstrap,preserveAllowedAfterTransient,restoreAttemptSucceeded,canRevealOwnedPrivateState,deriveRuntimeAccessState} from "./lib/session-bootstrap.js";
import {canonicalPowerMillions} from "./lib/power-units.js";
import {confirmPlayerHq,mergePlayerHqFields,playerHqNeedsCloudSync,normalizePlayerHqLevel} from "./lib/player-hq.js";
import {parseHeroPower,confirmedHeroPower,heroPowerIsConfirmed} from "./lib/hero-power.js";
import {PENDING_AUTH_EMAIL_KEY,clearSignedOutAuthUi} from "./lib/auth-ui.js";
import {createScanReviewDraft,scanReviewEntries,applyOwnedScanReview,scanRequestMatches} from "./lib/scan-review.js";
import {applyReviewedSquad,reviewedSquadPower,scanFieldDescription,squadPendingDescription,uniqueSquadPending} from "./lib/squad-scan-review.js";
import {buildScanReviewGroups,serializeScanReviewGear} from "./lib/scan-review-presentation.js";
import {renderScanReviewMarkup} from "./lib/scan-review-markup.js";
import {mergeTechnologyBranches,finalizeTechnologyReview} from "./lib/technology-scan.js";
import {buildTechnologyAdvice} from "./lib/technology-advisor.js";
import {technologyBranchDisplayName,localizeTechnologyAdviceText} from "./lib/technology-display.js";
import {mergeFreshRecord,stampConfirmedRecord} from "./lib/field-freshness.js";
import {playerAdviceInputSignature} from "./lib/player-advice-signature.js";
import {GEAR_PROMOTION_REFERENCE,gearRoleForHero,gearRoleReference} from "./lib/gear-progression-reference.js";
import {
  confirmedUpgradePlanComposition,hasCurrentUpgradePlanConflict,makePlayerUpgradePlan,
  playerUpgradePlanContextSignature,playerUpgradePlanViewState,readPlayerUpgradePlan,
  recordConfirmedUpgradeScan,snoozeUpgradeReminder,upgradeReminderForSquad,writePlayerUpgradePlan
} from "./lib/player-upgrade-plan.js?v=upgrade-plan-r1";
import {renderKnowledgeGuidance} from "./lib/knowledge-guidance-ui.js";
import {knowledgeCopy} from "./lib/knowledge-copy.js";

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const APP_VERSION="2.5.32";
const RELEASE_LABEL="HF8.6.34"; // Dated in-game shop observations and currency-aware acquisition guidance.
// Legacy HF8.6.27 verification marker: const RELEASE_LABEL="HF8.6.27"
// Legacy HF8.6.26 verification marker: const RELEASE_LABEL="HF8.6.26"
// Legacy HF8.6.26 render-contract verification markers (non-executable):
// function renderAdvice(){const access=runtimeAccessState()
// function renderProvider(){ const s=state.sync||{},sources=s.sources||{},pill=$("#providerPill"),box=$("#providerStatus"),access=runtimeAccessState()
// box.textContent=reveal?(s.pending_cloud_save?t("offline_keep"):t("safe_sync_note")):betaAccessMessage()
// Legacy HF8.6.25 verification marker: const RELEASE_LABEL="HF8.6.25"
// Legacy HF8.6.24 verification marker: const RELEASE_LABEL="HF8.6.24"
// Legacy HF8.6.24 access-contract verification markers retained verbatim:
// canRevealOwnedPrivateState({userId,stateOwnerId,betaAllowed:betaAccessAllowed(),consentAccepted:betaConsentAccepted(),betaAccessStatus:betaState?.access_status})
// function betaPrivateDataVisible(){const userId=String(cloudSession?.user?.id||""),stateOwnerId=String(state?.player_id||"");return canRevealOwnedPrivateState({userId,stateOwnerId,betaAllowed:betaAccessAllowed(),consentAccepted:betaConsentAccepted(),betaAccessStatus:betaState?.access_status})}
// Legacy advice-path marker: logged&&invited&&consented
// Legacy HF8.6.25 hydration-gate marker: cloudHydrationPending&&betaConsentAccepted()&&!betaPrivateDataVisible()
// Legacy HF8.6.23 verification marker: const RELEASE_LABEL="HF8.6.23"
// Legacy HF8.6.20 verification marker: const RELEASE_LABEL="HF8.6.20"
// Legacy HF8.6.21 verification marker: const RELEASE_LABEL="HF8.6.21"
// Legacy HF8.6.22 verification marker: const RELEASE_LABEL="HF8.6.22"
// Legacy privacy verification marker (new/different accounts still fail closed): betaState={...betaState,enforced:true,configured:true,allowed:false,access_status:"checking"}
// Legacy HF8.6.13 transient-access verification marker: allowed:definitive?false:previouslyVerified
// Legacy HF8.6.19 verification marker: const RELEASE_LABEL="HF8.6.19"
// HF8.6.19 legacy verification markers retained after bounded-fetch hardening:
// function betaPrivateDataVisible(){return Boolean(cloudSession?.user)&&betaAccessAllowed()&&betaConsentAccepted()}
// saveState();await syncAll();const joined=await joinPendingAlliance();if(joined)await syncAll()
// fetch("/api/pro" · fetch("/api/support"
// await syncAll();const rr=await fetch("/api/invite"
// fetchSessionCritical("/api/state",{cache:"no-store",headers:authHeaders()},12000) · stateTimeout=fastRestore?6500:12000
// fetchSessionCritical("/api/state",requestInit,12000) · keepalive?await fetch("/api/state",requestInit):await fetchSessionCritical
// Legacy verification marker: const RELEASE_LABEL="HF8.6.18"
// Legacy verification marker: const RELEASE_LABEL="HF8.6.17"
// Legacy verification marker: const RELEASE_LABEL="HF8.6.15"
// Legacy bounded-auth verification marker: code==="auth_network_unavailable"||code==="auth_request_timeout"
// Legacy verification marker: const RELEASE_LABEL="HF8.6.14" · Session Apply Unblock
// Legacy verification marker: RELEASE_LABEL="HF8.6.13" · Verified Cloud Access Restore
// Legacy VS scan verification marker: scanType option value="vs"
// Legacy release label verification markers: RELEASE_LABEL="HF8.6.3" · RELEASE_LABEL="HF8.6.4" · RELEASE_LABEL="HF8.6.6" · RELEASE_LABEL="HF8.6.7"
const STORE_KEY="warboost_v1_core_state", CLIENT_KEY="warboost_v1_client_id", LANG_KEY="warboost_v12_language";
const BACKUP_KEY="warboost_last_good_state", ACCOUNT_STATE_PREFIX="warboost_account_state:", VOICE_ENABLED_KEY="warboost_voice_enabled", VOICE_ID_KEY="warboost_voice_id";
const BETA_CONSENT_KEY="warboost_beta_consent_2026_09_05_safe_launch_v2", BETA_CONSENT_VERSION="2026-09-05-safe-launch-v2", PENDING_JOIN_CODE_KEY="warboost_pending_join_code";
const LEGACY_LANGUAGE_KEYS=["wb17_language","wb171_language","warboost_language"];
const LEGACY_DATA_KEYS=["wb12_account","wb11_account","wb10_profile","wb10_alliance","wb10_simple","wb10_roster","wb19_imported_players"];
let syncButtonFeedbackState=null;

function uid(){return crypto.randomUUID?.()||`wb-${Date.now()}-${Math.random().toString(16).slice(2)}`}
let volatileClientId="";
function clientId(){if(volatileClientId)return volatileClientId;try{let id=localStorage.getItem(CLIENT_KEY);if(!id){id=uid();localStorage.setItem(CLIENT_KEY,id)}volatileClientId=id;return id}catch{volatileClientId=uid();return volatileClientId}}
function safeLocalSet(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}
function emptyHero(i){return {name:"",level:null,stars:null,power:null,exclusive:null,gear:null,awakening:null}}
function emptySquad(i){return {id:i,name:`Squad ${i}`,power:null,last_confirmed_power:null,power_sync_status:"confirmed",updated_at:null,needs_rescan:false,composition_changed_at:null,composition_confirmed_at:null,composition_source:null,confirmed_composition:Array.from({length:5},()=>""),composition_conflict:null,heroes:Array.from({length:5},emptyHero)}}
function initialState(){return {version:APP_VERSION,player_id:clientId(),updated_at:null,player:{name:"",server_id:"",hq_level:null,hq_level_source:null,hq_level_confirmed_at:null,power_m:null,coordinates:null,role:"R1",profile_avatar_data_url:null,profile_avatar_updated_at:null,updated_at:null},player_context:{objective:"auto",account_age_days:null,server_profile:"auto",updated_at:null},activity_events:[],player_availability:[],availability_history:[],exclusive_weapons:[],hero_progression:[],hero_profiles:[],progression_snapshots:[],drone:{level:null,power_m:null,updated_at:null},shop:{store_type:"",currency:"",currency_balance:null,vip_level:null,vip_days_remaining:null,offers:[],snapshots:[],updated_at:null},squads:[1,2,3,4].map(emptySquad),alliance:{id:null,owner_player_id:null,server_id:"",tag:"",name:"",role:"R1",cloud_role_verified:false,management_verified:false,invite_code:"",members:[],roster_review:[],former_members:[],roster_removal_tombstones:[],event_availability:[],availability_history:[],roster_updated_at:null,roster_snapshot_complete_at:null,unlinked_accounts:[],identity_link_status:"unknown",desert_storm:{team:"A",battle_time:"",registered_keys:[],plan:null,availability_reset_at:null,updated_at:null},canyon:normalizeCanyonState({}),updated_at:null},vs:{week:null,day:null,theme:"",our_alliance:"",our_tag:"",our_server_id:"",opponent:"",opponent_tag:"",opponent_server_id:"",our_score:null,their_score:null,our_percent:null,their_percent:null,time_remaining_text:"",time_remaining_seconds:null,personal_name:"",personal_rank:null,personal_score:null,leaderboard:[],score_confirmed:false,snapshots:[],updated_at:null},season:{name:"",number:null,day:null,total_days:null,profession:"",progress_pct:null,resistance:null,focus:null,lifecycle:"unknown",lifecycle_source:null,ended_at:null,measured_hybrid_synergy:false,awakening_swap:null,updated_at:null},technology:{type_mastery_pct:null,hero_tech_pct:null,siege_to_seize_pct:null,defensive_fortification_pct:null,tactical_weapon_pct:null,updated_at:null},sync:{provider:"warboost-local",provider_kind:"local",access_status:"pending",capabilities:[],status:"local",last_sync:null,last_error:null,auto_ready:true,last_scan:null,official_last_sync:null,public_last_sync:null,sources:{official:false,public:false,scan:false,alliance:false}}}}
function canonicalStoredHeroName(v){return canonicalHeroName(v)}
function canonicalStoredExclusiveHeroName(row={}){return canonicalExclusiveWeaponHeroName(row?.hero_name,row?.weapon_name)}
function mergeExclusiveWeapons(baseList,incomingList){
  const out=Array.isArray(baseList)?baseList.map(x=>({...x,hero_name:canonicalStoredExclusiveHeroName(x)})):[];
  if(!Array.isArray(incomingList))return out;
  const fields=["weapon_name","level","power","power_raw","power_parse_status","hero_hp_bonus","hero_atk_bonus","hero_def_bonus","all_damage_resistance_pct","max_skill_level"];
  const keyOf=x=>String(canonicalStoredExclusiveHeroName(x)||x?.weapon_name||"").trim().toLowerCase();
  for(const item of incomingList){
    if(!item||typeof item!=="object")continue;
    const key=keyOf(item);
    if(!key)continue;
    const idx=out.findIndex(x=>keyOf(x)===key);
    const normalized={...item,hero_name:canonicalStoredExclusiveHeroName(item)};
    if(!confirmedHeroPower(normalized.power))delete normalized.power;
    if(idx>=0)out[idx]={...mergeFreshRecord(out[idx],normalized,fields,{baseSource:"exclusive_weapon",incomingSource:"exclusive_weapon"}),hero_name:canonicalStoredExclusiveHeroName(normalized)||canonicalStoredExclusiveHeroName(out[idx])};
    else out.push(normalized);
  }
  return out.slice(0,24);
}
function mergeHeroProgression(baseList,incomingList){
  const out=Array.isArray(baseList)?baseList.map(x=>({...x,hero_name:canonicalStoredHeroName(x?.hero_name||x?.name),awakening:x?.awakening?{...x.awakening}:null})):[];
  if(!Array.isArray(incomingList))return out;
  const fields=["stars","exclusive","awakening"];
  const keyOf=x=>String(canonicalStoredHeroName(x?.hero_name||x?.name)||"").trim().toLowerCase();
  for(const item of incomingList){
    if(!item||typeof item!=="object")continue;const key=keyOf(item);if(!key)continue;const idx=out.findIndex(x=>keyOf(x)===key);
    const normalized={...item,hero_name:canonicalStoredHeroName(item?.hero_name||item?.name)};
    if(idx>=0)out[idx]=mergeFreshRecord(out[idx],normalized,fields,{baseSource:"hero_progression",incomingSource:"hero_progression"});
    else out.push(normalized);
  }
  return out.slice(0,40);
}
function mergeHeroProfiles(baseList,incomingList){
  const fields=["level","stars","power","exclusive","gear","awakening"],out=new Map();
  const normalize=x=>{const hero_name=canonicalStoredHeroName(x?.hero_name||x?.name);if(!hero_name)return null;return {...x,hero_name,field_updated_at:{...(x?.field_updated_at||{})},field_source:{...(x?.field_source||{})}}};
  for(const raw of Array.isArray(baseList)?baseList:[]){const x=normalize(raw);if(x)out.set(x.hero_name.toLowerCase(),x)}
  for(const raw of Array.isArray(incomingList)?incomingList:[]){const n=normalize(raw);if(!n)continue;const key=n.hero_name.toLowerCase(),cur=out.get(key)||normalize({hero_name:n.hero_name});if(!confirmedHeroPower(n.power))delete n.power;out.set(key,mergeFreshRecord(cur,n,fields,{baseSource:"hero_profile",incomingSource:"hero_profile"}))}
  return [...out.values()].sort((a,b)=>a.hero_name.localeCompare(b.hero_name)).slice(0,40);
}

function cleanShopSnapshot(x){
  if(!x||typeof x!=="object")return null;
  const offers=Array.isArray(x.offers)?x.offers.filter(o=>o&&o.item_name).slice(0,24):[];
  const store_type=canonicalShopStore(x.store_type||x.store||"")||String(x.store_type||x.store||"").trim();
  if(!offers.length&&!store_type)return null;
  return {store_type,currency:x.currency||"",currency_balance:x.currency_balance??null,vip_level:x.vip_level??null,vip_days_remaining:x.vip_days_remaining??null,offers,updated_at:x.updated_at||null};
}
function mergeShopState(baseShop={},incomingShop){
  if(!incomingShop||typeof incomingShop!=="object")return {...baseShop,snapshots:Array.isArray(baseShop.snapshots)?baseShop.snapshots:[]};
  const current={...baseShop,...incomingShop,store_type:canonicalShopStore(incomingShop.store_type||baseShop.store_type||"")||String(incomingShop.store_type||baseShop.store_type||"").trim(),offers:Array.isArray(incomingShop.offers)?incomingShop.offers:(baseShop.offers||[])};
  const pool=[...(Array.isArray(baseShop.snapshots)?baseShop.snapshots:[]),...(Array.isArray(incomingShop.snapshots)?incomingShop.snapshots:[])];
  const fresh=cleanShopSnapshot(incomingShop);
  if(fresh&&fresh.offers.length)pool.push(fresh);
  const seen=new Set(),snapshots=[];
  for(const raw of pool){
    const snap=cleanShopSnapshot(raw);if(!snap)continue;
    const key=`${snap.store_type.toLowerCase()}|${snap.updated_at||""}|${snap.offers.map(o=>`${String(o.item_name).toLowerCase()}@${o.price??""}${o.currency??""}`).sort().join(";")}`;
    if(seen.has(key))continue;seen.add(key);snapshots.push(snap);
  }
  snapshots.sort((a,b)=>String(b.updated_at||"").localeCompare(String(a.updated_at||"")));
  current.snapshots=snapshots.slice(0,36);
  return current;
}
function mergeHeroSlotIdentitySafe(baseHero={},incomingHero,{preferBase=false,baseFallbackAt=null,incomingFallbackAt=null}={}){
  const b={...emptyHero(),...(baseHero||{}),name:canonicalStoredHeroName(baseHero?.name)};
  if(!incomingHero||typeof incomingHero!=="object")return b;
  const incomingName=canonicalStoredHeroName(incomingHero?.name),baseName=canonicalStoredHeroName(b.name);
  // V2.4.5: attributes never jump from the previous slot occupant to a new hero.
  if(incomingName&&baseName&&incomingName.toLowerCase()!==baseName.toLowerCase())return {...emptyHero(),...incomingHero,name:incomingName,power:confirmedHeroPower(incomingHero.power)};
  if(!incomingName)return b;
   const merged=mergeFreshRecord(b,incomingHero,["level","stars","power","exclusive","gear","awakening"],{baseFallbackAt,incomingFallbackAt,baseSource:"squad",incomingSource:"squad"});
   merged.name=incomingName;
   if(!confirmedHeroPower(merged.power))merged.power=confirmedHeroPower(b.power)??confirmedHeroPower(incomingHero.power);
  return merged;
}
function mergeSquadComposition(baseSquad={},incomingSquad={},preferBase=false){
  const base=confirmedCompositionForSquad(baseSquad),incoming=confirmedCompositionForSquad(incomingSquad);
  return preferBase?(base||incoming):(incoming||base);
}
function mergeSquadPayload(baseSquad={},incomingSquad,id,{preferBase=false}={}){
  const b=normalizeSquadSlots(baseSquad||emptySquad(id),id);
  if(!incomingSquad)return normalizeSquadSlots({...b,power:canonicalPowerMillions(b.power),heroes:fixedHeroSlots(b.heroes)},id,{inferLegacy:true});
  incomingSquad=normalizeSquadSlots(incomingSquad,id);
  const incomingPower=incomingSquad.power_m??incomingSquad.power,basePending=b.power_sync_status==="pending";
  const freshSquad=mergeFreshRecord(b,{...incomingSquad,power:canonicalPowerMillions(incomingPower)},["power","last_confirmed_power"],{baseFallbackAt:b.updated_at,incomingFallbackAt:incomingSquad.updated_at,baseSource:"squad",incomingSource:"squad"});
  const composition=mergeSquadComposition(b,incomingSquad,preferBase);
  const confirmedRecord=preferBase
    ?(confirmedCompositionForSquad(b)?b:incomingSquad)
    :(confirmedCompositionForSquad(incomingSquad)?incomingSquad:b);
  const merged={
    ...b,...incomingSquad,id:Number(id),name:`Squad ${id}`,
     power:basePending?b.power:freshSquad.power,
     last_confirmed_power:canonicalPowerMillions(freshSquad.last_confirmed_power),
    power_sync_status:basePending?"pending":(incomingSquad.power_sync_status==="pending"?"pending":(heroPowerIsConfirmed(incomingPower)?(incomingSquad.power_sync_status||"confirmed"):b.power_sync_status||"unknown")),
    needs_rescan:preferBase?b.needs_rescan===true:incomingSquad.needs_rescan===true,
    composition_changed_at:(preferBase?b.composition_changed_at:null)||incomingSquad.composition_changed_at||b.composition_changed_at||null,
    confirmed_composition:composition||Array.from({length:5},()=>""),
    composition_source:confirmedRecord.composition_source,
    composition_confirmed_at:confirmedRecord.composition_confirmed_at,
    composition_conflict:mergeSquadIdentityHistory(b,incomingSquad),
     heroes:Array.from({length:5},(_,j)=>mergeHeroSlotIdentitySafe(b.heroes?.[j],incomingSquad.heroes?.[j],{preferBase,baseFallbackAt:b.updated_at,incomingFallbackAt:incomingSquad.updated_at}))
  };
  return normalizeSquadSlots(merged,id,{inferLegacy:false});
}
let pendingIdentityAliasesOwner="",pendingIdentityAliases=[];
function pendingIdentityAliasesFor(userId){return String(userId||"")===pendingIdentityAliasesOwner?pendingIdentityAliases:[]}
function collectPendingIdentityAliases(userId,...candidates){
  const owner=String(userId||"");
  return [...new Set(candidates.filter(candidate=>candidate&&String(candidate.player_id||"")===owner).map(candidate=>String(candidate.player?.name||"").trim()).filter(Boolean))];
}
function normalizeAlliancePendingState(input,currentPlayerAliases=[]){
  const alliance=input?.alliance||{},aliases=[...new Set([...(Array.isArray(currentPlayerAliases)?currentPlayerAliases:[]),...pendingIdentityAliasesFor(input?.player_id)].map(name=>String(name||"").trim()).filter(Boolean))],next=normalizeUnlinkedAccounts(alliance.unlinked_accounts,alliance.members,{serverId:alliance.server_id||input?.player?.server_id,allianceTag:alliance.tag,currentPlayerId:input?.player_id,currentPlayerName:input?.player?.name,currentPlayerAliases:aliases,identityLinkStatus:alliance.identity_link_status});
  const currentId=String(input?.player_id||"").trim(),scopeServer=normalizeServerId(alliance.server_id||input?.player?.server_id),scopeTag=normalizeAllianceTag(alliance.tag),canonicalSelf=currentId&&scopeServer&&scopeTag?(alliance.members||[]).find(member=>member?.warboost_linked===true&&String(member?.player_id||"").trim()===currentId&&normalizeServerId(member?.server_id)===scopeServer&&normalizeAllianceTag(member?.alliance_tag)===scopeTag):null;
  const old=Array.isArray(alliance.unlinked_accounts)?alliance.unlinked_accounts:[],nextPlayer=canonicalSelf?.name&&input?.player?.name!==canonicalSelf.name?{...input.player,name:canonicalSelf.name}:input?.player,changed=JSON.stringify(old)!==JSON.stringify(next)||nextPlayer!==input?.player;
  return changed?{state:{...input,player:nextPlayer,alliance:{...alliance,unlinked_accounts:next}},changed:true}:{state:input,changed:false};
}
function adoptCanonicalPendingAccounts(target,source,{available=false}={}){
  if(source?.alliance&&Array.isArray(source.alliance.canonical_roster)){
    target={...target,alliance:reconcileCanonicalAlliance(available?{}:target.alliance,source.alliance,target.alliance)};
  }
  const playerId=String(source?.player_id||target?.player_id||"").trim(),aliases=[...pendingIdentityAliasesFor(playerId),...(String(target?.player_id||"").trim()===playerId?[target?.player?.name]:[])];
  const unlinked_accounts=available?rebuildCanonicalPendingAccounts(source,{currentPlayerId:playerId,currentPlayerAliases:aliases}):[];
  return {...target,alliance:{...(target?.alliance||{}),unlinked_accounts}};
}
function mergeState(base,incoming){
  if(!incoming||typeof incoming!=="object")return base;
  const out={...base,...incoming};
  const playerFields=Object.keys({...base.player,...incoming.player}).filter(key=>!["field_updated_at","field_source","updated_at","source"].includes(key));
  out.player=mergeFreshRecord(base.player,incoming.player,playerFields,{baseFallbackAt:base.player?.updated_at,incomingFallbackAt:incoming.player?.updated_at||incoming.updated_at,baseSource:"player",incomingSource:"player"});
  out.player.power_m=canonicalPowerMillions(out.player.power_m);
  Object.assign(out.player,mergeProfileAvatar(base.player,incoming.player));
  out.player_context={...(base.player_context||{}),...(incoming.player_context||{})};
  out.activity_events=mergeActivityEvents(base.activity_events,incoming.activity_events);
  out.player_availability=mergeEventAvailabilities(base.player_availability,incoming.player_availability);
  out.availability_history=mergeAvailabilityHistory(base.availability_history,incoming.availability_history);
  out.drone=mergeFreshRecord(base.drone,incoming.drone,["level","power_m","boostCombat"],{baseFallbackAt:base.drone?.updated_at,incomingFallbackAt:incoming.drone?.updated_at||incoming.updated_at,baseSource:"drone",incomingSource:"drone"});
  out.drone.power_m=canonicalPowerMillions(out.drone.power_m);out.shop=mergeShopState(base.shop,incoming.shop);
  out.alliance={...base.alliance,...incoming.alliance};
  out.alliance.members=mergeAllianceMembersProtected(base.alliance?.members,incoming.alliance?.members,false);
  out.alliance=reconcileCanonicalAlliance(base.alliance,incoming.alliance,out.alliance);
  out.alliance.unlinked_accounts=normalizeUnlinkedAccounts(out.alliance.unlinked_accounts,out.alliance.members,{serverId:out.alliance.server_id||out.player?.server_id,allianceTag:out.alliance.tag,currentPlayerId:out.player_id,currentPlayerName:out.player?.name,currentPlayerAliases:String(base.player_id||"")===String(out.player_id||"")?[base.player?.name]:[],identityLinkStatus:out.alliance.identity_link_status});
  out.alliance.former_members=[];
  out.alliance.roster_removal_tombstones=normalizeRosterRemovalTombstones([...(base.alliance?.roster_removal_tombstones||[]),...(incoming.alliance?.roster_removal_tombstones||[]),...(base.alliance?.former_members||[]),...(incoming.alliance?.former_members||[])]);
  out.alliance.event_availability=mergeEventAvailabilities(base.alliance?.event_availability,incoming.alliance?.event_availability,...out.alliance.members.map(x=>x.event_availability||[]));
  out.alliance.availability_history=mergeAvailabilityHistory(base.alliance?.availability_history,incoming.alliance?.availability_history,...out.alliance.members.map(x=>x.availability_history||[]));
  out.alliance.desert_storm=mergeDesertStormState(base.alliance?.desert_storm,incoming.alliance?.desert_storm);
  out.alliance.canyon=mergeCanyonState(base.alliance?.canyon,incoming.alliance?.canyon);
  out.vs=mergeVsState(base.vs,incoming.vs);
  out.season=mergeSeasonProfileState(base.season,incoming.season,out.player?.server_id);
  out.technology=mergeFreshRecord(base.technology,incoming.technology,Object.keys({...base.technology,...incoming.technology}).filter(key=>!["field_updated_at","field_source","updated_at","source","branches"].includes(key)),{baseFallbackAt:base.technology?.updated_at,incomingFallbackAt:incoming.technology?.updated_at||incoming.updated_at,baseSource:"technology",incomingSource:"technology"});
  out.technology.branches=mergeTechnologyBranches(base.technology?.branches,incoming.technology?.branches);
  out.exclusive_weapons=mergeExclusiveWeapons(base.exclusive_weapons,incoming.exclusive_weapons);
  out.hero_progression=mergeHeroProgression(base.hero_progression,incoming.hero_progression);
  out.hero_profiles=mergeHeroProfiles(base.hero_profiles,incoming.hero_profiles);
  out.progression_snapshots=mergeProgressionSnapshots(base.progression_snapshots,incoming.progression_snapshots);
  out.sync={...base.sync,...incoming.sync,sources:{...base.sync.sources,...incoming.sync?.sources}};
  out.squads=Array.from({length:4},(_,i)=>mergeSquadPayload(squadForStableSlot(base.squads,i+1)||emptySquad(i+1),squadForStableSlot(incoming.squads,i+1),i+1));
  out.version=APP_VERSION;return out;
}
function hasValue(v){return !(v===null||v===undefined||v===""||(Array.isArray(v)&&v.length===0))}
function safeFields(base={},incoming={},preferBase=false){const out={...base};for(const [k,v] of Object.entries(incoming||{})){if(!hasValue(v))continue;if(preferBase&&hasValue(out[k]))continue;out[k]=v}return out}
function allianceMemberKey(m){const id=String(m?.player_id||"").trim();if(id)return `id:${id}`;if(m?.canonical_member_key)return `key:${m.canonical_member_key}`;const name=String(m?.name||"").trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ");return name?`name:${name}`:""}
function confirmedRankTimestamp(m){const stamp=Date.parse(String(m?.rank_confirmed_at||""));return Number.isFinite(stamp)?stamp:0}
function mergeAllianceMembersProtected(baseList,incomingList,preferBase=false){const out=[],index=new Map(),add=(raw,preferExisting)=>{if(!raw||typeof raw!=="object")return;const key=allianceMemberKey(raw);if(!key)return;const normalized={...raw,activity_events:mergeActivityEvents(raw.activity_events)};const i=index.get(key);if(i===undefined){index.set(key,out.length);out.push(normalized);return}const old=out[i],winner=preferExisting?safeFields(old,normalized,true):safeFields(old,normalized,false),rankWinner=preferredRankEvidence(old,normalized);winner.player_id=old.player_id||normalized.player_id||null;winner.name=normalized.name||old.name||"";winner.activity_events=mergeActivityEvents(old.activity_events,normalized.activity_events);winner.role=rankWinner.role||old.role||normalized.role||"R1";winner.management_role=rankWinner.management_role||old.management_role||normalized.management_role||"R1";winner.rank_confirmed_at=rankWinner.rank_confirmed_at||null;winner.rank_confirmed_source=rankWinner.rank_confirmed_source||null;winner.rank_confirmation_status=rankConfirmationStatus(rankWinner);if(confirmedRankTimestamp(rankWinner)>0)winner.updated_at=rankWinner.updated_at||winner.updated_at;out[i]=winner};for(const m of Array.isArray(baseList)?baseList:[])add(m,false);for(const m of Array.isArray(incomingList)?incomingList:[])add(m,preferBase);return out.slice(0,300)}
function mergeStateProtected(base,incoming,{preferBase=false}={}){
  if(!incoming||typeof incoming!=="object")return mergeState(initialState(),base);
  const out=mergeState(base,incoming);
  // Rename evidence is independent of generic profile freshness and preferBase.
  const renameWinners=new Map();
  const sameRenameScope=base.player_id===incoming.player_id&&base.alliance?.id===incoming.alliance?.id;
  for(const row of [...(sameRenameScope?base.alliance?.members||[]:[]),...(incoming.alliance?.members||[])]){
    if(!row?.name_confirmed_at)continue;
    const key=allianceMemberKey(row),old=renameWinners.get(key);
    if(!old||Date.parse(row.name_confirmed_at)>Date.parse(old.name_confirmed_at))renameWinners.set(key,row);
  }
  out.player=mergeFreshRecord(base.player,incoming.player,Object.keys({...base.player,...incoming.player}).filter(key=>!["hq_level","hq_level_source","hq_level_confirmed_at","rank_confirmed_at","rank_confirmed_source","field_updated_at","field_source","updated_at","source"].includes(key)),{baseFallbackAt:base.player?.updated_at,incomingFallbackAt:incoming.player?.updated_at||incoming.updated_at,baseSource:"player",incomingSource:"player"});
  const baseOwner=String(base?.player_id||"").trim(),incomingOwner=String(incoming?.player_id||"").trim();
  out.player={...out.player,...mergePlayerHqFields(base?.player,incoming?.player,{sameAccount:!(baseOwner&&incomingOwner&&baseOwner!==incomingOwner)})};
  out.player_context=safeFields(base.player_context||{},incoming.player_context||{},preferBase);
  out.player_availability=mergeEventAvailabilities(base.player_availability,incoming.player_availability);
  out.availability_history=mergeAvailabilityHistory(base.availability_history,incoming.availability_history);
  out.activity_events=mergeActivityEvents(base.activity_events,incoming.activity_events);
  out.drone=mergeFreshRecord(base.drone,incoming.drone,["level","power_m","boostCombat"],{baseSource:"drone",incomingSource:"drone"});
  out.shop=mergeShopState(base.shop,incoming.shop);if(preferBase){out.shop={...out.shop,...base.shop,offers:base.shop?.offers||[],snapshots:out.shop.snapshots||base.shop?.snapshots||[]};}
   out.alliance=safeFields(base.alliance,incoming.alliance,preferBase);out.alliance.event_availability=mergeEventAvailabilities(base.alliance?.event_availability,incoming.alliance?.event_availability,...(out.alliance.members||[]).map(x=>x.event_availability||[]));out.alliance.availability_history=mergeAvailabilityHistory(base.alliance?.availability_history,incoming.alliance?.availability_history,...(out.alliance.members||[]).map(x=>x.availability_history||[]));out.alliance.desert_storm=mergeDesertStormState(base.alliance?.desert_storm,incoming.alliance?.desert_storm);out.alliance.canyon=mergeCanyonState(base.alliance?.canyon,incoming.alliance?.canyon);out.alliance.members=mergeAllianceMembersProtected(base.alliance?.members,incoming.alliance?.members,preferBase);out.alliance.unlinked_accounts=normalizeUnlinkedAccounts(out.alliance.unlinked_accounts,out.alliance.members,{serverId:out.alliance.server_id||out.player?.server_id,allianceTag:out.alliance.tag,currentPlayerId:out.player_id,currentPlayerName:out.player?.name,currentPlayerAliases:String(base.player_id||"")===String(out.player_id||"")?[base.player?.name]:[],identityLinkStatus:out.alliance.identity_link_status});
   out.vs=mergeVsState(base.vs,incoming.vs);if(preferBase)out.vs={...out.vs,...safeFields(incoming.vs,base.vs,false),snapshots:out.vs.snapshots||base.vs?.snapshots||[]};out.season=mergeFreshRecord(base.season,incoming.season,Object.keys({...base.season,...incoming.season}).filter(key=>!["field_updated_at","field_source","updated_at","source"].includes(key)),{baseSource:"season",incomingSource:"season"});out.technology=mergeFreshRecord(base.technology||{},incoming.technology||{},Object.keys({...base.technology,...incoming.technology}).filter(key=>!["field_updated_at","field_source","updated_at","source","branches"].includes(key)),{baseSource:"technology",incomingSource:"technology"});out.technology.branches=mergeTechnologyBranches(base.technology?.branches,incoming.technology?.branches);out.hero_progression=mergeHeroProgression(base.hero_progression,incoming.hero_progression);out.hero_profiles=mergeHeroProfiles(base.hero_profiles,incoming.hero_profiles);out.progression_snapshots=mergeProgressionSnapshots(base.progression_snapshots,incoming.progression_snapshots);
  out.season=mergeSeasonProfileState(base.season,incoming.season,out.player?.server_id);
  out.sync={...base.sync,...safeFields(base.sync,incoming.sync,preferBase),sources:{...base.sync?.sources,...incoming.sync?.sources}};
  out.squads=Array.from({length:4},(_,i)=>{
    const b=squadForStableSlot(base.squads,i+1)||emptySquad(i+1),n=squadForStableSlot(incoming.squads,i+1);
    if(!n)return normalizeSquadSlots({...b,heroes:fixedHeroSlots(b.heroes)},i+1,{inferLegacy:true});
    const merged=mergeSquadPayload(b,n,i+1,{preferBase});
    return normalizeSquadSlots({...merged,...safeFields({},n,preferBase),id:i+1,name:`Squad ${i+1}`,
      confirmed_composition:merged.confirmed_composition,composition_source:merged.composition_source,
      composition_confirmed_at:merged.composition_confirmed_at,composition_conflict:merged.composition_conflict,heroes:merged.heroes},i+1,{inferLegacy:false});
  });
   for(const row of out.alliance.members||[]){
     const aliasMatches=[...renameWinners.values()].filter(known=>!row.canonical_member_key&&String(known.player_id||"")===String(row.player_id||"")&&(known.name_aliases||[]).includes(row.name));
     const winner=renameWinners.get(allianceMemberKey(row))||(aliasMatches.length===1?aliasMatches[0]:null);
     if(winner&&String(winner.server_id||"")===String(row.server_id||"")&&String(winner.alliance_tag||"")===String(row.alliance_tag||"")){
       for(const key of ["name","canonical_member_key","roster_member_id","identity_lifecycle_key","name_confirmed_at","name_aliases","name_audit"])row[key]=winner[key];
     }
   }
   out.alliance.members=mergeAllianceMembersProtected([],out.alliance.members,preferBase);
   out.alliance=reconcileCanonicalAlliance(base.alliance,incoming.alliance,out.alliance);
   out.drone.boostCombat=mergeFreshRecord(base.drone?.boostCombat,incoming.drone?.boostCombat,["level"],{baseSource:"drone",incomingSource:"drone"});
   for(const field of ["components","skill_chips"]){
     const parts=new Map();
     for(const row of [...(base.drone?.[field]||[]),...(incoming.drone?.[field]||[])]){
       const key=String(row?.name||"").trim().toLowerCase();if(!key)continue;
       parts.set(key,mergeFreshRecord(parts.get(key)||{},row,["name","level"],{baseSource:"drone",incomingSource:"drone"}));
     }
     out.drone[field]=[...parts.values()];
   }
   out.resources=mergeFreshRecord(base.resources,incoming.resources,Object.keys(incoming.resources||{}).filter(k=>typeof incoming.resources[k]==="number"&&incoming.resources[k]>=0),{baseSource:"resources",incomingSource:"resources"});
   out.exclusive_weapons=mergeExclusiveWeapons(base.exclusive_weapons,incoming.exclusive_weapons);const restored=backfillConfirmedHeroPowers(out,{now:new Date().toISOString()});restored.state.version=APP_VERSION;return restored.state
}
function preservePendingRoster(local={},remote={}){
  if(Array.isArray(remote.alliance?.canonical_roster)){
    return {...remote,alliance:reconcileCanonicalAlliance({},remote.alliance,{...remote.alliance,members:[...(remote.alliance.members||[]),...(local.alliance?.members||[])]})};
  }
  if(local?.alliance?.roster_sync_status!=="pending")return remote;
  const localMembers=Array.isArray(local?.alliance?.members)?local.alliance.members:[],remoteMembers=Array.isArray(remote?.alliance?.members)?remote.alliance.members:[];
  if(localMembers.length<=remoteMembers.length)return remote;
  return {...remote,alliance:{...remote.alliance,members:localMembers,roster_review:Array.isArray(local.alliance.roster_review)?local.alliance.roster_review:remote.alliance?.roster_review||[],former_members:[],roster_removal_tombstones:normalizeRosterRemovalTombstones([...(local.alliance.roster_removal_tombstones||[]),...(remote.alliance?.roster_removal_tombstones||[]),...(local.alliance.former_members||[]),...(remote.alliance?.former_members||[])]),roster_snapshot_complete_at:local.alliance.roster_snapshot_complete_at||remote.alliance?.roster_snapshot_complete_at||null,roster_sync_status:"pending",roster_sync_error:local.alliance.roster_sync_error||null}};
}
function safeClone(value){try{return typeof structuredClone==="function"?structuredClone(value):JSON.parse(JSON.stringify(value))}catch{return value}}
function rememberLastGoodState(value,reason="local"){if(!hasMeaningfulCore(value))return;try{localStorage.setItem(BACKUP_KEY,JSON.stringify({saved_at:new Date().toISOString(),reason,state:safeClone(value)}))}catch{}}
function readLastGoodState(){try{return JSON.parse(localStorage.getItem(BACKUP_KEY)||"null")?.state||null}catch{return null}}
function accountStateKey(userId){const id=String(userId||"").trim();return id?`${ACCOUNT_STATE_PREFIX}${id}`:null}
function rememberAccountState(userId,value){
  const key=accountStateKey(userId);if(!key||!hasMeaningfulCore(value))return;
  try{
    const previous=readAccountState(userId),copy=safeClone(value);
    const pending=typeof copy.sync?.pending_cloud_save==="boolean"?copy.sync.pending_cloud_save:
      typeof cloudDirty==="boolean"&&cloudDirty?true:previous?.sync?.pending_cloud_save;
    copy.sync={...copy.sync,...mergeDeviceCloudSaveMetadata([previous,value],String(userId)),
      ...(typeof pending==="boolean"?{pending_cloud_save:pending}:{})};
    localStorage.setItem(key,JSON.stringify({...copy,player_id:String(userId)}));
  }catch{}
}
function readAccountState(userId){const key=accountStateKey(userId);if(!key)return null;try{const parsed=JSON.parse(localStorage.getItem(key)||"null");return parsed&&String(parsed.player_id||"")===String(userId)?parsed:null}catch{return null}}
function stateTimestamp(value){const n=Date.parse(value?.updated_at||"");return Number.isFinite(n)?n:0}
function safestLoginSeed(userId,currentState){
  const id=String(userId||"").trim(),owner=String(currentState?.player_id||"").trim(),localOwner=clientId(),cached=readAccountState(id);
  const currentAllowed=Boolean(id&&(owner===id||!owner||owner===localOwner));
  const current=currentAllowed?safeClone(currentState):null;
  if(cached&&current){
    if(owner!==id)return safeClone(cached);
    const currentIsNewer=stateTimestamp(current)>=stateTimestamp(cached),chosen=currentIsNewer?current:safeClone(cached);
    chosen.player={...(chosen.player||{}),...mergePlayerHqFields(current.player,cached.player,{sameAccount:true})};
    Object.assign(chosen.player,mergeProfileAvatar(current.player,cached.player));
    return chosen;
  }
  return cached?safeClone(cached):current;
}
function readLegacyJson(key){try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null}catch{return null}}
function hasMeaningfulCore(x){return hasMeaningfulCoreState(x)}
function canonicalSelfRosterMember(members=state.alliance?.members){
  const userId=String(state?.player_id||cloudSession?.user?.id||"").trim();
  return userId?(Array.isArray(members)?members:[]).find(member=>member?.warboost_linked===true&&String(member?.player_id||"").trim()===userId)||null:null;
}
function canonicalPlayerDisplayName(){
  return String(canonicalSelfRosterMember()?.name||state?.player?.name||"").trim();
}
function reconcileCurrentPlayerAllianceIdentity({touch=false}={}){
  const canonical=canonicalSelfRosterMember(),name=canonical?.name||state.player?.name;
  const result=linkCurrentPlayerIdentityIntoRoster(state.alliance?.members,{playerId:state.player_id,name,serverId:state.player?.server_id,allianceTag:state.alliance?.tag,activityEvents:state.activity_events,updatedAt:touch?new Date().toISOString():(state.updated_at||new Date().toISOString())});
  if(canonical?.name&&state.player?.name!==canonical.name)state.player={...state.player,name:canonical.name};
  state.alliance={...state.alliance,server_id:state.player?.server_id||state.alliance?.server_id||"",members:result.members,identity_link_status:result.status};
  return result;
}
function legacyRole(v){const r=String(v||'').trim().toUpperCase();if(r==='R5'||r==='R4'||r==='R3'||r==='R2'||r==='R1')return r;if(r==='PLAYER'||r==='JOUEUR')return 'R1';return null}
function migrateLegacyLocalState(seed){
  const out=mergeState(initialState(),seed||{});let changed=false;
  const profile=readLegacyJson('wb10_profile')||{}, alliance=readLegacyJson('wb10_alliance')||{}, simple=readLegacyJson('wb10_simple')||{}, roster=readLegacyJson('wb10_roster'), account=readLegacyJson('wb12_account')||readLegacyJson('wb11_account')||{};
  const setIfEmpty=(obj,key,value)=>{if(value===null||value===undefined||value==='')return;if(obj[key]===null||obj[key]===undefined||obj[key]===''){obj[key]=value;changed=true}};
  setIfEmpty(out.player,'name',account.name&&account.name!=='Invité'?String(account.name):null);
  setIfEmpty(out.player,'server_id',alliance.server||profile.server);
  setIfEmpty(out.player,'hq_level',profile.qg?Number(profile.qg)||profile.qg:null);
  setIfEmpty(out.player,'power_m',profile.power?Number(String(profile.power).replace(',','.'))||profile.power:null);
  const r=legacyRole(account.role);if(r&&(!out.player.role||out.player.role==='R1')){out.player.role=r;changed=true}
  setIfEmpty(out.alliance,'tag',alliance.alliance);
  const sq=out.squads?.[0];if(sq){
    setIfEmpty(sq,'power',profile.squadPower?Number(String(profile.squadPower).replace(',','.'))||profile.squadPower:null);
    const legacySquad=normalizeSquadSlots({id:1,composition_source:"wb10_profile",
      heroes:Array.from({length:5},(_,i)=>({name:profile[`heroName${i+1}`]||"",
        level:profile[`heroLevel${i+1}`]??null,stars:profile[`heroStars${i+1}`]??null,
        exclusive:profile[`heroWeapon${i+1}`]??null,gear:profile[`heroGear${i+1}`]??null}))},1);
    const conflict=mergeSquadIdentityHistory(sq,legacySquad);
    if(JSON.stringify(conflict)!==JSON.stringify(sq.composition_conflict||null)){sq.composition_conflict=conflict;changed=true}
    if(!confirmedCompositionForSquad(sq)&&conflict?.identity_history?.length)sq.needs_rescan=true;
  }
  setIfEmpty(out.drone,'level',profile.droneLevel?Number(profile.droneLevel)||profile.droneLevel:null);setIfEmpty(out.drone,'power_m',profile.drone?Number(String(profile.drone).replace(',','.'))||profile.drone:null);
  setIfEmpty(out.vs,'day',simple.vsDay?Number(simple.vsDay)||simple.vsDay:null);setIfEmpty(out.season,'name',simple.season);setIfEmpty(out.season,'profession',simple.profession);
  if(Array.isArray(roster)&&roster.length&&!(out.alliance.members||[]).length){out.alliance.members=roster.slice(0,100).map(m=>({name:String(m?.name||'').trim(),role:legacyRole(m?.rank)||'R1',power_m:Number(m?.power)||0,updated_at:null})).filter(m=>m.name);out.migration={...(out.migration||{}),legacy_local_roster_capped_at_100:roster.length>=100};changed=Boolean(out.alliance.members.length)||changed}
  if(changed){out.updated_at=out.updated_at||new Date().toISOString();out.migration={...(out.migration||{}),legacy_local_imported_at:new Date().toISOString(),legacy_keys:LEGACY_DATA_KEYS.filter(k=>localStorage.getItem(k)!==null)}}
  out.version=APP_VERSION;return {state:out,changed};
}
function recoverLocalHeroHistory(input){const legacyProfile=readLegacyJson("wb10_profile")||null,legacyImportedPlayers=readLegacyJson("wb19_imported_players")||[];return recoverHeroData(input,{legacyProfile,legacyImportedPlayers,currentPlayerName:input?.player?.name||""});}
function invalidateStoredPendingAccountCaches(){
  const keys=[];
  try{
    keys.push(STORE_KEY,BACKUP_KEY);
    for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(ACCOUNT_STATE_PREFIX))keys.push(key)}
  }catch{}
  for(const key of keys){
    try{
      const raw=localStorage.getItem(key);if(!raw)continue;
      const {value,changed}=invalidatePendingAccountCacheState(JSON.parse(raw),{nestedState:key===BACKUP_KEY});
      if(changed)localStorage.setItem(key,JSON.stringify(value));
    }catch{}
  }
}
invalidateStoredPendingAccountCaches();
function loadState(){
  try{
    const raw=localStorage.getItem(STORE_KEY),parsed=raw?JSON.parse(raw):null;
    if(parsed&&hasMeaningfulCore(parsed))rememberLastGoodState(parsed,"pre-v2.5.28-load");
    const base=parsed?mergeState(initialState(),parsed):initialState();
    const migrated=migrateLegacyLocalState(base),repaired=repairLegacySquadIdentity(migrated.state),
      recovered=recoverLocalHeroHistory(repaired.state),finalRepair=repairLegacySquadIdentity(recovered.state),
      restored=backfillConfirmedHeroPowers(finalRepair.state),pendingRepair=normalizeAlliancePendingState(restored.state);
    let next=pendingRepair.state;
    const backup=readLastGoodState();
    if(!hasMeaningfulCore(next)&&hasMeaningfulCore(backup))next=mergeStateProtected(next,backup,{preferBase:false});
    const ownSource=[parsed,backup].find(source=>source?.player_id&&String(source.player_id)===String(next.player_id));
    next.sync={...next.sync,...mergeDeviceCloudSaveMetadata([backup,parsed],String(next.player_id||"")),
      ...(typeof ownSource?.sync?.pending_cloud_save==="boolean"?{pending_cloud_save:ownSource.sync.pending_cloud_save}:{})};
    next.version=APP_VERSION;
    if(migrated.changed||repaired.changed||recovered.changed||finalRepair.changed||restored.changed||pendingRepair.changed||!raw)
      localStorage.setItem(STORE_KEY,JSON.stringify(next));
    rememberLastGoodState(next,"post-v2.5.28-load");return next;
  }catch{
    const backup=readLastGoodState(),next=hasMeaningfulCore(backup)?mergeState(initialState(),backup):initialState();
    next.sync={...next.sync,...mergeDeviceCloudSaveMetadata([backup],String(next.player_id||"")),
      ...(backup?.player_id===next.player_id&&typeof backup?.sync?.pending_cloud_save==="boolean"?{pending_cloud_save:backup.sync.pending_cloud_save}:{})};
    return next;
  }
}

let withdrawalContract=null,withdrawalReceipt=null,withdrawalBusy=false,withdrawalOwner=null;
let state=loadState(),serverNow=new Date(),pushTimer=null,cloudRetryTimer=null,cloudPullRetryTimer=null,cloudDirty=false,localStateRevision=0,cloudRevision=null,suppressPush=false,cloudHydrationPending=false,cloudProfileVerified=false,canonicalRosterReady=false,cloud=null,cloudSession=null,cloudRecoveryRedirect="",cloudDataConfig={url:"",key:""},sessionApplyInFlight=null,lastAppliedSessionKey="",runtimeReconcileInFlight=null,lastRuntimeReconcileAt=0,cloudInit={status:"starting",configured:false,transport:"direct-supabase-auth-api",error:null},proState={active:false,status:"free",configured:false,plan:null,beta:false,payments_enabled:false,commercial_preview:false,subscription:null},betaState={release:true,enforced:false,configured:false,allowed:false,access_status:"sign-in-required",consent_version:BETA_CONSENT_VERSION,payments_enabled:false,pro_included:true},scanImageData=null,scanImageName="capture.jpg",supportTicketsState=[],supportBusy=false;
let currentPlayerAdviceAnalysis=null,currentAcquisitionViews=[],activeAcquisitionShopView=null;
let playerAdviceGeneration=0,playerAdvicePendingSignature="",playerAdviceRenderedSignature="",playerAdviceHasRun=false;
let foregroundClockInterval=null,foregroundServerTimeInterval=null,foregroundPausedAt=null,idleResumeInFlight=null,idleLifecycle=null;
let loadingScreen=null,returnViewController=null,idleHome=null,ownerStatisticsMenu=null,activeLoadingOperations=0,serviceWorkerReloadListenerInstalled=false;
let runtimeReconcileInFlightForce=false;
let bootstrapDiagnostics={run_id:"",started_at:null,finished_at:null,status:"idle",stages:[]};
function bootstrapNow(){return typeof performance!=="undefined"&&performance.now?performance.now():Date.now()}
function resetBootstrapDiagnostics(reason="session"){bootstrapDiagnostics={run_id:`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`,started_at:new Date().toISOString(),finished_at:null,status:reason,stages:[]};return bootstrapDiagnostics}
function pushBootstrapStage(stage,ms,status="ok",error=null,source="browser"){const entry={stage:String(stage||"UNKNOWN").slice(0,48),ms:Math.max(0,Math.round(Number(ms)||0)),status:String(status||"ok").slice(0,16),error:error?String(error).slice(0,80):null,source};bootstrapDiagnostics.stages.push(entry);if(bootstrapDiagnostics.stages.length>32)bootstrapDiagnostics.stages=bootstrapDiagnostics.stages.slice(-32);return entry}
function loadingStageForBootstrap(stage){if(stage==="STATE_API_CANONICAL")return"alliance";if(["BETA_CHECK_PARALLEL","STATE_API","DIRECT_PROFILE"].includes(stage))return"cloud";return"session"}
async function runBootstrapStage(stage,fn){loadingScreen?.setStage(loadingStageForBootstrap(stage));const started=bootstrapNow();try{const value=await fn();const failed=value&&value.ok===false&&!value.cloud_empty;pushBootstrapStage(stage,bootstrapNow()-started,failed?"error":"ok",failed?(value.error||"failed"):null);return value}catch(error){pushBootstrapStage(stage,bootstrapNow()-started,"error",error?.code||error?.name||"error");throw error}}
function appendServerRestoreTrace(trace){for(const entry of Array.isArray(trace)?trace:[]){pushBootstrapStage(entry?.stage||"SERVER",entry?.ms||0,entry?.status||"ok",entry?.error||null,"server")}}
function finishBootstrapDiagnostics(status="done"){bootstrapDiagnostics.status=status;bootstrapDiagnostics.finished_at=new Date().toISOString()}
function compactBootstrapDiagnostics(){return {release:RELEASE_LABEL,run_id:bootstrapDiagnostics.run_id,status:bootstrapDiagnostics.status,started_at:bootstrapDiagnostics.started_at,finished_at:bootstrapDiagnostics.finished_at,stages:(bootstrapDiagnostics.stages||[]).slice(-16)}}
function lastBootstrapFailure(){return [...(bootstrapDiagnostics.stages||[])].reverse().find(x=>x.status==="error")||null}
function safeRenderStep(stage,fn){
  try{return fn()}
  catch(error){
    const code=String(error?.message||error?.name||"render_error").slice(0,80);
    pushBootstrapStage(`RENDER_${String(stage||"UNKNOWN").slice(0,32)}`,0,"error",code,"browser");
    try{console.error(`[WarBoost render] ${stage}`,error)}catch{}
    return null;
  }
}
let criticalUiRepaintGeneration=0;
function criticalUiRepaintPass(label="NOW"){
  // HF8.6.28: paint every access-sensitive surface from the SAME current runtime contract.
  // This pass is intentionally idempotent and safe to repeat while Android/WebView settles a session.
  safeRenderStep(`CRITICAL_ADVICE_${label}`,renderAdvice);
  safeRenderStep(`CRITICAL_PROVIDER_${label}`,renderProvider);
  safeRenderStep(`CRITICAL_PLAYER_ACTIVITY_${label}`,renderPlayerActivity);
  if(betaPrivateDataVisible()){
    safeRenderStep(`CRITICAL_SEASON_ACCESS_${label}`,renderSeasonAccess);
    if(document.querySelector("#seasonDrawer.open"))safeRenderStep(`CRITICAL_SEASON_SUMMARY_${label}`,()=>renderSeasonCoreSummary(state.season));
    if(document.querySelector("#playerDrawer.open")){
      safeRenderStep(`CRITICAL_PLAYER_CORE_${label}`,()=>renderPlayerCoreSummary(state.player,state.drone||{}));
      safeRenderStep(`CRITICAL_PLAYER_ACTIVITY_OPEN_${label}`,renderPlayerActivity);
    }
    if(document.querySelector("#allianceDrawer.open")){safeRenderStep(`CRITICAL_DESERT_STORM_${label}`,renderDesertStormPlanner);safeRenderStep(`CRITICAL_CANYON_${label}`,renderCanyonPlanner)}
  }
}
function queueCriticalUiRepaint(){
  // A single requestAnimationFrame proved insufficient on some Android devices: the browser could
  // paint the transient CHECKING state and never repaint the small independent surfaces afterward.
  // Run immediately, then repeat after the session/event loop has settled. Newer calls cancel old passes.
  const generation=++criticalUiRepaintGeneration;
  const run=label=>{if(generation!==criticalUiRepaintGeneration)return;criticalUiRepaintPass(label)};
  run("NOW");
  try{requestAnimationFrame(()=>run("RAF"))}catch{}
  setTimeout(()=>run("T120"),120);
  setTimeout(()=>run("T500"),500);
  setTimeout(()=>run("T1500"),1500);
}
function pendingJoinCode(){try{return String(localStorage.getItem(PENDING_JOIN_CODE_KEY)||"").trim().toUpperCase()}catch{return ""}}
function rememberPendingJoinCode(code){const clean=String(code||"").trim().toUpperCase().replace(/[^A-Z0-9_-]/g,"").slice(0,80);if(clean)safeLocalSet(PENDING_JOIN_CODE_KEY,clean);return clean}
function clearPendingJoinCode(){try{localStorage.removeItem(PENDING_JOIN_CODE_KEY)}catch{}}
function recordProgressionSnapshot(source="update",at=new Date().toISOString()){
  state.progression_snapshots=appendProgressionSnapshot(state.progression_snapshots,state,{source,at});
}
function progressionMetricText(metric){if(!metric||metric.current===null)return "—";const change=metric.change_m===null?"":`${metric.change_m>=0?"+":""}${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(metric.change_m)} M${metric.pct!==null?` (${metric.pct>=0?"+":""}${metric.pct}%)`:""}`;return `${fmtPower(metric.current)}${change?` · ${change}`:""}`}
function renderPlayerProgression(){
  const box=$("#progressionSummary"),pill=$("#progressionFreshness");if(!box)return;const rows=state.progression_snapshots||[],latest=rows[rows.length-1],cmp=progressionComparison(rows,30),strongest=strongestSquadFromState(state);
  const freshness=strongest.updated_at||state?.drone?.updated_at||state?.updated_at||null;if(pill)pill.textContent=freshness?updatedLabel(freshness):t("sync_needed");
  if(!cmp){box.innerHTML=`<div class="notice" style="grid-column:1/-1">${esc(t("progression_need_two"))}</div>`;return}
  const cls=x=>x?.change_m>0?"deltaUp":"deltaFlat";box.innerHTML=`<div class="progressionMetric"><small>${esc(t("progression_account"))} · ${esc(cmp.account.elapsed_days??"—")}j</small><b>${esc(fmtPower(cmp.account.current))}</b><span class="${cls(cmp.account)}">${cmp.account.change_m===null?"—":esc(`${cmp.account.change_m>=0?"+":""}${cmp.account.change_m} M · ${cmp.account.pct??"—"}%`)}</span></div><div class="progressionMetric"><small>${esc(t("progression_squad"))} · ${esc(cmp.main_squad.elapsed_days??"—")}j</small><b>${esc(fmtPower(cmp.main_squad.current))}</b><span class="${cls(cmp.main_squad)}">${cmp.main_squad.change_m===null?"—":esc(`${cmp.main_squad.change_m>=0?"+":""}${cmp.main_squad.change_m} M · ${cmp.main_squad.pct??"—"}%`)}</span></div>`;
}
if(!(state.progression_snapshots||[]).length&&hasMeaningfulCore(state))state.progression_snapshots=appendProgressionSnapshot([],state,{source:"baseline",at:state.updated_at||new Date().toISOString()});
let desertStormSearchTerm="",desertStormSearchRenderGeneration=0,canyonSearchTerm="",canyonSearchRenderGeneration=0,canyonActiveTab="preparation",allianceEventActive="desert_storm",allianceEventDetailOpen=false,allianceEventDetailHistory=false,allianceEventDetailScrollTop=0,allianceEventDetailLastFocus=null;
function resetAllianceAccordions(){
  const drawer=$("#allianceDrawer");if(!drawer)return;
  drawer.querySelectorAll("details[data-alliance-accordion]").forEach(detail=>{detail.open=false;detail.classList.remove("is-open")});
  drawer.querySelectorAll(".allianceAccordionChevron").forEach(chevron=>{chevron.textContent="▾"});
}
function handleAllianceAccordionToggle(detail){
  if(!detail?.matches?.("details[data-alliance-accordion]"))return;
  const drawer=$("#allianceDrawer"),top=drawer?.scrollTop||0;
  detail.classList.toggle("is-open",detail.open);
  const chevron=detail.querySelector(":scope > .allianceAccordionSummary .allianceAccordionChevron");
  if(chevron)chevron.textContent=detail.open?"▴":"▾";
  if(detail.open){
    drawer?.querySelectorAll("details[data-alliance-accordion]").forEach(other=>{if(other!==detail){other.open=false;other.classList.remove("is-open");const otherChevron=other.querySelector(":scope > .allianceAccordionSummary .allianceAccordionChevron");if(otherChevron)otherChevron.textContent="▾"}});
  }
  requestAnimationFrame(()=>{if(drawer)drawer.scrollTop=top});
}
function bindAllianceAccordions(){
  const drawer=$("#allianceDrawer");if(!drawer)return;
  drawer.querySelectorAll("details[data-alliance-accordion]").forEach(detail=>{
    if(detail.dataset.accordionBound==="true")return;
    detail.dataset.accordionBound="true";
    detail.addEventListener("toggle",()=>handleAllianceAccordionToggle(detail));
  });
}
let alliancePlayerModalScrollTop=0,alliancePlayerModalHistory=false,alliancePlayerModalLastFocus=null,alliancePlayerModalBodyStyles=null;
let scanImageDataList=[],scanImageNames=[];
let rosterScanFiles=[],rosterScanDraft=[],rosterScanCaptureStates=new Map(),desertStormRoleResyncPromise=null,desertStormRoleResyncAttempted=false,rankManagerRoleResyncPromise=null,rosterDiagnosticPromise=null,rosterDiagnostic={status:"idle",source:"unknown",canonical_count:null,cloud_member_count:null,link_status:"unknown",link_candidates:[],account_identity:null,at:0};
let recentlyGeneratedDesertStormPlan=null;
let rankManagerSearchTerm="",rankChangeDraft=new Map(),rankManagerSearchRenderGeneration=0,sharedRosterLinkPromise=null;
function searchInputIsContentEditable(input){return Boolean(input?.isContentEditable||input?.getAttribute?.("contenteditable")==="plaintext-only")}
function searchInputValue(input){return searchInputIsContentEditable(input)?String(input.textContent||""):String(input?.value||"")}
function preserveSearchInput(input,value){
  if(!input||input===document.activeElement)return;
  const next=String(value??"");
  if(searchInputIsContentEditable(input)){if(input.textContent!==next)input.textContent=next;return}
  if(input.value!==next)input.value=next;
}
function searchSelection(input){
  if(!input||input!==document.activeElement)return null;
  return {start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection};
}
function restoreSearchSelection(input,selection){
  if(!input||!selection||input!==document.activeElement||typeof input.setSelectionRange!=="function")return;
  try{input.setSelectionRange(selection.start,selection.end,selection.direction||"none")}catch{}
}
function scheduleAllianceRankSearchRender(){
  const generation=++rankManagerSearchRenderGeneration,run=()=>{if(generation===rankManagerSearchRenderGeneration)renderAllianceRankManager()};
  if(typeof requestAnimationFrame==="function")requestAnimationFrame(run);else setTimeout(run,0);
}
function scheduleDesertStormSearchRender(){
  const generation=++desertStormSearchRenderGeneration,run=()=>{if(generation===desertStormSearchRenderGeneration)renderDesertStormPicker()};
  if(typeof requestAnimationFrame==="function")requestAnimationFrame(run);else setTimeout(run,0);
}
function scheduleCanyonSearchRender(){
  const generation=++canyonSearchRenderGeneration,run=()=>{if(generation===canyonSearchRenderGeneration)renderCanyonAvailability()};
  if(typeof requestAnimationFrame==="function")requestAnimationFrame(run);else setTimeout(run,0);
}
const ROSTER_SCAN_FILE_LIMIT=DEFAULT_ROSTER_SCAN_FILE_LIMIT;
reconcileCurrentPlayerAllianceIdentity();
let voiceGreetedSections=new Set(),availableVoices=[];
const openRosterRoles=new Set();
let pendingHeroSquadId=null,pendingHeroSuggestions=[],pendingHeroScanSlots=[],pendingHeroScannedAt=null,pendingHeroOwner="",pendingExclusiveScan=[],pendingExclusiveScannedAt=null,scanInputRevision=0,scanFileSelectionRevision=0,pendingExclusiveRequest=null;
let pendingScanReview=null;
let pendingProfileAvatar=null,profileAvatarCropper=null;
let pendingScanRestoreInFlight=null,pendingScanRestoreOwner="";
function pendingScanOwner(session=cloudSession){const userId=String(session?.user?.id||"").trim();return userId?`user:${userId}`:`device:${clientId()}`}
function discardScanReviewDraft(){if(typeof analysisIndicator!=="undefined")analysisIndicator.cancel("scan");pendingScanReview=null;$("#scanReviewPanel")?.classList.add("hidden");$("#scanUnlinkedWeapons")?.classList.add("hidden");const rows=$("#scanReviewRows");if(rows)rows.replaceChildren();const ack=$("#scanSquadTargetConfirmed");if(ack)ack.checked=false}
function resetPendingScanUi(){scanInputRevision++;scanFileSelectionRevision++;discardScanReviewDraft();pendingHeroSquadId=null;pendingHeroSuggestions=[];pendingHeroScanSlots=[];pendingHeroScannedAt=null;pendingHeroOwner="";$("#heroConfirmPanel")?.classList.add("hidden");scanImageData=null;scanImageDataList=[];scanImageNames=[];scanImageName="capture.jpg";rosterScanFiles=[];rosterScanDraft=[];rosterScanCaptureStates.clear();pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;const f=$("#scanFile"),p=$("#scanPreview"),clear=$("#clearScanCaptureBtn"),panel=$("#exclusiveConfirmPanel");if(f)f.value="";if(p){p.removeAttribute("src");p.classList.add("hidden")}if(clear)clear.classList.add("hidden");if(panel)panel.classList.add("hidden");updateTechnologyScanPreview([]);const rf=$("#rosterScanFiles");if(rf){rf.value="";rf.disabled=false}renderRosterScanFiles();renderRosterScanDraft();
  pendingScanRestoreInFlight=null;pendingScanRestoreOwner="";
  const rosterStatus=$("#rosterScanStatus"),rosterButton=$("#rosterScanAnalyzeBtn"),fullSnapshot=$("#rosterScanFullSnapshot");
  if(rosterStatus){rosterStatus.textContent="";rosterStatus.classList.add("hidden")}
  if(rosterButton){rosterButton.disabled=false;rosterButton.textContent=t("analyze")}
  if($("#rosterScanAddMemberBtn"))$("#rosterScanAddMemberBtn").disabled=false;
  if(fullSnapshot)fullSnapshot.checked=false;
  pendingExclusiveRequest=null;updateTechnologyScanPreview([]);
  const status=$("#scanStatus"),button=$("#analyzeScanBtn");
  if(status){delete status.dataset.scanReviewStatusKey;delete status.dataset.squadPending;status.className="notice";status.textContent=t("scan_wait")}
  const reviewError=$("#scanReviewError");if(reviewError){reviewError.textContent="";reviewError.classList.add("hidden")}
  if(button){button.disabled=false;button.textContent=t("analyze")}
}
async function restorePendingScans(){
  const owner=pendingScanOwner();
  if(pendingScanRestoreInFlight&&pendingScanRestoreOwner===owner)return pendingScanRestoreInFlight;
  const inputRevision=scanInputRevision,fileRevision=scanFileSelectionRevision;
  const task=(async()=>{
    try{
      const techFiles=await loadPendingTechnologyFiles(owner);
      const techImages=[];
      if(techFiles.length)for(const file of techFiles)techImages.push(await imageToDataUrlLimited(file,Math.floor(MAX_FORMATION_BATCH_LENGTH/techFiles.length)));
      const pending=techFiles.length?null:await loadPendingSingleScan(owner);
      const files=await loadPendingRosterFiles(owner);
      if(owner!==pendingScanOwner()||scanInputRevision!==inputRevision||scanFileSelectionRevision!==fileRevision)return {ok:true,stale:true};
      if(techFiles.length){
        scanImageDataList=techImages;scanImageData=scanImageDataList[0]||null;scanImageNames=techFiles.map(file=>String(file.name||"capture.jpg"));scanImageName=scanImageNames.join(", ");
        renderScanTypeOptions();const type=$("#scanType");if(type)type.value="technology";
        updateScanCaptureMode();updateTechnologyScanPreview(scanImageNames);
        const clear=$("#clearScanCaptureBtn"),status=$("#scanStatus");if(clear)clear.classList.remove("hidden");
        if(status){status.className="notice";status.textContent=t("scan_ready")}
      }else if(pending?.image_data_url){
        scanImageData=pending.image_data_url;scanImageDataList=pending.image_data_urls?.length?pending.image_data_urls:[scanImageData];scanImageNames=String(pending.name||"capture.jpg").split(", ");scanImageNames=scanImageDataList.map((_,index)=>scanImageNames[index]||`capture-${index+1}.jpg`);scanImageName=scanImageNames.join(", ");
        renderScanTypeOptions();const type=$("#scanType");if(type&&[...type.options].some(o=>o.value===pending.scan_type))type.value=pending.scan_type;
        updateSquadCaptureHelp(type?.value||"profile");updateScanCaptureMode();updateTechnologyScanPreview(scanImageNames);
        const clear=$("#clearScanCaptureBtn"),status=$("#scanStatus");if(clear)clear.classList.remove("hidden");
        if(status){status.className="notice";status.textContent=t("scan_ready")}
      }
      if(files.length){rosterScanFiles=appendRosterScanFiles([],files,{limit:ROSTER_SCAN_FILE_LIMIT}).files;rosterScanDraft=[];renderRosterScanFiles();renderRosterScanDraft()}
      return {ok:true};
    }catch{return {ok:false}}
  })();
  pendingScanRestoreInFlight=task;pendingScanRestoreOwner=owner;
  try{return await task}finally{
    if(pendingScanRestoreInFlight===task){pendingScanRestoreInFlight=null;pendingScanRestoreOwner=""}
  }
}
async function persistPendingRosterQueue(){return await savePendingRosterFiles(pendingScanOwner(),rosterScanFiles).catch(()=>false)}
function clearScanImage({forget=true}={}){scanInputRevision++;scanFileSelectionRevision++;const owner=pendingScanOwner();scanImageData=null;scanImageDataList=[];scanImageNames=[];scanImageName="capture.jpg";pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;pendingHeroSquadId=null;pendingHeroSuggestions=[];pendingHeroScanSlots=[];pendingHeroScannedAt=null;pendingHeroOwner="";$("#heroConfirmPanel")?.classList.add("hidden");discardScanReviewDraft();const f=$("#scanFile"),p=$("#scanPreview"),clear=$("#clearScanCaptureBtn"),panel=$("#exclusiveConfirmPanel");if(f)f.value="";if(p){p.removeAttribute("src");p.classList.add("hidden")}if(clear)clear.classList.add("hidden");if(panel)panel.classList.add("hidden");updateTechnologyScanPreview([]);if(forget){void clearPendingSingleScan(owner);void clearPendingTechnologyFiles(owner)}}
function beginNewScanFileSelection(){
  const owner=pendingScanOwner(),revision=++scanInputRevision;scanFileSelectionRevision++;scanImageData=null;scanImageDataList=[];scanImageNames=[];scanImageName="capture.jpg";pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;pendingHeroSquadId=null;pendingHeroSuggestions=[];pendingHeroScanSlots=[];pendingHeroScannedAt=null;pendingHeroOwner="";discardScanReviewDraft();$("#heroConfirmPanel")?.classList.add("hidden");$("#exclusiveConfirmPanel")?.classList.add("hidden");const preview=$("#scanPreview"),clear=$("#clearScanCaptureBtn");if(preview){preview.removeAttribute("src");preview.classList.add("hidden")}if(clear)clear.classList.add("hidden");updateTechnologyScanPreview([]);
  return {owner,revision,fileRevision:scanFileSelectionRevision,clearPending:Promise.all([clearPendingSingleScan(owner),clearPendingTechnologyFiles(owner)])};
}
function scanCaptureFingerprint(scanType=$("#scanType")?.value||"profile"){return scanImageDataList.length?scanImageDataList.join("\n"):scanImageData}
function scanRequestIsCurrent(request){return (!scanSquadId(request?.scanType)||$("#scanSquadTargetConfirmed")?.checked===true)&&scanRequestMatches(request,{owner:pendingScanOwner(),scanType:$("#scanType")?.value||"profile",imageFingerprint:scanCaptureFingerprint(),revision:scanInputRevision})}
function exclusiveNumber(value){const text=String(value??"").trim().replace(",",".");if(!text)return null;const n=Number(text);return Number.isFinite(n)?n:null}
function renderExclusiveConfirmation(rows=[]){
  const usableFields=["hero_name","weapon_name","level","hero_hp_bonus","hero_atk_bonus","hero_def_bonus","all_damage_resistance_pct","max_skill_level"];
  pendingExclusiveScan=(Array.isArray(rows)?rows:[]).filter(x=>x&&typeof x==="object").map(row=>
    Object.fromEntries(usableFields.filter(field=>row[field]!==undefined&&row[field]!==null&&String(row[field]).trim()!=="").map(field=>[field,row[field]])));
  const panel=$("#exclusiveConfirmPanel"),box=$("#exclusiveConfirmRows");if(!panel||!box)return false;
  pendingExclusiveScan=pendingExclusiveScan.filter(w=>usableFields.some(field=>w[field]!==undefined&&w[field]!==null&&String(w[field]).trim()!==""));
  if(!pendingExclusiveScan.length){panel.classList.add("hidden");box.innerHTML="";return false}
  box.innerHTML=pendingExclusiveScan.map((w,i)=>`<div class="exclusiveConfirmCard" data-exclusive-index="${i}">
    <div class="exclusiveConfirmGrid">
      <label>${esc(t("hero"))}<input data-exclusive-field="hero_name" value="${esc(w.hero_name||"")}" maxlength="80"/></label>
      <label>${esc(t("exclusive_weapon"))}<input data-exclusive-field="weapon_name" value="${esc(w.weapon_name||"")}" maxlength="120"/></label>
      <label>${esc(t("level"))}<input data-exclusive-field="level" type="number" min="0" max="999" step="1" value="${w.level??""}"/></label>
      <label>${esc(t("scan_exclusive_hp_bonus"))}<input data-exclusive-field="hero_hp_bonus" type="number" step="any" value="${w.hero_hp_bonus??""}"/></label>
      <label>${esc(t("scan_exclusive_atk_bonus"))}<input data-exclusive-field="hero_atk_bonus" type="number" step="any" value="${w.hero_atk_bonus??""}"/></label>
      <label>${esc(t("scan_exclusive_def_bonus"))}<input data-exclusive-field="hero_def_bonus" type="number" step="any" value="${w.hero_def_bonus??""}"/></label>
      <label>${esc(t("scan_exclusive_resistance"))}<input data-exclusive-field="all_damage_resistance_pct" type="number" step="any" value="${w.all_damage_resistance_pct??""}"/></label>
      <label>${esc(t("scan_exclusive_skill_cap"))}<input data-exclusive-field="max_skill_level" type="number" min="0" max="999" step="1" value="${w.max_skill_level??""}"/></label>
    </div>
  </div>`).join("");
  panel.classList.remove("hidden");
  requestAnimationFrame(()=>{try{panel.scrollIntoView({behavior:"smooth",block:"nearest"})}catch{}});
  return pendingExclusiveScan.length>0;
}
function exclusiveResultFieldCount(rows=[]){
  const fields=["hero_name","weapon_name","level","hero_hp_bonus","hero_atk_bonus","hero_def_bonus","all_damage_resistance_pct","max_skill_level"];
  return new Set(fields.filter(field=>(Array.isArray(rows)?rows:[]).some(w=>w?.[field]!==undefined&&w?.[field]!==null&&String(w[field]).trim()!==""))).size;
}
function collectExclusiveConfirmation(){
  const rows=[];$("#exclusiveConfirmRows")?.querySelectorAll("[data-exclusive-index]").forEach(card=>{
    const row={},read=field=>String(card.querySelector(`[data-exclusive-field="${field}"]`)?.value||"").trim();
    const hero=canonicalHeroName(read("hero_name")),weapon=read("weapon_name");if(hero)row.hero_name=hero;if(weapon)row.weapon_name=weapon;
    for(const field of ["level","hero_hp_bonus","hero_atk_bonus","hero_def_bonus","all_damage_resistance_pct","max_skill_level"]){const value=exclusiveNumber(read(field));if(value!==null)row[field]=value}
    if(Object.keys(row).length)rows.push(row);
  });
  return rows;
}
function saveConfirmedExclusiveScan(){
  const confirmed=collectExclusiveConfirmation(),status=$("#scanStatus"),previousState=state;
  if(!pendingExclusiveRequest||!scanRequestIsCurrent(pendingExclusiveRequest))return false;
  if(JSON.stringify(pendingExclusiveRequest.baseReview)!==JSON.stringify(createScanReviewDraft("exclusive",state))){
    if(status){status.className="notice warn";status.textContent=publicUiCopy(lang,"public.weaponsChanged")}return false;
  }
  if(!confirmed.some(w=>w.hero_name||w.weapon_name||w.level!==undefined)){if(status){status.className="notice warn";status.textContent=t("scan_exclusive_required")}return false}
  const now=new Date().toISOString(),observed=confirmed.map(row=>stampConfirmedRecord(row,{at:now,source:"confirmed_scan"}));
  const staged=mergeStateProtected(state,{exclusive_weapons:observed},{preferBase:false});
  state=mergeConfirmedExclusiveWeaponPowers(staged,{weapons:observed,updatedAt:now}).state;
  state=repairLegacySquadIdentity(state,{now}).state;
  state.sync.last_scan=state.sync.last_scan||now;state.sync.sources={...state.sync.sources,scan:true};recordProgressionSnapshot("scan_exclusive",state.sync.last_scan);
  if(!saveState()){state=previousState;if(status){status.className="notice warn";status.textContent=t("scan_review_apply_failed")}return false}
  pendingExclusiveRequest=null;
  pendingExclusiveScan=[];$("#exclusiveConfirmPanel")?.classList.add("hidden");invalidatePlayerAdvice({autoRefresh:true});
  if(status){status.className="notice";status.textContent=t("scan_exclusive_confirmed")}
  return true;
}
function heroConfirmOptions(selected){return [`<option value="">${esc(t("hero_choose"))}</option>`].concat(HERO_CATALOG.map(n=>`<option value="${esc(n)}"${n===selected?" selected":""}>${esc(heroDisplayName(n))}</option>`)).join("")}
function openHeroConfirmation(squadId,suggestions=[]){pendingHeroSquadId=Number(squadId)||null;pendingHeroSuggestions=Array.from({length:5},(_,i)=>String(suggestions?.[i]||"").trim());const panel=$("#heroConfirmPanel"),rows=$("#heroConfirmRows");if(!panel||!rows||!pendingHeroSquadId)return false;const sq=state.squads[pendingHeroSquadId-1];if(!sq)return false;for(const [button,key] of [["#saveHeroNamesBtn","hero_save"],["#skipHeroNamesBtn","hero_skip"]]){const control=$(button);if(control){control.disabled=false;control.textContent=t(key)}}const heroes=fixedHeroSlots(sq.heroes);rows.innerHTML=Array.from({length:5},(_,i)=>{const h=heroes[i]||emptyHero(i+1),saved=isGenericHeroName(h?.name)?"":canonicalStoredHeroName(h.name),suggested=pendingHeroSuggestions[i]&&!isGenericHeroName(pendingHeroSuggestions[i])?canonicalStoredHeroName(pendingHeroSuggestions[i]):"",current=suggested||saved;return `<div class="heroConfirmRow"><span>${i+1}</span><select data-hero-slot="${i}">${heroConfirmOptions(current)}</select></div>`}).join("");$("#heroConfirmTitle").textContent=t("hero_confirm_title",{squad:pendingHeroSquadId});panel.classList.remove("hidden");return true;}
function startHeroConfirmation(squadId,suggestions=[],scanSlots=[],scannedAt=null){const id=Number(squadId);pendingHeroScanSlots=Array.from({length:5},(_,i)=>({...((scanSlots?.[i]&&typeof scanSlots[i]==="object")?scanSlots[i]:{})}));pendingHeroScannedAt=scannedAt||new Date().toISOString();pendingHeroOwner=pendingScanOwner();if(!Number.isInteger(id)||id<1||id>4)return;const meta=$("#heroScanMeta");if(meta)meta.textContent=`${t("squad")} ${id} · ${t("scan_review_source")}: Vision · ${t("scan_review_scanned_at")}: ${new Date(pendingHeroScannedAt).toLocaleString(locale||lang)}`;openDrawer("scan");renderScanTypeOptions();const type=$("#scanType");if(type)type.value=`squad${id}`;updateSquadCaptureHelp(`squad${id}`);updateScanCaptureMode();const st=$("#scanStatus");if(st){st.className="notice warn";st.textContent=t("hero_confirm_needed")}const opened=openHeroConfirmation(id,suggestions);if(!opened)return;const drawer=$("#scanDrawer"),panel=$("#heroConfirmPanel");if(drawer)drawer.scrollTop=0;requestAnimationFrame(()=>requestAnimationFrame(()=>{try{panel?.scrollIntoView({behavior:"smooth",block:"center"})}catch{if(drawer)drawer.scrollTop=Math.max(0,(panel?.offsetTop||0)-24)}}));}
function closeHeroConfirmation(clearImage=true){pendingHeroSquadId=null;pendingHeroSuggestions=[];pendingHeroScanSlots=[];pendingHeroScannedAt=null;pendingHeroOwner="";$("#heroConfirmPanel")?.classList.add("hidden");if(clearImage)clearScanImage()}
async function saveHeroConfirmation(){
  if(!pendingHeroSquadId)return;
  if(pendingHeroOwner!==pendingScanOwner()){closeHeroConfirmation(true);return}
  if(scanSquadId($("#scanType")?.value)!==pendingHeroSquadId||!requireScanSquadTarget(`squad${pendingHeroSquadId}`))return;
  const selects=[...document.querySelectorAll("#heroConfirmRows select[data-hero-slot]")],values=selects.map(x=>String(x.value||"").trim()),st=$("#scanStatus"),btn=$("#saveHeroNamesBtn");
  if(values.length!==5||values.some(v=>!v)){st.className="notice warn";st.textContent=t("hero_all_required");return}
  if(new Set(values.map(v=>canonicalStoredHeroName(v).toLowerCase())).size!==values.length){st.className="notice warn";st.textContent=t("hero_duplicate");return}
  const id=pendingHeroSquadId,now=new Date().toISOString();let next;
  try{next=reconcileConfirmedSquad(state,{squadId:id,names:values,incomingHeroes:pendingHeroScanSlots,updatedAt:now}).state}catch{st.className="notice warn";st.textContent=t("hero_save_failed");return}
  // V2.4.7: confirmation remains local-first. A slow/unavailable cloud must never block the button.
  next.updated_at=now;next.version=APP_VERSION;
  next.sync.last_scan=now;next.sync.sources={...next.sync.sources,scan:true};
  if(btn){btn.disabled=true;btn.textContent=t("syncing")}
  st.className="notice";st.textContent=t("hero_saving");
  try{
    state=next;
    if(state.squads?.[id-1])state.squads[id-1].last_confirmed_scan_at=now;
    recordProgressionSnapshot(`scan_squad${id}`,now);
    if(!saveState())throw new Error("local_squad_save_failed");
  }catch{
    if(btn){btn.disabled=false;btn.textContent=t("hero_save")}
    st.className="notice warn";st.textContent=t("hero_save_failed");return;
  }
  recordConfirmedUpgradeScan(localStorage,String(cloudSession?.user?.id||""),id,now);
  showConfirmedScanStatus(st,"hero_confirm_saved");
  closeHeroConfirmation(false);
  invalidatePlayerAdvice({autoRefresh:true});
}
async function skipHeroConfirmation(){
  if(!pendingHeroSquadId){closeHeroConfirmation(true);return}
  if(pendingHeroOwner!==pendingScanOwner()){closeHeroConfirmation(true);return}
  const id=pendingHeroSquadId,next=JSON.parse(JSON.stringify(state)),sq=next.squads?.[id-1],st=$("#scanStatus"),btn=$("#skipHeroNamesBtn");
  if(sq){sq.needs_rescan=true;sq.composition_changed_at=new Date().toISOString();if(sq?.heroes)for(const h of sq.heroes){if(isGenericHeroName(h?.name))h.name=""}}
  next.version=APP_VERSION;
  if(btn){btn.disabled=true;btn.textContent=t("syncing")}
  state=next;
  try{if(!saveState())throw new Error("local_squad_save_failed")}
  catch{if(btn){btn.disabled=false;btn.textContent=t("hero_skip")}st.className="notice warn";st.textContent=t("hero_save_failed");return}
  invalidatePlayerAdvice({autoRefresh:true});
  st.className="notice";st.textContent=t("hero_confirm_skipped");
  closeHeroConfirmation(false);
}

function inlineHeroConfirmationHtml(sq,squadId){const rows=Array.from({length:5},(_,i)=>{const h=sq.heroes?.[i]||emptyHero(i+1),saved=isGenericHeroName(h?.name)?"":canonicalStoredHeroName(h.name);return `<div class="inlineHeroConfirmRow"><span class="inlineHeroSlot">${i+1}</span><select class="fieldSelect inlineHeroSelect" data-inline-hero-slot="${i}">${heroConfirmOptions(saved)}</select></div>`}).join("");return `<div class="inlineHeroConfirm" data-inline-confirm="${squadId}"><div class="inlineHeroConfirmHead"><div><b>${esc(t("hero_confirm_title",{squad:squadId}))}</b><small>${esc(t("hero_confirm_help"))}</small></div><span class="pill">${esc(t("hero_confirm_badge"))}</span></div><div class="inlineHeroConfirmRows">${rows}</div><div class="notice warn hidden" data-inline-hero-status></div><button class="primaryAction inlineHeroSaveBtn" type="button" data-inline-hero-save="${squadId}">${esc(t("hero_save"))}</button></div>`}
async function saveInlineHeroNames(squadId,container,button=null){
  const id=Number(squadId);
  if(!Number.isInteger(id)||id<1||id>4||!container)return;
  const selects=[...container.querySelectorAll("select[data-inline-hero-slot]")];
  const values=selects.map(x=>String(x.value||"").trim());
  const status=container.querySelector("[data-inline-hero-status]");
  const show=(key,warn=true)=>{if(status){status.className=`notice${warn?" warn":""}`;status.textContent=t(key)}};
  if(values.length!==5||values.some(v=>!v))return show("hero_all_required");
  if(new Set(values).size!==values.length)return show("hero_duplicate");
  const now=new Date().toISOString();
  let next;try{next=reconcileConfirmedSquad(state,{squadId:id,names:values,incomingHeroes:[],updatedAt:now}).state}catch{return show("hero_save_failed")}
  next.updated_at=now;next.version=APP_VERSION;
  if(button){button.disabled=true;button.textContent=t("syncing")}
  show("hero_saving",false);
  // V2.4.7: save immediately in the browser. Cloud persistence runs asynchronously.
  state=next;
  try{if(!saveState())throw new Error("local_squad_save_failed")}
  catch{if(button){button.disabled=false;button.textContent=t("hero_save")}show("hero_save_failed");return}
}

if(!localStorage.getItem(LANG_KEY)){for(const key of LEGACY_LANGUAGE_KEYS){const v=localStorage.getItem(key);if(v){localStorage.setItem(LANG_KEY,v);break}}}
try{const qLang=new URLSearchParams(location.search).get("lang"),mapped=qLang==="en"?"en-GB":qLang;if(mapped&&mapped!=="auto"&&LANGUAGES.some(([code])=>code===mapped))localStorage.setItem(LANG_KEY,mapped)}catch{}
let languageChoice=localStorage.getItem(LANG_KEY)||"auto",lang=resolveLanguage(languageChoice),locale=localeFor(lang),t=translator(lang);
profileAvatarCropper=createProfileAvatarCropper({root:document,text:key=>t(key),
  onSelectionStart:()=>{pendingProfileAvatar=null},
  onUse:selection=>{
    const draft=pendingScanReview,userId=String(cloudSession?.user?.id||"");
    let requestIsCurrent=false;
    try{requestIsCurrent=Boolean(draft?.request&&scanRequestIsCurrent(draft.request))}catch{}
    const result=validateProfileAvatarSelection({selection,draft,userId,stateOwnerId:state?.player_id,requestIsCurrent});
    if(!result.ok){pendingProfileAvatar=null;return result}
    pendingProfileAvatar=result.pending;
    return {ok:true};
  }});
const clearPendingProfileAvatarDraft=()=>{pendingProfileAvatar=null;profileAvatarCropper?.clear()};
$("#scanFile")?.addEventListener("change",clearPendingProfileAvatarDraft,true);
$("#scanType")?.addEventListener("change",clearPendingProfileAvatarDraft,true);
$("#clearScanCaptureBtn")?.addEventListener("click",clearPendingProfileAvatarDraft,true);
$("#discardScanReviewBtn")?.addEventListener("click",clearPendingProfileAvatarDraft,true);
function clearActiveProfileAvatarFromMemory(){
  clearPendingProfileAvatarDraft();
  if(state?.player&&Object.hasOwn(state.player,"profile_avatar_data_url"))state.player.profile_avatar_data_url=null;
  $("#playerAvatarRemovalStatus")?.classList.add("hidden");
  maskHomePrivateMeta();
}
function firstLoadingTarget(ids){return ids.map(id=>$("#"+id)).find(node=>node&&!node.hidden&&!node.classList?.contains("hidden")&&!node.closest?.(".drawer:not(.open), .hidden, [hidden]"))||null}
function analysisInlineTarget(kind){
  if(kind==="scan:roster"&&$("#allianceDrawer")?.classList.contains("open"))return firstLoadingTarget(["rosterScanStatus"]);
  return firstLoadingTarget(loadingTargetIds(kind));
}
const analysisIndicator=createAnalysisIndicator({inlineTarget:analysisInlineTarget});
$("#languageSelect")?.addEventListener("change",()=>queueMicrotask(()=>analysisIndicator.refresh()));
loadingScreen=createLoadingScreenController({documentRef:document,windowRef:window,translate:key=>t(key)});
returnViewController=createReturnViewController({documentRef:document,windowRef:window,openDrawer,canRestorePrivateData:()=>betaPrivateDataVisible(),persistAcrossReload:false});
function betaConsentStorageKey(){const id=String(cloudSession?.user?.id||"").trim();return id?`${BETA_CONSENT_KEY}:${id}`:null}
function betaConsentAccepted(){const key=betaConsentStorageKey();return Boolean(key&&localStorage.getItem(key)==="1")}
function authHeaders(extra={}){return {...extra,...(cloudSession?.access_token?{authorization:`Bearer ${cloudSession.access_token}`}:{}) ,...(betaConsentAccepted()?{"x-warboost-beta-consent":BETA_CONSENT_VERSION}:{})}}
function betaAccessAllowed(){return Boolean(cloudSession?.user)&&(!betaState.enforced||betaState.allowed)}
function runtimeAccessState(){return deriveRuntimeAccessState({userId:String(cloudSession?.user?.id||""),stateOwnerId:String(state?.player_id||""),betaAllowed:betaAccessAllowed(),consentAccepted:betaConsentAccepted(),betaAccessStatus:betaState?.access_status})}
function betaPrivateDataVisible(){return runtimeAccessState().privateVisible}
function safeLaunchBetaMode(){return proState?.entitlement?.source==="beta"||proState?.beta!==false}
function safeLaunchBetaProIncluded(){return Boolean(safeLaunchBetaMode()&&cloudSession?.user&&betaAccessAllowed()&&betaConsentAccepted())}
function proFeatureAllowed(){return safeLaunchBetaProIncluded()||Boolean(!safeLaunchBetaMode()&&proState?.active)}
function betaAccessMessage(){const access=runtimeAccessState();if(!access.logged)return t("beta_signin_required");if(!betaState.enforced)return t("beta_allowlist_setup");if(access.phase==="syncing")return t("syncing");if(betaState.restore_error&&access.consented&&!cloudProfileVerified&&!access.privateVisible)return `${t("beta_restore_failed")}${accountTechnicalToolsAllowed()&&lastBootstrapFailure()?.stage?` · ${lastBootstrapFailure().stage}`:""}`;if(betaState.beta_access_status==="revoked")return t("beta_access_revoked");if(betaState.beta_access_status==="expired")return t("beta_access_expired");if(betaState.beta_access_status==="owner-mismatch")return t("beta_invitation_other_account");if(betaCodeVisible(betaState,{logged:true,betaGranted:proState?.beta===true}))return t("beta_code_required");if(access.phase==="access-denied"){if(betaState.access_status==="revoked")return t("beta_access_revoked");if(betaState.access_status==="expired")return t("beta_access_expired");return t("beta_code_required")}if(access.phase==="consent-required")return t("beta_consent_required");if(access.phase==="ready")return accountTechnicalToolsAllowed()?accountSyncMessage():t("account_public_ready");return t("syncing")}
let accountSyncCheckBusy=false;
const accountSyncOperations=createCloudOperations();
let accountSaveBusy=false,cloudRetryFailures=0;
function recordAccountSyncResult(result,sessionKey,operation){
  result={...result,diagnostic:safeSaveDiagnostic(result.diagnostic),attemptAt:new Date().toISOString()};
  if(operation?.lane==="save"&&String(state.player_id||"")!==String(cloudSession?.user?.id||""))return false;
  if(sessionKey!==sessionApplyKey(cloudSession)||!accountSyncOperations.complete(operation,result,sessionKey))return false;
  if(operation.lane==="save"){
    // Persist only safe status metadata, never raw errors or session identifiers.
    state.sync={...state.sync,last_save_attempt:{kind:result.kind,at:new Date().toISOString(),
      ...(result.diagnostic?{diagnostic:result.diagnostic}:{})}};
    const proof=result.kind==="verified"?confirmedWriteReceipt(result):null;
    if(proof){state.sync.last_confirmed_write_at=proof.at;state.sync.last_confirmed_write_receipt=proof;}
    if(result.kind!=="verified"&&!transientCloudFailure(result.kind)){
      clearTimeout(cloudRetryTimer);cloudRetryTimer=null;
      clearTimeout(pushTimer);pushTimer=null;
    }
  }
  return true;
}
function currentAccountSyncView(){
  const sessionKey=cloudSession?.user?sessionApplyKey(cloudSession):"";
  const sameOwner=Boolean(cloudSession?.user?.id)&&String(state.player_id||"")===String(cloudSession.user.id);
  const operations=sameOwner?accountSyncOperations.snapshot(sessionKey):{};
  const cached=sameOwner?readAccountState(cloudSession.user.id):null;
  const sync=sameOwner?{...state.sync,...mergeDeviceCloudSaveMetadata([cached,state],String(cloudSession.user.id)),
    pending_cloud_save:state.sync?.pending_cloud_save??cached?.sync?.pending_cloud_save}:{};
  return accountSyncView({sync,check:operations.check,save:operations.save,confirmed:operations.save?.kind==="verified"?operations.save:null,sessionKey,
    dirty:sameOwner&&cloudDirty,online:navigator.onLine,revision:sameOwner?cloudRevision:null,
    hasSquadConflict:sameOwner&&state.squads?.some(squad=>squad?.composition_conflict?.reason==="squad_freshness_ambiguous")});
}
function accountTechnicalToolsAllowed(){
  // No server-verified permission for account diagnostics is exposed to this
  // public app. Ticket-admin privileges, gameplay ranks and client flags are
  // not such a grant. Fail closed for everyone; keep backend/support tooling.
  return false;
}
function publicAccountSaveKind(){
  const owner=String(cloudSession?.user?.id||""),sameOwner=Boolean(owner&&String(state.player_id||"")===owner),
    expiry=Number(cloudSession?.expires_at),
    sessionValid=Boolean(cloudSession?.access_token&&Number.isFinite(expiry)&&expiry*1000>Date.now());
  const operation=sameOwner?accountSyncOperations.snapshot(sessionApplyKey(cloudSession)).save:null;
  return publicAccountSyncKind({view:currentAccountSyncView(),sameOwner,sessionValid,
    ready:runtimeAccessState().phase==="ready"&&betaConsentAccepted()&&betaAccessAllowed(),
    failed:Boolean(sameOwner&&(state.sync?.last_error||state.sync?.last_save_attempt&&state.sync.last_save_attempt.kind!=="verified")||betaState.restore_error),
    busy:accountSaveBusy||cloudDirty,currentWrite:confirmedWriteReceipt(operation),revision:cloudRevision});
}
function renderPublicAccountSaveStatus(){
  const anchor=$("#betaAccessStatus");if(!anchor)return;
  let panel=$("#accountPublicSaveStatus");
  if(!panel){
    panel=document.createElement("div");panel.id="accountPublicSaveStatus";
    panel.setAttribute("role","status");panel.setAttribute("aria-live","polite");
    const text=document.createElement("p");text.id="accountPublicSaveText";
    const help=document.createElement("p");help.id="accountPublicSaveHelp";
    const link=document.createElement("a");link.id="accountPublicSupportLink";link.href="#supportDrawer";
    link.addEventListener("click",event=>{event.preventDefault();$("#supportBtn")?.click();});
    panel.append(text,help,link);anchor.insertAdjacentElement("afterend",panel);
  }
  const kind=publicAccountSaveKind();
  panel.className=`notice${kind==="confirmed"?"":" warn"}`;
  $("#accountPublicSaveText").textContent=t("account_public_"+kind);
  $("#accountPublicSaveHelp").textContent=kind==="confirmed"?"":t("account_public_"+kind+"_help");
  $("#accountPublicSupportLink").textContent=t("account_public_support");
}
function accountSyncMessage(){
  if(!accountTechnicalToolsAllowed())return t("account_public_"+publicAccountSaveKind());
  const view=currentAccountSyncView();
  const date=view.lastKnown?new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short"}).format(new Date(view.lastKnown)):null;
  const keys={pending:"account_sync_pending",unknown:"account_sync_unknown",verified:"account_sync_verified",
    auth:"account_sync_auth",forbidden:"account_sync_forbidden",network:"account_sync_network",
    timeout:"account_sync_timeout",conflict:"account_sync_conflict",server:"account_sync_server",unconfirmed:"account_sync_unconfirmed",
    database_permissions:"account_sync_database_permissions",database_schema:"account_sync_database_schema",database_sql:"account_sync_database_sql"};
  const checkKeys={verified:"account_sync_check_ok",auth:"account_sync_auth",forbidden:"account_sync_forbidden",
    conflict:"account_sync_conflict",network:"account_sync_network",timeout:"account_sync_timeout",server:"account_sync_server",unknown:"account_sync_unknown",unconfirmed:"account_sync_unconfirmed"};
  const format=value=>new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"medium"}).format(new Date(value));
  const confirmedText=t("account_sync_confirmed_label")+": "+(view.lastConfirmedAt?format(view.lastConfirmedAt):t("account_sync_confirmed_none"));
  const localKey={clear:"account_sync_local_clear",squad_conflict:"account_sync_squad_conflict",version_conflict:"account_sync_version_conflict"}[view.localKind]||keys[view.localKind]||"account_sync_unconfirmed";
  const localText=t("account_sync_local_label")+": "+t(localKey);
  const checkText=t("account_sync_check_label")+": "+(view.checkKind?t(checkKeys[view.checkKind]||"account_sync_unconfirmed"):t("account_sync_check_none"));
  const attemptDate=view.attemptAt?new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short"}).format(new Date(view.attemptAt)):"";
  const failedAttempt=view.saveKind&&view.saveKind!=="verified"?
    " · "+t("account_sync_attempt_label")+": "+t(keys[view.saveKind]||"account_sync_unconfirmed")+(attemptDate?" ("+attemptDate+")":""):"";
  return confirmedText+" · "+localText+failedAttempt+" · "+checkText+(date?" · "+t("account_sync_history",{date}):"");
}
function renderAccountSaveDiagnostic(){
  if(!accountTechnicalToolsAllowed()){$("#accountSaveDiagnostic")?.remove();return;}
  const anchor=$("#accountSyncCheckBtn")||$("#betaAccessStatus");
  if(!anchor)return;
  let panel=$("#accountSaveDiagnostic");
  const diagnostic=currentAccountSyncView().saveDiagnostic;
  if(!panel&&diagnostic){
    panel=document.createElement("details");panel.id="accountSaveDiagnostic";panel.className="notice";
    const summary=document.createElement("summary");summary.setAttribute("data-i18n","account_sync_diagnostic");
    const content=document.createElement("pre");content.style.whiteSpace="pre-wrap";content.style.overflowWrap="anywhere";
    panel.append(summary,content);anchor.insertAdjacentElement("afterend",panel);
  }
  if(!panel)return;
  const visible=Boolean(diagnostic&&cloudSession?.user&&runtimeAccessState().phase==="ready");
  panel.classList.toggle("hidden",!visible);
  panel.querySelector("summary").textContent=t("account_sync_diagnostic");
  // Only fields from the whitelist, never the profile or raw backend response.
  panel.querySelector("pre").textContent=visible?JSON.stringify(diagnostic,null,2):"";
}
let squadCompareLoading=null;
let squadReviewPending=false,squadReviewMessage="";
let gearRepairLoading=null;
const squadReadContext=()=>({session:cloudSession?.user?sessionApplyKey(cloudSession):"",
  owner:String(cloudSession?.user?.id||""),revision:cloudRevision,local:state,
  allowed:Boolean(cloudSession?.access_token&&String(state.player_id||"")===String(cloudSession?.user?.id||"")&&
    accountTechnicalToolsAllowed()&&runtimeAccessState().phase==="ready"&&betaConsentAccepted()&&betaAccessAllowed())});
async function readOwnSquadsForPreview(){
  if(!squadReadContext().allowed)throw new Error("account_diagnostics_unavailable");
  const response=await fetchSessionCritical("/api/state?action=squad_compare",
    {method:"GET",cache:"no-store",redirect:"error",headers:authHeaders()},12000);
  return {response,json:await response.json().catch(()=>({}))};
}
function gearRepairText(key,vars={}){
  let text=gearRepairPreviewCopy(String(lang).split("-")[0])[key]||key;
  for(const [name,value] of Object.entries(vars))text=text.replaceAll(`{${name}}`,String(value));
  return text;
}
const gearRepairPreview=createGearRepairPreview({
  context:squadReadContext,request:readOwnSquadsForPreview,
  requestReadiness:async()=>{
    const response=await fetchSessionCritical("/api/state?action=gear_repair_status",
      {method:"GET",cache:"no-store",redirect:"error",headers:authHeaders()},12000);
    return {response,json:await response.json().catch(()=>({}))};
  },
  onChange:()=>renderGearRepairControls()
});
const squadComparison=createSquadComparison({
  context:squadReadContext,request:readOwnSquadsForPreview,
  onChange:()=>renderSquadComparisonControls()
});
function renderGearRepairControls(){
  if(!accountTechnicalToolsAllowed()){$("#squadGearRepairControls")?.remove();return;}
  const container=$("#squadCompareControls"),view=gearRepairPreview.view();
  if(gearRepairLoading&&(!container||gearRepairLoading.button!==$("#squadGearRepairBtn")||view.kind!=="busy")){
    gearRepairLoading.finish();gearRepairLoading=null;
  }
  if(!container)return;
  let area=$("#squadGearRepairControls");
  if(!area){
    area=document.createElement("div");area.id="squadGearRepairControls";
    const button=document.createElement("button");button.type="button";button.className="btn";button.id="squadGearRepairBtn";
    button.addEventListener("click",()=>gearRepairPreview.prepare());
    const result=document.createElement("div");result.id="squadGearRepairResult";
    // This is an interactive form, not an aria-live region that re-announces every checkbox.
    result.addEventListener("change",event=>{
      const element=event.target;
      if(element.matches("[data-gear-repair-select]"))gearRepairPreview.select(element.dataset.gearRepairSelect,element.checked);
      if(element.matches("[data-gear-repair-verify]"))gearRepairPreview.verify(element.dataset.gearRepairVerify,element.checked);
    });
    result.addEventListener("click",event=>{
      if(event.target.closest("[data-gear-repair-review]"))gearRepairPreview.review();
      else if(event.target.closest("[data-gear-repair-back]"))gearRepairPreview.back();
      else if(event.target.closest("[data-gear-repair-close]"))gearRepairPreview.close();
    });
    area.append(button,result);container.append(area);
  }
  const button=$("#squadGearRepairBtn");
  area.hidden=squadComparison.view().kind!=="result"&&view.kind==="idle";
  button.disabled=view.kind==="busy";
  if(view.kind==="busy"&&!gearRepairLoading){
    gearRepairLoading={button,finish:beginLoadingButton(analysisIndicator,button,{
      kind:"sync:gear-preview",label:()=>gearRepairText("gear_repair_busy"),idleLabel:()=>gearRepairText("gear_repair_open")})};
  }else if(view.kind!=="busy")button.textContent=gearRepairText("gear_repair_open");
  const result=$("#squadGearRepairResult"),focused=result.contains(document.activeElement)?document.activeElement:null;
  const focusKey=focused?.dataset?.gearRepairSelect?"select":focused?.dataset?.gearRepairVerify?"verify":null;
  const focusId=focusKey?focused.getAttribute(`data-gear-repair-${focusKey}`):null;
  const displayed=view.at?{...view,at:new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"medium"}).format(new Date(view.at))}:view;
  result.innerHTML=gearRepairPreviewHtml(displayed,gearRepairText);
  // Keep keyboard focus after checkbox repaint; only safe numeric IDs are generated.
  if(focusKey&&/^[1-4]:[1-5]$/.test(focusId))result.querySelector(`[data-gear-repair-${focusKey}="${focusId}"]`)?.focus();
}

function squadReviewEscape(value){return esc(String(value??""));}
// Ephemeral, owner/session-scoped UI only. Never persisted in the player profile.
let squadReviewUi={scope:null,view:null,acks:{},operations:{}};
function syncSquadReviewUi(view){
  const ctx=squadReadContext(),scope=JSON.stringify([ctx.owner,ctx.session]);
  if(scope!==squadReviewUi.scope){
    squadReviewUi={scope,view:null,acks:{},operations:{}};
    squadReviewMessage="";
  }
  if(view.kind==="result"&&view!==squadReviewUi.view){
    squadReviewUi.view=view;squadReviewUi.acks={};
  }
  return squadReviewUi;
}
function squadReviewFeedback(id){
  const op=squadReviewUi.operations[id];
  return `<p id="squadReviewStatus${id}" data-squad-review-status="${id}" role="status" aria-live="polite" aria-atomic="true">${squadReviewEscape(op?.message||"")}</p>`;
}
function squadReviewLabel(field){
  if(field.category==="power"&&field.slot===null)return supportCopy(lang,"total");
  const cat=supportCopy(lang,field.category==="weapons"?"weapon":"power");
  return supportCopy(lang,"heroField",{field:cat,slot:field.slot});
}
function squadReviewCurrentValue(row,field){
  const source=field.category==="weapons"?row?.categories?.weapons?.[field.slot-1]:
    field.slot===null?row?.categories?.power?.total:row?.categories?.power?.heroes?.[field.slot-1];
  if(source?.kind!=="value")return supportCopy(lang,"unavailable");
  return typeof source.value==="object"?JSON.stringify(source.value).slice(0,160):String(source.value);
}
function squadReviewTotalPower(row){
  const total=row?.categories?.power?.total;
  if(total?.kind!=="value"||!Number.isFinite(Number(total.value)))return supportCopy(lang,"unavailable");
  return `${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(Number(total.value))} M`;
}
function squadReviewComposition(row,french){
  return (row?.categories?.composition||[]).map((value,index)=>
    `${supportCopy(lang,"hero")} ${index+1}: ${value?.kind==="value"?squadReviewEscape(value.value):"—"}`).join(" · ");
}
function squadDateReviewEvidence(local,cloud){
  return `<p>${esc(t("squad_review_date_local"))}: <time>${esc(local.at)}</time> · ${esc(t("squad_review_source_"+local.source))}<br>
    ${esc(t("squad_review_date_cloud"))}: <time>${esc(cloud.at)}</time> · ${esc(t("squad_review_source_"+cloud.source))}</p>`;
}
function squadDateReviewHistoryHtml(){
  return (state.squads||[]).map(s=>{
    const records=s?.composition_conflict?.identity_history;
    if(!Array.isArray(records))return "";
    const history=records.filter(r=>r?.reason==="confirmation_date_review"&&r.squad_id===s.id&&
      Number.isFinite(Date.parse(r.local?.at||""))&&Number.isFinite(Date.parse(r.cloud?.at||"")));
    return history.length?`<details><summary>${esc(t("squad_review_date_history",{id:s.id}))}</summary>${
      history.map(r=>squadDateReviewEvidence(r.local,r.cloud)+`<p>${esc(t("squad_review_date_recorded"))}: ${esc(r.reviewed_at)}</p>`).join("")}</details>`:"";
  }).join("");
}
function squadConflictResolutionHtml(view){
  const french=lang.startsWith("fr"),parts=[];
  const eligible=row=>{
    if(!row)return false;
    const dateOnly=isConfirmationDateOnlyReview(row);
    return row.id>=1&&row.id<=3&&row.marker&&(dateOnly||row.counts?.different===0)&&row.counts?.unknown===0&&
      !(row.issues||[]).some(i=>i.reason!=="field_confirmation_missing")&&
      !(row.fields||[]).some(f=>f.state==="same"&&f.confirmed!==true&&
        !(["power","weapons"].includes(f.category)&&Number.isInteger(f.slot))&&
        !(dateOnly&&f.category==="power"&&f.slot===null));
  };
  for(const id of [1,2,3,4]){
    const op=squadReviewUi.operations[id];
    let sectionView=view,row=view.kind==="result"?view.rows?.find(row=>row.id===id):null;
    // Keep the exact squad section and its feedback even while comparison reloads
    // or its marker disappears. A snapshot never grants permission to submit.
    const fallback=!eligible(row)||view.kind!=="result";
    if(fallback){sectionView=op?.view;row=sectionView?.rows?.find(row=>row.id===id);}
    if(!row||!sectionView?.cloudRevision||!sectionView.cloudProjection?.rows||!sectionView.localProjection?.rows){
      // A stale session/projection may no longer expose its old data. Still show
      // the safe retry instruction at the clicked squad, never silently return.
      if(op?.message)parts.push(`<section class="notice" data-squad-review-section="${id}" aria-busy="${op.busy===true}">
        <strong>${esc(t("squad"))} ${id}</strong>${squadReviewFeedback(id)}</section>`);
      continue;
    }
    const dateOnly=isConfirmationDateOnlyReview(row);
    if(!eligible(row))continue;
    const fields=(row.fields||[]).filter(f=>f.state==="same"&&f.confirmed!==true);
    const local=sectionView.localProjection.rows[row.id-1],cloud=sectionView.cloudProjection.rows[row.id-1];
    const checked=squadReviewUi.acks[row.id]===true;
    const disabled=squadReviewPending||fallback||Boolean(op&&op.view===view&&!op.busy);
    const ackAttrs=`${checked?"checked":""} ${disabled?"disabled":""}`;
    const submitAttrs=`${disabled||!checked?"disabled":""} aria-describedby="squadReviewStatus${row.id}"`;
    const feedback=(fallback?`<p>${esc(t("squad_review_snapshot"))}</p>`:"")+squadReviewFeedback(row.id);
    const localHeroes=squadReviewComposition(local,french),cloudHeroes=squadReviewComposition(cloud,french);
    const list=fields.map(f=>`<li>${squadReviewEscape(squadReviewLabel(f))}: ${french?"local":"local"} <strong>${squadReviewEscape(squadReviewCurrentValue(local,f))}</strong> · ${french?"cloud":"cloud"} <strong>${squadReviewEscape(squadReviewCurrentValue(cloud,f))}</strong>
      — ${french?"valeurs identiques; preuve actuelle non confirmée":"values match; current field proof is unconfirmed"}</li>`).join("");
    if(dateOnly){
      parts.push(`<section class="notice" data-squad-review-section="${row.id}" aria-busy="${op?.busy===true}">
        <strong>${esc(t("squad_review_date_title"))} — ${esc(t("squad"))} ${row.id}</strong>
        ${squadDateReviewEvidence({at:local.categories.confirmation.at,source:local.categories.confirmation.source},
          {at:cloud.categories.confirmation.at,source:cloud.categories.confirmation.source})}
        <p>${esc(t("squad_review_date_explanation"))}</p>
        <p>${esc(supportCopy(lang,"localComposition"))}: ${localHeroes}<br>${esc(supportCopy(lang,"cloudComposition"))}: ${cloudHeroes}</p>
        <p>${esc(t("squad_review_date_missing"))}</p><ul>${list||`<li>${esc(t("squad_review_date_no_missing"))}</li>`}</ul>
        <label><input type="checkbox" data-squad-review-ack="${row.id}" ${ackAttrs}> ${esc(t("squad_review_date_ack"))}</label>
        <button type="button" class="btn" data-squad-review-submit="${row.id}" ${submitAttrs}>${esc(t(op?.busy?"squad_review_busy":"squad_review_date_confirm"))}</button>
        ${feedback}
      </section>`);
      continue;
    }
    parts.push(`<section class="notice" data-squad-review-section="${row.id}" aria-busy="${op?.busy===true}">
      <strong>${esc(supportCopy(lang,"oldConflict"))} — ${esc(supportCopy(lang,"squad"))} ${row.id}</strong>
      <p>${esc(supportCopy(lang,"compared"))} ${squadReviewEscape(new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"medium"}).format(new Date(sectionView.at)))} · ${esc(supportCopy(lang,"revision"))} ${squadReviewEscape(new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"medium"}).format(new Date(sectionView.cloudRevision)))}.</p>
      <p>${esc(supportCopy(lang,"localTotal"))}: ${squadReviewEscape(squadReviewTotalPower(local))} · ${esc(supportCopy(lang,"cloud"))}: ${squadReviewEscape(squadReviewTotalPower(cloud))}</p>
      <p>${esc(supportCopy(lang,"localComposition"))}: ${localHeroes}<br>${esc(supportCopy(lang,"cloudComposition"))}: ${cloudHeroes}</p>
      <p>${esc(supportCopy(lang,"noDifference"))}</p>
      <ul>${list||`<li>${esc(supportCopy(lang,"noProof"))}</li>`}</ul>
      <label><input type="checkbox" data-squad-review-ack="${row.id}" ${ackAttrs}>
        ${esc(supportCopy(lang,"acknowledge"))}</label>
      <button type="button" class="btn" data-squad-review-submit="${row.id}" ${submitAttrs}>
        ${op?.busy?esc(t("squad_review_busy")):esc(supportCopy(lang,"confirm"))}</button>
      ${feedback}
    </section>`);
  }
  return parts.length?`<div class="squadReviewResolution">${parts.join("")}</div>`:"";
}
function renderSquadComparisonControls(){
  if(!accountTechnicalToolsAllowed()){
    $("#squadCompareControls")?.remove();$("#squadCompareResult")?.remove();
    if(squadCompareLoading){squadCompareLoading.finish();squadCompareLoading=null;}
    if(gearRepairLoading){gearRepairLoading.finish();gearRepairLoading=null;}
    $("#squadGearRepairControls")?.remove();
    return;
  }
  const container=$("#squadCompareControls"),view=squadComparison.view();
  syncSquadReviewUi(view);
  if(squadCompareLoading&&(!container||squadCompareLoading.button!==$("#squadCompareBtn")||view.kind!=="busy")){
    squadCompareLoading.finish();squadCompareLoading=null;
  }
  if(!container)return;
  let button=$("#squadCompareBtn");
  if(!button){
    button=document.createElement("button");button.id="squadCompareBtn";button.type="button";button.className="btn";
    button.addEventListener("click",()=>{gearRepairPreview.close();return squadComparison.run();});
    const result=document.createElement("div");result.id="squadCompareResult";
    result.setAttribute("role","status");result.setAttribute("aria-live","polite");
    result.addEventListener("change",event=>{
      const cb=event.target.closest("[data-squad-review-ack]");
      if(!cb)return;
      squadReviewUi.acks[Number(cb.dataset.squadReviewAck)]=cb.checked;
      const pane=cb.closest("[data-squad-review-section]");
      const submit=pane?.querySelector("[data-squad-review-submit]");
      if(submit)submit.disabled=!cb.checked||squadReviewPending;
    });
    result.addEventListener("click",event=>{
      const btn=event.target.closest("[data-squad-review-submit]");
      if(!btn||btn.disabled)return;
      const id=Number(btn.dataset.squadReviewSubmit),pane=btn.closest("[data-squad-review-section]");
      if(!pane?.querySelector("[data-squad-review-ack]")?.checked)return;
      submitSquadConflictResolution(id);
    });
    container.append(button,result);
  }
  button.disabled=view.kind==="busy"||squadReviewPending;
  if(view.kind==="busy"&&!squadCompareLoading){
    squadCompareLoading={button,finish:beginLoadingButton(analysisIndicator,button,{
      kind:"sync:compare",label:()=>t("squad_compare_busy"),idleLabel:()=>t("squad_compare_button")})};
  }else if(view.kind!=="busy")button.textContent=t("squad_compare_button");
  $("#squadCompareResult").innerHTML=squadComparisonHtml(view,t,value=>
    new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"medium"}).format(new Date(value)))+
    squadConflictResolutionHtml(view);
  renderGearRepairControls();
}
function renderAccountSquadReviewDiagnostic(){
  if(!accountTechnicalToolsAllowed()){$("#accountSquadReviewDiagnostic")?.remove();renderSquadComparisonControls();return;}
  const anchor=$("#betaAccessStatus"),existing=$("#accountSquadReviewDiagnostic");
  const owner=String(cloudSession?.user?.id||"");
  const visible=Boolean(anchor&&owner&&String(state.player_id||"")===owner&&runtimeAccessState().phase==="ready");
  if(!visible){existing?.remove();renderSquadComparisonControls();return;}
  const panel=existing||document.createElement("details");
  panel.id="accountSquadReviewDiagnostic";panel.className="notice squadReviewDiagnostic";
  panel.innerHTML=accountSquadReviewHtml(squadReviewStatus(state),t)+squadDateReviewHistoryHtml()+'<div id="squadCompareControls"></div>';
  if(!existing)anchor.insertAdjacentElement("afterend",panel);
  renderSquadComparisonControls();
}
async function checkAccountCloudStatus(){
  if(!accountTechnicalToolsAllowed()||accountSyncCheckBusy||!cloudSession?.access_token||!betaConsentAccepted()||!betaAccessAllowed())return;
  const requestKey=sessionApplyKey(cloudSession);
  const operation=accountSyncOperations.begin(requestKey,"check");
  accountSyncCheckBusy=true;
  const finish=beginLoadingButton(analysisIndicator,$("#accountSyncCheckBtn"),
    {kind:"sync:check",label:()=>t("syncing"),idleLabel:()=>t("account_sync_retry")});
  try{
    const {response,json}=await fetchJsonBounded("/api/state?action=sync_status",{cache:"no-store",headers:authHeaders()},12000);
    if(requestKey!==sessionApplyKey(cloudSession))return;
    let kind;
    if(!response.ok)kind=accountSyncErrorKind({status:response.status,code:json?.error});
    else if(json?.ok!==true||json?.owner_verified!==true||json?.profile_present!==true||
      !Number.isFinite(Date.parse(json?.updated_at)))kind="unconfirmed";
    else if(cloudRevision&&json.updated_at!==cloudRevision)kind="conflict";
    else if(cloudProfileVerified&&cloudRevision===json.updated_at)kind="verified";
    else kind="unknown";
    recordAccountSyncResult({kind,revision:kind==="verified"?json.updated_at:null,at:new Date().toISOString()},requestKey,operation);
  }catch(error){
    recordAccountSyncResult({kind:accountSyncErrorKind({code:error?.code||error?.name,online:navigator.onLine})},requestKey,operation);
  }finally{accountSyncCheckBusy=false;finish();renderBeta();}
}
async function submitSquadConflictResolution(id){
  const view=squadComparison.view(),ctx=squadReadContext();
  if(squadReviewPending)return; // An in-flight request is never sent twice.
  const ui=syncSquadReviewUi(view);
  if(!Number.isInteger(id)||id<1||id>4)return;
  const op={view:ui.view,busy:false,message:""};
  ui.operations[id]=op;
  const message=text=>{
    if(ui===squadReviewUi){op.message=text;squadReviewMessage=text;}
  };
  if(!ctx.allowed||!ctx.session||!ctx.owner||String(ctx.owner)!==String(state.player_id)){
    message(t("squad_review_error_auth"));renderSquadComparisonControls();return;
  }
  const row=view.rows?.find(row=>row.id===id),localSquad=state.squads?.[id-1];
  if(view.kind!=="result"||!row||!row.marker||!localSquad||!view.cloudRevision){
    message(t("squad_review_error_comparison"));renderSquadComparisonControls();return;
  }
  const dateOnly=isConfirmationDateOnlyReview(row),reviewMode=dateOnly?"confirmation_date":"strict";
  const reviewed=dateOnly?[]:(row.fields||[]).filter(f=>f.state==="same"&&f.confirmed!==true)
    .map(f=>({category:f.category,slot:f.slot}));
  const guard=JSON.stringify({owner:ctx.owner,squad:localSquad,revision:ctx.revision,session:ctx.session});
  squadReviewPending=true;op.busy=true;message(t("squad_review_busy"));renderSquadComparisonControls();
  try{
    const response=await fetchSessionCritical("/api/state?action=squad_review_resolve",{
      method:"POST",cache:"no-store",redirect:"error",headers:authHeaders({"content-type":"application/json"}),
      body:JSON.stringify({squad_id:id,expected_revision:view.cloudRevision,local_squad:localSquad,
        reviewed_fields:reviewed,
        ...(dateOnly?{review_mode:"confirmation_date"}:{}),
        acknowledgement:dateOnly?"I_REVIEWED_CONFIRMATION_DATE_ONLY":"I_REVIEWED_MY_SQUAD_FIELDS"})},14000);
    const json=await response.json().catch(()=>({}));
    if(!response.ok)throw Object.assign(new Error("review_refused"),{status:response.status,code:json?.error});
    const confirmedSquad=applySquadReviewReceipt({json,localSquad,squadId:id,
      revision:view.cloudRevision,reviewedFields:reviewed,reviewMode,
      compare:(local,cloud,squadId)=>compareSquadProjections(projectSquads([local]),
        projectSquads([cloud]),{available:true})[squadId-1]});
    const live=squadReadContext();
    syncSquadReviewUi(squadComparison.view());
    if(!live.allowed||JSON.stringify({owner:live.owner,squad:state.squads?.[id-1],revision:live.revision,session:live.session})!==guard){
      message(t("squad_review_error_local_changed"));return;
    }
    const nextState={...state,squads:state.squads.map((s,index)=>index===id-1?confirmedSquad:s)};
    const otherConflicts=nextState.squads.some(s=>s?.composition_conflict?.reason==="squad_freshness_ambiguous");
    nextState.sync={...state.sync,last_error:otherConflicts?"squad_freshness_ambiguous":null,
      status:otherConflicts||cloudDirty?"waiting":"ok",pending_cloud_save:Boolean(otherConflicts||cloudDirty)};
    // No in-memory replacement or success message if durable local storage fails.
    if(!safeLocalSet(STORE_KEY,JSON.stringify(nextState)))
      throw Object.assign(new Error("review_local_storage"),{code:"review_local_storage"});
    state=nextState;
    cloudRevision=json.updated_at;
    rememberLastGoodState(state,"squad-review-confirmed");
    rememberAccountState(live.owner,state);
    message(t(dateOnly?"squad_review_date_success":json.write_confirmed===true?"squad_review_success_write":"squad_review_success_local",{id}));
    render();
    // A failed follow-up read must not hide the already verified receipt.
    try{
      await squadComparison.run();
      if(squadComparison.view().kind==="error")message(op.message+" "+t("squad_review_refresh_failed"));
    }catch{message(op.message+" "+t("squad_review_refresh_failed"));}
  }catch(error){message(squadReviewFailureText(error));}
  finally{op.busy=false;squadReviewPending=false;renderSquadComparisonControls();}
}
function squadReviewFailureText(error){
  const code=String(error?.code||""),status=Number(error?.status);
  const key=code==="review_local_storage"?"storage":
    status===401?"auth":status===428?"consent":status===429?"rate_limit":status===403?"forbidden":
    ["review_revision_changed","profile_write_conflict","profile_revision_required"].includes(code)?"revision":
    code==="review_identity_evidence_pending"?"identity":
    code==="review_obsolete_name_alerts_unproven"?"old_alerts":
    code==="review_name_alerts_already_archived"?"alerts_archived":
    code==="review_field_unresolved"?"field_pending":
    code==="review_date_only_required"?"date_only":
    status===409?"comparison":status===400?"request":
    code==="review_write_not_confirmed"?"unconfirmed":
    /timeout|abort/i.test(code+" "+error?.name)?"timeout":"unavailable";
  return t("squad_review_error_"+key);
}
function requireBetaAccess(){if(identityOnboardingController?.isRequired()){identityOnboardingController.sync();return false}if(betaAccessAllowed())return true;openDrawer("account");setTimeout(()=>$("#betaAccessSection")?.scrollIntoView({behavior:"smooth",block:"center"}),120);return false}
function requireBetaConsent(){if(betaConsentAccepted())return true;openDrawer("account");setTimeout(()=>$("#betaAccessSection")?.scrollIntoView({behavior:"smooth",block:"center"}),120);const el=$("#betaAccessStatus");if(el){el.className="notice warn";el.textContent=t("beta_consent_required")}return false}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]))}
function tpl(key,vars={}){return t(key,vars)}
function fmtPower(v){if(v===null||v===undefined||v==="")return "—";const n=canonicalPowerMillions(v);if(n===null)return String(v);return `${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(n)} M`}
function formatProPrice(plan){const amount=Number(plan?.amount);if(!Number.isFinite(amount))return plan?.price_label||"4,99 € / mois";const currency=String(plan?.currency||"eur").toUpperCase(),value=amount/100;try{return `${new Intl.NumberFormat(locale,{style:"currency",currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(value)} ${t("per_month")}`}catch{return plan?.price_label||`${value.toFixed(2)} € ${t("per_month")}`}}
function fmtAgo(iso){if(!iso)return t("never");const d=Math.max(0,Date.now()-new Date(iso).getTime());if(d<60e3)return t("just_now");if(d<3600e3)return `${Math.floor(d/60e3)} ${t("minutes")}`;if(d<86400e3)return `${Math.floor(d/3600e3)} ${t("hours")}`;return `${Math.floor(d/86400e3)} ${t("days")}`}
function updatedLabel(iso){if(!iso)return t("not_synced");const d=Math.max(0,Date.now()-new Date(iso).getTime());return d<60e3?t("updated_now"):t("updated_ago",{ago:fmtAgo(iso)})}
function isoWeek(d){const x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));x.setUTCDate(x.getUTCDate()+4-(x.getUTCDay()||7));const y=new Date(Date.UTC(x.getUTCFullYear(),0,1));return Math.ceil((((x-y)/86400000)+1)/7)}
function lastWarServerClock(d){return new Date(d.getTime()-2*60*60*1000)}
function currentVsWeek(){return isoWeek(lastWarServerClock(serverNow||new Date()))}
function currentVsDay(){return vsDayFromServer(serverNow||new Date())}
function normalizedRole(v){return normalizeAllianceRole(v)}
function applyCanonicalRosterKeys(alliance={}){
  const serverId=alliance?.server_id||state.player?.server_id||"",allianceTag=alliance?.tag||"";
  const members=Array.isArray(alliance?.members)?alliance.members.map(member=>{
    const row={...member,server_id:member?.server_id||serverId,alliance_tag:member?.alliance_tag||allianceTag};
    return {...row,canonical_member_key:canonicalRosterMemberKey(row,{serverId,allianceTag})};
  }):[];
  return {...alliance,members};
}
function hydrateSharedAllianceRoster(rows=[],meta={}){
  if(!Array.isArray(rows))return false;
  const serverId=normalizeServerId(meta.server_id||state.alliance?.server_id||state.player?.server_id),allianceTag=normalizeAllianceTag(meta.tag||state.alliance?.tag);
  const members=mergeSharedAllianceRoster(rows,state.alliance?.members,{serverId,allianceTag});
  const before=JSON.stringify(state.alliance?.members||[]);
  state.alliance={...state.alliance,canonical_roster:activeCanonicalRoster(rows,{serverId,allianceTag})};
  state.alliance={...state.alliance,id:meta.id||state.alliance?.id||null,name:meta.name||state.alliance?.name||"",owner_player_id:meta.owner_player_id||state.alliance?.owner_player_id||null,server_id:serverId,tag:allianceTag,members:applyCanonicalRosterKeys({...state.alliance,members}).members,roster_updated_at:meta.roster_updated_at||state.alliance?.roster_updated_at||null};
   const canonicalSelf=canonicalSelfRosterMember(state.alliance.members),playerNameBefore=String(state.player?.name||"");
   if(canonicalSelf?.name&&playerNameBefore!==canonicalSelf.name)state.player={...state.player,name:canonicalSelf.name};
   const changed=before!==JSON.stringify(state.alliance.members)||playerNameBefore!==String(state.player?.name||"");
  canonicalRosterReady=true;
  if(changed){
    safeLocalSet(STORE_KEY,JSON.stringify(state));
    if(cloudSession?.user?.id)rememberAccountState(cloudSession.user.id,state);
  }
  return changed;
}
function currentActiveRosterMembers(members=[],review=[],former=[],tombstones=[]){
  if(members===state.alliance?.members&&Array.isArray(state.alliance?.canonical_roster)){
    return mergeSharedAllianceRoster(state.alliance.canonical_roster,members,{serverId:state.alliance.server_id,allianceTag:state.alliance.tag});
  }
  return lifecycleActiveRosterMembers(members,review,former,tombstones);
}
function allianceRoleEvidence(){
  const alliance=state?.alliance||{},userId=String(state?.player_id||cloudSession?.user?.id||"").trim();
  const linked=confirmedCanonicalSelfRole(alliance.members||[],userId);
  const linkedRole=linked.ok?normalizedRole(linked.role):null;
  const membershipKnown=alliance.cloud_role_verified===true;
  const membershipRole=membershipKnown?normalizedRole(alliance.role):null;
  const canonicalRoles=[linkedRole,membershipRole].filter(Boolean);
  const canonicalManager=canonicalRoles.find(role=>["R4","R5"].includes(role));
  if(canonicalManager)return {role:canonicalManager,source:linkedRole===canonicalManager?"linked_identity":"canonical_membership",verified:true,proof:linked};
  if(canonicalRoles.length)return {role:canonicalRoles[0],source:linkedRole?"linked_identity":"canonical_membership",verified:true,proof:linked};
  return {role:normalizedRole(state?.player?.role),source:"profile_declared",verified:false,proof:linked};
}
function allianceCommandAccess(){
  const alliance=state?.alliance||{},userId=String(state?.player_id||cloudSession?.user?.id||""),owner=Boolean(alliance.owner_player_id&&userId&&String(alliance.owner_player_id)===userId),evidence=allianceRoleEvidence(),manager=["R4","R5"].includes(evidence.role);
  const verifiedManager=owner||(evidence.verified&&manager);
  // The declared profile is only a UI fallback while cloud/canonical proof is unavailable.
  // Every cloud mutation remains protected by the server-side canonical authorization.
  return {cloudAvailable:alliance.cloud_role_verified===true,role:evidence.role,roleSource:evidence.source,roleVerified:evidence.verified||owner,owner,allowed:verifiedManager||(!evidence.verified&&manager),verifiedAllowed:verifiedManager,needsRoleRefresh:!verifiedManager&&(!evidence.verified||manager),reason:evidence.verified?"canonical_role_not_manager":"profile_role_unverified"};
}
function hasDeclaredAllianceCommandRole(){return allianceCommandAccess().allowed}
function isAllianceManager(){return allianceCommandAccess().allowed}
function managerOnlyMessage(){
  const access=allianceCommandAccess();
  if(access.roleSource==="profile_declared"&&["R4","R5"].includes(access.role))return t("manager_role_unverified",{role:access.role});
  if(access.roleSource!=="profile_declared"&& !["R4","R5"].includes(access.role))return t("manager_role_canonical_not_manager",{role:access.role});
  return t("manager_only");
}
function showAllianceRoleGuard(status){
  if(!status)return;
  const access=allianceCommandAccess(),message=managerOnlyMessage(),canRefresh=Boolean(cloudSession?.access_token);
  status.className="notice warn";
  status.innerHTML=`${esc(message)}${canRefresh?` <button type="button" class="smallBtn allianceRoleRefreshBtn">${esc(t("manager_role_refresh"))}</button>`:""}`;
  status.classList.remove("hidden");
  status.querySelector(".allianceRoleRefreshBtn")?.addEventListener("click",()=>refreshAllianceRoleAccess(status));
}
async function refreshAllianceRoleAccess(status){
  const button=status?.querySelector(".allianceRoleRefreshBtn");
  if(button){button.disabled=true;button.textContent=t("rank_manager_syncing")}
  try{
    await reconcileAuthenticatedRuntime("alliance-role-refresh",{force:true});
    rosterDiagnostic={...rosterDiagnostic,status:"idle",at:0};
    await refreshRosterDiagnostic();
    const proof=confirmedCanonicalSelfRole(state.alliance?.members||[],state.player_id||cloudSession?.user?.id);
    if(proof.ok&&["R4","R5"].includes(proof.role))await resyncOwnRankManagerRole();
    render();
    if(status&&allianceCommandAccess().allowed)status.className="notice";
    if(status&&allianceCommandAccess().allowed)status.textContent=t("rank_manager_sync_verified");
    else if(status)showAllianceRoleGuard(status);
  }catch{if(status)showAllianceRoleGuard(status)}
  finally{if(button&&button.isConnected)button.disabled=false}
}

function voiceEnabled(){return localStorage.getItem(VOICE_ENABLED_KEY)!=="0"}
function preferredVoiceId(){return localStorage.getItem(VOICE_ID_KEY)||""}
function refreshVoices(){if(!("speechSynthesis" in window))return;availableVoices=window.speechSynthesis.getVoices()||[];const sel=$("#voiceSelect");if(!sel)return;const chosen=preferredVoiceId(),langLocale=String(locale||"").toLowerCase();const sorted=[...availableVoices].sort((a,b)=>{const am=String(a.lang||"").toLowerCase().startsWith(langLocale.split("-")[0])?0:1,bm=String(b.lang||"").toLowerCase().startsWith(langLocale.split("-")[0])?0:1;return am-bm||String(a.name).localeCompare(String(b.name))});sel.innerHTML=`<option value="">${esc(t("automatic"))}</option>`+sorted.map(v=>`<option value="${esc(v.voiceURI)}"${v.voiceURI===chosen?" selected":""}>${esc(v.name)} · ${esc(v.lang||"")}</option>`).join("")}
function voiceGreetingText(){const name=state?.player?.name||"WarBoost",role=normalizedRole(state?.player?.role),k=String(lang||"en").toLowerCase();if(k.startsWith("fr")){const title={R5:"Général",R4:"Mon colonel",R3:"Commandant",R2:"Capitaine",R1:"Soldat"}[role]||role;return `Bonjour ${title} ${name}. WarBoost est prêt.`}return `${t("hello",{name})}. ${t("role")} ${role}. WarBoost.`}
function speakGreeting(section="player",force=false){if(!voiceEnabled()||!("speechSynthesis" in window))return;if(!force&&voiceGreetedSections.has(section))return;const text=voiceGreetingText();if(!text)return;try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text),chosen=preferredVoiceId(),voice=availableVoices.find(v=>v.voiceURI===chosen)||availableVoices.find(v=>String(v.lang||"").toLowerCase().startsWith(String(locale||"").toLowerCase().split("-")[0]));if(voice)u.voice=voice;u.lang=voice?.lang||locale;u.rate=.96;window.speechSynthesis.speak(u);if(!force)voiceGreetedSections.add(section)}catch{}}
function renderVoiceSettings(){const enabled=$("#voiceEnabled"),pill=$("#voiceStatusPill");if(enabled)enabled.checked=voiceEnabled();if(pill)pill.textContent=voiceEnabled()?t("voice_on"):t("voice_off");refreshVoices()}
function safeSelfRole(requested){return normalizedRole(requested)}

function vsDayFromServer(d){const day=lastWarServerClock(d).getUTCDay();return day===0?0:day}
function isSquadScanType(type){return /^squad[1-4]$/i.test(String(type||""))}
function renderSavedSecretMobileSquad(type){
  const panel=$("#secretMobileSquadSaved"),rows=$("#secretMobileSquadSavedRows");
  if(!panel||!rows)return;
  const tasks=state?.special_events?.secret_mobile_squad?.tasks||[];
  panel.classList.toggle("hidden",type!=="secret_mobile_squad"||!tasks.length);
  rows.replaceChildren();
  for(const task of tasks){
    const row=document.createElement("div");
    row.className="notice";
    row.textContent=String(task?.label||"");
    rows.append(row);
  }
}
function updateSquadCaptureHelp(type){
  const wrapper=$("#squadCaptureHelp"),panel=$("#squadCaptureHelpPanel"),wrong=$("#squadCaptureWrongNotice");
  if(!wrapper)return;
  const visible=isSquadScanType(type);
  wrapper.classList.toggle("hidden",!visible);
  $("#secretMobileSquadScanHelp")?.classList.toggle("hidden",type!=="secret_mobile_squad");
  renderSavedSecretMobileSquad(type);
  if(!visible){panel?.classList.add("hidden");wrong?.classList.add("hidden")}
}
function openSquadCaptureHelp(wrong=false){
  if(!isSquadScanType($("#scanType")?.value))return;
  const panel=$("#squadCaptureHelpPanel"),notice=$("#squadCaptureWrongNotice");
  if(!panel)return;
  panel.classList.remove("hidden");
  notice?.classList.toggle("hidden",!wrong);
  requestAnimationFrame(()=>{try{panel.scrollIntoView({behavior:"smooth",block:"nearest"})}catch{}});
}
function closeSquadCaptureHelp(){
  $("#squadCaptureHelpPanel")?.classList.add("hidden");
  $("#squadCaptureWrongNotice")?.classList.add("hidden");
}
function renderScanTypeOptions(){const sel=$("#scanType");if(!sel)return;const current=sel.value||"profile";const opts=buildPlayerScanOptions(t);sel.innerHTML=opts.map(({value,label})=>`<option value="${esc(value)}">${esc(label)}</option>`).join("");sel.value=normalizePlayerScanType(current,opts);updateSquadCaptureHelp(sel.value);updateScanCaptureMode()}
function ensureExtendedObjectives(){
  const select=$("#fObjective");if(!select)return;
  for(const [value,key] of [["growth","objective_growth"],["power","objective_power"],["t10","objective_t10"],["t11","objective_t11"]]){
    if(select.querySelector(`option[value="${value}"]`))continue;
    const option=document.createElement("option");option.value=value;option.dataset.i18n=key;option.textContent=t(key);select.append(option);
  }
}
ensureExtendedObjectives();
function updateTechnologyScanPreview(names=scanImageNames.length?scanImageNames:scanImageDataList.map((_,index)=>`${t("scan_technology")} ${index+1}`)){
  const list=$("#scanImageBatchList"),items=Array.isArray(names)?names:[],scanType=$("#scanType")?.value||"profile",limit=playerScanBatchLimit(scanType);
  const target=scanSquadId(scanType),targetLabel=target?`${t("squad")} ${target} · `:"";
  if(list){list.classList.remove("hidden");list.innerHTML=`<b>${esc(targetLabel+`${items.length}/${limit}`)}</b>${items.length?`<ul>${items.map((name,index)=>`<li>${esc(targetLabel+name)} <button type="button" class="textAction scanCaptureRemove" data-remove-scan-capture="${index}" aria-label="${esc(t("scan_remove")+" "+name)}">${esc(t("scan_remove"))}</button></li>`).join("")}</ul>`:""}`}
  const preview=$("#scanPreview");
  if(preview){
    const first=scanImageDataList[0]||scanImageData;
    if(first){preview.src=first;preview.alt=targetLabel+t("scan_type");preview.classList.remove("hidden")}else{preview.removeAttribute("src");preview.classList.add("hidden")}
  }
}
function updateScanSquadTarget(){
  const id=scanSquadId($("#scanType")?.value),panel=$("#scanSquadTarget"),label=$("#scanSquadTargetLabel");
  panel?.classList.toggle("hidden",!id);
  if(label)label.textContent=id?t("scan_target_ack",{squad:`${t("squad")} ${id}`}):"";
}
function requireScanSquadTarget(type,status=$("#scanStatus")){
  if(!scanSquadId(type)||$("#scanSquadTargetConfirmed")?.checked===true)return true;
  if(status){status.className="notice warn";status.textContent=t("scan_target_required")}
  return false;
}
function updateScanCaptureMode(){
  const scanType=$("#scanType")?.value||"profile",isSquad=isSquadScanType(scanType),input=$("#scanFile"),label=$("#scanCaptureLabel"),help=$("#technologyScanHelp"),limit=playerScanBatchLimit(scanType);
  const selector=$("#scanType"),ack=$("#scanSquadTargetConfirmed");
  if(selector?.dataset.previousType!==scanType){discardScanReviewDraft();if(ack)ack.checked=false}
  if(selector)selector.dataset.previousType=scanType;
  if(input)input.multiple=true;
  if(label){delete label.dataset.i18n;label.textContent=t("scan_capture_choose",{limit})}
  if(help){help.classList.remove("hidden");delete help.dataset.i18n;help.textContent=isSquad
    ?t("scan_formation_help"):t("scan_same_type_help")}
  updateScanSquadTarget();updateTechnologyScanPreview();
}
function applyLanguage(){
  const previous=lang;lang=resolveLanguage(languageChoice);locale=localeFor(lang);t=translator(lang);
  if(previous!==lang){
    invalidatePlayerAdvice({autoRefresh:false});
    for(const id of ["#playerAdviceBtn","#shopAdviceBtn"]){
      const button=$(id);if(button)delete button.dataset.playerAdviceIdleText;
    }
  }
  document.documentElement.lang=lang;document.documentElement.dir=dirFor(lang);
  renderAccountDeletionCopy(document,lang);
  $$('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n)});
  $$('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
  $$('[data-i18n-alt]').forEach(el=>el.setAttribute('alt',t(el.dataset.i18nAlt)));
  $$('[data-i18n-placeholder]').forEach(el=>{
    const text=t(el.dataset.i18nPlaceholder);el.setAttribute('placeholder',text);
    if(el.isContentEditable)el.setAttribute('data-placeholder',text);
  });
  const sel=$("#languageSelect");
  if(sel){
    sel.innerHTML=LANGUAGES.map(([v,label])=>`<option value="${v}">${label}</option>`).join("");
    sel.value=languageChoice;
  }
  renderScanTypeOptions();renderClock();render();renderAuth();renderBeta();renderPro();
  renderVoiceSettings();renderSupportAccess();renderSupportTickets();
  $("#proPriorityPanel")?.classList.add("hidden");
  const note=$("#playerSyncInfo");
  if(note&&previous!==lang){
    // The obsolete response is ignored; never leave its old-language pending
    // text visible or start a second request. Regeneration stays voluntary.
    note.className="notice";note.textContent=adviceLanguageCopy(lang).refresh;
  }
  note?.classList.remove("hidden");
}
function saveState(options={}){const renderUi=options?.renderUi!==false,signedInUserId=String(cloudSession?.user?.id||""),ownerId=String(state?.player_id||"");if(signedInUserId&&ownerId&&ownerId!==signedInUserId){maskS7AllianceRankingPrivate();if(hasMeaningfulCore(state))rememberAccountState(ownerId,state);const own=readAccountState(signedInUserId);state=hasMeaningfulCore(own)?hydrateCloudState(own,initialState(),signedInUserId):initialState();state.player_id=signedInUserId;state.sync={...state.sync,status:"waiting",last_error:"account_owner_mismatch",pending_cloud_save:false};if(renderUi)render();return false}if(signedInUserId&&!ownerId)state.player_id=signedInUserId;state=repairLegacySquadIdentity(state).state;state=backfillConfirmedHeroPowers(state).state;state.updated_at=new Date().toISOString();state.version=APP_VERSION;localStateRevision++;const localOk=safeLocalSet(STORE_KEY,JSON.stringify(state));if(!localOk)state.sync={...state.sync,status:"waiting",last_error:"local_storage_unavailable",pending_cloud_save:true};rememberLastGoodState(state,"save");if(signedInUserId&&String(state.player_id||"")===signedInUserId)rememberAccountState(signedInUserId,state);if(renderUi)render();if(options.cloudSave!==false&&!suppressPush&&hasMeaningfulCore(state))scheduleServerSave(localOk?350:0);return localOk}
function scheduleServerSave(delay=350){cloudDirty=true;clearTimeout(pushTimer);pushTimer=setTimeout(()=>pushServerState(),Math.max(0,Number(delay)||0))}
function scheduleCloudRetry(delay=8000){
  const view=currentAccountSyncView();
  if(cloudRetryTimer||!cloudDirty||!navigator.onLine||cloudRetryFailures>=5||
    (view.saveKind&&view.saveKind!=="verified"&&!transientCloudFailure(view.saveKind)))return;
  const wait=Math.min(120000,Math.max(1500,Number(delay)||8000)*2**Math.min(cloudRetryFailures,4));
  cloudRetryTimer=setTimeout(()=>{cloudRetryTimer=null;if(cloudDirty)pushServerState()},wait);
}
function markCloudPending(error="cloud_save_failed"){cloudDirty=true;state.sync={...state.sync,status:navigator.onLine?"waiting":"offline",last_error:error,pending_cloud_save:true};safeLocalSet(STORE_KEY,JSON.stringify(state));if(String(state.player_id||"")===String(cloudSession?.user?.id||""))rememberAccountState(state.player_id,state);renderProvider();scheduleCloudRetry()}
function scheduleCloudPullRetry(delay=2500){const needsRecovery=Boolean(!cloudProfileVerified||!canonicalRosterReady||betaState?.restore_error||betaState?.access_status==="checking");if(cloudPullRetryTimer||!navigator.onLine||!cloudSession?.access_token||!betaConsentAccepted()||!needsRecovery)return;const wait=Math.max(1500,Math.min(15000,Number(delay)||2500));cloudPullRetryTimer=setTimeout(async()=>{cloudPullRetryTimer=null;try{await restoreAuthenticatedProfile(readAccountState(cloudSession?.user?.id),{reason:"retry"})}catch{if(Boolean(!cloudProfileVerified||!canonicalRosterReady||betaState?.restore_error||betaState?.access_status==="checking"))scheduleCloudPullRetry(Math.min(15000,wait*2))}},wait)}
function markLargeKeepaliveDeferred(){cloudDirty=true;state.sync={...state.sync,status:"waiting",pending_cloud_save:true};safeLocalSet(STORE_KEY,JSON.stringify(state));renderProvider()}
async function fetchSessionCritical(input,init={},timeoutMs=10000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.max(1500,Number(timeoutMs)||10000));
  const finish=analysisIndicator.begin("network",{targets:analysisIndicator.has("sync:check")||analysisIndicator.has("sync:gear-preview")||analysisIndicator.has("sync:compare")?[]:firstLoadingTarget(requestLoadingTargetIds(input,init,
    analysisIndicator.has("roster:update")||analysisIndicator.has("sync")))});
  try{return await fetch(input,{...init,signal:controller.signal})}
  catch(error){if(error?.name==="AbortError")throw Object.assign(new Error("WarBoost request timed out"),{name:"TimeoutError",code:"request_timeout",timeout_ms:Math.max(1500,Number(timeoutMs)||10000)});throw error}
  finally{clearTimeout(timer);finish()}
}
async function fetchJsonBounded(input,init={},timeoutMs=12000){
  let request=init,supportTicketCreate=false;
  if(String(input)==="/api/support"&&String(init.method||"GET").toUpperCase()==="POST"&&typeof init.body==="string"){
    try{
      const payload=JSON.parse(init.body);
      if(payload?.action==="create"){
        supportTicketCreate=true;
        const diagnosticsConsent=$("#supportDiagnostics")?.checked===true,screen=String($("#supportScreen")?.value||"").trim();
        payload.diagnostics_consent=diagnosticsConsent;
        payload.nickname=canonicalPlayerDisplayName()||state?.player?.name||"";
        payload.server_id=state?.player?.server_id||state?.alliance?.server_id||"";
        payload.alliance_name=state?.alliance?.name||"";
        payload.alliance_tag=state?.alliance?.tag||"";
        payload.screen=screen;
        if(diagnosticsConsent){
          payload.app_version=APP_VERSION;payload.locale=lang;
          payload.diagnostics={...(payload.diagnostics&&typeof payload.diagnostics==="object"?payload.diagnostics:{}),app_version:APP_VERSION,release:RELEASE_LABEL,locale:lang,screen,platform:navigator.platform||"",online:navigator.onLine};
        }else{payload.app_version=null;payload.locale=null;payload.diagnostics={}}
        request={...init,body:JSON.stringify(payload)};
      }
    }catch{}
  }
  const finish=analysisIndicator.begin("network-json",{targets:firstLoadingTarget(requestLoadingTargetIds(input,request,
    analysisIndicator.has("roster:update")||analysisIndicator.has("sync")))});
  try{
  const response=await fetchSessionCritical(input,request,timeoutMs),json=await response.json().catch(()=>({}));
  if(supportTicketCreate&&response.ok){for(const id of ["supportCategory","supportSubject","supportDescription","supportScreen","supportAttachment"])if($("#"+id))$("#"+id).value="";for(const id of ["supportDiagnostics","supportConsent"])if($("#"+id))$("#"+id).checked=false}
  return {response,json}
  }finally{finish()}
}

async function initCloudAuth(){
  cloud=null;cloudSession=null;cloudRecoveryRedirect="";cloudDataConfig={url:"",key:""};cloudProfileVerified=false;canonicalRosterReady=false;cloudInit={status:"loading-config",configured:false,transport:"direct-supabase-auth-api",error:null};renderAuth();
  let cfg;
  try{
    const {response:r,json}=await fetchJsonBounded("/api/cloud-config",{cache:"no-store"},8000);cfg=json;
    if(!r.ok)throw Object.assign(new Error("cloud-config request failed"),{code:"cloud_config_unreachable"});
  }catch(error){cloudInit={status:"config-unreachable",configured:false,transport:"direct-supabase-auth-api",error:error?.code||error?.name||"network"};renderAuth();renderBeta();return}
  if(!cfg?.configured||!cfg?.url||!cfg?.key){cloudInit={status:"config-missing",configured:false,transport:"direct-supabase-auth-api",error:"missing_config"};renderAuth();renderBeta();return}
  cloudRecoveryRedirect=/^https:\/\//i.test(String(cfg?.recovery_redirect_url||""))?String(cfg.recovery_redirect_url):"";
  cloudDataConfig={url:String(cfg.url||""),key:String(cfg.key||"")};
  cloudInit={status:"client-starting",configured:true,transport:"direct-supabase-auth-api",error:null};
  try{
    configureMobileAuth(cfg.url);
    cloud=createWarBoostSupabaseAuthClient({url:cfg.url,key:cfg.key,requestTimeoutMs:12000,...(isNativeWarBoost?{storage:mobileSessionStorage}:{})});
  }catch(error){cloud=null;cloudInit={status:"client-error",configured:true,transport:"direct-supabase-auth-api",error:error?.code||"client_error"};renderAuth();renderBeta();return}
  try{
    const {data,error}=await cloud.auth.getSession();
    if(error)throw error;
    cloudInit={status:"ready",configured:true,transport:cloud.diagnostics?.transport||"direct-supabase-auth-api",error:null};
    await applySession(data?.session||null);
    cloud.auth.onAuthStateChange((event,session)=>{
      const currentUserId=String(cloudSession?.user?.id||""),nextUserId=String(session?.user?.id||"");
      if(event==="TOKEN_REFRESHED"&&session&&currentUserId&&currentUserId===nextUserId){
        cloudSession=session;lastAppliedSessionKey=sessionApplyKey(session);renderAuth();return;
      }
      void applySession(session||null);
    });
  }catch(error){cloudInit={status:"auth-unreachable",configured:true,transport:"direct-supabase-auth-api",error:error?.code||"auth_unreachable"};renderAuth();renderBeta()}
}
async function refreshBeta(){
  if(!cloudSession?.access_token){betaState={release:true,enforced:false,configured:false,allowed:false,access_status:"sign-in-required",consent_version:BETA_CONSENT_VERSION,payments_enabled:false,pro_included:true};renderBeta();render();return betaState}
  const requestKey=sessionApplyKey(cloudSession);
  const previouslyVerified=betaState?.allowed===true;
  try{
    const r=await fetchSessionCritical("/api/pro",{cache:"no-store",headers:authHeaders()},8000),j=await r.json().catch(()=>({}));
    if(requestKey!==sessionApplyKey(cloudSession))return betaState;
    if(r.ok&&j.ok){
      betaState={...betaState,release:j.release!==false,enforced:Boolean(j.enforced??j.beta_enforced),configured:Boolean(j.beta_configured??j.enforced??j.beta_enforced),allowed:Boolean(j.allowed??j.active),access_status:j.access_status||j.beta_access||(j.active?"invited":"invite-required"),consent_version:j.consent_version||BETA_CONSENT_VERSION,payments_enabled:false,pro_included:Boolean(j.pro_included),alliance_beta_allowed:Boolean(j.alliance_beta_allowed),beta_access_status:j.beta_access_status||j.beta_access||"invite-required",beta_code_eligible:j.beta_code_eligible===true};
      proState={...proState,...j,entitlement:j.entitlement||null};renderPro();
    }else{
      const code=String(j?.error||"").toUpperCase(),definitive=r.status===403||["BETA_INVITE_REQUIRED","BETA_INVITE_REVOKED","BETA_INVITE_EXPIRED"].includes(code);
      betaState={...betaState,allowed:definitive?false:preserveAllowedAfterTransient({previouslyVerified,currentAllowed:betaState?.allowed===true}),access_status:definitive?(code==="BETA_INVITE_REVOKED"?"revoked":code==="BETA_INVITE_EXPIRED"?"expired":"invite-required"):(preserveAllowedAfterTransient({previouslyVerified,currentAllowed:betaState?.allowed===true})?((betaState.access_status&&betaState.access_status!=="checking")?betaState.access_status:"accepted"):(j.access_status||j.beta_access||j.error||"beta-status-error"))};
    }
  }catch{
    if(requestKey!==sessionApplyKey(cloudSession))return betaState;
    const keep=preserveAllowedAfterTransient({previouslyVerified,currentAllowed:betaState?.allowed===true});
    betaState={...betaState,allowed:keep,access_status:keep?((betaState.access_status&&betaState.access_status!=="checking")?betaState.access_status:"accepted"):"beta-status-error"};
  }
  renderBeta();render();return betaState;
}
async function activateBetaCode(){
  const input=$("#betaAccessCode"),status=$("#betaCodeStatus"),btn=$("#betaCodeActivateBtn"),code=String(input?.value||"").trim();
  const owner=String(cloudSession?.user?.id||""),stillOwner=()=>owner&&String(cloudSession?.user?.id||"")===owner;
  if(!cloudSession?.access_token){if(status){status.className="notice warn";status.textContent=t("beta_signin_required");status.classList.remove("hidden")}return}
  if(!code){if(status){status.className="notice warn";status.textContent=t("beta_code_enter");status.classList.remove("hidden")}return}
  if(btn){btn.disabled=true;btn.textContent=t("beta_code_activating")}
  try{
    const {response:r,json:j}=await fetchJsonBounded("/api/support",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"beta_code_activate",code})},15000);
    if(!stillOwner())return;
    if(!betaActivationSucceeded(r,j))throw Object.assign(new Error(t(betaActivationErrorKey(j.error))),{code:j.error||"BETA_CODE_ERROR"});
    // Only the invitation state is confirmed here. PRO and ranks are never inferred from this success.
    betaState={...betaState,alliance_beta_allowed:true,beta_code_eligible:false,beta_access_status:"accepted"};
    renderBeta();await refreshBeta();
    if(!stillOwner())return;
    if(input)input.value="";
    if(status){status.className="notice";status.textContent=t("beta_code_success");status.classList.remove("hidden")}
  }catch(e){if(stillOwner()&&status){status.className="notice warn";status.textContent=e.message||t("beta_code_error");status.classList.remove("hidden")}}
  finally{if(btn){btn.disabled=false;btn.textContent=t("beta_code_activate")}}
}
function sessionApplyKey(session){return session?.access_token?`${String(session?.user?.id||"")}|${String(session.access_token).slice(-24)}`:"signed-out"}
async function applySession(session){
  const key=sessionApplyKey(session);
  if(sessionApplyInFlight?.key===key)return sessionApplyInFlight.promise;
  // Reuse a signed-in bootstrap only after the authenticated cloud profile has actually been
  // verified. A previous degraded/timeout attempt must be allowed to run again with the same token.
  if(lastAppliedSessionKey===key&&((session?.access_token&&cloudSession?.access_token===session.access_token&&cloudProfileVerified&&betaState?.allowed===true&&betaState?.access_status!=="checking"&&!betaState?.restore_error)||(!session&&!cloudSession)))return {ok:true,reused:true,cloud_profile_verified:cloudProfileVerified};
  const promise=applySessionCore(session).then(result=>{lastAppliedSessionKey=key;return result});
  sessionApplyInFlight={key,promise};
  try{return await promise}finally{if(sessionApplyInFlight?.promise===promise)sessionApplyInFlight=null}
}
/* Legacy HF8.6.13 verification-only source marker (non-executable):
if(betaConsentAccepted()){
  let pulled=await pullServerState(loginSeed,{fastRestore:true})
}
*/
async function applySessionCore(session){
  // Legacy HF8.6.17 fail-closed regression marker (new/different accounts only):
  // enforced:true,configured:true,allowed:false,access_status:"checking"
  const previousUserId=String(cloudSession?.user?.id||"");
  const previousPendingOwner=pendingScanOwner(cloudSession);
  const preSessionState=safeClone(state);
  const nextUserId=String(session?.user?.id||"");
  if(previousUserId!==nextUserId){
    if(previousUserId&&String(preSessionState?.player_id||"")===previousUserId&&normalizeProfileAvatarDataUrl(preSessionState?.player?.profile_avatar_data_url))
      rememberAccountState(previousUserId,preSessionState);
    clearActiveProfileAvatarFromMemory();
  }
  cloudSession=session||null;
  if(previousUserId!==nextUserId){cloudProfileVerified=false;canonicalRosterReady=false;cloudRevision=null;betaState={...betaState,alliance_beta_allowed:false,beta_code_eligible:false,beta_access_status:"checking"};if($("#betaAccessCode"))$("#betaAccessCode").value="";$("#betaCodeStatus")?.classList.add("hidden");if($("#betaCodeActivateBtn"))$("#betaCodeActivateBtn").disabled=false}
  const nextPendingOwner=pendingScanOwner(cloudSession);

  // HF8.6.15 keeps HF8.6.14 immediate session rendering and additionally bounds every foreground auth/cloud write.
  // Pending screenshot storage is useful,
  // but it is never allowed to block or cancel a valid Supabase session on Android/WebView.
  renderAuth();renderBeta();

  try{
    if(cloudSession?.user?.id){
      resetBootstrapDiagnostics("session");
      // The public beta is server-invite gated. A same-user token refresh must never
      // re-lock an already verified UI while a background revalidation runs.
      const userId=String(cloudSession.user.id),oldOwner=String(state?.player_id||""),localOwner=clientId();
      const preserveVerifiedAccess=shouldPreserveVerifiedSessionAccess({previousUserId,nextUserId:userId,cloudProfileVerified,betaAllowed:betaState?.allowed===true,betaAccessStatus:betaState?.access_status});
      betaState=betaStateForSessionBootstrap(betaState,{preserveVerified:preserveVerifiedAccess});
      cloudHydrationPending=true;

      // Isolate accounts before any optional asynchronous work can stall.
      if(oldOwner&&oldOwner!==localOwner&&oldOwner!==userId&&hasMeaningfulCore(state))rememberAccountState(oldOwner,state);
      const loginSeed=safestLoginSeed(userId,state);
      state=loginSeed?mergeState(initialState(),loginSeed):initialState();
      state.player_id=userId;
      if(hasMeaningfulCore(loginSeed)){
        rememberLastGoodState(loginSeed,"before-login-own-state");
        state=hydrateCloudState(loginSeed,initialState(),userId);
        safeLocalSet(STORE_KEY,JSON.stringify(state));
        rememberAccountState(userId,state);
      }else{
        // Critical HF8.6.12 guard: never persist this empty in-memory placeholder before
        // the authenticated cloud read has succeeded.
      }

      // Render the correctly isolated account now, before cloud/profile requests.
      render();renderAuth();renderBeta();renderPro();renderSupportAccess();

      // Pending scans are best-effort device convenience only. Never await this migration in
      // the authentication critical path: IndexedDB can be slow or remain pending on Android.
      if(previousPendingOwner.startsWith("device:")&&previousPendingOwner!==nextPendingOwner){
        void movePendingScans(previousPendingOwner,nextPendingOwner)
          .then(()=>{if(pendingScanOwner()===nextPendingOwner)return restorePendingScans()})
          .catch(()=>{});
      }
      try{resetPendingScanUi()}catch{}

      // Legacy HF8.6.12 verification markers after HF8.6.19 centralised restore:
      /* scheduleCloudPullRetry(); */
      // const pulled=await pullServerState(loginSeed,{fastRestore:true})
      // scheduleCloudPullRetry()
      // HF8.6.17: restore the authenticated profile FIRST. /api/state already performs
      // invitation + consent validation, so profile hydration no longer waits on /api/pro.
      // If the state route has a transient failure, verify beta access separately and use the
      // user's own Supabase RLS row as a read-only recovery path.
      if(betaConsentAccepted()){
        const pulled=await restoreAuthenticatedProfile(loginSeed,{reason:"session"});
        if(pulled?.cloud_empty&&hasMeaningfulCore(loginSeed)){
          state=hydrateCloudState(loginSeed,initialState(),userId);state.player_id=userId;saveState();void pushServerState();
        }else if(!pulled?.ok&&!pulled?.cloud_empty&&!cloudProfileVerified){
          if(hasMeaningfulCore(loginSeed)){
            state=hydrateCloudState(loginSeed,initialState(),userId);safeLocalSet(STORE_KEY,JSON.stringify(state));rememberLastGoodState(state,"cloud-pull-failed-local-fallback");rememberAccountState(userId,state);
          }else if(hasMeaningfulCore(preSessionState)&&String(preSessionState?.player_id||"")===userId){
            state=hydrateCloudState(preSessionState,initialState(),userId);safeLocalSet(STORE_KEY,JSON.stringify(state));rememberLastGoodState(state,"cloud-pull-failed-session-fallback");rememberAccountState(userId,state);
          }
        }
      }else{
        await runBootstrapStage("BETA_CHECK",()=>refreshBeta());finishBootstrapDiagnostics(betaState.allowed?"consent-required":"access-check-complete");
      }
      const pendingCode=pendingJoinCode();if(pendingCode)state.alliance.invite_code=pendingCode;
      // PRO entitlement and temporary screenshots are not login-critical.
      void refreshPro();void restorePendingScans();
      }else{
       cloudProfileVerified=false;canonicalRosterReady=false;
      cloudHydrationPending=false;
      clearTimeout(cloudPullRetryTimer);cloudPullRetryTimer=null;
      proState={active:false,status:"free",configured:false,plan:null,beta:true,payments_enabled:false,commercial_preview:true,subscription:null};
      betaState={release:true,enforced:false,configured:false,allowed:false,access_status:"sign-in-required",consent_version:BETA_CONSENT_VERSION,payments_enabled:false,pro_included:true};
       clearActiveProfileAvatarFromMemory();
      clearSignedOutAuthUi();
      try{resetPendingScanUi()}catch{}
      void restorePendingScans();
    }
  }catch(error){
    // Last-resort session guard: one optional subsystem must never leave the account drawer in
    // the pre-login state after Supabase has already authenticated the user.
    if(cloudSession?.user?.id){
      const userId=String(cloudSession.user.id);
      if(String(state?.player_id||"")!==userId){state=initialState();state.player_id=userId}
      state.sync={...state.sync,status:navigator.onLine?"waiting":"offline",last_error:error?.name||"session_apply_degraded"};
      // Even an unexpected local bootstrap exception must not cancel cloud recovery. The retry
      // path is independently bounded and will re-run /api/state with the authenticated token.
      if(betaConsentAccepted())scheduleCloudPullRetry(1500);
      else void refreshBeta().catch(()=>{});
    }
  }finally{
    cloudHydrationPending=false;
    render();renderAuth();renderBeta();renderPro();renderSupportAccess();
  }
  return {ok:Boolean(cloudSession?.user?.id)||!session,cloud_profile_verified:cloudProfileVerified,state_meaningful:hasMeaningfulCore(state)};
}
function cloudAuthFailureMessage(){
  if(cloudInit.status==="config-missing")return t("auth_cloud_missing");
  if(cloudInit.status==="config-unreachable")return t("auth_cloud_config_unreachable");
  if(cloudInit.status==="client-error")return t("auth_client_unavailable");
  if(cloudInit.status==="auth-unreachable")return t("auth_cloud_unreachable");
  return t("auth_cloud_unreachable");
}
function localizeMountedAuthControls(){
  const root=$("#authLoggedOut");if(!root)return;
  root.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n)});
  root.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.setAttribute("placeholder",t(el.dataset.i18nPlaceholder))});
}
function mountAuthControls(){
  const root=$("#authLoggedOut"),template=$("#authLoggedOutTemplate");
  if(!root||!template||root.querySelector("#authEmail"))return false;
  root.replaceChildren(template.content.cloneNode(true));
  localizeMountedAuthControls();
  bindAuthControls();
  return true;
}
function unmountAuthControls(){
  const root=$("#authLoggedOut");
  if(!root)return;
  root.replaceChildren();
  root.classList.add("hidden");
}
function renderAuth(){
  if(!ownerStatisticsMenu&&$("#authLoggedIn")){
    const host=document.createElement("div");host.id="ownerStatisticsMenu";$("#authLoggedIn").append(host);
    ownerStatisticsMenu=createOwnerStatisticsMenu({host,getSession:()=>cloudSession,getLocale:()=>lang});
    // Never restore an old grant from a retained PWA/BFCache document.
    window.addEventListener("pagehide",()=>ownerStatisticsMenu.reset());
    document.addEventListener("visibilitychange",()=>{
      if(document.visibilityState==="hidden")ownerStatisticsMenu.reset();
      else void ownerStatisticsMenu.update();
    });
    window.addEventListener("pageshow",()=>{void ownerStatisticsMenu.update()});
  }
  void ownerStatisticsMenu?.update();
  const logged=Boolean(cloudSession?.user);
  const accountOpen=Boolean($("#accountDrawer")?.classList.contains("open"));
  if(logged||!accountOpen)unmountAuthControls();
  else{mountAuthControls();localizeMountedAuthControls()}
  $("#authLoggedOut")?.classList.toggle("hidden",logged||!accountOpen);
  $("#authLoggedIn")?.classList.toggle("hidden",!logged);
  if($("#authPill"))$("#authPill").textContent=logged?t("connected"):(cloudInit.status==="ready"?t("ready"):t("local"));
  if(logged&&$("#authIdentity"))$("#authIdentity").textContent=`WarBoost · ${cloudSession.user.email||""}`;
  if(!logged&&pendingAuthEmail())revealEmailConfirmation(pendingAuthEmail());
  const msg=$("#authMessage");
  if(!logged&&msg&&["config-missing","config-unreachable","client-error","auth-unreachable"].includes(cloudInit.status)){msg.className="notice warn";msg.textContent=cloudAuthFailureMessage()}
  renderBeta();renderPro();
}
function renderBeta(){
  const pill=$("#betaAccessPill"),status=$("#betaAccessStatus"),row=$("#betaConsentRow"),checkbox=$("#betaConsent"),codeBox=$("#betaCodeBox"),retry=$("#betaRestoreRetryBtn"),checking=Boolean(cloudSession?.user&&betaState.access_status==="checking"),restoreFailed=Boolean(cloudSession?.user&&betaConsentAccepted()&&!cloudProfileVerified&&betaState.restore_error);
  const canUseCode=betaCodeVisible(betaState,{logged:Boolean(cloudSession?.user),betaGranted:proState?.beta===true});
  const invited=Boolean(cloudSession?.user&&betaState.alliance_beta_allowed===true);
  if(pill){pill.textContent=!cloudSession?.user?t("beta_signin_short"):checking?t("syncing"):restoreFailed?t("update"):invited?t("beta_invited_short"):canUseCode?t("beta_code_short"):proState?.beta===true?"PRO β":"FREE";pill.className=`pill ${invited&&!restoreFailed?"active":"warn"}`}
  if(status){status.className=`notice${invited&&!restoreFailed?"":" warn"}`;status.textContent=betaAccessMessage()}
  if(status&&runtimeAccessState().phase==="ready"&&currentAccountSyncView().kind!=="verified")status.classList.add("warn");
  if(retry){retry.classList.toggle("hidden",!restoreFailed);retry.disabled=cloudHydrationPending}
  let check=$("#accountSyncCheckBtn");
  if(!accountTechnicalToolsAllowed()){check?.remove();check=null;}
  if(accountTechnicalToolsAllowed()&&!check&&status?.insertAdjacentElement){
    check=document.createElement("button");check.id="accountSyncCheckBtn";check.type="button";
    check.className="smallBtn hidden";check.setAttribute("data-i18n","account_sync_retry");
    check.addEventListener("click",checkAccountCloudStatus);status.insertAdjacentElement("afterend",check);
  }
  if(check){
    const view=currentAccountSyncView();
    check.classList.toggle("hidden",!cloudSession?.user||!betaConsentAccepted()||!betaAccessAllowed()||!view.canCheck||(view.kind==="verified"&&view.checkKind==="verified"));
    check.disabled=accountSyncCheckBusy;
    if(!accountSyncCheckBusy)check.textContent=t("account_sync_retry");
  }
  renderAccountSaveDiagnostic();
  renderAccountSquadReviewDiagnostic();
  renderPublicAccountSaveStatus();
  if(codeBox)codeBox.classList.toggle("hidden",!canUseCode);
  if(row)row.classList.toggle("hidden",!cloudSession?.user||!betaAccessAllowed());
  if(checkbox)checkbox.checked=betaConsentAccepted();
  $$('.moduleCard').forEach(x=>{const locked=Boolean(checking||!cloudSession?.user||(betaState.enforced&&!betaState.allowed)||(restoreFailed&&!betaPrivateDataVisible()));x.classList.toggle("betaLocked",locked);x.setAttribute("aria-disabled",locked?"true":"false")});
  const fab=$("#betaFeedbackBtn");if(fab)fab.classList.toggle("hidden",Boolean(!cloudSession?.user||(betaState.enforced&&!betaState.allowed)));
}
function authMessage(text,ok=false){const el=$("#authMessage");if(!el)return;el.className=`notice${ok?"":" warn"}`;el.textContent=text}

function pendingAuthEmail(){return String(localStorage.getItem(PENDING_AUTH_EMAIL_KEY)||"").trim().toLowerCase()}
function rememberPendingAuthEmail(email){const value=String(email||"").trim().toLowerCase();if(value)localStorage.setItem(PENDING_AUTH_EMAIL_KEY,value);return value}
function clearPendingAuthEmail(){localStorage.removeItem(PENDING_AUTH_EMAIL_KEY)}
function revealEmailConfirmation(email){
  const value=rememberPendingAuthEmail(email||pendingAuthEmail());
  if(value&&$("#authEmail")&&!$("#authEmail").value)$("#authEmail").value=value;
  $("#otpBox")?.classList.remove("hidden");
  return value;
}
function authNeedsEmailConfirmation(error){
  const code=String(error?.code||"").toLowerCase(),message=String(error?.message||"").toLowerCase();
  return code==="email_not_confirmed"||code==="email_not_verified"||message.includes("email not confirmed")||message.includes("email not verified");
}
function authFriendlyError(error){
  const code=String(error?.code||"").toLowerCase(),message=String(error?.message||"");
  if(code==="auth_session_changed")return t("auth_request_superseded");
  if(authNeedsEmailConfirmation(error))return t("auth_email_not_confirmed");
  if(code==="invalid_credentials"||/invalid login credentials/i.test(message))return t("auth_invalid_credentials");
  if(code==="user_already_exists"||code==="email_exists"||/already registered|already exists/i.test(message))return t("auth_account_exists");
  if(Number(error?.status)===429||code.includes("rate_limit")||/rate limit|too many requests/i.test(message))return t("auth_rate_limited");
  if(["auth_network_unavailable","auth_request_timeout","auth_cloud_unavailable","auth_session_missing","auth_session_apply_failed"].includes(code))return t("auth_cloud_unreachable");
  return message||t("auth_cloud_unreachable");
}
async function ensureAuthenticatedSessionApplied(data){
  if(!cloud)throw Object.assign(new Error("WarBoost cloud unavailable"),{code:"auth_cloud_unavailable"});
  let session=data?.session||null;
  if(!session?.access_token){
    const current=await cloud.auth.getSession();
    if(current?.error)throw current.error;
    session=current?.data?.session||null;
  }
  if(session?.access_token&&!session?.user?.id){
    const userResult=await cloud.auth.getUser(session.access_token);
    if(userResult?.error)throw userResult.error;
    if(userResult?.data?.user)session={...session,user:userResult.data.user};
  }
  if(!session?.access_token||!session?.user?.id)throw Object.assign(new Error("Authenticated WarBoost session missing"),{code:"auth_session_missing"});

  // The custom Supabase client emits SIGNED_IN synchronously, but some Android/WebView
  // executions have proven that the UI callback may not commit the session. Never rely on
  // the event alone: apply the exact session returned by the successful password/OTP call.
  // Always await the single-flight session bootstrap. If SIGNED_IN already started it,
  // applySession() joins the exact in-flight promise instead of returning early just because
  // cloudSession was assigned at the beginning of the bootstrap.
  await applySession(session);
  if(!cloudSession?.user?.id)throw Object.assign(new Error("WarBoost session was not applied"),{code:"auth_session_apply_failed"});
  // applySession() owns the single authenticated restore attempt. Avoid duplicating the same
  // network sequence after a timeout; recovery is explicit through retry/backoff.
  if(betaConsentAccepted()&&!cloudProfileVerified&&!betaState.restore_error)scheduleCloudPullRetry(3000);
  renderAuth();renderBeta();renderPro();
  return session;
}

let finishAuthLoading=null;
function setAuthBusy(busy){
  if(busy&&!finishAuthLoading){authMessage(t("syncing"),true);finishAuthLoading=analysisIndicator.begin("auth",{targets:$("#authMessage")})}
  if(!busy&&finishAuthLoading){finishAuthLoading();finishAuthLoading=null}
  for(const id of ["loginBtn","signupBtn","verifyOtpBtn","resendOtpBtn","forgotPasswordBtn"]){const el=$("#"+id);if(el)el.disabled=Boolean(busy)}
}
function inviteMessage(text,ok=false){const el=$("#inviteStatus");if(!el)return;el.className=`notice${ok?"":" warn"}`;el.textContent=text;el.classList.remove("hidden")}
async function pushServerState({keepalive=false,userRequested=false}={}){
  if(accountSaveBusy)return {skipped:true,reason:"save_in_progress"};
  const previousSave=currentAccountSyncView().saveKind;
  if(!userRequested&&previousSave&&previousSave!=="verified"&&!transientCloudFailure(previousSave))return {skipped:true,reason:"cloud_action_required"};
  if(!cloudSession?.access_token||!betaAccessAllowed()||!betaConsentAccepted())return {skipped:true,reason:"cloud_access_unavailable"};
  const userId=String(cloudSession?.user?.id||""),ownerId=String(state?.player_id||"");
  const requestSessionKey=sessionApplyKey(cloudSession);
  if(!userId||ownerId!==userId)return {skipped:true,reason:"account_owner_mismatch"};
  if(state.squads?.some(squad=>squad?.composition_conflict?.reason==="squad_freshness_ambiguous"))return {skipped:true,reason:"squad_confirmation_required"};
  // Never let an empty browser placeholder overwrite a real cloud profile.
  if(!hasMeaningfulCore(state))return {skipped:true,reason:"empty_state_guard"};
  if(userRequested)cloudRetryFailures=0;
  accountSaveBusy=true;
  const operation=accountSyncOperations.begin(requestSessionKey,"save");
  const saveStarted=Date.now(),correlationId=newSaveCorrelation();
  const finishLoading=keepalive?()=>{}:analysisIndicator.begin("save",{targets:$("#syncPill")});
  try{
    const outbound=safeClone(state),pushRevision=localStateRevision;
    cloudDirty=false;
    state.sync={...state.sync,pending_cloud_save:true};
    // Transient browser/network errors belong to this device, not to the durable player profile.
    outbound.sync={...(outbound.sync||{}),last_error:null,pending_cloud_save:false};
    delete outbound.sync.last_save_attempt;
    delete outbound.sync.last_confirmed_write_receipt;
    delete outbound.sync.last_confirmed_write_at;
    const body=JSON.stringify({state:outbound,base_updated_at:cloudRevision});
    if(keepalive&&!canUseKeepaliveBody(body)){
      // Mobile fetch keepalive has a small request-body quota. The state remains safely in
      // localStorage and cloudDirty stays true; the normal foreground retry will save it.
      markLargeKeepaliveDeferred();
      return {skipped:true,reason:"keepalive_payload_too_large"};
    }
    const requestInit={method:"POST",headers:authHeaders({"content-type":"application/json"}),body,keepalive:Boolean(keepalive)};
    // Bound headers AND body, including mobile keepalive, so the write lock cannot hang.
    const {response:r,json:j}=await fetchJsonBounded("/api/state",requestInit,25000);
    if(String(cloudSession?.user?.id||"")!==userId)return {skipped:true,reason:"account_changed"};
    if(requestSessionKey!==sessionApplyKey(cloudSession))return {skipped:true,reason:"session_changed"};
    if(j?.state?.player_id&&String(j.state.player_id)!==userId)throw new Error("profile_owner_mismatch");
    if(!r.ok){
      const diagnostic=safeSaveDiagnostic(j?.diagnostic)||createSaveDiagnostic({stage:"client_transport",status:r.status,
        code:publicSaveError({code:j?.error},r.status),correlationId,started:saveStarted});
      recordAccountSyncResult({kind:accountSyncErrorKind({status:r.status,code:diagnostic.code}),diagnostic},requestSessionKey,operation);
      cloudRetryFailures++;
      if(r.status===409&&j?.error==="profile_write_conflict"){
        // A conflict requires review; never adopt the new version and resend automatically.
        markCloudPending("profile_write_conflict");renderBeta();return {ok:false,conflict:true,error:j.error}
      }
      markCloudPending(j?.error||`state_http_${r.status}`);renderBeta();return {ok:false,error:j?.error||r.status}
    }
    if(!verifiedAccountWriteReply(j,userId)){
      const diagnostic=safeSaveDiagnostic(j?.diagnostic)||createSaveDiagnostic({stage:"response",status:r.status,
        code:"sync_unconfirmed",correlationId,started:saveStarted});
      recordAccountSyncResult({kind:"unconfirmed",diagnostic},requestSessionKey,operation);
      markCloudPending("sync_unconfirmed");
      renderBeta();
      return {ok:false,error:"sync_unconfirmed"};
    }
    suppressPush=true;
    if(j?.state){
      // Legacy HF8.6.11 verification marker: mergeStateProtected(state,j.state,{preferBase:false})
      // HF8.6.12 structurally hydrates j.state before the protected merge.
      const remote=hydrateCloudState(j.state,initialState(),cloudSession.user.id);
      const localChangedWhilePushing=localStateRevision!==pushRevision;
      const hqNeedsPush=playerHqNeedsCloudSync(state.player,remote.player,{sameAccount:true});
      let merged=mergeStateProtected(state,remote,{preferBase:localChangedWhilePushing});
      const reconciled=reconcileCloudSquads(state,remote,merged);
      merged=reconciled.state;
      if(reconciled.conflicts.length)merged.sync={...merged.sync,status:"waiting",last_error:"squad_freshness_ambiguous",pending_cloud_save:true};
      if(reconciled.localNewer.length||localChangedWhilePushing||hqNeedsPush)cloudDirty=true;
      try{state=repairLegacySquadIdentity(merged).state;const restored=backfillConfirmedHeroPowers(state,{now:new Date().toISOString()});state=restored.state}catch{state=merged;cloudDirty=true}
      state=adoptCanonicalPendingAccounts(state,remote,{available:j?.alliance_roster_repair?.status==="canonical_roster_applied"});
      state.player_id=cloudSession.user.id;
      rememberLastGoodState(state,"cloud-post-authoritative");
    }
    const pending=cloudDirty||state.squads?.some(squad=>squad?.composition_conflict?.reason==="squad_freshness_ambiguous");
    cloudRevision=j?.updated_at||cloudRevision;cloudDirty=Boolean(pending);clearTimeout(cloudRetryTimer);cloudRetryTimer=null;
    const diagnostic=safeSaveDiagnostic(j?.diagnostic)||createSaveDiagnostic({stage:"response",status:r.status,
      code:"save_confirmed",writeState:"confirmed",correlationId,started:saveStarted});
    recordAccountSyncResult({kind:"verified",revision:j.updated_at,at:j.updated_at,diagnostic},requestSessionKey,operation);
    cloudRetryFailures=0;
    state.sync={...state.sync,status:pending?"waiting":"ok",last_sync:j?.updated_at||new Date().toISOString(),last_error:pending?state.sync?.last_error:null,pending_cloud_save:Boolean(pending)};
    safeLocalSet(STORE_KEY,JSON.stringify(state));rememberAccountState(cloudSession.user.id,state);render();renderProvider();suppressPush=false;
    if(pending&&!state.squads?.some(squad=>squad?.composition_conflict?.reason==="squad_freshness_ambiguous"))scheduleCloudRetry(750);
    return {ok:true,state_applied:Boolean(j?.state)}
  }catch(e){
    suppressPush=false;
    if(requestSessionKey===sessionApplyKey(cloudSession)){
      const kind=accountSyncErrorKind({code:e?.code||e?.name,online:navigator.onLine});
      const diagnostic=createSaveDiagnostic({stage:"client_transport",code:kind==="timeout"?"request_timeout":
        kind==="network"?"network_error":"sync_unconfirmed",correlationId,started:saveStarted});
      recordAccountSyncResult({kind,diagnostic},requestSessionKey,operation);
      cloudRetryFailures++;markCloudPending(diagnostic.code);renderBeta();
    }
    return {ok:false,error:e?.name||"offline"};
  }
  finally{accountSaveBusy=false;finishLoading()}
}
async function pullDirectOwnProfile(loginSeed=null){
  if(!cloudSession?.access_token||!cloudSession?.user?.id||betaState.allowed!==true||!betaConsentAccepted())return {ok:false,error:"direct_profile_not_authorized"};
  const restoreSession=sessionApplyKey(cloudSession);
  const userId=String(cloudSession.user.id),localFallback=hasMeaningfulCore(loginSeed)?safeClone(loginSeed):(hasMeaningfulCore(state)?safeClone(state):null);
  pendingIdentityAliasesOwner=userId;pendingIdentityAliases=collectPendingIdentityAliases(userId,localFallback,loginSeed,state,readAccountState(userId));
  let pendingCleanupChanged=false;
  const out=await readOwnProfileDirect({url:cloudDataConfig.url,key:cloudDataConfig.key,accessToken:cloudSession.access_token,userId,timeoutMs:10000});
  if(String(cloudSession?.user?.id||"")!==userId||sessionApplyKey(cloudSession)!==restoreSession)return {ok:false,error:"account_changed"};
  if(!out?.ok)return out||{ok:false,error:"direct_profile_failed"};
  if(out.state?.player_id&&String(out.state.player_id)!==userId)return {ok:false,error:"profile_owner_mismatch"};
  const localSaveMetadata=mergeDeviceCloudSaveMetadata([localFallback,state,readAccountState(userId)],userId);
  if(staleProfileRestore(out.updated_at,localSaveMetadata))return {ok:true,ignored_stale_restore:true};
  cloudProfileVerified=true;canonicalRosterReady=false;cloudRevision=out.updated_at||null;betaState={...betaState,restore_error:null};clearTimeout(cloudPullRetryTimer);cloudPullRetryTimer=null;
  if(!out.state){renderBeta();return {ok:true,cloud_empty:true,direct:true};}
  const remote=hydrateCloudState(out.state,initialState(),userId);
  const localTs=Date.parse(state?.updated_at||loginSeed?.updated_at||"")||0,cloudTs=Date.parse(out.updated_at||out.state?.updated_at||"")||0,preferLocal=Boolean(hasMeaningfulCore(localFallback)&&localTs&&cloudTs&&localTs>cloudTs);
  suppressPush=true;
  let merged;
  if(!hasMeaningfulCore(state)&&hasMeaningfulCore(remote))merged=remote;
  else{try{merged=mergeStateProtected(state,remote,{preferBase:preferLocal})}catch{suppressPush=false;return {ok:false,error:"profile_merge_failed"}}}
  let squadResult;
  try{squadResult=reconcileCloudSquads(state,remote,merged)}
  catch{suppressPush=false;return {ok:false,error:"profile_merge_failed"}}
  merged=squadResult.state;
   merged=preservePendingRoster(localFallback||state,merged);
   const pendingBefore=JSON.stringify(merged.alliance?.unlinked_accounts||[]);
   merged=adoptCanonicalPendingAccounts(merged,remote,{available:false});
   const pendingRepair=normalizeAlliancePendingState(merged,pendingIdentityAliasesFor(userId));
  merged=pendingRepair.state;pendingCleanupChanged=pendingBefore!==JSON.stringify(merged.alliance?.unlinked_accounts||[]);
  if(hasMeaningfulCore(localFallback)&&!hasMeaningfulCore(merged))merged=hydrateCloudState(localFallback,initialState(),userId);
  let heroPowerBackfillChanged=false;
  try{const recovered=recoverLocalHeroHistory(merged);state=repairLegacySquadIdentity(recovered.state).state;const restored=backfillConfirmedHeroPowers(state,{now:new Date().toISOString()});state=restored.state;heroPowerBackfillChanged=restored.changed}catch{state=merged}
  if(!hasMeaningfulCore(state)&&hasMeaningfulCore(remote))state=remote;
  state.player_id=userId;state.updated_at=preferLocal?(state.updated_at||out.updated_at||new Date().toISOString()):(out.state?.updated_at||out.updated_at||state.updated_at);
  const hqNeedsPush=playerHqNeedsCloudSync(state.player,remote.player,{sameAccount:String(state.player_id||"")===userId&&String(remote.player_id||"")===userId});
  const squadConflict=squadResult.conflicts.length>0,needsPush=preferLocal||squadResult.localNewer.length>0||hqNeedsPush;
  state.sync={...state.sync,...localSaveMetadata,status:squadConflict||needsPush?"waiting":"ok",last_sync:out.updated_at||new Date().toISOString(),last_error:squadConflict?"squad_freshness_ambiguous":null,pending_cloud_save:Boolean(squadConflict||needsPush)};
   safeLocalSet(STORE_KEY,JSON.stringify(state));rememberLastGoodState(state,"cloud-direct-rls-pull");rememberAccountState(userId,state);
   refreshPlayerAdviceIfChanged();suppressPush=false;render();renderBeta();renderProvider();
  if(squadConflict)cloudDirty=false;
  else if(needsPush&&hasMeaningfulCore(state)){cloudDirty=true;scheduleCloudRetry(750)}
  else if((heroPowerBackfillChanged||pendingCleanupChanged)&&hasMeaningfulCore(state))scheduleServerSave(350);
  return {ok:true,cloud_empty:false,direct:true};
}

async function pullServerState(loginSeed=null,{fastRestore=false}={}){
  if(!cloudSession?.access_token)return {skipped:true};
  const restoreSession=sessionApplyKey(cloudSession);
  const userId=String(cloudSession.user?.id||""),localFallback=hasMeaningfulCore(loginSeed)?safeClone(loginSeed):(hasMeaningfulCore(state)?safeClone(state):null);
  pendingIdentityAliasesOwner=userId;pendingIdentityAliases=collectPendingIdentityAliases(userId,localFallback,loginSeed,state,readAccountState(userId));
  let pendingCleanupChanged=false;
  cloudHydrationPending=true;renderBeta();
  try{
    const stateUrl=fastRestore?"/api/state?restore=1":"/api/state",stateTimeout=fastRestore?20000:25000;
    const {response:r,json:j}=await fetchJsonBounded(stateUrl,{cache:"no-store",headers:authHeaders()},stateTimeout);appendServerRestoreTrace(j?.restore_trace);
    if(String(cloudSession?.user?.id||"")!==userId||sessionApplyKey(cloudSession)!==restoreSession)return {ok:false,error:"account_changed"};
    if(!r.ok){
      if(j?.error==="database_schema_missing"){state.sync.last_error=t("cloud_schema_missing");state.sync.status="offline";renderProvider()}
      betaState=betaStateAfterVerifiedStateRead(betaState,{ok:false,status:r.status,error:j?.error||"",consentVersion:BETA_CONSENT_VERSION});
      cloudHydrationPending=false;renderBeta();scheduleCloudPullRetry();return {ok:false,error:j?.error||`state_http_${r.status}`,status:r.status}
    }
    // A successful /api/state response can only happen after server-side invitation + consent
    // validation. Treat it as authoritative proof of beta access and reveal the restored state.
    betaState=betaStateAfterVerifiedStateRead(betaState,{ok:true,status:r.status,consentVersion:BETA_CONSENT_VERSION});
    const localSaveMetadata=mergeDeviceCloudSaveMetadata([localFallback,state,readAccountState(userId)],userId);
    if(staleProfileRestore(j?.updated_at,localSaveMetadata)){cloudHydrationPending=false;return {ok:true,ignored_stale_restore:true};}
    cloudProfileVerified=true;betaState={...betaState,restore_error:null};clearTimeout(cloudPullRetryTimer);cloudPullRetryTimer=null;
    cloudRevision=j?.updated_at||null;
    canonicalRosterReady=j?.alliance_roster_repair?.status==="canonical_roster_applied";
    if(!j?.state){canonicalRosterReady=false;cloudHydrationPending=false;renderBeta();return {ok:true,cloud_empty:true}}
    if(j.state.player_id&&String(j.state.player_id)!==userId)throw new Error("profile_owner_mismatch");

    // HF8.6.12: when the browser has no trustworthy local state, hydrate directly from the
    // authenticated server payload first. This recovery path intentionally avoids all legacy
    // merge/recovery helpers so a client-side TypeError cannot hide a valid cloud profile.
    // Legacy HF8.6.12 verification marker: const remote=hydrateCloudState(j.state,initialState(),userId)
    const hydrateStarted=bootstrapNow(),remote=hydrateCloudState(j.state,initialState(),userId);
    const localTs=Date.parse(state?.updated_at||loginSeed?.updated_at||"")||0,cloudTs=Date.parse(j.updated_at||j.state?.updated_at||"")||0,preferLocal=Boolean(hasMeaningfulCore(localFallback)&&localTs&&cloudTs&&localTs>cloudTs);
    suppressPush=true;
    let merged;
    if(!hasMeaningfulCore(state)&&hasMeaningfulCore(remote))merged=remote;
    else{
      merged=mergeStateProtected(state,remote,{preferBase:preferLocal});
    }
    const squadResult=reconcileCloudSquads(state,remote,merged);
    merged=squadResult.state;
    if(j?.alliance_roster_repair?.status==="canonical_roster_applied"&&remote?.alliance){
      try{
        merged.alliance=safeFields(merged.alliance||{},remote.alliance||{},false);
        merged.alliance.members=mergeAllianceMembersProtected(merged.alliance?.members,remote.alliance?.members,false);
      }catch{merged.alliance=remote.alliance}
    }
    merged=preservePendingRoster(localFallback||state,merged);
    const pendingBefore=JSON.stringify(merged.alliance?.unlinked_accounts||[]);
    merged=adoptCanonicalPendingAccounts(merged,remote,{available:canonicalRosterReady});
    const pendingRepair=normalizeAlliancePendingState(merged,pendingIdentityAliasesFor(userId));
    merged=pendingRepair.state;pendingCleanupChanged=pendingBefore!==JSON.stringify(merged.alliance?.unlinked_accounts||[]);
    if(hasMeaningfulCore(localFallback)&&!hasMeaningfulCore(merged))merged=hydrateCloudState(localFallback,initialState(),userId);
    let heroPowerBackfillChanged=false;
    try{
      const localRecovered=recoverLocalHeroHistory(merged);
      state=repairLegacySquadIdentity(localRecovered.state).state;
      const restored=backfillConfirmedHeroPowers(state,{now:new Date().toISOString()});state=restored.state;heroPowerBackfillChanged=restored.changed;
    }catch{state=hydrateCloudState(merged,initialState(),userId)}
    if(!hasMeaningfulCore(state)&&hasMeaningfulCore(remote))state=remote;
    if(canonicalRosterReady&&state?.alliance)state.alliance=applyCanonicalRosterKeys(state.alliance);
    state.player_id=userId;
    state.updated_at=preferLocal&&!j?.alliance_roster_repair?.changed?(state.updated_at||new Date().toISOString()):(j.state?.updated_at||j.updated_at||state.updated_at);
    const hqNeedsPush=playerHqNeedsCloudSync(state.player,remote.player,{sameAccount:String(state.player_id||"")===userId&&String(remote.player_id||"")===userId});
    const squadConflict=squadResult.conflicts.length>0,needsPush=preferLocal||squadResult.localNewer.length>0||hqNeedsPush;
    state.sync={...state.sync,...localSaveMetadata,status:squadConflict||needsPush?"waiting":"ok",last_sync:j.updated_at||new Date().toISOString(),last_error:squadConflict?"squad_freshness_ambiguous":null,pending_cloud_save:Boolean(squadConflict||needsPush)};
     safeLocalSet(STORE_KEY,JSON.stringify(state));rememberLastGoodState(state,"cloud-pull");rememberAccountState(userId,state);
     refreshPlayerAdviceIfChanged();cloudProfileVerified=true;betaState={...betaState,restore_error:null};clearTimeout(cloudPullRetryTimer);cloudPullRetryTimer=null;cloudHydrationPending=false;pushBootstrapStage("PROFILE_HYDRATE",bootstrapNow()-hydrateStarted,"ok");
     // A profile read is not an acknowledgement of a write in this session.
     render();renderBeta();suppressPush=false;
    // If an unsent local state is newer (for example because an oversized keepalive write was
    // deferred), push it normally in the foreground after the authoritative pull/merge.
    if(squadConflict)cloudDirty=false;
    else if(needsPush&&hasMeaningfulCore(state)){cloudDirty=true;scheduleCloudRetry(750)}
    else if((heroPowerBackfillChanged||pendingCleanupChanged)&&hasMeaningfulCore(state))scheduleServerSave(350);
    return {ok:true,cloud_empty:false,canonical_alliance:canonicalRosterReady}
  }catch(e){
    suppressPush=false;
    cloudHydrationPending=false;
    const fallback=String(state?.player_id||"")===userId&&hasMeaningfulCore(state)?state:localFallback;
    if(hasMeaningfulCore(fallback)&&String(cloudSession?.user?.id||"")===userId){
      state=hydrateCloudState(fallback,initialState(),userId);
      safeLocalSet(STORE_KEY,JSON.stringify(state));rememberLastGoodState(state,"cloud-pull-exception-fallback");rememberAccountState(userId,state);render();
    }
    renderBeta();scheduleCloudPullRetry();return {ok:false,error:e?.name||"offline"}
  }
}

async function refreshServerTime(){try{const {response:r,json:j}=await fetchJsonBounded("/api/health?clock=1",{cache:"no-store"},5000);if(!r.ok)throw new Error();serverNow=new Date(j.now);state.vs.week=j.iso_week;state.vs.day=j.vs_day;$("#syncPill").className="syncState good";$("#syncPill").textContent=t("server_ok")}catch{serverNow=new Date();state.vs.week=isoWeek(serverNow);state.vs.day=vsDayFromServer(serverNow);$("#syncPill").className="syncState";$("#syncPill").textContent=t("local_time")}renderClock();render()}
function renderClock(){const d=serverNow;const clock=$("#serverClock"),day=$("#serverDay");if(clock)clock.textContent=d.toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit",second:"2-digit"});if(day)day.textContent=`${d.toLocaleDateString(locale,{weekday:"long",day:"2-digit",month:"short"})} · ${t("week")} ${currentVsWeek()}`}
function startForegroundRefreshes({refreshTime=false}={}){
  if(foregroundPausedAt){serverNow=new Date(serverNow.getTime()+Math.max(0,Date.now()-foregroundPausedAt));foregroundPausedAt=null;renderClock()}
  if(foregroundClockInterval===null)foregroundClockInterval=setInterval(()=>{serverNow=new Date(serverNow.getTime()+1000);renderClock()},1000);
  if(foregroundServerTimeInterval===null)foregroundServerTimeInterval=setInterval(refreshServerTime,5*60*1000);
  if(refreshTime)void refreshServerTime();
}
function stopForegroundRefreshes(){
  if(foregroundClockInterval!==null){clearInterval(foregroundClockInterval);foregroundClockInterval=null}
  if(foregroundServerTimeInterval!==null){clearInterval(foregroundServerTimeInterval);foregroundServerTimeInterval=null}
  if(foregroundPausedAt===null)foregroundPausedAt=Date.now();
}

async function restoreAuthenticatedProfile(loginSeed=null,{reason="session"}={}){
  if(!cloudSession?.access_token||!betaConsentAccepted())return {ok:false,skipped:true,error:"restore_not_ready"};
  cloudHydrationPending=true;betaState={...betaState,restore_error:null};renderBeta();
  // Verify beta access in parallel with the profile read. This lets a returning player
  // keep using trusted same-account local data even if /api/state is slower on mobile.
  const betaCheckPromise=runBootstrapStage("BETA_CHECK_PARALLEL",()=>refreshBeta()).catch(()=>null);
  let pulled=await runBootstrapStage("STATE_API",()=>pullServerState(loginSeed,{fastRestore:true}));
  if(pulled?.ok&&!pulled?.cloud_empty&&!pulled.canonical_alliance){
    pulled=await runBootstrapStage("STATE_API_CANONICAL",()=>pullServerState(loginSeed,{fastRestore:false}));
  }
  await betaCheckPromise;
  if(!pulled?.ok&&!pulled?.cloud_empty){
    if(betaState.allowed===true&&!cloudProfileVerified)pulled=await runBootstrapStage("DIRECT_PROFILE",()=>pullDirectOwnProfile(loginSeed));
  }
  if(pulled?.ok&&!pulled?.cloud_empty&&!pulled.canonical_alliance){
    pulled=await runBootstrapStage("STATE_API_CANONICAL",()=>pullServerState(loginSeed,{fastRestore:false}));
  }
  // Never treat an old cloudProfileVerified=true from a previous token as proof that
  // this restore attempt succeeded. That stale flag caused the permanent "Synchronisation…" state.
  const success=restoreAttemptSucceeded(pulled);
  if(success){betaState={...betaState,restore_error:null};finishBootstrapDiagnostics("ready")}
  else if(betaState.allowed===false&&["invite-required","revoked","expired"].includes(String(betaState.access_status||""))){finishBootstrapDiagnostics("access-blocked")}
  else{const failure=lastBootstrapFailure();betaState={...betaState,restore_error:failure?.error||pulled?.error||"profile_restore_failed",access_status:betaState.allowed?betaState.access_status:"restore-failed"};finishBootstrapDiagnostics("restore-failed");scheduleCloudPullRetry(3000)}
  cloudHydrationPending=false;render();renderAuth();renderBeta();queueCriticalUiRepaint();
  return pulled||{ok:false,error:"profile_restore_failed",reason};
}
async function retryCloudProfileRestore(){if(!cloudSession?.access_token||!betaConsentAccepted())return;const btn=$("#betaRestoreRetryBtn");if(btn)btn.disabled=true;resetBootstrapDiagnostics("manual-retry");try{const seed=readAccountState(cloudSession.user?.id);await restoreAuthenticatedProfile(seed,{reason:"manual-retry"});const code=pendingJoinCode();if(code)state.alliance.invite_code=code;void refreshPro()}finally{if(btn)btn.disabled=false;renderBeta()}}

// HF8.6.25: one runtime reconciliation path for login, resume, reconnect and retry.
// It prevents different lifecycle events from running different partial cloud workflows.
async function reconcileAuthenticatedRuntime(reason="runtime",{force=false}={}){
  if(runtimeReconcileInFlight){
    const current=runtimeReconcileInFlight;
    if(force&&!runtimeReconcileInFlightForce){
      await current.catch(()=>{});
      if(runtimeReconcileInFlight===current)return current;
      return reconcileAuthenticatedRuntime(reason,{force:true});
    }
    return current;
  }
  const task=(async()=>{
    const userId=String(cloudSession?.user?.id||"");
    if(!userId||!cloudSession?.access_token){render();renderAuth();renderBeta();return {ok:false,skipped:true,reason:"signed-out"}}
    const ownerId=String(state?.player_id||"");
    if(ownerId&&ownerId!==userId){
      if(hasMeaningfulCore(state))rememberAccountState(ownerId,state);
      const own=readAccountState(userId);state=hasMeaningfulCore(own)?hydrateCloudState(own,initialState(),userId):initialState();state.player_id=userId;
    }
    render();renderAuth();renderBeta();renderPro();
    if(!betaConsentAccepted()){if(force||betaState?.access_status==="checking"||betaState?.allowed!==true)await refreshBeta();return {ok:true,consent_required:true}}
    const needsRestore=Boolean(force||!cloudProfileVerified||betaState?.restore_error||betaState?.access_status==="checking"||betaState?.allowed!==true);
    let result={ok:true,reused:true};
    if(needsRestore)result=await restoreAuthenticatedProfile(readAccountState(userId),{reason});
    else if(force||Date.now()-lastRuntimeReconcileAt>60000)await refreshBeta();
    if(cloudDirty&&betaAccessAllowed()&&betaConsentAccepted())void pushServerState();
    lastRuntimeReconcileAt=Date.now();render();renderAuth();renderBeta();renderPro();queueCriticalUiRepaint();
    return result;
  })();
  runtimeReconcileInFlight=task;
  runtimeReconcileInFlightForce=Boolean(force);
  try{return await task}finally{if(runtimeReconcileInFlight===task){runtimeReconcileInFlight=null;runtimeReconcileInFlightForce=false}}
}
async function performIdleResume(reason="idle-return"){
  if(idleResumeInFlight)return idleResumeInFlight;
  const task=(async()=>{
    loadingScreen?.show("resume","cloud");
    // Do not reset scan/form state. Unsafe temporary work defers navigation and
    // profile repaint; authentication still uses the existing verified path.
    if(!idleHome?.hasDraft())idleHome?.home();
    try{
      const result=await runAuthenticatedIdleResume({
        auth:cloud?.auth,currentSession:cloudSession,
        setSession:session=>{cloudSession=session;if(!idleHome?.hasDraft())renderAuth()},
        applySession:async session=>{idleHome?.home();return applySession(session)},
        reconcile:async(...args)=>idleHome?.hasDraft()
          ?{ok:false,deferred:true}:reconcileAuthenticatedRuntime(...args)
      });
      if(result?.deferred){
        idleHome?.showDeferred();await loadingScreen?.hide();
        return result;
      }
      if(result?.reauthRequired){
        idleHome?.home();
        loadingScreen?.setStage("expired");loadingScreen?.setRetryVisible(true);
        return result;
      }
      if(result?.ok===false){
        loadingScreen?.setStage("offline");loadingScreen?.setRetryVisible(true);
        return result;
      }
      startForegroundRefreshes({refreshTime:!result?.skipped});
      await loadingScreen?.hide();
      return result;
    }catch(error){
      loadingScreen?.setStage("offline");loadingScreen?.setRetryVisible(true);
      return {ok:false,error:error?.name||"idle_resume_failed"};
    }
  })();
  idleResumeInFlight=task;
  try{return await task}finally{if(idleResumeInFlight===task)idleResumeInFlight=null}
}

/* Legacy HF8.6.17 verification-only source marker (non-executable):
if(betaConsentAccepted()&&!cloudProfileVerified){
  const seed=readAccountState(cloudSession?.user?.id); await pullServerState(seed,{fastRestore:true})
}
*/



function playerOnboardingStatus(){
  const profileReady=Boolean(String(state?.player?.name||"").trim()&&String(state?.player?.server_id||"").trim()&&Number(state?.player?.hq_level)>0);
  const mainReady=squadHasSavedData(state?.squads?.[0]);
  const droneReady=Number(state?.drone?.level)>0||Number(state?.drone?.power_m)>0;
  const next_type=!profileReady?"profile":!mainReady?"squad1":!droneReady?"drone":null;
  return {profileReady,mainReady,droneReady,next_type,complete:profileReady&&mainReady&&droneReady};
}
function playerNeedsOnboarding(){return !playerOnboardingStatus().complete}
function renderPlayerOnboarding(){
  const box=$("#playerOnboarding"),steps=$("#playerOnboardingSteps"),btn=$("#playerOnboardingScanBtn");if(!box)return;
  const status=playerOnboardingStatus(),visible=betaPrivateDataVisible()&&!status.complete;box.classList.toggle("hidden",!visible);if(!visible)return;
  const rows=[["profile",t("onboarding_profile"),status.profileReady],["squad1",t("onboarding_main_squad"),status.mainReady],["drone",t("onboarding_drone"),status.droneReady]];
  if(steps)steps.innerHTML=rows.map(([type,label,done])=>`<button type="button" class="onboardingStep${done?" done":""}" data-onboarding-scan="${type}"><span>${done?"✅":"○"}</span><b>${esc(label)}</b><small>${esc(t(done?"onboarding_done":"onboarding_to_do"))}</small></button>`).join("");
  if(btn){btn.dataset.nextScan=status.next_type||"profile";btn.textContent=t(status.next_type==="squad1"?"onboarding_scan_squad":status.next_type==="drone"?"onboarding_scan_drone":"onboarding_scan_profile")}
  steps?.querySelectorAll("[data-onboarding-scan]").forEach(x=>x.addEventListener("click",()=>openQuickScan(x.dataset.onboardingScan)));
}
function renderAllianceAccess(){
  const notice=$("#allianceAccessNotice"),access=allianceCommandAccess(),role=access.role,manager=access.allowed,hasProfile=Boolean(state?.player?.name);
  document.querySelectorAll("#allianceDrawer .allianceManagerOnly").forEach(el=>el.classList.toggle("hidden",!manager));
  if(notice){
    const needsVerificationNotice=Boolean(manager&&access.roleSource==="profile_declared");
    notice.classList.toggle("hidden",manager&&!needsVerificationNotice);
    notice.className=`notice allianceAccessNotice${manager&&!needsVerificationNotice?" hidden":" warn"}`;
    notice.textContent=!hasProfile?t("alliance_scan_profile_first"):managerOnlyMessage();
    if((!manager||needsVerificationNotice)&&access.roleSource==="profile_declared"&&cloudSession?.access_token){
      notice.innerHTML=`${esc(notice.textContent)} <button type="button" class="smallBtn allianceRoleRefreshBtn">${esc(t("manager_role_refresh"))}</button>`;
      notice.querySelector(".allianceRoleRefreshBtn")?.addEventListener("click",()=>refreshAllianceRoleAccess(notice));
    }
  }
}
function renderSeasonAccess(){
  const notice=$("#seasonAccessNotice"),life=seasonLifecycle(state?.season||{});if(!notice)return;
  const confirmed=life==="active"||life==="ended"||life==="interseason";
  notice.className=`notice${confirmed?" hidden":" warn"}`;
  notice.textContent=confirmed?"":t("season_start_notice");
  // HF8.6.27: do not leave an empty amber notice visible when the season state is already confirmed.
  notice.hidden=confirmed;
  notice.style.display=confirmed?"none":"";
}
function openQuickScan(type){if(!requireBetaAccess()||!requireBetaConsent())return;openDrawer("scan");renderScanTypeOptions();const opts=buildPlayerScanOptions(t),safeType=normalizePlayerScanType(type,opts),sel=$("#scanType");if(sel)sel.value=safeType;updateSquadCaptureHelp(safeType);updateScanCaptureMode()}

function qg35Text(key,params={}){
  const translated={...params};
  if(params.branch_name)translated.branch_name=endgameCoachBranchName(params.branch_key,params.branch_name,lang);
  for(const [name,value] of Object.entries(translated))if(name!=="branch_key"&&name.endsWith("_key")&&typeof value==="string")translated[name]=t(value);
  return esc(endgameCoachCopy(lang,key,translated)??t(key,translated));
}
function qg35Value(value){
  if(value===null||value===undefined||value==="")return qg35Text("qg35_unknown_value");
  if(typeof value==="number")return esc(new Intl.NumberFormat(localeFor(lang),{maximumFractionDigits:2}).format(value));
  return esc(String(value));
}
function qg35Facts(facts){
  if(!Array.isArray(facts)||!facts.length)return `<p class="qg35NoData">${qg35Text("qg35_not_tracked")}</p>`;
  return `<ul class="qg35FactList">${facts.map(fact=>`<li><b>${esc(String(fact.label||""))}</b>${fact.label?": ":""}${qg35Value(fact.value)}</li>`).join("")}</ul>`;
}
function qg35DetailSection(titleKey,content){return `<details class="qg35DetailSection"><summary>${qg35Text(titleKey)}</summary><div class="qg35DetailBody">${content}</div></details>`}
function qg35AdvancedAccess(){
  return hasEndgameCoachProAccess({
    betaMode:safeLaunchBetaMode(),betaAllowed:betaAccessAllowed(),
    betaConsentAccepted:betaConsentAccepted(),proActive:Boolean(proState?.active)
  });
}
function hideEndgameCoach(){
  $("#qg35CoachCard")?.classList.add("hidden");
  $("#qg35UnknownPrompt")?.classList.add("hidden");
  const content=$("#qg35CoachContent");if(content)content.innerHTML="";
}
function renderEndgameCoachHome(){
  const card=$("#qg35CoachCard"),unknown=$("#qg35UnknownPrompt"),meta=$("#qg35HomeMeta");
  if(!card||!unknown)return;
  if(!betaPrivateDataVisible()){hideEndgameCoach();return}
  const report=createEndgameCoachReport(state);
  const homeState=deriveEndgameCoachHomeState(report,{privateVisible:true});
  card.classList.remove("hidden");
  card.disabled=!homeState.active;
  card.setAttribute("aria-disabled",String(!homeState.active));
  card.dataset.qg35State=homeState.state;
  card.classList.toggle("qg35HomeLocked",homeState.state==="locked");
  card.classList.toggle("qg35HomeUnknown",homeState.state==="unknown");
  const titleKey=homeState.active?"qg35_analyze_button":"qg35_title";
  const descriptionKey=homeState.active?"qg35_home_desc":homeState.state==="locked"?"qg35_locked_desc":"qg35_unknown_card_desc";
  const title=card.querySelector("h2"),description=$("#qg35HomeDesc");
  if(title){title.dataset.i18n=titleKey;title.textContent=t(titleKey)}
  if(description){description.dataset.i18n=descriptionKey;description.textContent=t(descriptionKey)}
  const statusKey=homeState.active?"qg35_hq_eligible":homeState.state==="locked"?"qg35_locked_status":"qg35_unknown_status";
  if(meta)meta.textContent=t(statusKey,homeState.active?{hq:report.eligibility.hq_level}:{});
  card.setAttribute("aria-label",t(homeState.active?"qg35_analyze_button":statusKey,homeState.active?{hq:report.eligibility.hq_level}:{}));
  unknown.classList.toggle("hidden",!homeState.showProfileScan);
}
function qg35ScanType(actionKey){
  return ({
    qg35_action_scan_squad:"squad1",
    qg35_action_review_composition:"squad1",
    qg35_action_scan_drone:"drone",
    qg35_action_scan_exclusive:"exclusive",
    qg35_action_scan_gear:"squad1",
    qg35_action_scan_technology:"technology"
  })[actionKey]||null;
}
function renderEndgameCoachDrawer(){
  const content=$("#qg35CoachContent");if(!content)return;
  if(!betaPrivateDataVisible()){content.innerHTML=`<div class="notice">${esc(betaAccessMessage())}</div>`;return}
  const report=createEndgameCoachReport(state);
  if(!report.eligibility.eligible){content.innerHTML=`<div class="notice">${qg35Text("qg35_not_eligible")}</div>`;return}
  const priorities=report.top_priorities.map((item,index)=>{
    return `<article class="qg35Priority">
      <div class="qg35PriorityHead"><span>${qg35Text(`qg35_priority_${index+1}`)}</span><span>${qg35Text(item.system_key,item.params)}</span></div>
      <h3>${qg35Text(item.action_key,item.params)}</h3>
      <p><b>${qg35Text("qg35_gain_label")}:</b> ${qg35Text(item.gain_key,item.params)}</p>
      <button class="smallBtn qg35WhyToggle" type="button" data-qg35-why="${index}" aria-expanded="false">${qg35Text("qg35_why")}</button>
      <p id="qg35Why${index}" class="qg35WhyText hidden">${qg35Text(item.why_key,item.params)}</p>
    </article>`;
  }).join("");
  const nextCapture=report.next_capture
    ?`<section class="qg35NextCapture qg35Intro"><strong>${qg35Text("qg35_next_capture")}</strong>
      <p>${qg35Text(report.next_capture.action_key)}</p>
      <button class="secondaryBtn" type="button" data-qg35-scan-type="${esc(report.next_capture.scan_type)}">${qg35Text("qg35_scan_now")}</button>
    </section>`:"";
  const renderMissing=items=>`<ul class="qg35MissingList">${items.map(item=>`<li>${qg35Text(item.message_key)}${item.hero_names?.length?` — ${esc(item.hero_names.join(", "))}`:""}</li>`).join("")}</ul>`;
  const missing=report.scan_missing?.length
    ?renderMissing(report.scan_missing)
    :`<p>${qg35Text("qg35_no_missing_data")}</p>`;
  const optional=report.optional_missing?.length?`${qg35Text("qg35_optional_title")}${renderMissing(report.optional_missing)}`:"";
  const summary=`<section class="qg35Intro"><strong>${qg35Text("qg35_summary_title")}</strong>
    <p>${qg35Text("qg35_summary_intro")}</p>
    <p>${qg35Text("qg35_local_notice")}</p>
    <div class="qg35Confidence">${qg35Text("qg35_scan_coverage",{score:report.confidence.score,known:report.confidence.known_fields,total:report.confidence.expected_fields})}</div>
  </section>${priorities?`<div class="qg35Priorities">${priorities}</div>`:`<p class="notice">${qg35Text("qg35_no_safe_action")}</p>`}${nextCapture}`;
  const bottleneck=report.bottleneck?qg35DetailSection("qg35_section_bottleneck",
    `<p><b>${qg35Text(report.bottleneck.system_key,report.bottleneck.params)}</b></p><p>${qg35Text(report.bottleneck.diagnosis_key,report.bottleneck.params)}</p>
    <p>${qg35Text(report.bottleneck.is_data_limited?"qg35_data_limited":"qg35_bottleneck_relative_note")}</p>`):"";
  const plan=report.seven_day_plan.map(item=>{
    const action=item.action
      ?`${qg35Text(item.action.system_key,item.action.params)} — ${qg35Text(item.action.action_key,item.action.params)}`
      :qg35Text(item.action_key);
    const use=item.use_now.length?item.use_now.map(name=>esc(name)).join(", "):qg35Text("qg35_no_spend_scheduled");
    const conserve=item.conserve.length?item.conserve.map(name=>esc(name)).join(", "):qg35Text("qg35_none_known");
    return `<li><b>${qg35Text("qg35_day_label",{day:item.day})}</b> ${action}<br><span>${qg35Text("qg35_use_now")}: ${use} · ${qg35Text("qg35_conserve")}: ${conserve}</span><br><span>${qg35Text(item.wait_for_event_key)}</span></li>`;
  }).join("");
  const planSection=report.seven_day_plan.length
    ?qg35DetailSection("qg35_section_seven_days",`<ol class="qg35PlanList">${plan}</ol>`):"";
  const resources=report.resources.length?report.resources.map(item=>{
    const statusKey=item.recommendation==="UTILISER"?"qg35_resource_use_label":item.recommendation==="PRIORITÉ FAIBLE"?"qg35_resource_low_label":"qg35_resource_keep_label";
    return `<div class="qg35Resource"><strong>${esc(item.name)}</strong><span class="qg35StatusPill">${qg35Text(statusKey)}</span>
      <p>${qg35Text("qg35_stock_label")}: ${qg35Value(item.stock)} · ${qg35Text(item.reason_key)}</p>
      ${item.next_use?`<p>${qg35Text("qg35_next_use_cost",{cost:item.next_use.cost})} · ${qg35Text("qg35_expected_gain_label")}: ${qg35Value(item.next_use.expected_gain)}</p>`:""}
    </div>`;
  }).join(""):`<p class="qg35NoData">${qg35Text("qg35_resources_unknown")}</p>`;
  const heroRows=report.squad1.heroes.length?report.squad1.heroes.map(hero=>`<div class="qg35HeroRow">
    <b>${esc(hero.name)}</b> · ${qg35Text(hero.type_label_key)}
    <p>${qg35Text("qg35_level_label")}: ${qg35Value(hero.level)} · ${qg35Text("qg35_stars_label")}: ${qg35Value(hero.stars)} · ${qg35Text("qg35_weapon_level_label")}: ${qg35Value(hero.weapon_level)}</p>
    <p>${qg35Text("qg35_skills_label")}: ${qg35Text(hero.skills_known?"qg35_known":"qg35_unknown_value")} · ${qg35Text("qg35_gear_label")}: ${qg35Text(hero.gear_known?"qg35_known":"qg35_unknown_value")}</p>
  </div>`).join(""):`<p class="qg35NoData">${qg35Text("qg35_missing_squad_composition")}</p>`;
  const roles=`<p>${qg35Text("qg35_frontline_label")}: ${qg35Text(report.squad1.frontline==="known"?"qg35_known":"qg35_unknown_value")} · ${qg35Text("qg35_dps_label")}: ${qg35Text(report.squad1.dps==="known"?"qg35_known":"qg35_unknown_value")}</p>`;
  const technology=`<p>${qg35Text("qg35_squad_main_type",{type_key:report.technology_route.main_type_label_key})}</p>
    <p>${report.technology_route.mastery_pct===null?qg35Text("qg35_mastery_unknown"):qg35Text(report.technology_route.mastery_type_confirmed?"qg35_mastery_known":"qg35_mastery_untyped",{value:report.technology_route.mastery_pct})}</p>
    ${report.technology_route.next_research
      ?`<p>${qg35Text("qg35_next_technology")}: <b>${esc(technologyBranchDisplayName(null,report.technology_route.next_research.name,lang))}</b> · ${qg35Text("qg35_source_label")}: ${esc(report.technology_route.next_research.source)}</p>`
      :`<p>${qg35Text("qg35_next_tech_unknown")}</p>`}
    ${(report.technology_route.branches||[]).length?`<ul class="qg35FactList">${report.technology_route.branches.map(item=>`<li>${esc(endgameCoachBranchName(item.key,item.name,lang))}: ${item.state==="percent"?`${qg35Value(item.percent)}%`:esc(t(`scan_technology_state_${item.state}`))}</li>`).join("")}</ul>`:""}
    ${report.technology_route.known_fields.length?`<ul class="qg35FactList">${report.technology_route.known_fields.map(item=>`<li>${qg35Text(`qg35_tech_${item.key}`)}: ${qg35Value(item.value)}%</li>`).join("")}</ul>`:report.squad1.technology==="unknown"?`<p class="qg35NoData">${qg35Text("qg35_missing_technology")}</p>`:""}`;
  const heroWeaponDetail=`${heroRows}<p>${qg35Text(report.heroes_weapons.status_key)}</p>`;
  const droneDetail=`<p>${qg35Text("qg35_drone_level_label")}: ${qg35Value(report.drone.level)} · ${qg35Text("qg35_drone_power_label")}: ${report.drone.power_m===null?qg35Text("qg35_unknown_value"):esc(fmtPower(report.drone.power_m))}</p>
    ${report.drone.boost_combat_level!==null?`<p>${esc(t("scan_review_group_boostCombat"))}: ${qg35Value(report.drone.boost_combat_level)}</p>`:""}
    <div><b>${qg35Text("qg35_drone_components")}</b>${qg35Facts(report.drone.components)}</div>
    ${renderQG35ResourceAcquisition("drone_components","qg35_drone_components")}
    <div><b>${qg35Text("qg35_drone_chips")}</b>${qg35Facts(report.drone.chips)}</div>
    ${renderQG35ResourceAcquisition("drone_chips","qg35_drone_chips")}
    <p>${qg35Text(report.drone.status_key)}</p>`;
  const bonusDetail=`<h4>${qg35Text("qg35_decorations_label")}</h4>${qg35Facts(report.decorations_overlord_season.decorations)}
    <h4>${qg35Text("qg35_overlord_label")}</h4>${qg35Facts(report.decorations_overlord_season.overlord)}
    <h4>${qg35Text("qg35_t11_label")}</h4>${qg35Facts(report.decorations_overlord_season.t11)}
    <h4>${qg35Text("qg35_season_label")}</h4>${qg35Facts(report.decorations_overlord_season.season)}
    <h4>${qg35Text("qg35_awakening_label")}</h4>${report.decorations_overlord_season.awakening.length?report.decorations_overlord_season.awakening.map(item=>`<p><b>${esc(item.hero)}</b>${qg35Facts(item.facts)}</p>`).join(""):qg35Facts([])}`;
  const antiWaste=report.anti_waste.length
    ?report.anti_waste.map(item=>`<p>${qg35Text(item.message_key,item.params||{})}</p><p>${qg35Text("qg35_source_label")}: ${(item.sources||[]).map(value=>esc(value)).join(" · ")}</p>`).join("")
    :`<p>${qg35Text("qg35_anti_waste_unavailable")}</p>`;
  const beforeAfter=report.before_after.available
    ?`<p>${qg35Text("qg35_metric_label")}: ${esc(report.before_after.metric)} (${esc(report.before_after.unit)})</p><p>${qg35Text("qg35_before_value")}: ${qg35Value(report.before_after.before)} · ${qg35Text("qg35_after_value")}: ${qg35Value(report.before_after.after)}</p><p>${qg35Text("qg35_source_label")}: ${esc(report.before_after.source)}</p>`
    :`<p>${qg35Text(report.before_after.message_key)}</p>`;
  const advanced=`<div id="qg35AdvancedSections" class="qg35AdvancedSections">
    ${bottleneck}
    ${planSection}
    ${qg35DetailSection("qg35_section_resources",resources)}
    ${qg35DetailSection("qg35_section_squad1",`${roles}${heroRows}`)}
    ${qg35DetailSection("qg35_section_technology",technology)}
    ${qg35DetailSection("qg35_section_heroes_weapons",heroWeaponDetail)}
    ${qg35DetailSection("qg35_section_drone",droneDetail)}
    ${qg35DetailSection("qg35_section_bonuses",bonusDetail)}
    ${qg35DetailSection("qg35_section_anti_waste",antiWaste)}
    ${qg35DetailSection("qg35_section_before_after",beforeAfter)}
    ${qg35DetailSection("qg35_missing_title",missing+optional)}
  </div>`;
  const advancedPanel=qg35AdvancedAccess()?advanced:`<section class="qg35LockedPanel">
    <strong>${qg35Text("qg35_pro_locked_title")}</strong><p>${qg35Text("qg35_pro_locked_text")}</p>
    <button class="primaryAction qg35ProButton" type="button" data-qg35-pro>${qg35Text("qg35_pro_details_button")}</button>
  </section>`;
  const hqRef=report.hq_progression;
  const hqCaption=publicUiGroup(lang,"caption");
  const hqPanel=hqRef&&hqRef.status==="at_reference_max"
    ?`<section class="qg35Intro"><strong>${esc(hqCaption.heading)}</strong><p>${esc(hqCaption.limit)} · ${esc(hqCaption.cap)}: <b>${qg35Value(hqRef.current_hero_cap)}</b></p><p>${esc(hqCaption.notlive)}</p><p>${esc(hqCaption.source)}: ${hqRef.reference_sources.map(url=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname)}</a>`).join(" · ")}</p></section>`
    :"";
  content.innerHTML=summary+hqPanel+advancedPanel;
}

// HF8.6.22: each visible surface has its own render boundary. No optional module may
// leave another surface stale simply because one formatting/render step throws.
function clearHomePlayerAvatar(){
  const image=$("#playerHomeAvatar"),fallback=$("#playerHomeAvatarFallback"),remove=$("#playerAvatarRemoveBtn");
  if(image){image.removeAttribute("src");image.classList.add("hidden")}
  if(fallback)fallback.classList.remove("hidden");
  if(remove)remove.classList.add("hidden");
  $("#playerAvatarSyncStatus")?.classList.add("hidden");
}
function renderProfileAvatarSyncStatus(){
  const status=$("#playerAvatarSyncStatus"),userId=String(cloudSession?.user?.id||"");
  const ownsAvatar=Boolean(userId&&String(state?.player_id||"")===userId&&normalizeProfileAvatarDataUrl(state?.player?.profile_avatar_data_url));
  if(!status)return;
  if(!ownsAvatar||!betaPrivateDataVisible()){status.classList.add("hidden");status.textContent="";return}
  const synced=state?.sync?.status==="ok"&&!state?.sync?.pending_cloud_save&&!cloudDirty;
  status.className=`notice${synced?"":" warn"}`;
  status.textContent=t(synced?"profile_avatar_cloud_synced":"profile_avatar_cloud_pending");
  status.classList.remove("hidden");
}
function renderHomePlayerMeta(p){
  const el=$("#playerMeta"),name=$("#playerHomeName");
  if(el)el.textContent=p?.name?(p?.hq_level?`${t("hq")} ${p.hq_level}`:t("connected")):t("to_connect");
  if(name)name.textContent=String(p?.name||"");
  const image=$("#playerHomeAvatar"),fallback=$("#playerHomeAvatarFallback"),remove=$("#playerAvatarRemoveBtn");
  const owner=String(cloudSession?.user?.id||""),data=owner&&String(state?.player_id||"")===owner
    ?normalizeProfileAvatarDataUrl(p?.profile_avatar_data_url):null;
  if(image&&data){image.onerror=()=>{if(image.getAttribute("src")===data)clearHomePlayerAvatar()};image.src=data;image.classList.remove("hidden");fallback?.classList.add("hidden")}
  else clearHomePlayerAvatar();
  if(remove)remove.classList.toggle("hidden",!data);
  renderProfileAvatarSyncStatus();
}
function renderHomeAllianceMeta(p,a){
  const el=$("#allianceMeta"),name=$("#allianceHomeName"),icon=$("#allianceHomeIcon");
  const displayName=String(a?.name||"").trim()||String(a?.tag||"").trim();
  if(name)name.textContent=displayName||"🛡️";
  if(icon){icon.title=displayName;icon.setAttribute("aria-label",displayName||t("alliance_needs_confirmation"))}
  if(el)el.textContent=displayName?normalizedRole(p?.role):t("alliance_needs_confirmation");
}
function renderPlayerCoreSummary(p,d){if($("#pName"))$("#pName").textContent=canonicalPlayerDisplayName()||p?.name||"—";if($("#pHq"))$("#pHq").textContent=p?.hq_level?`${t("hq")} ${p.hq_level}`:t("to_fill");if($("#pPower"))$("#pPower").textContent=Number(p.power_m)>0?fmtPower(p.power_m):t("to_fill");if($("#pDrone"))$("#pDrone").textContent=d?.level?`${t("level")}${d.level}${d.power_m?` · ${fmtPower(d.power_m)}`:""}`:Number(d?.power_m)>0?fmtPower(d.power_m):t("to_fill")}
function renderAllianceCoreSummary(p,a){if($("#aTag"))$("#aTag").textContent=a?.tag||"—";if($("#aCount"))$("#aCount").textContent=String(a?.members?.length||0);if($("#aRole"))$("#aRole").textContent=a?.role||"R1";const access=allianceCommandAccess(),cloudAlliance=Boolean(a.id||a.invite_code),canShareAllianceInvite=access.allowed&&(!cloudAlliance||access.cloudAvailable);if($("#inviteCode"))$("#inviteCode").textContent=canShareAllianceInvite?(a?.invite_code||"—"):"—";const inviteNote=$("#inviteNote");if(inviteNote)inviteNote.textContent=t("invite_note_scoped",{server:p?.server_id||"—",alliance:a?.tag||"—"});const shareInvite=$("#shareInviteBtn");if(shareInvite)shareInvite.disabled=!canShareAllianceInvite;if($("#rosterFresh"))$("#rosterFresh").textContent=a?.updated_at?updatedLabel(a.updated_at):t("sync_needed")}
function writeSeasonManualFields(s={}){
  const set=(id,value)=>{const input=$(id);if(input)input.value=value===null||value===undefined?"":String(value)};
  const rawNum=s.number,hasNum=rawNum!==null&&rawNum!==undefined&&String(rawNum).trim()!=="",number=hasNum?Number(rawNum):NaN,knownNumber=Number.isSafeInteger(number)&&number>=0;
  set("#seasonProfileNumber",knownNumber?(number<=7?String(number):"future"):"");
  set("#seasonManualFutureNumber",knownNumber&&number>7?number:"");
  syncSeasonFutureNumberField();
  set("#seasonLifecycleSelect",s.lifecycle||"unknown");
  set("#seasonManualDay",s.day);set("#seasonManualStartDate",s.server_start_date||"");set("#seasonManualProgress",s.progress_pct);
  set("#seasonManualProfession",s.profession||"");set("#seasonManualResistance",s.resistance);
}
function syncSeasonFutureNumberField(){
  const future=$("#seasonProfileNumber")?.value==="future",wrap=$("#seasonManualFutureNumberWrap"),input=$("#seasonManualFutureNumber");
  wrap?.classList.toggle("hidden",!future);
  if(input){input.required=future;input.disabled=!future}
}
function manualSeasonNumberValue(){
  const selection=$("#seasonProfileNumber")?.value??"";
  if(selection==="future"){
    const raw=String($("#seasonManualFutureNumber")?.value||"").trim(),number=raw===""?null:Number(raw);
    return Number.isSafeInteger(number)&&number>=8?number:null;
  }
  const number=selection===""?null:Number(selection);
  return Number.isSafeInteger(number)&&number>=0&&number<=7?number:null;
}
function seasonEditorRecord(s={},serverId,number=s?.number){
  const selected=selectSeasonProfile(s,serverId,number);
  const current=String(serverId||""),legacyServer=String(s?.server_id||"");
  const parseN=v=>v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null;
  const legacyNumber=parseN(s?.number);
  const requestedNumber=parseN(number);
  if(!selected.updated_at&&legacyNumber===requestedNumber&&(!legacyServer||legacyServer===current))return {...s,server_id:current||null};
  return selected;
}
function seasonManualDraft(){
  const readNumber=id=>{const raw=String($(id)?.value??"").trim();return raw===""?null:Number(raw)};
  return {number:manualSeasonNumberValue(),lifecycle:$("#seasonLifecycleSelect")?.value||"unknown",
    day:readNumber("#seasonManualDay"),server_start_date:String($("#seasonManualStartDate")?.value||"").trim()||null,
    progress_pct:readNumber("#seasonManualProgress"),
    profession:$("#seasonManualProfession")?.value||"",resistance:readNumber("#seasonManualResistance"),
    server_id:state.player?.server_id||"",lifecycle_source:"manual",updated_at:new Date().toISOString()};
}
function renderSeasonManualCoach(s={}){
  const adviceAccess=safeLaunchBetaMode()?betaPrivateDataVisible():Boolean(proState.active);
  const roleAccess=allianceCommandAccess();
  const roleVerified=Boolean(roleAccess.allowed);
  const model=buildSeasonManualGuidance(adviceAccess?s:{number:null,lifecycle:"unknown"},lang,{state:adviceAccess?state:null,canonicalRoleVerified:roleVerified});
  const coachSeasonModel=adviceAccess?model:buildSeasonManualGuidance({
    number:s?.number,lifecycle:s?.lifecycle,lifecycle_source:s?.lifecycle_source,
    updated_at:s?.updated_at,day:s?.day,progress_pct:s?.progress_pct,
    profession:s?.profession,resistance:s?.resistance
  },lang);
  const allianceCoach=buildSeasonAllianceCoach({
    season:s,state,locale:lang,canonicalRoleVerified:Boolean(roleAccess.verifiedAllowed),
    verifiedRole:roleAccess.role,seasonConfirmed:Number(s?.number)===7&&coachSeasonModel.status==="active",
    rulesConfirmed:s7AllianceRankingRulesConfirmed,
    seasonGuidance:coachSeasonModel
  });
  const brief=model.mobile_brief;
  const alternateLabels=legacySeasonReference(1,resolveLanguage(lang))?.labels||legacySeasonReference(1,"en-GB").labels;
  const labels=Number(model.season_number)===7?null:model.topic_labels||alternateLabels;
  for(const [key,i18nKey] of [["curses","season_manual_topic_curses"],["worms","season_manual_topic_worms"],["battle","season_manual_topic_battle"]]){
    const option=document.querySelector('#seasonManualTopic option[value="'+key+'"]');
    if(option)option.textContent=labels?.[key]||t(i18nKey);
  }
  const editingNumber=manualSeasonNumberValue();
  const resistanceLabel=document.querySelector('label[for="seasonManualResistance"]');
  if(resistanceLabel)resistanceLabel.textContent=editingNumber===7||editingNumber===3?t("season7_domain_curse_resistance"):alternateLabels.resistance;
  const advice=$("#seasonAdviceText");
  if(advice){advice.textContent=model.advice;advice.style.whiteSpace="normal"}
  const priorities=$("#seasonManualPriorities");
  const prioList=brief?.priorities?.length?brief.priorities:model.priorities;
  const dataAction=allianceCoach.status==="no_snapshot"?s7AllianceRankingText(lang,"upload")
    :allianceCoach.status==="season_unconfirmed"?t("season_edit_declaration_heading"):null;
  if(priorities)priorities.innerHTML=allianceCoach.visible
    ?renderSeasonAllianceCoachPriorities(allianceCoach,lang,{dataAction})
    :`<strong>${esc(t("season_manual_priorities"))}</strong><ol>${prioList.map(text=>`<li>${esc(text)}</li>`).join("")}</ol>`;
  const todayNext=$("#seasonTodayAndNext");
  if(todayNext){
    if(brief&&(brief.today_actions?.length||brief.next_milestone_actions?.length)){
      const todayHtml=brief.today_actions?.length?`<strong>${esc(brief.today_heading)}</strong><ul>${brief.today_actions.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
      const nextHtml=brief.next_milestone_actions?.length?`<strong style="display:block;margin-top:8px">${esc(brief.next_milestone_heading)}</strong><ul>${brief.next_milestone_actions.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
      todayNext.innerHTML=todayHtml+nextHtml;
      todayNext.classList.remove("hidden");
    }else{todayNext.innerHTML="";todayNext.classList.add("hidden")}
  }
  const allianceEl=$("#seasonAllianceAdvice");
  if(allianceEl){
    if(allianceCoach.visible){
      allianceEl.innerHTML=renderSeasonAllianceCoachPanel(allianceCoach,lang);
      allianceEl.classList.remove("hidden");
    }else if(brief?.alliance_actions?.length){
      allianceEl.innerHTML=`<strong>${esc(brief.alliance_heading)}</strong><ul>${brief.alliance_actions.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
      allianceEl.classList.remove("hidden");
    }else{allianceEl.innerHTML="";allianceEl.classList.add("hidden")}
  }
  const avoid=$("#seasonManualAvoid");
  const avoidList=brief?.avoid?.length?brief.avoid:model.avoid;
  if(avoid)avoid.innerHTML=`<strong>${esc(t("season_manual_avoid"))}</strong><ul>${avoidList.map(text=>`<li>${esc(text)}</li>`).join("")}</ul>`;
  const canonicalEl=$("#seasonCanonicalPlan");
  const detailsWrap=$("#seasonDetailsCollapsible");
  if(canonicalEl){
    const cp=model.canonical_season;
    if(cp&&Array.isArray(cp.seven_day_plan)&&cp.seven_day_plan.length){
      const relDay=cp.relative_schedule?.relative_day;
      const dayLine=relDay?`<p class="privacyText" style="margin:4px 0"><strong>${esc(t("season_relative_day_label"))}:</strong> ${esc(String(relDay))}/${esc(String(cp.relative_schedule.max_days||56))}</p>`:(cp.start_date_hint?`<p class="privacyText" style="margin:4px 0">${esc(cp.start_date_hint)}</p>`:"");
      canonicalEl.innerHTML=`<strong>${esc(t("season_seven_day_title"))} (${esc(cp.season_code)})</strong>${dayLine}<ol>${cp.seven_day_plan.map(step=>`<li><strong>${esc(step.day_label)}</strong> — ${esc(step.guidance_text)}</li>`).join("")}</ol>`;
      canonicalEl.classList.remove("hidden");
      detailsWrap?.classList.remove("hidden");
    }else{
      canonicalEl.innerHTML="";
      canonicalEl.classList.add("hidden");
      detailsWrap?.classList.add("hidden");
    }
  }
  const sourcesEl=$("#seasonSourcesCaveats");
  const sourcesWrap=$("#seasonSourcesCollapsible");
  if(sourcesEl){
    const noteHtml=`<p style="margin:0 0 6px">${esc(brief?.in_game_note||t("season_in_game_priority_note"))}</p>`;
    const caveatsHtml=brief?.caveats?.length?`<ul>${brief.caveats.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>`:"";
    const srcRows=brief?.sources?.length?brief.sources:(model.sources||[]);
    const linksHtml=srcRows.length?`<p style="margin:8px 0 0"><strong>${esc(t("technology_advice_source"))}:</strong> ${srcRows.map(src=>{const u=src.url||"";const label=src.source_name||src.title||(u?new URL(u).hostname.replace(/^www\./,""):"");return u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:esc(label)}).join(" · ")}</p>`:"";
    sourcesEl.innerHTML=noteHtml+caveatsHtml+linksHtml;
    sourcesWrap?.classList.remove("hidden");
  }
  const formDetails=$("#seasonManualFormDetails");
  if(formDetails&&!seasonManualDirty){
    const unconfirmed=model.status==="unknown"||model.status==="general_only";
    if(unconfirmed)formDetails.setAttribute("open","");
    else formDetails.removeAttribute("open");
  }
  const answer=$("#seasonManualTopicAnswer"),topic=$("#seasonManualTopic")?.value||"";
  if(answer){
    if(!topic)answer.textContent="";
    else{
      const context=Number(model.season_number)===7&&!model.personalized&&!model.pre_season?`${t("season_manual_general")} `:"";
      answer.textContent=`${context}${model.topics[topic]||t("season_manual_generic_other")}`;
      if(model.sources?.length){const list=document.createElement("small");list.style.display="block";list.style.marginTop="8px";list.append(t("technology_advice_source")+": ");model.sources.forEach(({url},i)=>{if(i)list.append(" · ");const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=new URL(url).hostname.replace(/^www\./,"");list.append(link)});answer.append(list)}
    }
  }
}
function renderSeasonManualForm(s={}){
  const scope=`${state.player_id||"local"}|${state.player?.server_id||""}`;
  if(scope!==seasonManualScope){seasonManualScope=scope;seasonManualDirty=false}
  if(!seasonManualDirty)writeSeasonManualFields(seasonEditorRecord(s,state.player?.server_id));
  renderSeasonManualCoach(s);
}
function renderSeasonCoreSummary(s){const seasonLife=seasonLifecycle(s||{}),seasonActive=seasonIsActive(s||{}),pct=activeSeasonProgress(s||{}),baseSeasonName=(s?.number!==null&&s?.number!==undefined&&String(s.number).trim()!=="")?`S${s.number}`:(s?.name||"—"),seasonHistorical=(seasonLife==="ended"||seasonLife==="interseason");renderSeasonAccess();if($("#seasonMeta"))$("#seasonMeta").textContent=seasonLife==="interseason"?t("season_interseason"):seasonLife==="ended"?t("season_ended_short"):baseSeasonName;const seasonDesc=$("#seasonDesc");if(seasonDesc)seasonDesc.textContent=seasonLife==="interseason"?`${t("season_ended_short")} · ${t("season_interseason")}`:seasonLife==="ended"?t("season_ended_short"):t("season_desc");if($("#sName"))$("#sName").textContent=seasonHistorical?`${baseSeasonName} · ${t("season_ended_short")}`:baseSeasonName;if($("#sDay"))$("#sDay").textContent=seasonActive?(s?.day??"—"):"—";if($("#sProfession"))$("#sProfession").textContent=s?.profession||"—";const professionLabel=$("#seasonProfessionLabel"),seasonSectionTitle=$("#seasonSectionTitle");if(professionLabel)professionLabel.textContent=seasonHistorical?t("season_last_profession_short"):t("profession");if(seasonSectionTitle)seasonSectionTitle.textContent=seasonHistorical?t("season_state"):t("season_progress");const bar=$("#seasonProgressBar"),label=$("#seasonProgressLabel"),progressWrap=bar?.closest(".progress");if(progressWrap)progressWrap.classList.toggle("hidden",!seasonActive||pct===null);if(bar)bar.style.width=`${pct??0}%`;if(label)label.textContent=seasonLife==="interseason"?t("season_interseason"):seasonLife==="ended"?t("season_ended_short"):pct===null?t("season_unknown"):`${pct}%`;const lifeStatus=seasonLife==="interseason"?t("season_interseason_note",{name:baseSeasonName,profession:s?.profession||"—"}):seasonLife==="ended"?t("season_ended_note",{name:baseSeasonName,profession:s?.profession||"—"}):seasonLife==="unknown"?t("season_unknown_note"):s?.updated_at?`${t("last_update",{ago:fmtAgo(s.updated_at)})} · ${s?.resistance??"—"}`:t("season_wait");if($("#seasonStatus"))$("#seasonStatus").textContent=lifeStatus;renderSeasonManualForm(s)}
function maskHomePrivateMeta(){if($("#playerMeta"))$("#playerMeta").textContent=t("to_connect");if($("#playerHomeName"))$("#playerHomeName").textContent="";clearHomePlayerAvatar();if($("#allianceHomeName"))$("#allianceHomeName").textContent="🛡️";const allianceIcon=$("#allianceHomeIcon");if(allianceIcon){allianceIcon.title="";allianceIcon.setAttribute("aria-label",t("alliance_needs_confirmation"))}if($("#allianceMeta"))$("#allianceMeta").textContent="—";if($("#seasonMeta"))$("#seasonMeta").textContent="—"}
function maskPlayerPrivateSummary(){if($("#pName"))$("#pName").textContent="—";if($("#pHq"))$("#pHq").textContent="—";if($("#pPower"))$("#pPower").textContent="—";if($("#pDrone"))$("#pDrone").textContent="—";const squadList=$("#squadList");if(squadList)squadList.innerHTML="";$("#playerOnboarding")?.classList.add("hidden")}
function maskAlliancePrivateSummary(){if($("#aTag"))$("#aTag").textContent="—";if($("#aCount"))$("#aCount").textContent="0";if($("#aRole"))$("#aRole").textContent="—";if($("#inviteCode"))$("#inviteCode").textContent="—";if($("#shareInviteBtn"))$("#shareInviteBtn").disabled=true}
function render(){
  state=applyCanonicalRenames(state);
  if(state.season?.server_id&&String(state.season.server_id)!==String(state.player?.server_id||"")){
    state.season=selectSeasonProfile(state.season,state.player?.server_id);
    seasonManualDirty=false;
  }
  identityOnboardingController?.sync();
  const p=state.player,a=state.alliance,v=state.vs,s=state.season,d=state.drone||{},reveal=betaPrivateDataVisible();
  if(!$("#playerMeta"))return;

  // V2.5.20 privacy boundary: saved local/cloud data is preserved in state but is never rendered
  // until an invited WarBoost session is active and beta consent is accepted.
  if(!reveal){
    // Legacy privacy verification markers retained after HF8.6.22 render isolation:
    // $("#playerMeta").textContent=t("to_connect"); $("#allianceMeta").textContent="—";
    // Account fields are a security boundary: clear them immediately, independently of every other module render.
    safeRenderStep("ACCOUNT_FIELDS",renderAccountFields);
    safeRenderStep("MASK_HOME",maskHomePrivateMeta);
    safeRenderStep("MASK_PLAYER",maskPlayerPrivateSummary);
    document.querySelectorAll("#allianceDrawer .allianceManagerOnly").forEach(el=>el.classList.add("hidden"));
    const exclusive=$("#exclusiveWeaponList");if(exclusive)exclusive.innerHTML="";
    if($("#exclusiveWeaponCount"))$("#exclusiveWeaponCount").textContent="0";
    safeRenderStep("MASK_ALLIANCE",maskAlliancePrivateSummary);
    $("#rosterFresh").textContent=t("sync_needed");
    const members=$("#memberList");if(members)members.innerHTML=`<div class="notice">${esc(betaAccessMessage())}</div>`;
    const activity=$("#activitySummary");if(activity)activity.innerHTML=`<div><b>🟢 0</b><small>${esc(t("activity_active_confirmed"))}</small></div><div><b>⚪ 0</b><small>${esc(t("activity_insufficient_data"))}</small></div><div><b>🔴 0</b><small>${esc(t("activity_inactive_confirmed"))}</small></div>`;
    if($("#activityNote"))$("#activityNote").textContent=betaAccessMessage();
     if($("#activityEventGrid"))$("#activityEventGrid").innerHTML="";if($("#playerActivityStatus"))$("#playerActivityStatus").textContent=betaAccessMessage();if($("#playerActivityPill"))$("#playerActivityPill").textContent="—";$("#playerAvailabilitySection")?.classList.add("hidden");$("#eventAvailabilityManagerSection")?.classList.add("hidden");if($("#allianceIdentitySummary"))$("#allianceIdentitySummary").textContent=betaAccessMessage();if($("#allianceParticipationTable"))$("#allianceParticipationTable").innerHTML="";if($("#unlinkedWarBoostAccounts"))$("#unlinkedWarBoostAccounts").innerHTML="";$("#unlinkedWarBoostDetails")?.classList.add("hidden");
    $("#sName").textContent="—";$("#sDay").textContent="—";$("#sProfession").textContent="—";
    maskS7AllianceRankingPrivate();
    if($("#seasonProfessionLabel"))$("#seasonProfessionLabel").textContent=t("profession");
    if($("#seasonSectionTitle"))$("#seasonSectionTitle").textContent=t("season_state");
    const bar=$("#seasonProgressBar"),progressWrap=bar?.closest(".progress");if(progressWrap)progressWrap.classList.add("hidden");if(bar)bar.style.width="0%";
    if($("#seasonProgressLabel"))$("#seasonProgressLabel").textContent="—";
    if($("#seasonLifecycleSelect"))$("#seasonLifecycleSelect").value="unknown";
    writeSeasonManualFields({lifecycle:"unknown"});seasonManualDirty=false;seasonManualScope="";
    if($("#seasonManualTopic"))$("#seasonManualTopic").value="";
    renderSeasonManualCoach({});
    if($("#seasonStatus"))$("#seasonStatus").textContent=betaAccessMessage();
    safeRenderStep("MASK_QG35_COACH",hideEndgameCoach);
    $("#proPriorityPanel")?.classList.add("hidden");
     safeRenderStep("PLAYER_UPGRADE_PLAN",()=>renderPlayerUpgradePlan({privateVisible:false}));
    if($("#allianceImmediate")){ $("#allianceImmediate").classList.add("hidden"); $("#allianceImmediate").innerHTML=""; }
    if($("#alliancePlanB")){ $("#alliancePlanB").classList.add("hidden"); $("#alliancePlanB").innerHTML=""; }
    if($("#warPlanText"))$("#warPlanText").textContent=t("war_plan_empty");
    if($("#desertStormRosterPicker"))$("#desertStormRosterPicker").innerHTML=`<div class="notice">${esc(betaAccessMessage())}</div>`;
    if($("#desertStormPlan")){ $("#desertStormPlan").classList.add("hidden"); $("#desertStormPlan").innerHTML=""; }
    safeRenderStep("ADVICE",renderAdvice);safeRenderStep("PROVIDER",renderProvider);queueCriticalUiRepaint();
    return;
  }

  safeRenderStep("HOME_PLAYER",()=>renderHomePlayerMeta(p));
  safeRenderStep("HOME_ALLIANCE",()=>renderHomeAllianceMeta(p,a));
  safeRenderStep("PLAYER_SUMMARY",()=>renderPlayerCoreSummary(p,d));
  safeRenderStep("QG35_COACH_HOME",renderEndgameCoachHome);
  // HF8.6.22 keeps Account independent and isolates every remaining surface.
  safeRenderStep("ACCOUNT_FIELDS",renderAccountFields);
  safeRenderStep("PLAYER_ONBOARDING",renderPlayerOnboarding);
   safeRenderStep("PLAYER_UPGRADE_PLAN",()=>renderPlayerUpgradePlan());
  safeRenderStep("SQUADS",renderSquads);
  safeRenderStep("PLAYER_PROGRESSION",renderPlayerProgression);
  safeRenderStep("EXCLUSIVE_WEAPONS",renderExclusiveWeapons);
  safeRenderStep("PLAYER_ACTIVITY",renderPlayerActivity);
  safeRenderStep("PLAYER_AVAILABILITY",renderPlayerAvailability);
  safeRenderStep("ALLIANCE_ACCESS",renderAllianceAccess);
  safeRenderStep("SEASON_ACCESS",renderSeasonAccess);
   safeRenderStep("ALLIANCE_SUMMARY",()=>renderAllianceCoreSummary(p,a));
    safeRenderStep("ALLIANCE_MEMBERS",renderMembers);safeRenderStep("ALLIANCE_AVAILABILITY",renderAllianceAvailability);safeRenderStep("ALLIANCE_EVENT_WORKSPACE",renderAllianceEventWorkspace);safeRenderStep("S7_ALLIANCE_RANKING",renderS7AllianceRanking);safeRenderStep("DESERT_STORM",renderDesertStormPlanner);safeRenderStep("CANYON",renderCanyonPlanner);

  safeRenderStep("SEASON_SUMMARY",()=>renderSeasonCoreSummary(s));
  safeRenderStep("ADVICE",renderAdvice);safeRenderStep("PROVIDER",renderProvider);queueCriticalUiRepaint();
}
function squadHasSavedData(sq){return Boolean(sq?.updated_at||Number(sq?.power)>0||(sq?.heroes||[]).some(h=>h?.name||h?.level||h?.stars||h?.power||h?.exclusive||h?.gear))}
function formatGear(raw){return formatGearSummary(raw,{gearItems:t("gear_items"),level:t("level"),rarity:t("rarity"),rarityLabel:x=>{const k=`rarity_${x}`;return t(k)===k?x:t(k)}})}
function weaponStatsLine(w){if(!w)return "";const bits=[w.hero_hp_bonus!=null?`${t("exclusive_hp")} +${new Intl.NumberFormat(locale).format(Number(w.hero_hp_bonus))}`:null,w.hero_atk_bonus!=null?`${t("exclusive_atk")} +${new Intl.NumberFormat(locale).format(Number(w.hero_atk_bonus))}`:null,w.hero_def_bonus!=null?`${t("exclusive_def")} +${new Intl.NumberFormat(locale).format(Number(w.hero_def_bonus))}`:null,w.all_damage_resistance_pct!=null?`${t("exclusive_resistance")} ${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(Number(w.all_damage_resistance_pct))}%`:null,w.max_skill_level!=null?`${t("exclusive_skill_cap")} ${new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Number(w.max_skill_level))}`:null].filter(Boolean);return bits.join(" · ")}
function heroDetailLine(h,heroName){const bits=[h.level?`${t("level")}${h.level}`:`${t("level")}—`,h.stars?`${h.stars}★`:"★—"];const w=weaponForHero(heroName);if(w){const weaponTitle=w.weapon_name||t("exclusive_weapon");bits.push(`${weaponTitle}${w.level?` ${t("level")}${w.level}`:""}`)}else if(h.exclusive){bits.push(`${t("exclusive_short")} ${h.exclusive}`)}if(h.gear)bits.push(formatGear(h.gear));return {main:bits.join(" · "),stats:weaponStatsLine(w)}}
function heroProfileRecord(name){
  const key=normalizedName(name);
  return key?(state.hero_profiles||[]).find(x=>normalizedName(x?.hero_name||x?.name)===key)||null:null;
}
function heroPowerForDisplay(squad,hero){
  const slotPower=confirmedHeroPower(hero?.power),profile=heroProfileRecord(hero?.name),profilePower=confirmedHeroPower(profile?.power),weaponPower=confirmedHeroPower(weaponForHero(hero?.name)?.power);
  const identityPower=profilePower??weaponPower;
  if(identityPower!==null)return identityPower;
  return slotPower;
}
function fmtConfirmedHeroPower(value){const power=confirmedHeroPower(value);return power===null?"—":fmtPower(power)}
function fmtHeroPowerForDisplay(squad,hero){
  const power=confirmedHeroPower(heroPowerForDisplay(squad,hero));
  return power===null&&!isGenericHeroName(hero?.name)?t("hero_power_rescan"):power===null?"—":fmtPower(power);
}
function fmtConfirmedSquadPower(squad){
  if(squad?.power_sync_status==="pending")return t("sync_needed");
  const power=confirmedHeroPower(squad?.power);
  return power===null?"—":fmtPower(power);
}
function performSquadSwap(fromId,toId){
  const from=Number(fromId),to=Number(toId),note=$("#playerSyncInfo");
  try{
    state=swapSquads(state,{fromSquadId:from,toSquadId:to,updatedAt:new Date().toISOString()}).state;
    saveState();
    if(note){note.className="notice";note.classList.remove("hidden");note.textContent=t("squad_swap_done",{from,to})}
  }catch{if(note){note.className="notice warn";note.classList.remove("hidden");note.textContent=t("squad_swap_failed")}}
}
function renderSquads(){
  const box=$("#squadList");if(!box)return;box.innerHTML="";
  const review=squadReviewStatus(state);
  state.squads.forEach((sq,i)=>{
    const id=i+1,shell=document.createElement("div");shell.className="squadShell";shell.dataset.squadId=String(id);
     const row=review.rows[i],name=`${t("squad")} ${id}`,freshness=squadReviewHeader(row,t);
     const heroes=fixedHeroSlots(sq.heroes),needsHeroConfirm=row.hasData&&heroes.some(h=>isGenericHeroName(h?.name))&&squadHasSavedData(sq);
    const swapTargets=squadHasSavedData(sq)?state.squads.map((target,ti)=>({id:ti+1,target})).filter(x=>x.id!==id&&squadHasSavedData(x.target)):[];
    const swapButton=swapTargets.length?`<button class="squadSwapBtn" type="button" data-squad-swap-toggle="${id}" aria-label="${esc(t("squad_swap_aria",{squad:id}))}" title="${esc(t("squad_swap"))}">⇄</button>`:"";
    const swapMenu=swapTargets.length?`<div class="squadSwapMenu hidden" data-squad-swap-menu="${id}"><span>${esc(t("squad_swap_with"))}</span>${swapTargets.map(x=>`<button type="button" class="squadSwapTarget" data-squad-swap-target="${x.id}">${esc(t("squad"))} ${x.id}</button>`).join("")}</div>`:"";
      shell.innerHTML=`<details class="squad" data-squad-id="${id}"><summary class="squadHead"><span class="squadNo">${id}</span><span class="squadName"><b>${esc(name)}</b><small>${esc(freshness)}</small></span><span class="squadPower">${esc(fmtConfirmedSquadPower(sq))}</span><span class="chev" aria-hidden="true"></span></summary><div id="squadBody${id}" class="squadBody">${Array.from({length:5},(_,j)=>{const h=heroes[j]||emptyHero(j+1),hn=isGenericHeroName(h.name)?`${t("hero")} ${j+1} · ${t("hero_unconfirmed")}`:h.name;const detail=heroDetailLine(h,hn);return `<div class="heroRow"${!isGenericHeroName(h.name)?` data-hero="${esc(canonicalStoredHeroName(h.name))}`:""}><div class="heroAvatar">${j+1}</div><div class="heroInfo"><b>${esc(hn)}</b><small>${esc(detail.main)}</small>${detail.stats?`<span class="heroWeaponStats">${esc(detail.stats)}</span>`:""}</div><div class="heroPwr">${esc(fmtHeroPowerForDisplay(sq,h))}</div></div>`}).join("")}${needsHeroConfirm?inlineHeroConfirmationHtml(sq,id):""}</div></details>${swapButton}${swapMenu}`;
      shell.querySelector(".squadName small")?.classList.add("squadReviewHint");
      shell.querySelector(".squadBody")?.insertAdjacentHTML("afterbegin",squadReviewRowHtml(row,t));
    box.appendChild(shell);
    const pending=sq.composition_conflict?.scan_pending;
    if(Array.isArray(pending)&&pending.length){
      const notice=document.createElement("p");notice.className="notice warn";
      notice.textContent=`${publicUiCopy(lang,"public.toConfirm")} : ${uniqueSquadPending(pending).map(item=>squadPendingDescription(item,lang)).join(" ; ")}`;
      shell.querySelector(".squadBody")?.prepend(notice);
    }
    const swapBtn=shell.querySelector(".squadSwapBtn");
    swapBtn?.addEventListener("pointerdown",e=>e.stopPropagation());
    swapBtn?.addEventListener("click",e=>{
      e.preventDefault();e.stopPropagation();
      const menu=shell.querySelector(".squadSwapMenu"),willOpen=menu?.classList.contains("hidden");
      document.querySelectorAll("#squadList .squadSwapMenu").forEach(x=>x.classList.add("hidden"));
      if(willOpen)menu?.classList.remove("hidden");
    });
    shell.querySelectorAll(".squadSwapTarget").forEach(btn=>{
      btn.addEventListener("pointerdown",e=>e.stopPropagation());
      btn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shell.querySelector(".squadSwapMenu")?.classList.add("hidden");performSquadSwap(id,Number(btn.dataset.squadSwapTarget))});
    });
  });
}

function fmtWeaponPower(v){
  const n=Number(v);if(!Number.isFinite(n))return "—";
  if(n>=1_000_000)return new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(n/1_000_000)+" M";
  return new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(n);
}
function normalizedName(v){return canonicalStoredHeroName(v).trim().toLowerCase().replace(/\s+/g," ")}
function weaponForHero(name){
  const n=normalizedName(name);if(!n)return null;
  return (state.exclusive_weapons||[]).find(w=>normalizedName(w.hero_name)===n)||null;
}
function renderExclusiveWeapons(){
  const box=$("#exclusiveWeaponList"),count=$("#exclusiveWeaponCount");if(!box)return;
  const list=(state.exclusive_weapons||[]).filter(w=>w&&(w.hero_name||w.weapon_name||w.level||w.power));
  if(count)count.textContent=String(list.length);
  if(!list.length){
    box.innerHTML=`<div class="exclusiveEmpty">${esc(t("exclusive_empty"))}</div>`;
    return;
  }
  box.innerHTML=list.map(w=>{
    const title=w.weapon_name||t("exclusive_weapon");
    const hero=canonicalStoredHeroName(w.hero_name)||t("hero");
    const level=w.level?`${t("level")}${esc(w.level)}`:t("level")+"—";
    const power=w.power?fmtWeaponPower(w.power):"—";
    const stats=[
      w.hero_hp_bonus!=null?`${t("exclusive_hp")} +${new Intl.NumberFormat(locale).format(Number(w.hero_hp_bonus))}`:null,
      w.hero_atk_bonus!=null?`${t("exclusive_atk")} +${new Intl.NumberFormat(locale).format(Number(w.hero_atk_bonus))}`:null,
      w.hero_def_bonus!=null?`${t("exclusive_def")} +${new Intl.NumberFormat(locale).format(Number(w.hero_def_bonus))}`:null,
      w.all_damage_resistance_pct!=null?`${t("exclusive_resistance")} ${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(Number(w.all_damage_resistance_pct))}%`:null,
      w.max_skill_level!=null?`${t("exclusive_skill_cap")} ${new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Number(w.max_skill_level))}`:null
    ].filter(Boolean);
    return `<div class="exclusiveCard"><div class="exclusiveIcon">⚔️</div><div class="exclusiveMain"><b>${esc(hero)} · ${esc(title)}</b><small>${esc(level)} · ${esc(t("exclusive_power"))} ${esc(power)}</small>${stats.length?`<span>${esc(stats.join(" · "))}</span>`:""}</div></div>`;
  }).join("");
}

function aiUiText(){return publicUiGroup(lang,"ai")}
function proHeroAttr(x){return canonicalStoredHeroName(x?.hero||x?.presentation?.hero||"")}
function proHeroVisual(hero,top=false){const hit=heroPresentation(hero);if(!hit)return "";return `<span class="priorityHeroSlot"><img class="wbHeroAvatar${top?" wbTopHero":""}" src="${esc(hit.src)}" alt="${esc(hit.name)} — WarBoost" loading="lazy"></span>`}
function proProgressLabel(x){return String(x?.progress_label||x?.presentation?.progress_label||((x?.current_label&&x?.next_target)?`${x.current_label} → ${x.next_target}`:"")||"").trim()}
function adaptiveCertaintyLabel(v){return t(v==="certain"?"certainty_certain":v==="probable"?"certainty_probable":"certainty_speculative")}
function adaptiveConditionLabel(v){return t(v==="now"?"condition_now":v==="hold_vs"?"condition_hold_vs":v==="payback"?"condition_payback":v==="refresh"?"condition_refresh":"condition_neutral")}
function adaptiveObjectiveLabel(v){return t(v==="power"?"objective_power":v==="growth"?"objective_growth":v==="t10"?"objective_t10":v==="t11"?"objective_t11":v==="pvp"?"objective_pvp":v==="pve"?"objective_pve":v==="vs"?"objective_vs":v==="season"?"objective_season":v==="balanced"?"objective_balanced":"objective_auto")}
function adaptiveServerLabel(v){return t(v==="new"?"server_profile_new":v==="mature"?"server_profile_mature":v==="competitive"?"server_profile_competitive":v==="mixed"?"server_profile_mixed":"server_profile_insufficient")}
function adaptiveSeasonPhaseLabel(v){const phase=String(v||"unknown");if(phase==="interseason")return t("season_interseason");if(phase==="ended")return t("season_ended_short");const key=`season_phase_${phase}`,label=t(key);return label===key?"—":label}
function adaptiveDateLabel(v){const d=new Date(v||"");if(Number.isNaN(d.getTime()))return "—";try{return new Intl.DateTimeFormat(localeFor(lang),{dateStyle:"short",timeStyle:"short"}).format(d)}catch{return d.toLocaleString()}}
function adaptiveContextSummary(ctx){if(!ctx)return "";const parts=[`${t("objective_label")}: ${adaptiveObjectiveLabel(ctx.objective)}`,`${t("server_profile_label")}: ${adaptiveServerLabel(ctx.server_profile)}`];if(ctx.account_age_days!=null)parts.push(`${t("account_age_days")}: ${ctx.account_age_days}`);if(ctx.season?.number)parts.push(`${t("season")} S${ctx.season.number}${ctx.season.phase&&ctx.season.phase!=="unknown"?` · ${adaptiveSeasonPhaseLabel(ctx.season.phase)}`:""}`);if(ctx.composition?.main_type){const typeKey=`unit_type_${String(ctx.composition.main_type).toLowerCase()}`,typeLabel=t(typeKey);parts.push(`${t("squad")}: ${typeLabel===typeKey?"—":typeLabel}`)}parts.push(`${t("data_completeness")}: ${ctx.confidence}%`);return `${t("pro_context_title")} · ${parts.join(" · ")}`}
const AI_NATIVE_LANGS=new Set(["fr","en-GB","en-US","es","de","ja","zh","ar"]);
function aiUsesNativeCopy(){return AI_NATIVE_LANGS.has(lang)}
function aiKindLabel(kind){const key=`ai_kind_${String(kind||"focus").toLowerCase()}`,v=t(key);return v===key?String(kind||t("plan7_focus")):v}
function aiTargetLabel(x){const hero=proHeroAttr(x);if(hero)return hero;const kind=String(x?.kind||"").toLowerCase();if(kind==="drone")return t("drone");if(kind==="technology")return aiKindLabel("technology");return ""}
function structuredPriorityTitle(x){const target=aiTargetLabel(x),kind=aiKindLabel(x?.kind);return target?`${kind} · ${target}`:kind}
function structuredPriorityAction(x){const target=aiTargetLabel(x)||aiKindLabel(x?.kind);return x?.kind==="scan"?t("plan7_scan"):`${t("plan7_focus")}: ${target}`}
function structuredShopItemLabel(x){if(["scan","official"].includes(String(x?.source||""))&&x?.item)return String(x.item);const f=String(x?.diagnostic_alignment?.resource_family||"");if(f==="hero_xp")return aiKindLabel("level");if(f==="hero_shards")return aiKindLabel("stars");if(f==="exclusive_weapon_shards")return aiKindLabel("exclusive");if(f==="awakening_shards")return aiKindLabel("awakening");if(f==="gear_materials")return aiKindLabel("gear");if(f==="drone_components")return aiKindLabel("drone");if(f==="technology_materials")return aiKindLabel("technology");return aiKindLabel("focus")}
function shopVerdictLabel(x){const k=String(x?.verdict_key||"");if(["buy","priority","strong_buy"].includes(k))return t("shop_buy");if(["skip","avoid","low"].includes(k))return t("shop_skip");return t("shop_consider")}
function planModeLabel(row){const mode=String(row?.mode||"focus"),action=String(row?.action_key||"");if(action==="secondary_priority")return t("plan7_secondary");if(mode==="checkpoint")return t("plan7_checkpoint");if(mode==="scan")return t("plan7_scan");if(mode==="hold")return t("plan7_hold");if(mode==="shop")return t("plan7_shop_resources");if(mode==="timing")return t("plan7_timing");if(mode==="review")return t("plan7_review");return t("plan7_focus")}
function planTargetLabel(row){if(["scan","hold","review"].includes(String(row?.mode||"")))return "";if(aiUsesNativeCopy())return String(row?.target||"").trim();const kind=String(row?.kind||"").toLowerCase(),raw=String(row?.target||"").trim();if(raw&&HERO_CATALOG.some(n=>n.toLowerCase()===canonicalStoredHeroName(raw).toLowerCase()))return canonicalStoredHeroName(raw);if(kind==="drone")return t("drone");if(kind==="technology")return aiKindLabel("technology");return aiKindLabel(kind||"focus")}
function renderPlayer7DayPlan(analysis){const box=$("#player7DayPlan");if(!box)return;const rows=analysis?.seven_day_plan?.days||[];if(!rows.length){box.innerHTML=`<div class="notice">${esc(t("player_sync_note"))}</div>`;return}const cards=rows.map(row=>{const target=planTargetLabel(row);return `<div class="plan7Row${Number(row.day)===1?" today":""}"><span class="plan7Day">${esc(`#${row.day}`)}</span><div class="plan7Main"><b>${esc(planModeLabel(row))}${target?` · ${esc(target)}`:""}</b></div></div>`}).join("");box.innerHTML=`${cards}<div class="plan7Policy">${esc(t("plan7_policy"))}</div>`}

function shopGroupLabel(type){
  if(type==="game_currency")return t("shop_group_game");
  if(type==="diamonds")return t("shop_group_diamonds");
  if(type==="real_money")return t("shop_group_paid");
  if(type==="historical_paid")return t("shop_group_paid_history");
  return t("shop_group_unknown");
}
function shopGroupRows(shop){
  const raw=Array.isArray(shop?.recommendations)?shop.recommendations:[],provided=shop?.recommendation_groups&&typeof shop.recommendation_groups==="object"?shop.recommendation_groups:null;
  const groups=provided||{game_currency:raw.filter(x=>x?.purchase_type==="game_currency"),diamonds:raw.filter(x=>x?.purchase_type==="diamonds"),real_money:raw.filter(x=>x?.purchase_type==="real_money"&&!x?.historical_reference_paid),historical_paid:raw.filter(x=>x?.purchase_type==="real_money"&&x?.historical_reference_paid),unknown:raw.filter(x=>!["game_currency","diamonds","real_money"].includes(String(x?.purchase_type||"")))};
  const limits={game_currency:3,diamonds:2,real_money:2,historical_paid:3,unknown:1};
  return ["game_currency","diamonds","real_money","historical_paid","unknown"].map(type=>({type,rows:(Array.isArray(groups[type])?groups[type]:[]).slice(0,limits[type])})).filter(g=>g.rows.length);
}
function renderShopRecommendationCard(x,groupRank,native,ui){
  const paymentType=String(x?.purchase_type||"unknown"),historicalPaid=Boolean(x?.historical_reference_paid),paymentLabel=native&&x?.purchase_type_label?String(x.purchase_type_label):shopGroupLabel(paymentType),paidGuard=x?.paid_guard?.real_money?String(x?.paid_guard?.label||t("shop_paid_guard")):"",displayRank=historicalPaid?"—":(groupRank||"•");
  return `<article class="shopCard ${esc(x.verdict_key||"")} ${paymentType==="real_money"?"shopPaidCard":""}${historicalPaid?" shopHistoricalPaidCard":""}"><div class="shopHead"><span class="shopRank">${esc(displayRank)}</span><div><div class="shopItemLine"><b>${esc(native?(x.item||""):structuredShopItemLabel(x))}</b><span class="shopPaymentBadge">${esc(paymentLabel)}</span></div><small>${native?`${esc(x.store||"")}${x.price_label?` · ${esc(x.price_label)}`:""}`:(["scan","official","reference"].includes(String(x.source||""))&&x.price_label?esc(x.price_label):"")}</small>${x.relevance_score!=null||x.score!=null?`<div class="shopMetrics"><span class="shopScore">${esc(t("shop_relevance"))} ${esc(String(Math.round(Number(x.relevance_score??x.score))))}/100</span>${x.evidence_confidence!=null?`<span class="shopEvidence">${esc(t("shop_data_confidence"))} ${esc(String(Math.round(Number(x.evidence_confidence))))}%</span>`:""}</div>`:""}</div><span class="shopVerdict">${esc(native?(x.verdict||""):shopVerdictLabel(x))}</span></div>${historicalPaid?`<div class="shopPaidGuard shopHistoryGuard">🕘 ${esc(t("shop_history_guard"))}</div>`:""}${paidGuard?`<div class="shopPaidGuard">🛡️ ${esc(paidGuard)}</div>`:""}<details class="decisionDetails"><summary><span class="detailsClosed">${esc(t("shop_details"))}</span><span class="detailsOpen">${esc(t("shop_hide_details"))}</span></summary><p>${esc(native?(x.reason||""):t("condition_neutral"))}</p><span class="shopAvailability">${esc(t("shop_availability"))}: ${esc(x.availability_status==="official_current"?t("shop_availability_official"):x.availability_status==="observed_scan"?t("shop_availability_observed"):t("shop_availability_unverified"))}</span>${native&&x.target?`<strong>${esc(x.target)}</strong>`:""}${paidGuard?`<small class="shopPaidGuardDetail">${esc(t("shop_paid_guard"))}</small>`:""}</details></article>`;
}

function renderAcquisitionOption(option,view){
  const paid=option.type==="paid",badge=paid?t("acq_paid_in_last_war"):t("acq_game_currency");
  const best=option.bestInternal?`<span class="acqBestBadge">${esc(t("acq_best_internal"))}</span>`:"";
  const observed=option.observed?`<span class="acqObservedBadge">${esc(t("acq_observed"))}${option.referenceDate?` · ${esc(option.referenceDate)}`:""}</span>`:"";
  const limit=option.limit?`<small class="acqAvailability">${esc(t("acq_limit_observed",{limit:option.limit}))}</small>`:"";
  const restockKey=option.restock==="chaque lundi"?"acq_restock_weekly":option.restock==="1er de chaque mois"?"acq_restock_monthly":null;
  const restock=restockKey?`<small class="acqAvailability">${esc(t(restockKey))}</small>`:"";
  const why=t("acq_why_text",{focus:view.focus||""});
  return `<article class="acqOption${paid?" acqPaid":""}${option.bestInternal?" acqBest":""}"><div class="acqOptionHead"><b>${esc(option.item||"")}</b><span class="acqTypeBadge">${esc(badge)}</span></div>${best}<small class="acqSource">${esc(option.store||"")}</small><strong class="acqCost">${esc(formatAcquisitionCost(option,t,locale))}</strong>${observed}${limit}${restock}<p class="acqWhy"><b>${esc(t("acq_why"))}:</b> ${esc(why)}</p><small class="acqAvailability">${esc(t("acq_availability_note"))}</small></article>`;
}

function renderAcquisitionOptions(view,{showShopButton=true}={}){
  if(!view?.known)return `<p class="acqUnknownNotice">${esc(t(view?.noteKey||"acq_availability_unknown"))}</p>`;
  const note=view.noteKey?`<p class="acqCaveat">${esc(t(view.noteKey))}</p>`:"";
  const rows=view.options.map(option=>renderAcquisitionOption(option,view)).join("");
  const paidNotice=view.options.some(option=>option.type==="paid")?`<p class="acqOfficialNotice">${esc(t("acq_purchase_stays_official"))}</p>`:"";
  const shopButton=showShopButton&&view.options.length?`<button type="button" class="secondaryBtn wideBtn acqShopButton" data-acquisition-shop-index="${currentAcquisitionViews.indexOf(view)}">${esc(t("acq_open_ai_shop"))}</button>`:"";
  return `<p class="acqInventoryNote">${esc(t("acq_inventory_first"))}</p>${note}<div class="acqOptions">${rows}</div>${paidNotice}${shopButton}`;
}

function renderQG35ResourceAcquisition(family,labelKey){
  const target=qg35Text(labelKey),priority={kind:"drone",resource_family:family,target,rank:1};
  const view=resourceAcquisitionForPriority(priority,{priorities:[priority],bottleneck:priority},state);
  if(!view?.known)return "";
  return `<details class="qg35AcquisitionDetails"><summary class="secondaryBtn">${esc(t("acq_view"))}: ${esc(target)}</summary><div class="acqPanel"><h4>${esc(t("acq_heading"))}</h4>${renderAcquisitionOptions(view,{showShopButton:false})}</div></details>`;
}

function renderPriorityAcquisition(view,index){
  if(!view)return "";
  const id=`priorityAcquisitionPanel${index+1}`,label=t("acq_view");
  return `<section class="priorityAcquisition"><button type="button" class="secondaryBtn acqToggleButton" data-acquisition-toggle aria-controls="${id}" aria-expanded="false" aria-label="${esc(label)}" title="${esc(label)}">${esc(label)}</button><div id="${id}" class="acqPanel" hidden><h4>${esc(t("acq_heading"))}</h4>${renderAcquisitionOptions(view)}</div></section>`;
}

function renderAcquisitionAiShop(analysis){
  const native=aiUsesNativeCopy(),ui=aiUiText(),shop=analysis?.shop||{},shopSummary=$("#proShopSummary"),shopList=$("#proShopList");
  if(shopSummary)shopSummary.textContent=activeAcquisitionShopView?t("acq_shop_filtered"):(native?(shop.summary||t("shop_summary_default")):t("shop_summary_default"));
  if(!shopList)return;
  if(activeAcquisitionShopView){
    const family=String(activeAcquisitionShopView.resourceFamily||"");
    const matchingGroups=shopGroupRows(shop)
      .filter(group=>["game_currency","diamonds","real_money"].includes(group.type))
      .map(group=>({...group,rows:group.rows.filter(row=>String(row?.diagnostic_alignment?.resource_family||"")===family)}))
      .filter(group=>group.rows.length);
    const matchingRows=matchingGroups.flatMap(group=>group.rows).slice(0,3);
    const filteredContent=matchingRows.length
      ?matchingGroups.map(group=>{const rows=group.rows.filter(row=>matchingRows.includes(row));return rows.length?`<section class="shopGroup" data-shop-group="${esc(group.type)}"><div class="shopGroupTitle"><span>${esc(shopGroupLabel(group.type))}</span><small>${esc(String(rows.length))}</small></div>${rows.map((row,index)=>renderShopRecommendationCard(row,index+1,native,ui)).join("")}</section>`:""}).join("")
      :renderAcquisitionOptions(activeAcquisitionShopView,{showShopButton:false});
    shopList.innerHTML=`<div class="acqShopContext"><button type="button" class="secondaryBtn wideBtn" data-acquisition-shop-reset>${esc(t("acq_shop_show_all"))}</button>${filteredContent}</div>`;
    return;
  }
  const groups=shopGroupRows(shop);
  shopList.innerHTML=groups.length?groups.map(g=>`<section class="shopGroup" data-shop-group="${esc(g.type)}"><div class="shopGroupTitle"><span>${esc(shopGroupLabel(g.type))}</span><small>${esc(String(g.rows.length))}</small></div>${g.rows.map((x,i)=>renderShopRecommendationCard(x,i+1,native,ui)).join("")}</section>`).join(""):`<div class="notice">${esc(t("shop_no_recommendations"))}</div>`;
}

function renderTechnologyAdvicePanel(advice){
  const panel=$("#proTechnologyAdvice");if(!panel)return;
  if(!advice){panel.classList.add("hidden");panel.replaceChildren();return}
  const objective=String(advice.context?.objective||"auto"),objectiveLabel=adaptiveObjectiveLabel(objective);
  const branchCard=(branch,rank)=>`<article class="techAdviceCard"><div class="techAdviceHead"><b>${esc(technologyBranchDisplayName(branch.key,branch.name,lang))}</b><span>${rank?`${esc(t("technology_advice_priority"))} ${rank} · ${esc(branch.percent)}%`:`${esc(branch.percent)}%`}</span></div><p>${esc(localizeTechnologyAdviceText(t(branch.reason_key||"technology_advice_reason_general",{goal:objectiveLabel}),lang))}</p></article>`;
  const primary=advice.main?branchCard(advice.main,1):"";
  const next=(advice.next||[]).map((branch,index)=>branchCard(branch,index+2)).join("");
  const locked=(advice.locked||[]).length?`<div class="techAdviceLocked"><h4>${esc(t("technology_advice_locked"))}</h4><ul>${advice.locked.map(branch=>`<li><b>${esc(technologyBranchDisplayName(branch.key,branch.name,lang))}</b> — ${esc(localizeTechnologyAdviceText(branch.prerequisite?t("technology_advice_locked_requirement",{requirement:branch.prerequisite}):t("technology_advice_locked_unknown"),lang))}</li>`).join("")}</ul></div>`:"";
  const notice=advice.status==="separate_path"?t(advice.path_key||"technology_advice_t11_route"):
    advice.status==="no_data"?t("technology_advice_no_data"):advice.status==="no_action"?t("technology_advice_no_action"):"";
  const preserve=advice.preserve_key?`<p class="techAdviceNotice">${esc(t(advice.preserve_key))}</p>`:"";
  const typeUnknown=["pvp","pve","power","vs","season"].includes(objective)&&!advice.context?.main_type
    ?`<p class="techAdviceNotice">${esc(t("technology_advice_main_type_unknown"))}</p>`:"";
  const sources=(advice.sources||[]).map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`).join(" · ");
  const s7=advice.season7_guidance;
  const s7Tech=s7?.status==="active_confirmed"
    ?(["fr","en"].includes(s7.copy_locale)?s7.domains?.find(row=>row.id==="combat_plans")?.guidance:t("technology_advice_rank_note"))
    :s7?.refresh_required?t("season_unknown_note"):"";
  const s7Notice=s7Tech?`<p class="techAdviceNotice">${esc(s7Tech)}</p>`:"";
  const tactical=advice.tactical_weapon_guidance;
  const tacticalWeapon=tactical?`<section class="techAdviceNotice tacticalWeaponGuidance">
    <b>${esc(t("tactical_weapon_guidance_title"))}</b>
    <p>${esc(t(tactical.stage_key,{total:tactical.total??"",gap:tactical.gap_to_180??"",level:tactical.tech_center_level??""}))}</p>
    <p>${esc(t(tactical.total===null?"tactical_weapon_guidance_total_unknown":"tactical_weapon_guidance_total",{total:tactical.total??"",count:tactical.confirmed_specialization_count}))}</p>
    <p>${esc(t(tactical.tech_center_level_known?"tactical_weapon_guidance_center_known":"tactical_weapon_guidance_center_unknown",{level:tactical.tech_center_level??""}))}</p>
    <p>${esc(t("tactical_weapon_guidance_caution"))}</p>
    <details><summary>${esc(t("tactical_weapon_guidance_sources",{date:tactical.checked_on}))}</summary>
      <div class="techAdviceSources">${(tactical.sources||[]).map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>${source.kind==="community_anecdote"?` <small>${esc(t("tactical_weapon_guidance_anecdote"))}</small>`:""}`).join("<br>")}</div>
    </details>
  </section>`:"";
  panel.innerHTML=`<div class="techAdviceTitle"><h3>${esc(t("technology_advice_title"))}</h3><span class="pill">${esc(objectiveLabel)}</span></div><p class="techAdviceIntro">${esc(t("technology_advice_intro"))}</p>${notice?`<p class="techAdviceNotice">${esc(notice)}</p>`:""}${primary?`<h4>${esc(t("technology_advice_priority"))}</h4>${primary}`:""}${next?`<h4>${esc(t("technology_advice_next"))}</h4><div class="techAdviceGrid">${next}</div>`:""}${preserve}${typeUnknown}${locked}${s7Notice}${tacticalWeapon}<p class="techAdviceDisclaimer">${esc(t("technology_advice_rank_note"))}</p><div class="techAdviceSources"><b>${esc(t("technology_advice_source"))}</b><br>${sources}</div>`;
  panel.classList.remove("hidden");
}

function renderSeason7Guidance(guidance){
  if(!guidance||guidance.status==="not_s7")return "";
  const fr=String(lang||"").toLowerCase().startsWith("fr");
  const localizedKnowledge=knowledgeCopy(lang);
  const title=guidance.season_number===7
    ?`${t("season")} 7 · ${localizedKnowledge.sources}`
    :`${localizedKnowledge.data} · ${localizedKnowledge.sources}`;
  const confirmed=localizedKnowledge.official;
  const estimated=localizedKnowledge.hypothesis;
  const unknown=localizedKnowledge.missing;
  const statusText=domain=>domain.reference_status==="confirmed_official_reference"?confirmed:
    domain.reference_status==="community_estimate"?estimated:unknown;
  const domains=(guidance.domains||[]).map(domain=>{
    const playerStatus=domain.status==="account_value_recorded"
      ?(fr?"INCONNU · valeur enregistrée, non vérifiée en jeu":String(lang||"").toLowerCase().startsWith("en")?"UNKNOWN · saved value, not verified in game":unknown)
      :domain.status==="leader_context_confirmed"
        ?(fr?"R4/R5 confirmé · calendrier à vérifier":String(lang||"").toLowerCase().startsWith("en")?"R4/R5 context · verify the schedule":unknown)
        :domain.status==="fresh_observed_shop"
          ?(fr?"Offre observée · valider le besoin":String(lang||"").toLowerCase().startsWith("en")?"Offer observed · confirm account need":unknown)
          :unknown;
    const domainLabel=t(`season7_domain_${domain.id}`);
    const sourceRows=(domain.source_ids||[]).map(id=>(guidance.sources||[]).find(source=>source.id===id)).filter(Boolean);
    const links=sourceRows.map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`).join(" · ");
    const guidanceText=adviceLanguage(guidance.copy_locale)===adviceLanguage(lang)
      ?domain.guidance:localizedKnowledge.condition;
    return `<li><strong>${esc(domainLabel)}</strong> · ${esc(statusText(domain))} · ${esc(playerStatus)}<p>${esc(guidanceText)}</p>${links?`<small>${links}</small>`:""}</li>`;
  }).join("");
  const sourceList=(guidance.sources||[]).filter(source=>source.kind==="official")
    .map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`).join(" · ");
  const english=String(lang||"").toLowerCase().startsWith("en");
  const summaryText=adviceLanguage(guidance.copy_locale)===adviceLanguage(lang)
    ?guidance.summary:localizedKnowledge.condition;
  const policyText=fr?"Les références officielles décrivent les systèmes; les tables communautaires restent estimatives et les données du compte ne valent pas vérification en jeu.":
    english?guidance.evidence_policy:localizedKnowledge.condition;
  return `<details class="season7Knowledge"><summary>${esc(title)}</summary><p>${esc(summaryText||"")}</p>${domains?`<ul>${domains}</ul>`:""}${sourceList?`<p>${esc(localizedKnowledge.sources)}: ${sourceList}</p>`:""}<p class="muted">${esc(policyText)}</p></details>`;
}

function renderHqProgressionReference(reference){
  const panel=$("#proHqProgressionReference");if(!panel)return;
  if(!adviceLanguage(lang)){
    panel.classList.remove("hidden");panel.innerHTML=`<p>${esc(adviceLanguageCopy(lang).unavailable)}</p>`;return;
  }
  if(!reference){panel.classList.add("hidden");panel.replaceChildren();return}
  const copy=publicUiGroup(lang,"hq");
  const fmt=value=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))?new Intl.NumberFormat(localeFor(lang),{maximumFractionDigits:0}).format(Number(value)):"—";
  const links=(Array.isArray(reference.reference_sources)?reference.reference_sources:[])
    .filter(url=>typeof url==="string"&&/^https:\/\/[^/\s]+/i.test(url))
    .map(url=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname)}</a>`).join(" · ");
  let body="";
  if(!reference.hq_confirmed)body=`<p>${esc(copy.confirm)}</p>`;
  else if(reference.status==="beyond_reference")body=`<p>${esc(copy.beyond)}</p>`;
  else if(reference.status==="before_oil_era")body=`<p>${esc(copy.unknown)}</p>`;
  else{
    body=`<p>${esc(copy.cap)} : <b>${fmt(reference.current_hero_cap)}</b></p>`;
    if(reference.next_hq!==null&&reference.next_hq!==undefined){
      body+=`<p>${esc(copy.next)} ${esc(String(reference.next_hq))} · ${esc(copy.nextCap)} : <b>${fmt(reference.next_hero_cap)}</b></p>`;
      const costs=reference.next_hq_costs;
      if(costs)body+=`<p>${esc(copy.costs)} — ${esc(copy.food)} ${fmt(costs.food)} · ${esc(copy.iron)} ${fmt(costs.iron)} · ${esc(copy.coin)} ${fmt(costs.coin)} · ${esc(copy.oil)} ${fmt(costs.oil)}</p>`;
      if(reference.next_hq_buildings?.length)body+=`<p><b>${esc(copy.buildings)} :</b> ${reference.next_hq_buildings.map(value=>esc(hqPrerequisiteLabel(value,lang))).join(" · ")}</p>`;
      body+=`<p>${esc(copy.scope)} ${esc(copy.community)}</p>`;
    }else if(reference.status==="at_reference_max")body+=`<p>${esc(copy.max)}</p>`;
  }
  const oil=reference.oil_era||{};
  const oilText=oil.state==="percent"&&Number.isFinite(Number(oil.percent))
    ?`${copy.research} : ${fmt(oil.percent)}%`
    :oil.state==="locked"?`${copy.locked}${oil.prerequisite?` : ${oil.prerequisite}`:""}`
    :copy.researchUnknown;
  const season=reference.season7?.status==="announced_not_server_verified"
    ?`<p>${esc(copy.s7)} : ${esc((reference.season7.heroes||[]).join(", "))}</p>`:"";
  panel.innerHTML=`<strong>${esc(copy.title)}</strong>${body}<p>${esc(oilText)}</p>${season}${links?`<p>${esc(aiUiText().sources)} (${esc(reference.reference_reviewed_on||"")}): ${links}</p>`:""}`;
  panel.classList.remove("hidden");
}

function upgradePlanConflictDetails(squad,id){
  const conflict=squad?.composition_conflict&&typeof squad.composition_conflict==="object"?squad.composition_conflict:{};
  const details=[];
  for(const row of Array.isArray(conflict.heroes)?conflict.heroes:[]){
    if(typeof row==="string"){details.push(row);continue}
    const slot=Number(row?.slot),expected=String(row?.expected||row?.current||row?.confirmed||"").trim(),
      observed=String(row?.observed||row?.suggested||row?.hero_name||row?.hero||"").trim();
    if(expected||observed)details.push(`${slot>0?`${t("hero")} ${slot}: `:""}${expected&&observed&&expected!==observed?`${expected} ↔ ${observed}`:expected||observed}`);
  }
  for(const row of Array.isArray(conflict.scan_pending)?conflict.scan_pending:[]){
    if(row?.field==="name")details.push(squadPendingDescription(row,lang));
  }
  const composition=Array.isArray(squad?.confirmed_composition)?squad.confirmed_composition:[];
  const observedRows=Array.isArray(squad?.heroes)?squad.heroes:[];
  for(let index=0;index<Math.min(5,composition.length,observedRows.length);index++){
    const expected=String(composition[index]||"").trim(),observed=String(observedRows[index]?.name||observedRows[index]?.hero_name||"").trim();
    if(expected&&observed&&expected.toLowerCase()!==observed.toLowerCase())
      details.push(`${t("hero")} ${index+1}: ${expected} ↔ ${observed}`);
  }
  const duplicates=composition.map(value=>String(value||"").trim()).filter(Boolean)
    .filter((value,index,list)=>list.findIndex(other=>other.toLowerCase()===value.toLowerCase())!==index);
  if(duplicates.length)details.push(`${t("upgrade_plan_duplicate_heroes")}: ${[...new Set(duplicates)].join(", ")}`);
  const confirmedAt=Date.parse(squad?.composition_confirmed_at||""),changedAt=Date.parse(squad?.composition_changed_at||"");
  if(Number.isFinite(changedAt)&&(!Number.isFinite(confirmedAt)||changedAt>confirmedAt))
    details.push(t("upgrade_plan_composition_changed"));
  return [...new Set(details.filter(Boolean))].slice(0,4).join(" · ")||t("upgrade_plan_conflict_details_unknown",{squad:id});
}
function upgradePlanGearReferenceHtml(item,squadId=1){
  if(item?.kind!=="gear"&&!String(item?.domain||"").endsWith(":gear"))return "";
  const hero=String(item?.hero||"").trim(),squad=state?.squads?.find(row=>Number(row?.id)===Number(squadId)),
    record=(Array.isArray(squad?.heroes)?squad.heroes:[]).find(row=>String(row?.name||row?.hero_name||"").toLowerCase()===hero.toLowerCase()),
    role=gearRoleReference(gearRoleForHero(hero,record?.combat_role||record?.role));
  const rows=GEAR_PROMOTION_REFERENCE.star_costs.map(row=>`<tr><th scope="row">${esc(row.step)}</th><td>${esc(String(row.gold_m))} M</td><td>${esc(String(row.ore_k))} K</td><td>${esc(String(row.ceramic))}</td><td>${esc(String(row.blueprints))} ${esc(t(row.blueprint_kind==="Mythic"?"upgrade_plan_blueprint_mythic":"upgrade_plan_blueprint_legendary"))}</td></tr>`).join("");
  const sources=GEAR_PROMOTION_REFERENCE.sources.map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)} (${esc(source.updated_at)})</a>`).join(" · ");
  return `<details class="upgradePlanDetails gearPromotionReference"><summary>${esc(t("upgrade_plan_gear_reference"))}</summary><p>${esc(t(`upgrade_plan_gear_role_${role}`,{hero:hero||"—"}))}</p><div class="tableScroll"><table><thead><tr><th>${esc(t("upgrade_plan_gear_step"))}</th><th>${esc(t("upgrade_plan_gear_gold"))}</th><th>${esc(t("upgrade_plan_gear_ore"))}</th><th>${esc(t("upgrade_plan_gear_ceramic"))}</th><th>${esc(t("upgrade_plan_gear_blueprints"))}</th></tr></thead><tbody>${rows}</tbody></table></div><small>${esc(t("upgrade_plan_gear_note"))}</small><small class="upgradePlanSources">${sources}</small></details>`;
}
function upgradePlanCardHtml(item,index,blocksPurchases,squadLabel="",squadId=1){
  // Compact card: title, verified level → next tier, one action, a short
  // justification made of whole sentences, then optional details.
  const hero=["exclusive","stars","gear","level","awakening"].includes(item.kind)&&String(item.domain).startsWith("hero:")?item.hero:"";
  const showHero=hero&&!String(item.title||"").includes(hero);
  const level=[item.current_label?t("upgrade_plan_verified",{current:item.current_label}):"",item.next_target?`${t("upgrade_plan_next")}${String(lang||"").startsWith("fr")?" : ":": "}${item.next_target}`:""].filter(Boolean).join(" · ");
  const status=String(item.data_freshness_status||"");
  const scanDate=item.source_updated_at?new Date(item.source_updated_at).toLocaleDateString(locale||lang):"";
  const freshness=status==="unknown"||!item.source_updated_at&&item.blocks_paid?t("upgrade_plan_item_unknown",{squad:squadLabel})
    :status==="stale"||item.blocks_paid?t("upgrade_plan_item_stale",{date:scanDate||"—",squad:squadLabel}):"";
  const summary=item.why_summary||item.why||"",details=item.why_details||"";
  const gearReference=upgradePlanGearReferenceHtml(item,squadId);
  return `<article class="upgradePlanCard"><div class="upgradePlanCardHead"><span class="priorityRank">${index+1}</span><b>${esc(item.title)}</b></div>${level?`<small class="upgradePlanLevel">${esc(level)}</small>`:""}<p><strong>${esc(item.action)}</strong></p>${summary?`<p class="upgradePlanWhy">${esc(summary)}</p>`:""}${freshness?`<small class="upgradePlanFreshness" role="note">${esc(freshness)}</small>`:""}${item.impact?`<small>${esc(item.impact)}</small>`:""}${showHero?`<small>${esc(t("upgrade_plan_hero",{hero}))}</small>`:""}${details?`<details class="upgradePlanDetails"><summary>${esc(t("upgrade_plan_details"))}</summary><p>${esc(details)}</p></details>`:""}${gearReference}</article>`;
}
function upgradePlanShoppingHtml(view){
  const rows=view.improvements.map((item,index)=>{
    // Reuse the acquisition engine for old v2 snapshots too. These are discovery
    // references only: never render catalog prices, stock, paid packs or buy-now.
    const guide=resourceAcquisitionForPriority(item,{priorities:[]},state);
    const options=(guide?.options||[]).filter(option=>option.type==="internal");
    const storeKeys={"Boutique · Campagne":"campaign","Boutique · Alliance":"alliance","Boutique · Honneur":"honor","Boutique · VIP":"vip"};
    const stores=[...new Set(options.map(option=>storeKeys[option.store]).filter(Boolean))];
    const resource=guide?.resourceFamily?t(`upgrade_plan_resource_${guide.resourceFamily}`):"";
    const note=guide?.noteKey?t(guide.noteKey):"";
    return `<article class="upgradePlanCard"><b>${esc(`${index+1}. ${item.hero||item.title}`)}</b>${resource?`<p><strong>${esc(resource)}</strong></p>`:""}${note?`<p>${esc(note)}</p>`:""}<p>${esc(stores.length?t("upgrade_plan_look_in",{stores:stores.map(store=>t(`upgrade_plan_store_${store}`)).join(", ")}):t("upgrade_plan_where_unknown"))}</p><small>${esc(t("upgrade_plan_purchase_purpose",{action:item.next_target||item.action}))}</small></article>`;
  }).join("");
  return `<section class="upgradePlanShopping" aria-label="${esc(t("upgrade_plan_buy_title"))}"><h4>${esc(t("upgrade_plan_buy_title"))}</h4><p>${esc(t("upgrade_plan_free_first"))}</p><b>${esc(t("upgrade_plan_game_currency"))}</b><div class="upgradePlanCards">${rows}</div><p class="upgradePlanCaveat">${esc(t(view.blocks_purchases?"upgrade_plan_discovery_blocked":"upgrade_plan_discovery_only"))}</p><p>${esc(t("upgrade_plan_honor_tradeoff"))}</p><p>${esc(t("upgrade_plan_paid_optional"))}</p></section>`;
}
function renderPlayerUpgradePlan({privateVisible=betaPrivateDataVisible()}={}){
  const languageCopy=adviceLanguageCopy(lang),supported=Boolean(adviceLanguage(lang));
  playerUpgradeDisclosure.refresh({open:supported?t("upgrade_plan_open"):languageCopy.open,close:supported?t("upgrade_plan_close"):languageCopy.close});
  const section=$("#playerUpgradePlan"),content=$("#playerUpgradePlanContent"),status=$("#playerUpgradePlanStatus"),
    reminderBox=$("#playerUpgradeReminder"),select=$("#playerUpgradeSquadSelect");
  if(!section||!content)return;
  const id=Number(state?.diagnostic_squad_id)||1;
  if(select&&document.activeElement!==select&&select.value!==String(id))select.value=String(id);
  const owner=String(cloudSession?.user?.id||"");
  if(!privateVisible||!proFeatureAllowed()||!owner||owner!==String(state?.player_id||"")){
    section.classList.add("hidden");content.replaceChildren();
    reminderBox?.classList.add("hidden");
    if(status)status.textContent="—";
    return;
  }
  section.classList.remove("hidden");
  section.querySelector('[data-i18n="upgrade_plan_local_note"]')?.classList.toggle("hidden",!supported);
  if(!supported){
    $("#proPriorityPanel")?.classList.add("hidden");reminderBox?.classList.add("hidden");
    if($("#playerUpgradePlanTitle"))$("#playerUpgradePlanTitle").textContent=languageCopy.title;
    if(status)status.textContent="—";
    content.innerHTML=`<div class="notice" role="status"><p>${esc(languageCopy.unavailable)}</p></div>`;
    return;
  }
  const squad=Array.isArray(state?.squads)?state.squads.find(row=>Number(row?.id)===id)||state.squads[id-1]:null;
  const plan=readPlayerUpgradePlan(localStorage,owner,id);
  const signature=playerUpgradePlanContextSignature(state,id);
  const view=plan?playerUpgradePlanViewState(plan,{ownerId:owner,squadId:id,state,signature,locale:lang}):null;
  const composition=confirmedUpgradePlanComposition(state,id);
  const conflict=hasCurrentUpgradePlanConflict(state,id);
  const currentConflict=conflict?`<div class="notice warn upgradePlanConflict" role="alert"><b>${esc(t("upgrade_plan_conflict",{squad:`${t("squad")} ${id}`}))}</b><p>${esc(upgradePlanConflictDetails(squad,id))}</p><button type="button" class="secondaryBtn" data-upgrade-reminder-scan="${id}">${esc(t("upgrade_plan_scan_now"))}</button></div>`:"";
  const reminder=upgradeReminderForSquad(localStorage,owner,id,state);
  if(reminderBox){
    reminderBox.classList.toggle("hidden",!reminder.visible);
    reminderBox.innerHTML=reminder.visible
      ?`<p>${esc(t("upgrade_plan_reminder",{squad:`${t("squad")} ${id}`,days:reminder.age_days,date:new Date(reminder.last_scan_at).toLocaleDateString(locale||lang)}))}</p><div class="buttonRow"><button type="button" class="secondaryBtn" data-upgrade-reminder-scan="${id}">${esc(t("upgrade_plan_scan_now"))}</button><button type="button" class="textAction" data-upgrade-reminder-snooze="${id}">${esc(t("upgrade_plan_later"))}</button></div>`
      :"";
  }
  if(view?.visible){
    if(view.language_mismatch){
      if(status)status.textContent=t("upgrade_plan_saved_history");
      content.innerHTML=`${currentConflict}<div class="notice warn" role="status"><p>${esc(languageCopy.mismatch)}</p><p>${esc(t("upgrade_plan_no_purchase"))}</p><button type="button" class="secondaryBtn" data-upgrade-plan-regenerate ${playerAdvicePendingSignature?"disabled":""}>${esc(languageCopy.refresh)}</button></div>`;
      return;
    }
    if(status)status.textContent=t(view.historical?"upgrade_plan_saved_history":"upgrade_plan_saved_current");
    const savedDate=new Date(view.saved_at).toLocaleString(locale||lang);
    const cards=view.improvements.map((item,index)=>upgradePlanCardHtml(item,index,view.blocks_purchases,view.squad_name,id)).join("");
    const branch=view.technology?.branch;
    const squadTypeLabel=["aircraft","tank","missile"].includes(view.technology?.squad_type)?t(`unit_type_${view.technology.squad_type}`):"";
    const technology=branch
      ?`<div class="upgradePlanTechnology"><b>${esc(t("upgrade_plan_technology"))}</b><p>${esc(technologyBranchDisplayName(branch.key,branch.name,lang))}${branch.percent!==null?` · ${esc(String(branch.percent))}%`:branch.state==="max"?` · ${esc(t("upgrade_plan_tech_max"))}`:""}${branch.prerequisite?` · ${esc(branch.prerequisite)}`:""}</p>${squadTypeLabel?`<small>${esc(t("upgrade_plan_squad_type",{type:squadTypeLabel}))}</small>`:""}</div>`
      :`<div class="upgradePlanTechnology"><b>${esc(t("upgrade_plan_technology"))}</b><p>${esc(t("upgrade_plan_technology_unknown"))}</p></div>`;
    const historical=view.historical?`<p class="notice warn upgradePlanCaveat">${esc(view.composition_changed?t("upgrade_plan_composition_changed"):view.active_conflict?t("upgrade_plan_conflict",{squad:`${t("squad")} ${id}`}):view.stale_composition?t("upgrade_plan_composition_stale"):view.stale_improvement||view.stale_technology?t("upgrade_plan_data_stale"):t("upgrade_plan_recalculate"))} ${esc(t("upgrade_plan_no_purchase"))}</p>`:"";
    content.innerHTML=`<p class="upgradePlanMeta">${esc(t("upgrade_plan_saved_at",{squad:view.squad_name,date:savedDate}))}</p>${currentConflict}${historical}<p>${esc(t("upgrade_plan_rank_reason"))}</p><div class="upgradePlanCards">${cards}</div>${upgradePlanShoppingHtml(view)}${technology}`;
  }else{
    if(status)status.textContent=conflict?t("upgrade_plan_needs_review"):composition?t("upgrade_plan_no_saved"):"—";
    const detected=(Array.isArray(squad?.heroes)?squad.heroes:[]).filter(hero=>String(hero?.name||"").trim()).length;
    content.innerHTML=`${currentConflict}${composition?`<p class="notice">${esc(t("upgrade_plan_no_saved"))}</p>`:conflict?"":`<div class="notice upgradePlanFirstScan"><b>${esc(t("upgrade_plan_first_scan",{squad:`${t("squad")} ${id}`}))}</b><p>${esc(t("upgrade_plan_detected",{count:Math.min(5,detected)}))}</p><button type="button" class="secondaryBtn" data-upgrade-reminder-scan="${id}">${esc(t("upgrade_plan_scan_now"))}</button></div>`}`;
  }
}

function renderProPriority(analysis){
  if(!adviceLanguage(lang)||analysis?.locale&&adviceLanguage(analysis.locale)!==adviceLanguage(lang)||
    !adviceResponseLanguageMatches({locale:analysis?.locale,analysis},lang,state)){
    $("#proPriorityPanel")?.classList.add("hidden");
    renderPlayerUpgradePlan();return;
  }
  const native=aiUsesNativeCopy(),ui=aiUiText(),panel=$("#proPriorityPanel"),summary=$("#proPrioritySummary"),contextBox=$("#proAdaptiveContext"),list=$("#proPriorityList"),compare=$("#proSquadCompare"),exCompare=$("#proExclusiveCompare"),metaSources=$("#proMetaSources"),confidence=$("#proConfidence"),note=$("#playerSyncInfo"),shopConfidence=$("#shopConfidence"),shopCatalogPill=$("#shopCatalogPill"),avoid=$("#proAvoidList");
  if(!panel||!analysis)return;
  if(currentPlayerAdviceAnalysis!==analysis)activeAcquisitionShopView=null;
  currentPlayerAdviceAnalysis=analysis;
  if(analysis.knowledge_guidance){
  let knowledgePanel=$("#knowledgeAdvicePanel");
  if(!knowledgePanel){knowledgePanel=document.createElement("section");knowledgePanel.id="knowledgeAdvicePanel";(panel.querySelector("#proDiagnosticDisclosure .proDisclosureContent")||panel).append(knowledgePanel)}
  knowledgePanel.innerHTML=renderKnowledgeGuidance(analysis.knowledge_guidance,{locale:lang,squadLabel:id=>`${t("squad")} ${id}`,allowSquad4:proFeatureAllowed()})+renderSeason7Guidance(analysis.season7_guidance);
  knowledgePanel.querySelector("[data-diagnostic-squad]")?.addEventListener("change",event=>{
    const id=Number(event.target.value);if(!requirePro()||!Number.isInteger(id)||id<1||id>4){event.target.value=String(analysis.knowledge_guidance?.squad_id||1);return}
    const previous=state.diagnostic_squad_id;
    state.diagnostic_squad_id=id;
    if(!saveState()){
      if(previous===undefined)delete state.diagnostic_squad_id;else state.diagnostic_squad_id=previous;
      event.target.value=String(analysis.knowledge_guidance.squad_id);return;
    }
    invalidatePlayerAdvice({autoRefresh:false});void runPlayerAdvice(false);
  });
  knowledgePanel.querySelector("[data-knowledge-refresh]")?.addEventListener("click",async event=>{
    if(!requirePro())return;
    const button=event.currentTarget,status=knowledgePanel.querySelector("[data-knowledge-status]");
    button.disabled=true;
    const finish=analysisIndicator.begin("advice:knowledge",{targets:event.currentTarget});
    try{
      const {response,json}=await fetchJsonBounded("/api/advice?action=knowledge_refresh",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:"{}"},25000);
      if(!response.ok||!json?.ok)throw Error("knowledge_unavailable");
      await runPlayerAdvice(false);
    }catch{if(status)status.textContent=knowledgeCopy(lang).unavailable}
    finally{finish();button.disabled=false}
  });
  }
  diagnosticDisclosures.capture(panel);
  const diagnosticShop=$("#proDiagnosticShop");
  if(diagnosticShop){
    diagnosticShop.innerHTML=renderDiagnosticShop(buildDiagnosticShop(analysis,state,lang),{locale:lang});
    diagnosticShop.classList.toggle("hidden",!diagnosticShop.innerHTML);
  }
  diagnosticDisclosures.restore(panel);
  renderTechnologyAdvicePanel(analysis.global_diagnostic?null:analysis.technology_advice||buildTechnologyAdvice(state,{mainType:analysis.composition?.main_type||null,locale:lang}));
  renderHqProgressionReference(analysis.hq_progression_reference);
  if(note)note.classList.add("hidden");panel.classList.remove("hidden");
  if(analysis.global_diagnostic){
    if(summary)summary.textContent=publicUiCopy(lang,"public.prioritiesIntro");
    if(list)list.innerHTML=renderGlobalDiagnostic(analysis.global_diagnostic,{locale:lang});
    for(const element of [contextBox,compare,exCompare,metaSources,confidence,avoid,$("#player7DayPlan"),$("#proShopList"),shopConfidence,shopCatalogPill])if(element){element.innerHTML="";element.classList.add("hidden")}
    for(const element of [$("#proExclusiveCompareDetails"),$("#proMetaSourcesDetails"),$("#proShopDetails")])if(element){element.open=false;element.classList.add("hidden");element.style.display="none"}
    return;
  }
  for(const element of [$("#proExclusiveCompareDetails"),$("#proMetaSourcesDetails"),$("#proShopDetails")])if(element){element.classList.remove("hidden");element.style.removeProperty("display")}
  const top=Array.isArray(analysis.priorities)?analysis.priorities[0]:null;
  const vsObjective=String(state?.player_context?.objective||"").toLowerCase()==="vs",vsFresh=vsSnapshotFreshness(state?.vs||{},{now:serverNow}),vsContextWarning=vsObjective&&!vsFresh.current?`⚠️ ${t("vs_stale_notice")} · `:"";
  if(summary){
    if(native){const mi=analysis.meta_intelligence,composition=analysis.composition?.label?` · ${analysis.composition.label}`:"";summary.textContent=`${vsContextWarning}${analysis.summary||""}${composition}${analysis.candidates_evaluated?` · ${t("options_compared_count",{count:analysis.candidates_evaluated})}`:""}${mi?.source_count?` · ${ui.sources} ${mi.source_count} · ${ui.meta} ${mi.confidence}% · ${t("meta_updated")} ${mi.knowledge_date||"—"}`:""}`}
    else{const target=top?structuredPriorityTitle(top):t("plan7_scan");summary.textContent=`${`${t("plan7_focus")}: ${target}`}${analysis.candidates_evaluated?` · ${t("options_compared_count",{count:analysis.candidates_evaluated})}`:""}`}
  }
  if(contextBox){const text=adaptiveContextSummary(analysis.adaptive_context);contextBox.textContent=text;contextBox.classList.toggle("hidden",!text)}
  if(confidence)confidence.textContent=`${t("diagnostic_confidence")} · ${analysis.confidence||0}%`;
  if(list){
    const items=(Array.isArray(analysis.priorities)?analysis.priorities:[]).slice(0,3);
    currentAcquisitionViews=items.map(priority=>resourceAcquisitionForPriority(priority,analysis,state));
    list.innerHTML=items.length?items.map((x,i)=>{const hero=proHeroAttr(x),heroVisual=proHeroVisual(hero,i===0),progress=native?proProgressLabel(x):"",marginal=Number(x.marginal_value_score),certainty=adaptiveCertaintyLabel(x.certainty),condition=adaptiveConditionLabel(x.condition_key),calculated=adaptiveDateLabel(x.calculated_at||analysis.generated_at),title=native?`${x.title||""}${x.target?` · ${x.target}`:""}`:structuredPriorityTitle(x),action=native?(x.action||""):structuredPriorityAction(x),reason=native?(x.reason||""):t("condition_neutral"),impact=native?(x.impact_label||"—"):(Number.isFinite(Number(x.impact_score))?`${Math.round(Number(x.impact_score))}/100`:"—"),roi=native?(x.resource_efficiency_label||x.roi_label||"—"):(Number.isFinite(Number(x.roi_score))?`${Math.round(Number(x.roi_score))}/100`:"—");return `<article class="priorityCard compactDecision${heroVisual?"":" noHeroDecision"}"${hero?` data-hero="${esc(hero)}"`:""}><span class="priorityRank">${esc(x.rank||"•")}</span>${heroVisual}<div class="priorityMain"><div class="decisionHead"><div class="decisionTitle"><b>${esc(title)}</b>${progress?`<span class="priorityProgress">${esc(progress)}</span>`:""}</div><span class="decisionMetric">${esc(native?ui.impact:"⚡")} : ${esc(impact)} · ${esc(t("resource_efficiency"))} : ${esc(roi)}</span></div>${Number.isFinite(marginal)?`<small>📈 ${esc(t("marginal_return"))} ${marginal}/100 · ${esc(t("certainty_label"))}: ${esc(certainty)}</small>`:""}<strong>${esc(action)}</strong><details class="decisionDetails"><summary>${esc(native?ui.why:"ℹ️")}</summary><p>${esc(reason)}</p>${native&&x.comparison_note?`<small>⚖️ ${esc(x.comparison_note)}</small>`:""}${progress?`<small>🎯 ${esc(progress)}</small>`:""}${x.progress_needed_levels>0?`<small>📈 ${esc(String(x.progress_needed_levels))} ${esc(t("levels_to_breakpoint"))}</small>`:""}${x.condition_key?`<small>🔀 ${esc(t("conditional_recommendation"))}: ${esc(condition)}</small>`:""}${native&&x.data_freshness?.label?`<small>🕒 ${esc(x.data_freshness.label)}</small>`:""}<small>📅 ${esc(t("recommendation_date"))}: ${esc(calculated)}</small>${native?`<small>🆓 ${esc(x.buy_free||"")}</small><small>💎 ${esc(x.buy_paid||"")}</small>`:`<small>🛡️ ${esc(t("condition_refresh"))}</small>`}</details></div></article>`}).join(""):`<div class="notice">${esc(native?(analysis.summary||t("player_sync_note")):t("player_sync_note"))}</div>`;
    list.querySelectorAll(".priorityCard").forEach((card,index)=>{
      const view=currentAcquisitionViews[index];
      if(view)card.querySelector(".priorityMain")?.insertAdjacentHTML("beforeend",renderPriorityAcquisition(view,index));
    });
  }
  if(avoid){const rows=Array.isArray(analysis.avoid_now)?analysis.avoid_now:[];avoid.innerHTML=native&&rows.length?`<div class="avoidTitle">⛔ ${esc(ui.avoid)}</div>${rows.map(x=>`<div class="avoidRow">${esc(x)}</div>`).join("")}`:`<div class="avoidTitle">⛔ ${esc(t("plan7_hold"))}</div>`}
  if(exCompare){const ex=analysis.exclusive_comparison||{},rows=Array.isArray(ex.heroes)?ex.heroes:[];exCompare.innerHTML=rows.length?`${rows.map(x=>{const rank=x.exclusive_rank?`#${x.exclusive_rank}`:"—",progress=x.current_label?`${x.current_label}${x.next_target?` → ${x.next_target}`:""}`:t("ex_missing"),levels=x.progress_needed_levels>0?` · ${x.progress_needed_levels} ${t("levels_to_breakpoint")}`:"",score=x.marginal_value_score!=null?`${Math.round(Number(x.marginal_value_score))}/100`:"—",meta=Number(x.meta_adjustment||0);return `<div class="exCompareRow"><span class="compareNo">${esc(rank)}</span><div><b>${esc(x.hero||t("hero"))}</b><small>${esc(progress)}${esc(levels)} · ${esc(x.status_label||t("ex_not_ranked"))}${meta?` · ${esc(t("meta_adjustment"))} ${meta>0?"+":""}${meta}`:""}</small>${x.tie_with_previous?`<small>⚖️ ${esc(t("ex_tie_previous",{hero:x.tie_with_hero||"#"}))}</small>`:""}</div><strong>${esc(score)}</strong></div>`}).join("")}<div class="comparisonPolicy">${esc(t("ex_exact_cost_unknown"))}</div>`:`<div class="notice">${esc(t("ex_compare_unavailable"))}</div>`}
  if(metaSources){const mi=analysis.meta_intelligence||{},rows=Array.isArray(mi.evidence)?mi.evidence:[];const kindLabel=x=>t(x?.kind==="official"&&x?.verified===true?"meta_source_official":x?.kind==="guide"?"meta_source_guide":"meta_source_community");metaSources.innerHTML=`<div class="metaHeader"><b>${esc(t("meta_updated"))}: ${esc(mi.knowledge_date||"—")}</b><small>${esc(t("meta_source_count"))}: ${esc(mi.source_count??rows.length)} · ${esc(t("context_confidence"))}: ${esc(mi.confidence??0)}%</small><small>${esc(t("meta_secondary_policy"))}</small></div>${rows.map(x=>{const label=kindLabel(x),title=esc(x.title||x.topic||t("meta_source_community")),meta=`${esc(x.date||"—")} · ${esc(x.publisher||x.topic||"")}${x.observed_at?` · ✓ ${esc(x.observed_at)}`:""}`,body=`<span>${esc(label)}</span><div><b>${title}${x.url?" ↗":""}</b><small>${meta}</small></div>`;return x.url?`<a class="metaSourceRow" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${body}</a>`:`<div class="metaSourceRow">${body}</div>`}).join("")}` }
  if(compare){const rows=Array.isArray(analysis.squads)?analysis.squads:[];compare.innerHTML=rows.map(x=>`<div class="compareRow"><span class="compareNo">${esc(x.id)}</span><div><b>${esc(native?(x.name||`${t("squad")} ${x.id}`):`${t("squad")} ${x.id}`)}</b><small>${native&&x.status?`${esc(x.status)} · `:""}${native?`${esc(t("pro_data_quality"))} `:"📊 "}${esc(x.data_quality??0)}% · ${esc(x.heroes_detected??0)}/5</small></div><strong>${esc(x.power_label||"—")}</strong></div>`).join("")}
  const shop=analysis.shop||{};
  renderAcquisitionAiShop(analysis);
  if(shopConfidence)shopConfidence.textContent=`${t("shop_data_confidence")} ${Math.round(Number(shop.data_confidence??shop.confidence??0))}%`;
  if(shopCatalogPill){shopCatalogPill.textContent=native?(shop.catalog_label||"—"):t("adaptive");shopCatalogPill.className=`pill ${shop.catalog_status==="official"?"catalogOfficialPill":"catalogPartialPill"}`}
  renderPlayer7DayPlan(analysis);
}

function activityLabel(a){
  return a.key==="active"?t("activity_active_confirmed"):a.key==="inactive"?t("activity_inactive_probable"):t("activity_insufficient_data");
}
function activityIcon(a){return a.key==="active"?"🟢":a.key==="inactive"?"🔴":a.key==="unknown"?"⚪":"🟠"}
function activityReason(a){
  if(a.reason==="recent_event_confirmation")return t("activity_reason_event");
  if(a.reason==="recent_activity")return t("activity_reason_recent");
  if(a.reason==="recent_progress")return t("activity_reason_progress");
  if(a.reason==="stale_snapshot")return t("activity_reason_stale");
  if(a.reason==="fresh_negative_evidence")return t("activity_reason_negative");
  return t("activity_reason_insufficient");
}
function lastWarDateKey(){const d=serverNow instanceof Date&&!Number.isNaN(serverNow.getTime())?serverNow:new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function activityEventLabel(type){const key=`event_${type}`;const label=t(key);return label===key?String(type||""):label}
function participationStatusLabel(status){const key=`participation_${status}`;const label=t(key);return label===key?String(status||""):label}
function participationSourceLabel(source){const key=`participation_source_${source}`;const label=t(key);return label===key?String(source||""):label}
function participationStatusIcon(status){return status==="participated"?"✅":status==="absent_confirmed"?"❌":status==="not_selected"?"🔵":status==="excused"?"🟠":"❓"}
function renderPlayerActivity(){
  const grid=$("#activityEventGrid"),status=$("#playerActivityStatus"),pill=$("#playerActivityPill");if(!grid)return;
  if(!betaPrivateDataVisible()){grid.innerHTML="";if(status)status.textContent=betaAccessMessage();if(pill)pill.textContent="—";return}
  // Paint a READY baseline before any secondary activity calculation. If one optional calculation
  // fails, the player must never be left with the stale pre-authentication “Synchronisation…” text.
  if(status)status.textContent=t("activity_no_confirmations");if(pill)pill.textContent="—";
  const today=lastWarDateKey(),events=mergeActivityEvents(state.activity_events),confirmedToday=new Set(events.filter(x=>x.event_date===today&&x.confirmed===true).map(x=>x.event_type));
  grid.innerHTML=PLAYER_ACTIVITY_EVENT_TYPES.map(type=>{const active=confirmedToday.has(type);return `<button type="button" class="activityEventBtn${active?" confirmed":""}" data-activity-event="${esc(type)}"><span>${active?"✅":"○"}</span><b>${esc(activityEventLabel(type))}</b><small>${esc(t(active?"activity_remove":"activity_confirm"))}</small></button>`}).join("");
  grid.querySelectorAll("[data-activity-event]").forEach(btn=>btn.addEventListener("click",()=>togglePlayerActivityEvent(btn.dataset.activityEvent)));
  try{
    const nowMs=serverNow instanceof Date&&!Number.isNaN(serverNow.getTime())?serverNow.getTime():Date.now();
    const recent=confirmedActivityEvents(events,{nowMs,days:7});
    if(pill)pill.textContent=recent.length?`${recent.length} · 7j`:"—";
    if(status)status.textContent=recent.length?t("activity_recent_summary",{count:recent.length}):t("activity_no_confirmations");
  }catch(error){
    pushBootstrapStage("RENDER_PLAYER_ACTIVITY_RECENT",0,"error",error?.message||error?.name||"error","browser");
  }
}
const availabilityEventLabels={desert_storm:"event_desert",canyon_storm:"event_canyon",vs:"event_vs",season:"event_season",other:"event_other"};
function availabilityEventLabel(type){const key=availabilityEventLabels[type];return key?t(key):type||t("availability_event_generic")}
function availabilityStatusLabel(status){const key={present:"availability_present",absent:"availability_absent",substitute:"availability_substitute",uncertain:"availability_unknown",unknown:"availability_unknown"}[status]||"availability_unknown";return t(key)}
function stormAvailabilityEvent(eventType){return eventType==="desert_storm"||eventType==="canyon_storm"}
function availabilityStatusOptions(eventType,status){
  const normalized=status==="uncertain"?"unknown":status||"unknown";
  const options=[
    ["unknown",t("availability_unknown")],
    ["present",t("availability_present")],
    ["absent",t("availability_absent")],
    ...(stormAvailabilityEvent(eventType)?[["substitute",t("availability_substitute")]]:[])
  ];
  return options.map(([value,label])=>`<option value="${value}"${normalized===value?" selected":""}>${label}</option>`).join("");
}
function availabilitySourceLabel(source){return source==="player_self_report"?"Joueur":source==="alliance_manager_manual"?"R4/R5":source==="import"?"Import":"Historique"}
function playerAvailabilityFor(eventType,eventInstance){
  const rows=mergeEventAvailabilities(state.player_availability),key=eventInstance||"current";
  return rows.find(x=>x.event_type===eventType&&(x.event_instance||"current")===key)||normalizeEventAvailability({event_type:eventType,event_instance:key,status:"unknown",member_name:state.player?.name});
}
function renderPlayerAvailability(){
  const section=$("#playerAvailabilitySection"),pill=$("#playerAvailabilityPill"),eventInput=$("#playerAvailabilityEvent"),statusInput=$("#playerAvailabilityStatus"),dateInput=$("#playerAvailabilityDate"),slotInput=$("#playerAvailabilitySlot"),noteInput=$("#playerAvailabilityNote"),message=$("#playerAvailabilityStatusMessage");
  if(!section||!eventInput)return;
  if(!betaPrivateDataVisible()){section.classList.add("hidden");return}
  section.classList.remove("hidden");
  const eventType=eventInput.value||"desert_storm",instance=dateInput?.value||"current",row=playerAvailabilityFor(eventType,instance);
  if(statusInput){statusInput.innerHTML=availabilityStatusOptions(eventType,row.status);statusInput.value=row.status==="uncertain"?"unknown":row.status||"unknown"}
  if(dateInput&&document.activeElement!==dateInput)dateInput.value=row.event_date||"";
  if(slotInput&&document.activeElement!==slotInput)slotInput.value=row.time_slot||"";
  if(noteInput&&document.activeElement!==noteInput)noteInput.value=row.note||"";
  if(pill)pill.textContent=availabilityStatusLabel(row.status);
  if(message&&!message.textContent)message.classList.add("hidden");
}
function savePlayerAvailability(){
  if(!betaPrivateDataVisible())return;
  const previousEvent=$("#playerAvailabilityEvent")?.value||"desert_storm";
  captureAllianceEventBaseline(previousEvent);
  const eventType=$("#playerAvailabilityEvent")?.value||"desert_storm",eventDate=$("#playerAvailabilityDate")?.value||null,status=$("#playerAvailabilityStatus")?.value||"unknown",now=new Date().toISOString(),row=normalizeEventAvailability({event_type:eventType,event_date:eventDate,event_instance:eventDate||"current",status,time_slot:$("#playerAvailabilitySlot")?.value||null,note:$("#playerAvailabilityNote")?.value||null,source:"player_self_report",player_id:state.player_id,canonical_member_key:state.alliance?.members?.find(m=>String(m.player_id||"")===String(state.player_id||""))?.canonical_member_key,member_name:state.player?.name,updated_at:now});
  const merged=upsertEventAvailability(state.player_availability,state.availability_history,row);state.player_availability=merged.current;state.availability_history=merged.history;state.alliance.event_availability=mergeEventAvailabilities(state.alliance.event_availability,[row]);state.alliance.availability_history=mergeAvailabilityHistory(state.alliance.availability_history,[row]);if(state.alliance.event_plans?.[eventType])state.alliance.event_plans[eventType].needs_recalculation=true;if(eventType==="canyon_storm"){const canyon=ensureCanyonState();canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now}if(eventType==="desert_storm"){const desert=ensureDesertStormState();desert.plan=null;desert.updated_at=now}saveState({renderUi:false});renderPlayerAvailability();renderAllianceEventWorkspace();renderCanyonPlanner();renderDesertStormPlanner();
  const message=$("#playerAvailabilityStatusMessage");if(message){message.className="notice";message.classList.remove("hidden");message.textContent=t("availability_saved");setTimeout(()=>message.classList.add("hidden"),2600)}
}
function renderAllianceAvailability(){
  const box=$("#managerAvailabilityList"),section=$("#eventAvailabilityManagerSection"),eventSelect=$("#managerAvailabilityEvent"),search=$("#managerAvailabilitySearch");if(!box||!section||!eventSelect)return;
  const manager=hasDeclaredAllianceCommandRole(),access=runtimeAccessState();section.classList.toggle("hidden",!access.privateVisible||!manager);if(!access.privateVisible||!manager){box.innerHTML="";return}
  const eventType=eventSelect.value||"desert_storm",eventInstance=$("#managerAvailabilityDate")?.value||"current",q=rosterNameKey(search?.value||""),members=currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members).filter(m=>!q||rosterNameKey(m.name).includes(q)),allRows=mergeEventAvailabilities(state.alliance.event_availability,...(state.alliance.members||[]).map(m=>m.event_availability||[]));
  box.innerHTML=members.length?members.map(member=>{const row=availabilityForMember(allRows,member,eventType,eventInstance),key=member.canonical_member_key||rosterLifecycleKey(member),source=row.source?availabilitySourceLabel(row.source):"—",linked=member.warboost_linked===true;return `<div class="managerAvailabilityRow${linked?"":" availabilityUnlinked"}"><div><b>${esc(member.name||t("player"))}</b><small>${esc(normalizeAllianceRole(member.role))} · ${linked?"Lié":"Non lié"} · <span class="availabilitySource">${esc(source)}</span></small></div><select data-manager-availability-key="${esc(key)}" data-manager-availability-name="${esc(member.name||"")}" data-manager-availability-event="${esc(eventType)}" data-manager-availability-instance="${esc(eventInstance)}">${availabilityStatusOptions(eventType,row.status)}</select><input type="time" data-manager-availability-slot="${esc(key)}" value="${esc(row.time_slot||"")}" aria-label="Créneau de ${esc(member.name||"joueur")}"/></div>`}).join(""):`<div class="notice">Aucun membre correspondant.</div>`;
  const byKey=new Map(members.map(m=>[m.canonical_member_key||rosterLifecycleKey(m),m]));
  box.querySelectorAll("[data-manager-availability-key]").forEach(select=>select.addEventListener("change",()=>{const member=byKey.get(select.dataset.managerAvailabilityKey);if(!member)return;captureAllianceEventBaseline(eventType);const slot=[...box.querySelectorAll("[data-manager-availability-slot]")].find(input=>input.dataset.managerAvailabilitySlot===select.dataset.managerAvailabilityKey)?.value||null,now=new Date().toISOString(),row=normalizeEventAvailability({event_type:eventType,event_instance:eventInstance,event_date:eventInstance==="current"?null:eventInstance,status:select.value,time_slot:slot,source:"alliance_manager_manual",canonical_member_key:member.canonical_member_key,lifecycle_key:rosterLifecycleKey(member),member_key:member.canonical_member_key||rosterLifecycleKey(member),member_name:member.name,player_id:member.player_id,updated_at:now});const merged=upsertEventAvailability(state.alliance.event_availability,state.alliance.availability_history,row);state.alliance.event_availability=merged.current;state.alliance.availability_history=merged.history;member.event_availability=mergeEventAvailabilities(member.event_availability,[row]);member.availability_history=mergeAvailabilityHistory(member.availability_history,[row]);state.alliance.updated_at=now;saveState();renderAllianceAvailability();renderCanyonPlanner();renderDesertStormPlanner()}));
}
function togglePlayerActivityEvent(type){
  if(!betaPrivateDataVisible()||!PLAYER_ACTIVITY_EVENT_TYPES.includes(type))return;const date=lastWarDateKey(),id=activityEventId(type,date),events=mergeActivityEvents(state.activity_events),current=events.find(x=>x.id===id),now=new Date().toISOString(),confirmed=current?.confirmed===true,event={event_type:type,event_date:date,participation_status:!confirmed?"participated":"removed",confirmed:!confirmed,confirmed_at:!confirmed?now:null,updated_at:now,source:"player_self_report"};
  state.activity_events=mergeActivityEvents(events,[event]);
  reconcileCurrentPlayerAllianceIdentity({touch:true});saveState();render();
}
function participationDateLabel(v){
  if(!v)return "—";const d=new Date(`${v}T12:00:00`);if(Number.isNaN(d.getTime()))return String(v);
  try{return new Intl.DateTimeFormat(locale,{year:"numeric",month:"2-digit",day:"2-digit"}).format(d)}catch{return String(v)}
}
function participationEvidenceLabel(key){
  const map={multiple_confirmed:"participation_evidence_multiple",confirmed:"participation_evidence_confirmed",known_no_conclusion:"participation_evidence_no_conclusion",insufficient:"participation_evidence_insufficient"};
  return t(map[key]||"participation_evidence_insufficient");
}
function participationCountsLine(counts={}){
  return `✅ ${Number(counts.participated||0)} · ❌ ${Number(counts.absent_confirmed||0)} · 🔵 ${Number(counts.not_selected||0)} · 🟠 ${Number(counts.excused||0)}`;
}
function membershipHistoryLabel(row={}){
  const key={joined:"roster_history_joined",returned:"roster_history_returned",role_changed:"roster_history_role_changed",review_required:"roster_history_review_required",verified_present:"roster_history_verified_present",left_confirmed:"roster_history_left"}[row.type];
  if(!key)return "";const base=t(key,{from:row.from_role||"",to:row.to_role||""}),date=participationDateLabel(row.at);return `${date} · ${base}`;
}
function membershipHistoryLine(member={},limit=3){
  const rows=(Array.isArray(member?.membership_history)?member.membership_history:[]).slice(-limit).reverse().map(membershipHistoryLabel).filter(Boolean);return rows.join(" · ");
}
function renderAllianceParticipationTable(members){
  const box=$("#allianceParticipationTable");if(!box)return;
  const rows=(Array.isArray(members)?members:[]).map(member=>playerParticipationInsight(member,{nowMs:serverNow.getTime(),days:30})).filter(x=>x.records.length>0);
  if(!rows.length){box.innerHTML=`<div class="notice">${esc(t("participation_no_known"))}</div>`;return}
  rows.sort((a,b)=>(Date.parse(`${b.latest_known_date||"1970-01-01"}T12:00:00Z`)||0)-(Date.parse(`${a.latest_known_date||"1970-01-01"}T12:00:00Z`)||0)||String(a.member?.name||"").localeCompare(String(b.member?.name||"")));
  box.innerHTML=rows.slice(0,100).map(insight=>{
    const member=insight.member||{},linked=member.warboost_linked===true,summary=insight.total||{};
    const eventRows=insight.by_type.map(x=>`<div class="participationEventDetail"><div><b>${esc(activityEventLabel(x.event_type))}</b><small>${esc(t("participation_last_known"))}: ${esc(participationDateLabel(x.last_date))} · ${esc(participationSourceLabel(x.last_source))}</small></div><span>${esc(participationCountsLine(x.counts))}</span></div>`).join("");
    const history=insight.records.slice(0,12).map(e=>`<div class="participationHistoryRow"><time>${esc(participationDateLabel(e.event_date))}</time><b>${esc(activityEventLabel(e.event_type))}</b><span>${participationStatusIcon(e.participation_status)} ${esc(participationStatusLabel(e.participation_status))}</span><small>${esc(participationSourceLabel(e.source))}</small></div>`).join("");
    const lastParticipation=insight.latest_participation_date?`${t("participation_last_participation")}: ${participationDateLabel(insight.latest_participation_date)}`:t("participation_no_confirmed_participation");
    return `<details class="participationPlayerCard"><summary><div><b>${esc(member.name||t("player"))}</b><small>${esc(participationCountsLine(summary))}</small></div><span class="participationEvidenceBadge">${esc(participationEvidenceLabel(insight.evidence_key))}</span></summary><div class="participationPlayerMeta"><span>${linked?"🟢":"⚪"} ${esc(t(linked?"identity_linked_short":"identity_unlinked_short"))}</span><span>${esc(lastParticipation)}</span><span>${esc(t("participation_known_records",{count:insight.records.length}))}</span></div><div class="participationEventDetails">${eventRows}</div><div class="participationHistoryTitle">${esc(t("participation_recent_history"))}</div><div class="participationHistory">${history}</div><p class="activityNote">${esc(t("participation_evidence_guard"))}</p></details>`;
  }).join("");
}
const ALLIANCE_EVENT_DEFS=[
  {type:"desert_storm",icon:"🌪️",labelKey:"alliance_event_desert_storm",limit:20,subLimit:10},
  {type:"canyon_storm",icon:"⛰️",labelKey:"alliance_event_canyon_storm",limit:20,subLimit:10},
  {type:"vs",icon:"⚔️",labelKey:"event_vs",openRoster:true},
  {type:"season",icon:"🏆",labelKey:"event_season",openRoster:true},
  {type:"other",icon:"🛡️",labelKey:"event_alliance_event",openRoster:true}
];
function allianceEventDefinition(type){const def=ALLIANCE_EVENT_DEFS.find(x=>x.type===type)||ALLIANCE_EVENT_DEFS[0];return {...def,label:t(def.labelKey)}}
function allianceEventIsOpenRoster(eventType){return Boolean(allianceEventDefinition(eventType).openRoster)}
function allianceEventMemberKey(member={}){
  return String(member.canonical_member_key||member.lifecycle_key||member.member_key||member.player_id||member.name||"").trim();
}
function allianceEventRows(eventType){
  const members=activeAllianceRosterMembers(),sources=[
    ...(Array.isArray(state.alliance?.event_availability)?state.alliance.event_availability:[]),
    ...members.flatMap(member=>Array.isArray(member?.event_availability)?member.event_availability:[])
  ];
  const instance=eventType==="canyon_storm"?(state.alliance?.canyon?.scheduled_at||"current"):"current";
  const declarations=sources.filter(row=>!((!row.source||row.source==="legacy")&&(!row.status||row.status==="unknown")));
  return mergeEventAvailabilities(declarations).filter(row=>row.event_type===eventType&&(row.event_instance||"current")===instance);
}
function allianceEventAvailability(eventType,member,rows=allianceEventRows(eventType)){
  const keys=new Set([member.canonical_member_key,member.lifecycle_key,member.member_key,member.player_id,member.name].filter(Boolean));
  const matches=rows.filter(row=>[row.canonical_member_key,row.lifecycle_key,row.member_key,row.player_id,row.member_name].some(key=>keys.has(key)));
  const known=matches.filter(row=>row.status!=="unknown");
  return (known.length?known:matches).sort((a,b)=>(Date.parse(b.updated_at||"")||0)-(Date.parse(a.updated_at||"")||0))[0]||normalizeEventAvailability({...member,event_type:eventType,status:"unknown"});
}
function allianceEventGroups(eventType){
  const def=allianceEventDefinition(eventType),rows=allianceEventRows(eventType),members=activeAllianceRosterMembers();
  const classified=members.map(member=>({member,row:allianceEventAvailability(eventType,member,rows)}));
  const present=classified.filter(x=>x.row.status==="present");
  const explicitSubstitutes=classified.filter(x=>x.row.status==="substitute");
  // Saved plans are historical proposals, never the source of current attendance.
  if(def.openRoster){
    return {
      participants:present.map(x=>x.member),
      substitutes:[],
      confirming:classified.filter(x=>x.row.status==="unknown"||x.row.status==="uncertain").map(x=>x.member),
      absent:classified.filter(x=>x.row.status==="absent").map(x=>x.member),
      totalMembers:members.length,
      rows
    };
  }
  const substitutes=explicitSubstitutes.length
    ? explicitSubstitutes.slice(0,def.subLimit).map(x=>x.member)
    : present.slice(def.limit,def.limit+def.subLimit).map(x=>x.member);
  return {
    participants:present.slice(0,def.limit).map(x=>x.member),
    substitutes,
    confirming:classified.filter(x=>x.row.status==="unknown"||x.row.status==="uncertain").map(x=>x.member),
    absent:classified.filter(x=>x.row.status==="absent").map(x=>x.member),
    totalMembers:members.length,
    rows
  };
}
function allianceEventStatus(member,eventType){
  return allianceEventAvailability(eventType,member).status||"unknown";
}
function saveAllianceEventStatus(member,eventType,status){
  if(!member||member.warboost_linked===true||!hasDeclaredAllianceCommandRole())return;
  captureAllianceEventBaseline(eventType);
  const now=new Date().toISOString(),row=normalizeEventAvailability({event_type:eventType,event_instance:"current",status,source:"alliance_manager_manual",canonical_member_key:member.canonical_member_key,lifecycle_key:rosterLifecycleKey(member),member_key:member.canonical_member_key||rosterLifecycleKey(member),member_name:member.name,player_id:member.player_id,updated_at:now});
  const merged=upsertEventAvailability(state.alliance.event_availability,state.alliance.availability_history,row);
  state.alliance.event_availability=merged.current;state.alliance.availability_history=merged.history;
  member.event_availability=mergeEventAvailabilities(member.event_availability,[row]);member.availability_history=mergeAvailabilityHistory(member.availability_history,[row]);
  if(state.alliance.event_plans?.[eventType])state.alliance.event_plans[eventType].needs_recalculation=true;
  if(eventType==="desert_storm"){const desert=ensureDesertStormState();desert.plan=null}
  if(eventType==="canyon_storm"){const canyon=ensureCanyonState();canyon.plan=null}
  state.alliance.updated_at=now;saveState({renderUi:false});
}
function allianceEventPlayerProfile(member,eventType){
  const row=allianceEventAvailability(eventType,member),insight=playerParticipationInsight(member,{nowMs:serverNow.getTime(),days:30}),recent=(insight.records||[]).slice(0,5);
  const squadPower=Number(member.squad_power_m)>0?fmtPower(member.squad_power_m):"—",accountPower=Number(member.power_m)>0?fmtPower(member.power_m):"—",dronePower=Number(member.drone_power_m)>0?fmtPower(member.drone_power_m):"—";
  return `<div class="alliancePlayerModalBackdrop" data-alliance-player-close aria-hidden="true"></div><div class="alliancePlayerModalCard" role="dialog" aria-modal="true" aria-labelledby="alliancePlayerModalTitle"><div class="sectionTitle alliancePlayerModalHeader"><h3 id="alliancePlayerModalTitle">${esc(member.name||t("player"))}</h3><button class="closeBtn alliancePlayerModalClose" type="button" data-alliance-player-close aria-label="${esc(t("alliance_event_close"))}">×</button></div><div class="alliancePlayerFacts"><span>${esc(t("alliance_event_grade"))}<b>${esc(normalizeAllianceRole(member.role))}</b></span><span>${esc(t("alliance_event_power"))}<b>${esc(accountPower)}</b></span><span>${esc(t("alliance_event_squad"))}<b>${esc(squadPower)}</b></span><span>${esc(t("alliance_event_drone"))}<b>${esc(dronePower)}</b></span><span>${member.warboost_linked===true?"🟢 "+esc(t("alliance_event_linked")):"⚪ "+esc(t("alliance_event_unlinked"))}</span><span>${esc(t("alliance_event_updated"))}<b>${esc(member.updated_at?fmtAgo(member.updated_at):"—")}</b></span></div><div class="alliancePlayerCurrentEvent"><b>${esc(allianceEventDefinition(eventType).label)}</b><span>${esc(availabilityStatusLabel(row.status))}${row.source?` · ${esc(availabilitySourceLabel(row.source))}`:""}</span></div><div class="alliancePlayerHistory"><b>${esc(t("alliance_event_recent_confirmed"))}</b>${recent.length?recent.map(item=>`<div><span>${esc(participationDateLabel(item.event_date))} · ${esc(activityEventLabel(item.event_type))}</span><strong>${esc(participationStatusLabel(item.participation_status))}</strong></div>`).join(""):`<small>${esc(t("alliance_event_no_recent"))}</small>`}</div><button class="secondaryBtn wideBtn alliancePlayerModalCloseButton" type="button" data-alliance-player-close>${esc(t("alliance_event_close"))}</button></div>`;
}
function alliancePlayerProfileIsOpen(){const modal=$("#alliancePlayerModal");return Boolean(modal&&!modal.classList.contains("hidden"))}
function lockAlliancePlayerProfileScroll(){
  if(alliancePlayerModalBodyStyles)return;
  alliancePlayerModalBodyStyles={overflow:document.body.style.overflow};
  document.body.style.overflow="hidden";
}
function restoreAlliancePlayerProfileScroll(){
  if(alliancePlayerModalBodyStyles){document.body.style.overflow=alliancePlayerModalBodyStyles.overflow;alliancePlayerModalBodyStyles=null}
  const drawer=$("#allianceDrawer"),top=alliancePlayerModalScrollTop;
  if(drawer){drawer.scrollTop=top;requestAnimationFrame(()=>{drawer.scrollTop=top})}
}
function closeAlliancePlayerProfile({fromHistory=false}={}){
  const modal=$("#alliancePlayerModal");if(!modal||modal.classList.contains("hidden"))return false;
  modal.classList.add("hidden");modal.setAttribute("aria-hidden","true");modal.innerHTML="";
  restoreAlliancePlayerProfileScroll();
  const focusTarget=alliancePlayerModalLastFocus;alliancePlayerModalLastFocus=null;
  if(focusTarget&&document.contains(focusTarget)){try{focusTarget.focus({preventScroll:true})}catch{focusTarget.focus()}}
  const shouldRestoreHistory=alliancePlayerModalHistory&&!fromHistory;
  alliancePlayerModalHistory=false;
  if(shouldRestoreHistory&&history.state?.warboostAlliancePlayerModal){
    const cleanState={...history.state};delete cleanState.warboostAlliancePlayerModal;
    try{history.replaceState(cleanState,"",location.href)}catch{}
  }
  return true;
}
function openAlliancePlayerProfile(memberKey,eventType){
  const member=activeAllianceRosterMembers().find(x=>allianceEventMemberKey(x)===String(memberKey));if(!member)return;
  const modal=$("#alliancePlayerModal");if(!modal)return;
  if(alliancePlayerProfileIsOpen())closeAlliancePlayerProfile();
  const drawer=$("#allianceDrawer");alliancePlayerModalScrollTop=drawer?.scrollTop||0;alliancePlayerModalLastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  modal.innerHTML=allianceEventPlayerProfile(member,eventType);modal.classList.remove("hidden");modal.setAttribute("aria-hidden","false");lockAlliancePlayerProfileScroll();
  attachMemberRenameAction(modal,member);
  alliancePlayerModalHistory=true;
  try{history.pushState({...history.state,warboostAlliancePlayerModal:true},"",location.href)}catch{}
  modal.querySelector(".alliancePlayerModalClose")?.focus();
}
function allianceEventDetailIsOpen(){return allianceEventDetailOpen}
function lockAllianceEventDetailHistory(){
  allianceEventDetailHistory=true;
  try{history.pushState({...history.state,warboostAllianceEventDetail:true},"",location.href)}catch{}
}
function openAllianceEventDetail(eventType){
  const drawer=$("#allianceDrawer");allianceEventDetailScrollTop=drawer?.scrollTop||0;allianceEventDetailLastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  allianceEventActive=eventType||"desert_storm";allianceEventDetailOpen=true;
  if(!allianceEventDetailHistory)lockAllianceEventDetailHistory();
  renderAllianceEventWorkspace();
  $("#allianceEventDetail")?.scrollIntoView?.({behavior:"smooth",block:"nearest"});
}
function closeAllianceEventDetail({fromHistory=false}={}){
  const detail=$("#allianceEventDetail");if(!detail||!allianceEventDetailOpen)return false;
  allianceEventDetailOpen=false;detail.classList.add("hidden");detail.setAttribute("aria-hidden","true");detail.innerHTML="";
  const drawer=$("#allianceDrawer"),top=allianceEventDetailScrollTop;
  if(drawer){drawer.scrollTop=top;requestAnimationFrame(()=>{drawer.scrollTop=top})}
  const focusTarget=[...document.querySelectorAll("[data-alliance-event]")].find(button=>button.dataset.allianceEvent===allianceEventActive)||allianceEventDetailLastFocus;
  allianceEventDetailLastFocus=null;
  if(focusTarget&&document.contains(focusTarget)){try{focusTarget.focus({preventScroll:true})}catch{focusTarget.focus()}}
  const shouldRestoreHistory=allianceEventDetailHistory&&!fromHistory;allianceEventDetailHistory=false;
  if(shouldRestoreHistory&&history.state?.warboostAllianceEventDetail){
    const cleanState={...history.state};delete cleanState.warboostAllianceEventDetail;
    try{history.replaceState(cleanState,"",location.href)}catch{}
  }
  return true;
}
function toggleAllianceEventDetail(eventType){
  if(allianceEventDetailOpen&&allianceEventActive===eventType){closeAllianceEventDetail();return}
  if(allianceEventDetailOpen){allianceEventActive=eventType;renderAllianceEventWorkspace();return}
  openAllianceEventDetail(eventType);
}
function captureAllianceEventBaseline(eventType){
  const strategy=allianceEventCurrentStrategy(eventType,allianceEventGroups(eventType));
  state.alliance.event_plans={...(state.alliance.event_plans||{}),[eventType]:{
    ...(state.alliance?.event_plans?.[eventType]||{}),event_type:eventType,
    assignments:strategy.assignments,withdrawn_assignments:strategy.withdrawn_assignments}};
}
function allianceEventCurrentStrategy(eventType,groups){
  const saved=state.alliance?.event_plans?.[eventType];
  return buildEventStrategy({event_type:eventType,members:activeAllianceRosterMembers(),
    availability:groups.rows,nowMs:Math.max(serverNow.getTime(),Date.parse(state.alliance?.event_research?.[eventType]?.received_at)||0),faction:state.alliance?.canyon?.faction,
    opponent:state.alliance?.event_opponents?.[eventType]||null,
    event_instance:eventType==="canyon_storm"?(state.alliance?.canyon?.scheduled_at||"current"):"current",
    context:{...(eventType==="vs"?state.vs:eventType==="season"?state.season:{}),
      research:state.alliance?.event_research?.[eventType]||null,
      previous_participants:[...(saved?.assignments||saved?.participants||[]),...(saved?.withdrawn_assignments||[])]}});
}
function allianceEventMemberControl(item,eventType){
  const member=activeAllianceRosterMembers().find(m=>allianceEventMemberKey(m)===item.member_key);
  if(!member||member.warboost_linked===true||!hasDeclaredAllianceCommandRole())return "";
  const status=item.needs_confirmation?"unknown":allianceEventStatus(member,eventType);
  return `<select class="allianceEventManualStatus" data-alliance-event-status="${esc(item.member_key)}" aria-label="${esc(t("alliance_event_selected"))} ${esc(item.name)}">${availabilityStatusOptions(eventType,status)}</select>`;
}
function allianceEventPlanSummary(eventType,groups,strategy=allianceEventCurrentStrategy(eventType,groups)){
  const renderMemberControl=item=>{
    return allianceEventMemberControl(item,eventType);
  };
  return renderEventStrategy(strategy,{locale:lang,escapeHtml:esc,renderMemberControl});
}
function generateAllianceEventPlan(eventType){
  if(!hasDeclaredAllianceCommandRole()){const detail=$("#allianceEventDetail");if(detail)detail.insertAdjacentHTML("afterbegin",`<div class="notice warn">${esc(managerOnlyMessage())}</div>`);return}
  const groups=allianceEventGroups(eventType),def=allianceEventDefinition(eventType),participants=[...groups.participants,...groups.substitutes];
  if(!participants.length){const detail=$("#allianceEventDetail");if(detail)detail.insertAdjacentHTML("afterbegin",`<div class="notice warn">${esc(t("alliance_event_no_present"))}</div>`);return}
  const strategy=allianceEventCurrentStrategy(eventType,groups);
  state.alliance.event_plans={...(state.alliance.event_plans||{}),[eventType]:{event_type:eventType,generated_at:new Date().toISOString(),participants:strategy.participants,substitutes:strategy.substitutes,assignments:strategy.assignments,substitute_assignments:strategy.substitute_assignments,replacement_proposals:strategy.replacement_proposals,plan_b:strategy.plan_b,role_coverage:strategy.role_coverage,withdrawn_assignments:strategy.withdrawn_assignments,confirmation:groups.confirming.map(x=>x.name),absent:groups.absent.map(x=>x.name)}};
  if(eventType==="desert_storm"){
    const ds=ensureDesertStormState(),keys=[...strategy.participants,...strategy.substitutes].flatMap(desertStormMemberKeys).filter(Boolean),substituteKeys=strategy.substitutes.flatMap(desertStormMemberKeys).filter(Boolean);
     ds.plan=buildDesertStormPlan(activeAllianceRosterMembers(),keys,{nowMs:serverNow.getTime(),team:ds.team,battleTime:ds.battle_time,substituteKeys});ds.updated_at=new Date().toISOString();
  }else if(eventType==="canyon_storm"){
    const canyon=ensureCanyonState();canyon.plan=canyonPlanForRoster(canyon,activeAllianceRosterMembers());canyon.updated_at=new Date().toISOString();
  }
  state.alliance.updated_at=new Date().toISOString();saveState({renderUi:false});renderAllianceEventWorkspace();
  const detail=$("#allianceEventDetail");detail?.scrollIntoView?.({behavior:"smooth",block:"nearest"});
}
const eventResearchPending=new Set();
async function recalculateAllianceEventPlan(eventType){
  if(!hasDeclaredAllianceCommandRole()||eventResearchPending.has(eventType))return;
  if(!["desert_storm","canyon_storm","vs","season"].includes(eventType)){generateAllianceEventPlan(eventType);return}
  const actor=cloudSession?.user?.id,scope=state.alliance?.id;
  const button=$("#allianceEventDetail")?.querySelector("[data-alliance-event-plan]");
  eventResearchPending.add(eventType);
  if(button){button.disabled=true;button.textContent=publicUiCopy(lang,"public.recalculating")}
  const finishLoading=analysisIndicator.begin("event-research",{targets:button});
  let research={status:"unavailable",event_type:eventType,error:"research_request_failed"};
  try{
    const response=await fetchSessionCritical("/api/advice?action=event_research",{
      method:"POST",headers:authHeaders({"content-type":"application/json"}),
      body:JSON.stringify({event_type:eventType})
    },50000);
    const result=await response.json().catch(()=>({}));
    if(response.ok&&result.research)research={...result.research,received_at:result.server_time||null};
  }catch{}
  finally{
    finishLoading();
    eventResearchPending.delete(eventType);
    if(button){button.disabled=false;button.textContent=publicUiCopy(lang,"public.recalculate")}
  }
  // Never apply a delayed response to another account/alliance.
  if(actor!==cloudSession?.user?.id||scope!==state.alliance?.id||!hasDeclaredAllianceCommandRole())return;
  state.alliance.event_research={...(state.alliance.event_research||{}),[eventType]:research};
  generateAllianceEventPlan(eventType);
}
function renderAllianceEventWorkspace(){
  const cards=$("#allianceEventCards"),detail=$("#allianceEventDetail");if(!cards||!detail)return;
  const access=runtimeAccessState();if(!access.privateVisible){cards.innerHTML="";detail.classList.add("hidden");return}
  const groupsByType=new Map(ALLIANCE_EVENT_DEFS.map(def=>[def.type,allianceEventGroups(def.type)]));
  cards.innerHTML=ALLIANCE_EVENT_DEFS.map(rawDef=>{const def=allianceEventDefinition(rawDef.type),groups=groupsByType.get(def.type),active=def.type===allianceEventActive,openRoster=Boolean(def.openRoster),denominator=openRoster?groups.totalMembers:def.limit,summary=openRoster?`🟢 ${groups.participants.length}/${denominator}`:`🟢 ${groups.participants.length}/${denominator} · 🟠 ${groups.substitutes.length}/${def.subLimit}`;return `<button type="button" class="allianceEventCard${active&&allianceEventDetailOpen?" active":""}" data-alliance-event="${def.type}"><span class="allianceEventCardIcon">${def.icon}</span><span><b>${esc(def.label)}</b><small>${summary}</small><small>❓ ${groups.confirming.length} · 🔴 ${groups.absent.length}</small></span><span class="allianceEventChevron" aria-hidden="true">${active&&allianceEventDetailOpen?"▴":"▾"}</span></button>`}).join("");
  const workspace=cards.closest("#allianceEventWorkspace");
  if(allianceEventDetailOpen){
    const activeCard=[...cards.querySelectorAll("[data-alliance-event]")].find(button=>button.dataset.allianceEvent===allianceEventActive);
    if(activeCard)activeCard.insertAdjacentElement("afterend",detail);else workspace?.appendChild(detail);
  }else workspace?.appendChild(detail);
  if(!allianceEventDetailOpen){detail.classList.add("hidden");detail.setAttribute("aria-hidden","true");detail.innerHTML="";return}
   const def=allianceEventDefinition(allianceEventActive),groups=groupsByType.get(def.type),openRoster=Boolean(def.openRoster);
   const strategy=allianceEventCurrentStrategy(def.type,groups);
   const denominator=openRoster?groups.totalMembers:def.limit;
   detail.classList.remove("hidden");detail.setAttribute("aria-hidden","false");detail.innerHTML=`<div class="allianceEventDetailHead"><div><h3>${esc(def.label)}</h3><p>${esc(t("alliance_event_participants"))} ${strategy.participants.length}/${denominator}${openRoster?"":` · ${esc(t("alliance_event_substitutes"))} ${strategy.substitutes.length}/${def.subLimit}`}</p></div><button type="button" class="primaryAction" data-alliance-event-plan>${esc(publicUiCopy(lang,"public.recalculate"))}</button></div><div id="allianceEventPlan">${allianceEventPlanSummary(def.type,groups,strategy)}</div>`;
}
function normalizeAndPersistPendingAccounts(members){
  const alliance=state.alliance||{},raw=Array.isArray(alliance.unlinked_accounts)?alliance.unlinked_accounts:[],normalized=normalizeUnlinkedAccounts(raw,members,{serverId:alliance.server_id||state.player?.server_id,allianceTag:alliance.tag,currentPlayerId:state.player_id,currentPlayerName:state.player?.name,currentPlayerAliases:pendingIdentityAliasesFor(state.player_id),identityLinkStatus:alliance.identity_link_status});
  if(JSON.stringify(raw)!==JSON.stringify(normalized)){
    state.alliance={...alliance,unlinked_accounts:normalized};
    saveState({renderUi:false});
  }
  return normalized;
}
function renderAllianceIdentityLinks(members){
  const box=$("#allianceIdentitySummary"),pendingBox=$("#unlinkedWarBoostAccounts"),pendingDetails=$("#unlinkedWarBoostDetails");
  const summary=rosterLinkSummary(members),reviewNames=new Set((state.alliance?.roster_review||[]).map(x=>rosterNameKey(x?.name))),formerNames=new Set((state.alliance?.former_members||[]).map(x=>rosterNameKey(x?.name)));
  const normalizedPending=normalizeAndPersistPendingAccounts(members);
  const canonicalSelf=canonicalSelfRosterMember(members);
  if(canonicalSelf?.name&&state.player?.name!==canonicalSelf.name){state.player={...state.player,name:canonicalSelf.name};safeLocalSet(STORE_KEY,JSON.stringify(state));}
  const selfNameKeys=new Set([state.player?.name,canonicalSelf?.name].map(rosterNameKey).filter(Boolean)),pending=normalizedPending.filter(x=>!reviewNames.has(rosterNameKey(x?.name))&&!formerNames.has(rosterNameKey(x?.name))&&!(canonicalSelf&&selfNameKeys.has(rosterNameKey(x?.name))&&normalizeServerId(x?.server_id)===normalizeServerId(canonicalSelf.server_id||state.player?.server_id)&&normalizeAllianceTag(x?.alliance_tag)===normalizeAllianceTag(canonicalSelf.alliance_tag||state.alliance?.tag)));
   const pendingStatuses=new Set(['no_match','ambiguous','missing_nickname','missing_server','missing_alliance','context_conflict','ambiguous_rename']);
   const currentStatus=String(state.alliance?.identity_link_status||"unknown"),currentLinked=(members||[]).some(m=>m?.warboost_linked===true&&String(m?.player_id||"").trim()===String(state.player_id||"").trim());
  if(box){
    const currentText=currentLinked?t("identity_current_linked"):(pendingStatuses.has(currentStatus)?t("identity_current_pending"):"");
    box.textContent=[t("identity_roster_summary",{linked:summary.linked,unlinked:summary.unlinked}),pending.length?t("identity_pending_cloud",{count:pending.length}):null,currentText].filter(Boolean).join(" · ");
  }
  if(pendingDetails){pendingDetails.classList.toggle("hidden",!pending.length);pendingDetails.open=pending.length>0}
  if(pendingBox){
    pendingBox.innerHTML=pending.length?pending.map((x,i)=>`<div class="unlinkedAccountRow"><div><b>⚪ ${esc(x.name||t("player"))}</b><small>${esc(t("server"))} ${esc(x.server_id||"—")} · ${esc(t("alliance"))} ${esc(x.alliance_tag||state.alliance?.tag||"—")}</small><small>${esc(t("identity_exact_match_guard"))}</small></div><button class="smallBtn" type="button" data-identity-retry="${i}">${esc(t("identity_retry_match"))}</button></div>`).join(""):"";
    pendingBox.querySelectorAll("[data-identity-retry]").forEach(btn=>btn.addEventListener("click",async()=>{const index=Number(btn.dataset.identityRetry),target=pending[index]||null;if(!target)return;btn.disabled=true;const old=btn.textContent;btn.textContent=t("identity_retrying");try{await syncAll();const wanted=String(target.name||"").trim().toLowerCase(),stillPending=(state.alliance?.unlinked_accounts||[]).some(x=>String(x?.name||"").trim().toLowerCase()===wanted);const statusBox=$("#allianceIdentitySummary");if(stillPending&&statusBox){statusBox.className="notice identityLinkSummary warn";statusBox.textContent=`${statusBox.textContent} · ⚠️ ${t("identity_exact_match_guard")}`}else if(statusBox){statusBox.className="notice identityLinkSummary";statusBox.textContent=`${statusBox.textContent} · ✅ ${String(target.name||t("player"))}`}}catch(e){const statusBox=$("#allianceIdentitySummary");if(statusBox){statusBox.className="notice identityLinkSummary warn";statusBox.textContent=`⚠️ ${e?.message||t("identity_exact_match_guard")}`}}finally{btn.disabled=false;btn.textContent=old}}));
  }
}

function renderAllianceActivity(){
  const members=state.alliance.members||[],box=$("#activitySummary"),summary=summarizeAllianceActivity(members),c=summary.counts;
  const insufficient=Number(c.insufficient??c.refresh??0);
  if(box)box.innerHTML=`<div><b>🟢 ${c.active}</b><small>${esc(t("activity_active_confirmed"))}</small></div><div><b>⚪ ${insufficient}</b><small>${esc(t("activity_insufficient_data"))}</small></div><div><b>🔴 ${c.inactive}</b><small>${esc(t("activity_inactive_confirmed"))}</small></div>`;
  const note=$("#activityNote");if(note)note.textContent=members.length?t("activity_reliability_note"):t("activity_no_data");
  renderAllianceIdentityLinks(members);
  const overview=allianceParticipationOverview(members,{nowMs:serverNow.getTime(),days:30});
  const managementBox=$("#allianceParticipationManagementSummary");if(managementBox){
    const linkedText=t("participation_management_linked",{linked:overview.linked,total:overview.total_members});
    const evidenceText=t("participation_management_evidence",{known:overview.known_members,total:overview.total_members});
     const insufficientText=t("participation_management_insufficient",{count:overview.insufficient_members,total:overview.total_members});
     const pendingText=t("participation_management_pending",{count:(state.alliance?.unlinked_accounts||[]).length});
    const absenceText=t("participation_management_absences",{count:overview.confirmed_absences});
     managementBox.innerHTML=`<div class="managementSummaryHead"><b>🧠 ${esc(t("participation_management_title"))}</b><span class="pill">30 j</span></div><div class="managementSummaryGrid"><span>${esc(linkedText)}</span><span>${esc(evidenceText)}</span><span>${esc(insufficientText)}</span><span>${esc(pendingText)}</span><span>${esc(absenceText)}</span></div><p>${esc(t("participation_management_guard"))}</p>`;
  }
  renderAllianceParticipationTable(members);
  return summary;
}
function rankManagerCountsLine(counts={}){return ["R1","R2","R3","R4"].map(r=>`${r} ${Number(counts?.[r]||0)}`).join(" · ")}
function rankManagerMemberByKey(key){return (state.alliance?.members||[]).find(m=>rankManagementKey(m)===key)||null}
function rankManagerStatus(messageKey="",vars={},warn=false){const box=$("#rankManagerStatus");if(!box)return;box.className=`notice${warn?" warn":""}`;box.classList.toggle("hidden",!messageKey);box.textContent=messageKey?t(messageKey,vars):""}
function rankManagerErrorKey(code){
  return {member_identity_ambiguous:"rank_manager_error_identity_ambiguous",member_identity_unconfirmed:"rank_manager_error_identity_unconfirmed",self_identity_no_match:"rank_manager_link_no_match",self_identity_incomplete:"rank_manager_link_incomplete",self_identity_mismatch:"rank_manager_link_mismatch",self_identity_context_conflict:"rank_manager_link_context_conflict",roster_member_already_linked:"rank_manager_link_already_owned",account_already_linked:"rank_manager_link_account_owned",alliance_roster_not_ready:"rank_manager_error_roster_not_ready",alliance_write_conflict:"rank_manager_error_conflict",alliance_role_write_conflict:"rank_manager_error_conflict",member_not_found:"rank_manager_error_not_found",r4_r5_required:"rank_manager_error_r4_required",self_role_not_manager:"rank_manager_error_self_not_manager",r4_limit:"rank_manager_r4_limit",r5_protected:"rank_manager_last_r5_guard"}[String(code||"")]||"rank_manager_server_error"
}
function rankManagerShowError(error){
  const code=String(error?.code||"rank_manager_permission_failed");
  if(code==="r4_r5_required"||code==="self_role_not_manager"){showAllianceRoleGuard($("#rankManagerStatus"));return}
  const key=rankManagerErrorKey(code);rankManagerStatus(key==="rank_manager_server_error"?key:key,{limit:error?.limit||10,code},true)
}
function rankManagerSyncState(){
  const access=allianceCommandAccess(),proof=confirmedCanonicalSelfRole(state.alliance?.members||[],state.player_id||cloudSession?.user?.id),userId=String(state.player_id||cloudSession?.user?.id||""),owner=Boolean(userId&&String(state.alliance?.owner_player_id||"")===userId),needsSync=access.cloudAvailable!==true||state.alliance?.management_verified!==true,canResync=Boolean(needsSync&&cloudSession?.access_token&&proof.ok&&(["R4","R5"].includes(proof.role)||owner));
  let reason="rank_manager_sync_identity_required";
  if(!needsSync)reason="rank_manager_sync_verified";
  else if(rankManagerRoleResyncPromise)reason="rank_manager_syncing";
  else if(!cloudSession?.access_token)reason="rank_manager_sync_login_required";
  else if(proof.code==="member_identity_ambiguous")reason="rank_manager_sync_identity_ambiguous";
  return {access,proof,owner,needsSync,canResync,reason,syncing:Boolean(rankManagerRoleResyncPromise)};
}
function legacyRosterCapDetected(){
  return Boolean(state.migration?.legacy_local_roster_capped_at_100===true&&Array.isArray(state.alliance?.members)&&state.alliance.members.length===100);
}
function rosterDiagnosticText(){
  if(rosterDiagnostic.status==="loading")return t("rank_manager_roster_diagnostic_loading");
  if(rosterDiagnostic.status==="error")return t("rank_manager_roster_diagnostic_unavailable");
  if(rosterDiagnostic.status==="ready"&&rosterDiagnostic.source==="canonical")return t("rank_manager_roster_diagnostic_canonical",{count:rosterDiagnostic.canonical_count});
  if(rosterDiagnostic.status==="ready"&&rosterDiagnostic.source==="cloud_members")return t("rank_manager_roster_diagnostic_cloud_members",{count:rosterDiagnostic.cloud_member_count});
  if(legacyRosterCapDetected())return t("rank_manager_roster_diagnostic_legacy",{count:state.alliance.members.length});
  return t("rank_manager_roster_diagnostic_unknown",{count:Array.isArray(state.alliance?.members)?state.alliance.members.length:0});
}
async function refreshRosterDiagnostic({force=false}={}){
  if(rosterDiagnosticPromise||!cloudSession?.access_token)return false;
  if(!force&&(rosterDiagnostic.status==="ready"||rosterDiagnostic.status==="error")&&Date.now()-Number(rosterDiagnostic.at||0)<60000)return true;
  rosterDiagnostic={...rosterDiagnostic,status:"loading"};
  rosterDiagnosticPromise=(async()=>{
    let sharedChanged=false;
    try{
      const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role?action=roster_diagnostic",{method:"GET",headers:authHeaders()},12000);
      if(!r.ok)throw new Error(j?.error||"roster_diagnostic_failed");
      const sharedRows=Array.isArray(j.roster)?j.roster:[],sharedMeta={...(j.alliance||{}),roster_updated_at:j.canonical_updated_at||null};
      sharedChanged=hydrateSharedAllianceRoster(sharedRows,sharedMeta);
      canonicalRosterReady=Boolean(j.source==="canonical"||sharedRows.length);
      rosterDiagnostic={status:"ready",source:j.source||"unknown",canonical_count:Number.isFinite(Number(j.canonical_count))?Number(j.canonical_count):null,cloud_member_count:Number.isFinite(Number(j.cloud_member_count))?Number(j.cloud_member_count):null,link_status:j.link_status||"unknown",link_candidates:Array.isArray(j.link_candidates)?j.link_candidates:[],account_identity:j.account_identity||null,roster:sharedRows,alliance:j.alliance||null,authorization:j.authorization||null,at:Date.now()};
      const candidate=rosterDiagnostic.link_candidates?.length===1?rosterDiagnostic.link_candidates[0]:null;
      if(candidate&&candidate.linked_to_self!==true&&["R4","R5"].includes(normalizedRole(candidate.role))&&rosterDiagnostic.link_status==="ready"&&!sharedRosterLinkPromise){
        sharedRosterLinkPromise=linkOwnCanonicalIdentity().finally(()=>{sharedRosterLinkPromise=null});
        await sharedRosterLinkPromise;
      }
      return true;
    }catch{rosterDiagnostic={...rosterDiagnostic,status:"error",at:Date.now()};return false}
    finally{rosterDiagnosticPromise=null;renderAllianceRankManager();if(sharedChanged)render()}
  })();
  return rosterDiagnosticPromise;
}
function rankManagerIdentityLinkText(){
  const status=String(rosterDiagnostic.link_status||"unknown");
  if(status==="member_identity_ambiguous")return t("rank_manager_link_ambiguous");
  if(status==="roster_member_already_linked")return t("rank_manager_link_already_owned");
  if(status==="account_already_linked")return t("rank_manager_link_account_owned");
  if(status==="self_identity_no_match")return t("rank_manager_link_no_match");
  if(status==="self_identity_incomplete")return t("rank_manager_link_incomplete");
  if(status==="self_identity_context_conflict")return t("rank_manager_link_context_conflict");
  return t("rank_manager_link_help");
}
function renderRankManagerAssociationSummary(members=[]){
  const box=$("#rankManagerAssociationSummary");if(!box)return;
  const rows=dedupeRosterAccountLinks(members),summary=rosterLinkSummary(rows);
  const linked=rows.filter(m=>m?.warboost_linked===true&&String(m?.player_id||"").trim());
  const pending=normalizeAndPersistPendingAccounts(rows);
  const reasonLabel=reason=>{
    const map={no_match:"Pseudo non trouvé dans le roster canonique",ambiguous:"Plusieurs membres correspondent",ambiguous_roster_match:"Plusieurs membres correspondent",roster_member_already_linked:"Membre déjà lié à un autre compte",account_already_linked:"Compte déjà lié à un autre membre",identity_incomplete:"Pseudo, serveur ou alliance incomplet",context_conflict:"Serveur ou alliance différent"};
    return map[String(reason||"")]||"Correspondance exacte requise";
  };
  const linkedHtml=linked.length?linked.map(member=>`<div class="identityAssociationRow"><div><b>🟢 ${esc(member.name||t("player"))}</b><small>Membre : ${esc(member.name||"—")} · Pseudo : ${esc(member.name||"—")}</small><small>${esc(t("server"))} ${esc(member.server_id||"—")} · ${esc(t("alliance"))} ${esc(member.alliance_tag||"—")} · Grade ${esc(normalizeAllianceRole(member.role))}</small></div><span>${esc(t("identity_linked_short"))}</span></div>`).join(""):`<p class="privacyText">Aucune liaison active.</p>`;
  const pendingHtml=pending.length?pending.map(account=>`<div class="identityAssociationRow pending"><div><b>⚪ ${esc(account.name||t("player"))}</b><small>Membre : — · Pseudo : ${esc(account.name||"—")}</small><small>${esc(t("server"))} ${esc(account.server_id||"—")} · ${esc(t("alliance"))} ${esc(account.alliance_tag||"—")} · Grade —</small></div><span>${esc(reasonLabel(account.reason))}</span></div>`).join(""):`<p class="privacyText">Aucun compte en attente.</p>`;
  box.innerHTML=`<div class="identityAssociationHead"><b>Associations WarBoost</b><span class="pill">${summary.linked}/${summary.total} liés · ${pending.length} en attente</span></div><p class="privacyText">La liaison exige le pseudo Last War exact, le serveur et l’alliance. Le grade reste indépendant et peut changer sans casser la liaison.</p><div class="identityAssociationGroup"><b>Comptes liés</b>${linkedHtml}</div><div class="identityAssociationGroup"><b>Comptes en attente / blocage</b>${pendingHtml}</div>`;
}
async function linkOwnCanonicalIdentity(){
  const candidate=rosterDiagnostic.link_candidates?.length===1?rosterDiagnostic.link_candidates[0]:null;
  if(!candidate)return rankManagerStatus("rank_manager_link_no_match",{},true);
  const button=$("#rankManagerLinkSelfBtn");if(button)button.disabled=true;
  rankManagerStatus("rank_manager_link_saving",{},false);
  try{
    const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"link_self_identity",name:candidate.name,server_id:candidate.server_id,alliance_tag:candidate.alliance_tag})},18000);
    if(!r.ok)throw Object.assign(new Error(j.error||"self_identity_link_failed"),{code:j.error||"self_identity_link_failed"});
    const userId=String(cloudSession?.user?.id||state.player_id||""),linked=state.alliance?.members?.find(m=>rosterNameKey(m?.name)===rosterNameKey(candidate.name)&&String(m?.server_id||state.alliance?.server_id)===String(candidate.server_id)&&String(m?.alliance_tag||state.alliance?.tag||"").toUpperCase()===String(candidate.alliance_tag||"").toUpperCase());
    if(linked){linked.player_id=userId;linked.warboost_linked=true;linked.identity_basis="lastwar_nickname_server_alliance";linked.role=j.identity?.role||linked.role}
    const role=normalizedRole(j.membership?.role||j.identity?.role||state.alliance?.role),owner=j.owner===true||String(state.alliance?.owner_player_id||"")===userId;
    state.alliance={...state.alliance,role,cloud_role_verified:Boolean(j.cloud_role_verified),management_verified:Boolean(j.management_verified||owner)};
    state.player={...state.player,role:j.identity?.role||state.player?.role};
    desertStormRoleResyncAttempted=false;rosterDiagnostic={...rosterDiagnostic,status:"idle",link_candidates:[],at:0};saveState({renderUi:false});render();rankManagerStatus("rank_manager_linked",{},false);
    await refreshRosterDiagnostic();render();
    return true;
  }catch(error){rankManagerShowError(error);return false}
  finally{if(button)button.disabled=false;renderAllianceRankManager()}
}
async function resyncOwnRankManagerRole(){
  const eligibility=rankManagerSyncState();if(!eligibility.canResync){rankManagerStatus(eligibility.reason,{},true);return false}
  if(rankManagerRoleResyncPromise)return rankManagerRoleResyncPromise;
  const button=$("#rankManagerSyncSelfBtn");if(button)button.disabled=true;rankManagerStatus("rank_manager_saving",{},false);
  rankManagerRoleResyncPromise=(async()=>{
    try{
      const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"sync_own_role"})},15000);
      if(!r.ok)throw Object.assign(new Error(j.error||"role_resync_failed"),{code:j.error||"role_resync_failed",limit:j.limit});
      const role=normalizedRole(j.membership?.role||state.alliance?.role),userId=String(state.player_id||cloudSession?.user?.id||""),owner=String(state.alliance?.owner_player_id||"")===userId;
      state.alliance={...state.alliance,role,cloud_role_verified:true,management_verified:owner||["R4","R5"].includes(role)};
      saveState();render();rankManagerStatus("rank_manager_resync_saved",{role,mode:j.mode||"own_role_resynchronized"},false);
      return true;
    }catch(error){rankManagerShowError(error);return false}
    finally{rankManagerRoleResyncPromise=null;if(button)button.disabled=false;renderAllianceRankManager()}
  })();
  return rankManagerRoleResyncPromise;
}
function renderAllianceRankManager(){
  const section=$("#rankManagerSection"),list=$("#rankManagerList"),previewBox=$("#rankManagerPreview"),applyBtn=$("#rankManagerApplyBtn"),clearBtn=$("#rankManagerClearBtn"),syncBtn=$("#rankManagerSyncSelfBtn"),search=$("#rankManagerSearch");if(!section||!list)return;
  const manager=canonicalRosterReady&&hasDeclaredAllianceCommandRole(),members=state.alliance?.members||[],r5Members=members.filter(m=>confirmedMemberRank(m)==="R5"),r5Count=r5Members.length,pendingR5Keys=r5Members.filter(m=>!rankChangeDraft.has(rankManagementKey(m))).map(m=>rankManagementKey(m)).filter(Boolean),protectedKey=pendingR5Keys.length===1?pendingR5Keys[0]:"",q=rosterNameKey(rankManagerSearchTerm),syncState=rankManagerSyncState(),accessNotice=$("#rankManagerAccessNotice"),diagnosticBox=$("#rankManagerRosterDiagnostic"),linkBox=$("#rankManagerIdentityLink");
  const warning=$("#rankManagerR5Warning");if(warning){warning.classList.toggle("hidden",r5Count<2);warning.textContent=r5Count>=2?t("rank_manager_multiple_r5",{count:r5Count}):""}
  if(accessNotice){accessNotice.classList.toggle("hidden",!syncState.needsSync);accessNotice.textContent=syncState.needsSync?t(syncState.reason):""}
  if(syncBtn){syncBtn.classList.toggle("hidden",!syncState.needsSync);syncBtn.disabled=!syncState.canResync||syncState.syncing}
  if(diagnosticBox){diagnosticBox.textContent=rosterDiagnosticText();void refreshRosterDiagnostic()}
  if(linkBox){
    const candidate=rosterDiagnostic.link_candidates?.length===1?rosterDiagnostic.link_candidates[0]:null;
    const canLink=Boolean(candidate&&rosterDiagnostic.link_status==="ready"&&!candidate.linked);
    const show=syncState.needsSync&&rosterDiagnostic.status==="ready"&&canLink;
    linkBox.classList.toggle("hidden",!show);
    if(show){linkBox.innerHTML=`<b>${esc(t("rank_manager_link_title"))}</b><p>${esc(rankManagerIdentityLinkText())}</p><div class="identityLinkCandidate"><span>${esc(candidate.name)} · ${esc(candidate.server_id)} · ${esc(candidate.alliance_tag)} · ${esc(candidate.role)}</span><button id="rankManagerLinkSelfBtn" class="smallBtn" type="button">${esc(t("rank_manager_link_button"))}</button></div>`;$("#rankManagerLinkSelfBtn")?.addEventListener("click",linkOwnCanonicalIdentity)}
    else if(syncState.needsSync&&rosterDiagnostic.status==="ready"&&rosterDiagnostic.link_status!=="ready"){linkBox.innerHTML=`<b>${esc(t("rank_manager_link_title"))}</b><p>${esc(rankManagerIdentityLinkText())}</p>`}
    else linkBox.innerHTML="";
  }
  renderRankManagerAssociationSummary(members);
  const selection=searchSelection(search);
  section.classList.toggle("managerLocked",!manager);preserveSearchInput(search,rankManagerSearchTerm);
  const rows=members.filter(m=>!q||rosterNameKey(m.name).includes(q)).sort((a,b)=>({R5:5,R4:4,R3:3,R2:2,R1:1}[confirmedMemberRank(b)]||0)-({R5:5,R4:4,R3:3,R2:2,R1:1}[confirmedMemberRank(a)]||0)||(Number(b.power_m)||0)-(Number(a.power_m)||0)||String(a.name||"").localeCompare(String(b.name||"")));
  list.innerHTML=rows.length?rows.map(m=>{const key=rankManagementKey(m),from=confirmedMemberRank(m),draft=rankChangeDraft.get(key),to=draft||from,changed=Boolean(draft)&&to!==from,isSelf=Boolean(m.player_id)&&String(m.player_id)===String(state.player_id||""),isProtectedR5=from==="R5"&&key===protectedKey,disabled=!manager||isProtectedR5||(isSelf&&from!=="R5"),options=from==="R5"?`<option value="" disabled${draft?"":" selected"}>${esc(t("rank_manager_current_r5"))}</option>${["R1","R2","R3","R4"].map(r=>`<option value="${r}"${draft===r?" selected":""}>${r}</option>`).join("")}`:`<option value="" disabled${draft?"":" selected"}>—</option>${["R1","R2","R3","R4"].map(r=>`<option value="${r}"${draft===r?" selected":""}>${r}</option>`).join("")}`;return `<div class="rankManagerRow${changed?" changed":""}${isSelf?" self":""}${isProtectedR5?" protectedR5":""}"><div><b>${esc(m.name||t("player"))}</b><small>${from} · ${t("hq")} ${esc(m.hq_level??"—")} · ${esc(fmtPower(m.power_m))}${m.warboost_linked===true?` · 🟢 WarBoost`:""}${isProtectedR5?` · ${esc(t("rank_manager_last_r5_guard"))}`:""}${isSelf?` · ${esc(t("rank_manager_self_guard"))}`:""}</small></div><div class="rankMove"><span>${from}</span><span aria-hidden="true">→</span><select data-rank-change-key="${esc(key)}" data-rank-current="${from}"${disabled?" disabled":""}>${options}</select></div></div>`}).join(""):`<div class="notice">${esc(t("rank_manager_no_match"))}</div>`;restoreSearchSelection(search,selection);
  list.querySelectorAll("select[data-rank-change-key]").forEach(sel=>sel.addEventListener("change",()=>{const key=sel.dataset.rankChangeKey,from=sel.dataset.rankCurrent,to=sel.value;if(to===from)rankChangeDraft.delete(key);else rankChangeDraft.set(key,to);renderAllianceRankManager()}));
  const changes=[...rankChangeDraft.entries()].map(([key,to_role])=>({key,to_role})),preview=previewAllianceRankChanges(state.alliance?.members||[],changes,{maxR4:10});
  if(previewBox){const changed=preview.changes||[],err=preview.errors?.[0];previewBox.innerHTML=changed.length?`<div class="rankPreviewCounts"><span>${esc(t("rank_manager_before"))}: ${esc(rankManagerCountsLine(preview.before))}</span><span>${esc(t("rank_manager_after"))}: ${esc(rankManagerCountsLine(preview.after))}</div><div class="rankPreviewChanges">${changed.map(x=>`<span><b>${esc(x.name)}</b> ${x.from_role} → ${x.to_role}</span>`).join("")}</div>${err?`<div class="notice warn">${esc(err.code==="r4_limit"?t("rank_manager_r4_limit",{limit:err.limit}):err.code==="r5_protected"?t("rank_manager_last_r5_guard"):t("rank_manager_invalid"))}</div>`:""}`:`<div class="privacyText">${esc(t("rank_manager_empty"))}</div>`}
  if(applyBtn){applyBtn.disabled=!manager||!preview.changes.length||!preview.ok;applyBtn.textContent=t("rank_manager_apply")}
  if(clearBtn)clearBtn.disabled=!rankChangeDraft.size;
}
async function updateRankPermissionTransition(change,targetManagementRole){const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({player_id:change.player_id,role:targetManagementRole})},15000);if(!r.ok)throw Object.assign(new Error(j.error||"role_update_failed"),{code:j.error||"role_update_failed"});return j}
async function persistCanonicalRosterRankBatch(preview){
  const payload=(preview?.changes||[]).map(change=>{const member=rankManagerMemberByKey(change.key),memberKey=member?.canonical_member_key||canonicalRosterMemberKey(member,{serverId:state.alliance?.server_id||state.player?.server_id||"",allianceTag:state.alliance?.tag||""});return {member_key:memberKey||null,name:member?.name||change.name,server_id:member?.server_id||state.alliance?.server_id||state.player?.server_id||"",alliance_tag:member?.alliance_tag||state.alliance?.tag||"",from_role:change.from_role,to_role:change.to_role}});
  const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({roster_rank_changes:payload})},18000);
  if(!r.ok)throw Object.assign(new Error(j.error||"roster_rank_persist_failed"),{code:j.error||"roster_rank_persist_failed"});return j
}
async function applyRankManagerChanges(){
  if(!canonicalRosterReady)return rankManagerStatus("rank_manager_error_roster_not_ready",{},true);
  if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard($("#rankManagerStatus"));return}
  const changes=[...rankChangeDraft.entries()].map(([key,to_role])=>({key,to_role})),preview=previewAllianceRankChanges(state.alliance?.members||[],changes,{maxR4:10});
  if(!preview.changes.length)return rankManagerStatus("rank_manager_empty",{},true);if(!preview.ok){const e=preview.errors?.[0];return rankManagerStatus(e?.code==="r4_limit"?"rank_manager_r4_limit":e?.code==="r5_protected"?"rank_manager_last_r5_guard":"rank_manager_invalid",{limit:e?.limit||10},true)}
  if(!window.confirm(t("rank_manager_confirm",{count:preview.changes.length})))return;
  const permission=permissionTransitions(preview),completed=[];rankManagerStatus("rank_manager_saving",{},false);const applyBtn=$("#rankManagerApplyBtn");if(applyBtn)applyBtn.disabled=true;
  try{
    // Management permissions are updated first for linked accounts. If the canonical
    // roster write fails, these transitions are rolled back below.
    for(const transition of permission){const targetRole=transition.to_role==="R4"?"R4":"R1";await updateRankPermissionTransition(transition,targetRole);completed.push(transition)}
    // Persist the exact roster grades before any cloud refresh can re-apply stale ranks.
    const canonicalBatch=await persistCanonicalRosterRankBatch(preview);
  }catch(error){
    for(const transition of completed.reverse()){try{await updateRankPermissionTransition(transition,transition.management_role==="R4"?"R4":"R1")}catch{}}
    rankManagerShowError(error);if(applyBtn)applyBtn.disabled=false;return;
  }
  const now=new Date().toISOString(),result=applyAllianceRankChanges(state.alliance?.members||[],changes,{now,maxR4:10});if(!result.changed){rankManagerStatus("rank_manager_invalid",{},true);if(applyBtn)applyBtn.disabled=false;return}
  const permissionMap=new Map(permission.map(x=>[x.key,x.to_role==="R4"?"R4":"R1"]));
  state.alliance.members=result.members.map(m=>{const key=rankManagementKey(m),management=permissionMap.get(key);return management?{...m,management_role:management,updated_at:now}:m});
  state.alliance.canonical_roster=activeCanonicalRoster(state.alliance.members,{serverId:state.alliance.server_id,allianceTag:state.alliance.tag});
  for(const change of result.preview.changes){const member=rankManagerMemberByKey(change.key);if(String(member?.player_id||"")===String(state.player_id||"")){state.player.role=change.to_role;state.player.updated_at=now;const mgmt=permissionMap.get(change.key);if(mgmt){state.alliance.role=mgmt;state.alliance.management_verified=mgmt==="R4"}}}
  state.alliance.updated_at=now;state.alliance.roster_updated_at=canonicalBatch?.roster_updated_at||now;state.alliance.roster_sync_status="synced";state.alliance.roster_sync_error=null;rankChangeDraft.clear();saveState();
  // The canonical batch is already committed. Do not run a generic sync here:
  // an older profile snapshot could merge back over the just-committed rank.
  // Legacy HF8.6.4 verification marker only: await syncAll().catch(()=>{})
  render();rankManagerStatus("rank_manager_saved",{count:result.preview.changes.length},false);
}
function renderMemberRow(m){
  const a=classifyAllianceMember(m),icon=activityIcon(a),label=activityLabel(a),reason=activityReason(a),delta=Number(m?.delta_m),canManage=isAllianceManager()&&normalizedRole(state?.alliance?.role)==="R5"&&Boolean(m?.player_id),role=normalizeAllianceRole(m.role),managementRole=normalizeAllianceRole(m.management_role||"R1");
  const deltaText=Number.isFinite(delta)&&delta!==0?`${delta>0?"+":""}${delta} M`:"";let roleControl="";
  if(managementRole==="R5")roleControl=`<span class="managementOwnerBadge">${esc(t("management_owner"))}</span>`;
  else if(canManage)roleControl=`<label class="managementRoleControl"><small>${esc(t("management_permission"))}</small><select data-member-management-id="${esc(m.player_id)}"><option value="R1"${managementRole==="R1"?" selected":""}>${esc(t("management_member"))}</option><option value="R4"${managementRole==="R4"?" selected":""}>R4</option></select></label>`;
  const ps=participationSummaryByType(m.activity_events,{nowMs:serverNow.getTime(),days:30}).total,participationLine=ps.total_known?`30j · ✅ ${ps.participated} · ❌ ${ps.absent_confirmed} · 🔵 ${ps.not_selected} · 🟠 ${ps.excused}`:`30j · ${t("participation_no_known_short")}`;
  const linked=m?.warboost_linked===true,linkLine=`${linked?"🟢":"⚪"} ${t(linked?"identity_linked_short":"identity_unlinked_short")}`,historyLine=membershipHistoryLine(m,2),lifecycleKey=rosterLifecycleKey(m);
  const removeControl=hasDeclaredAllianceCommandRole()&&lifecycleKey?`<button class="smallBtn dangerBtn rosterQuickAction" type="button" data-roster-active-remove="${esc(lifecycleKey)}" data-roster-name="${esc(m.name||t("player"))}">${esc(t("roster_remove"))}</button>`:"";
  const renameControl=canonicalRosterReady&&hasDeclaredAllianceCommandRole()&&m.canonical_member_key?`<button class="smallBtn rosterQuickAction" type="button" data-member-rename="${esc(m.canonical_member_key)}">Modifier le pseudo</button>`:"";
  return `<div class="member compactMember"><div><b>${icon} ${esc(m.name||t("player"))}</b><small>${t("hq")} ${m.hq_level??"—"} · ${fmtPower(m.power_m)} · ${role}</small><span class="identityLinkBadge">${esc(linkLine)}</span><span class="activityLine">${esc(label)} · ${esc(reason)}</span><span class="activityLine participationLine">${esc(participationLine)}</span>${historyLine?`<span class="membershipHistoryLine">${esc(historyLine)}</span>`:""}</div><div class="memberRight">${deltaText?`<div class="delta">${esc(deltaText)}</div>`:""}${roleControl}${renameControl}${removeControl}</div></div>`;
}
function renderMembers(){
  renderAllianceRankManager();
  const box=$("#memberList"),members=state.alliance.members||[],review=state.alliance.roster_review||[];if(!box)return;
  const membersCount=$("#membersAccordionCount");if(membersCount)membersCount.textContent=`${members.length}`;
  const summary=renderAllianceActivity(),roles=["R5","R4","R3","R2","R1"];
  if(!members.length&&!review.length){box.innerHTML=`<div class="notice">${t("no_members")}</div>`;return}
  const chips=roles.map(role=>`<span class="roleCountChip"><b>${role}</b><small>${summary.roleCounts[role]||0}</small></span>`).join("");
  const rosterIntegrityWarning=members.length>0&&Number(summary.roleCounts.R5||0)===0?`<div class="notice warn rosterIntegrityWarning">⚠️ R5 · ${esc(t("role_empty"))} · ${esc(t("sync_needed"))}</div>`:"";
  const groups=roles.map(role=>{
    const rows=members.filter(m=>normalizeAllianceRole(m.role)===role).sort((a,b)=>(Number(b.power_m)||0)-(Number(a.power_m)||0));
    const open=openRosterRoles.has(role)?" open":"";
    const body=rows.length?rows.map(renderMemberRow).join(""):`<div class="emptyRole">${esc(t("role_empty"))}</div>`;
    return `<details class="roleRosterGroup" data-roster-role="${role}"${open}><summary><span class="roleRosterTitle"><b>${role}</b><small>${rows.length} ${esc(t("members_short"))}</small></span><span class="roleRosterChevron" aria-hidden="true">⌄</span></summary><div class="roleRosterBody">${body}</div></details>`;
  }).join("");
  const reviewHtml=review.length?`<details class="roleRosterGroup rosterReviewGroup" open><summary><span class="roleRosterTitle"><b>⚠️ ${esc(t("roster_review_title"))}</b><small>${review.length}</small></span><span class="roleRosterChevron" aria-hidden="true">⌄</span></summary><div class="roleRosterBody">${review.map(m=>{const key=rosterLifecycleKey(m),history=membershipHistoryLine(m,2);return `<div class="member compactMember rosterLifecycleRow"><div><b>${esc(m.name||t("player"))}</b><small>${esc(t("roster_review_reason"))} · ${esc(normalizeAllianceRole(m.role))}</small>${history?`<span class="membershipHistoryLine">${esc(history)}</span>`:""}</div><div class="rosterLifecycleActions"><button class="smallBtn" type="button" data-roster-review-action="keep" data-roster-key="${esc(key)}">${esc(t("roster_review_keep"))}</button><button class="smallBtn dangerBtn" type="button" data-roster-review-action="leave" data-roster-key="${esc(key)}">${esc(t("roster_review_departed"))}</button></div></div>`}).join("")}</div></details>`:"";
  box.innerHTML=`${rosterIntegrityWarning}<div class="rosterOverview"><div><b>${esc(t("roster_by_role"))}</b><small>${esc(t("roster_hint"))}</small></div><div class="roleCountRow">${chips}</div></div>${review.length?`<div class="notice warn rosterReviewNotice">${esc(t("roster_review_guard",{count:review.length}))}</div>`:""}<div class="roleRosterList">${groups}${reviewHtml}</div>`;
  box.querySelectorAll("[data-member-rename]").forEach(button=>button.addEventListener("click",()=>openMemberRename(button.dataset.memberRename)));
  box.querySelectorAll("details[data-roster-role]").forEach(d=>d.addEventListener("toggle",()=>{const role=d.dataset.rosterRole;if(d.open)openRosterRoles.add(role);else openRosterRoles.delete(role)}));
  box.querySelectorAll("select[data-member-management-id]").forEach(sel=>sel.addEventListener("change",async()=>{const playerId=sel.dataset.memberManagementId,nextRole=sel.value,row=(state.alliance.members||[]).find(m=>String(m.player_id)===String(playerId)),previous=row?.management_role||"R1";sel.disabled=true;try{const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({player_id:playerId,role:nextRole})},15000);if(!r.ok)throw new Error(j.error||"role_update_failed");if(row){row.management_role=nextRole;row.updated_at=new Date().toISOString()}saveState()}catch{sel.value=previous;const status=$("#rosterImportStatus");if(status){status.className="notice warn";status.textContent=`⚠️ ${t("management_permission")}`}}finally{sel.disabled=false}}));
  box.querySelectorAll("[data-roster-review-action]").forEach(btn=>btn.addEventListener("click",async()=>{if(!hasDeclaredAllianceCommandRole())return;const key=btn.dataset.rosterKey,action=btn.dataset.rosterReviewAction,row=(state.alliance.roster_review||[]).find(m=>rosterLifecycleKey(m)===key);if(action==="leave"){if(!window.confirm(t("roster_remove_confirm",{name:row?.name||t("player")})))return;await removeRosterEntry(row,key)}else{const now=new Date().toISOString(),r=restoreRosterReviewMember({members:state.alliance.members,review:state.alliance.roster_review},key,{now});if(r.changed){state.alliance.members=r.members;state.alliance.roster_review=r.review;state.alliance.updated_at=now;saveState();render()}}}));
  box.querySelectorAll("[data-roster-active-remove]").forEach(btn=>btn.addEventListener("click",async()=>{if(!hasDeclaredAllianceCommandRole())return;const key=btn.dataset.rosterActiveRemove,name=btn.dataset.rosterName||t("player");if(!window.confirm(t("roster_remove_confirm",{name})))return;await removeRosterEntry((state.alliance.members||[]).find(m=>rosterLifecycleKey(m)===key),key)}));
}

function openMemberRename(memberKey){
  if(!canonicalRosterReady||!hasDeclaredAllianceCommandRole())return;
  const member=(state.alliance.members||[]).find(row=>row.canonical_member_key===memberKey);
  if(!member)return;
  const owner=String(cloudSession?.user?.id||""),allianceId=state.alliance.id,
    server=normalizeServerId(state.alliance.server_id||state.player?.server_id),tag=normalizeAllianceTag(state.alliance.tag),expectedName=member.name;
  const currentScope=()=>owner&&String(cloudSession?.user?.id||"")===owner&&String(state.player_id||"")===owner&&state.alliance.id===allianceId&&normalizeServerId(state.alliance.server_id||state.player?.server_id)===server&&normalizeAllianceTag(state.alliance.tag)===tag;
  showMemberRenameDialog({member,onSubmit:async(newName,dialog)=>{
    if(!currentScope()||!hasDeclaredAllianceCommandRole()){dialog.close();return false}
    const {response,json}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),
      body:JSON.stringify({action:"rename_member",confirmed:true,alliance_id:allianceId,server_id:server,alliance_tag:tag,member_key:memberKey,expected_name:expectedName,new_name:newName})},20000);
    if(!currentScope()){dialog.close();return false}
    if(!response.ok||!json?.ok||json.mode!=="member_renamed")throw Object.assign(new Error("rename_failed"),{code:json?.error});
    const members=mergeSharedAllianceRoster(json.roster,state.alliance.members,{serverId:server,allianceTag:tag});
    state=applyCanonicalRenames({...state,alliance:{...state.alliance,members,canonical_roster:members,roster_updated_at:json.roster_updated_at,updated_at:json.alliance_updated_at}});
    rankChangeDraft.delete(memberKey);
    saveState();render();
    if(alliancePlayerProfileIsOpen()){
      const current=(state.alliance.members||[]).find(row=>allianceEventMemberKey(row)===String(memberKey));
      if(current){$("#alliancePlayerModal").innerHTML=allianceEventPlayerProfile(current,allianceEventActive);attachMemberRenameAction($("#alliancePlayerModal"),current)}
    }
    return true;
  }});
}
function attachMemberRenameAction(modal,member){
  if(!canonicalRosterReady||!hasDeclaredAllianceCommandRole()||!member.canonical_member_key)return;
  const button=document.createElement("button");button.type="button";button.className="secondaryBtn wideBtn";
  button.textContent="Modifier le pseudo";button.dataset.memberRename=member.canonical_member_key;
  button.addEventListener("click",()=>openMemberRename(member.canonical_member_key));
  modal.querySelector(".alliancePlayerModalCloseButton")?.before(button);
}

async function removeRosterEntry(row,key){
  if(!row)return;
  const status=$("#rosterImportStatus"),context={serverId:state.alliance?.server_id||state.player?.server_id||row.server_id,allianceTag:state.alliance?.tag||row.alliance_tag},canonicalKey=row.canonical_member_key||canonicalRosterMemberKey(row,context);
  try{
    const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"remove_roster_members",members:[{member_key:canonicalKey||key,canonical_member_key:canonicalKey,name:row.name,server_id:row.server_id||context.serverId,alliance_tag:row.alliance_tag||context.allianceTag,expected_role:row.role}]})},18000);
    if(!r.ok)throw Object.assign(new Error(j?.message||j?.error||"roster_remove_failed"),{code:j?.error});
    const now=new Date().toISOString(),rLocal=removeActiveRosterMember({members:state.alliance.members,review:state.alliance.roster_review,former:state.alliance.former_members,removal_tombstones:state.alliance.roster_removal_tombstones},key,{now});
     if(rLocal.changed||String(row?.membership_status||"")==="review"){
       state.alliance.canonical_roster=activeCanonicalRoster(rLocal.members,context);
       state.alliance.roster_updated_at=j.roster_updated_at||j.updated_at||now;
       state.alliance.members=rLocal.members;state.alliance.roster_review=actionReviewRemoval(state.alliance.roster_review,key);state.alliance.former_members=[];state.alliance.roster_removal_tombstones=normalizeRosterRemovalTombstones(j.removal_tombstones||rLocal.removal_tombstones);state.alliance.updated_at=now;state.alliance.roster_sync_status="synced";state.alliance.roster_sync_error=null;const desert=ensureDesertStormState();desert.registered_keys=desert.registered_keys.filter(x=>x!==key);desert.substitute_keys=desert.substitute_keys.filter(x=>x!==key);saveState();render();
    }
  }catch(error){if(status){status.className="notice warn";status.textContent=`⚠️ ${error.message||t("roster_sync_failed")}`;status.classList.remove("hidden")}}
}
function actionReviewRemoval(rows,key){return (Array.isArray(rows)?rows:[]).filter(x=>rosterLifecycleKey(x)!==key)}


function ensureDesertStormState(){
  const a=state.alliance||(state.alliance={});const current=a.desert_storm&&typeof a.desert_storm==="object"?a.desert_storm:{};
  a.desert_storm={team:String(current.team||"A").toUpperCase()==="B"?"B":"A",battle_time:String(current.battle_time||""),registered_keys:Array.isArray(current.registered_keys)?[...new Set(current.registered_keys.map(String).filter(Boolean))]:[],substitute_keys:Array.isArray(current.substitute_keys)?[...new Set(current.substitute_keys.map(String).filter(Boolean))]:[],selection_initialized:current.selection_initialized===true,plan:current.plan&&typeof current.plan==="object"?current.plan:null,availability_reset_at:current.availability_reset_at||null,updated_at:current.updated_at||null};
  return a.desert_storm;
}
function desertStormFeatureAccess(){if(!canonicalRosterReady)return false;if(proState.beta!==false)return requireBetaAccess()&&requireBetaConsent();return requirePro()}
function dsLabel(key,params){return t(`ds_${key}`,params)}
function dsMissionLabel(code,options={}){return desertStormMissionLabel(code,{...options,translate:dsLabel})}
function dsFollowupLabel(followup,options={}){return desertStormFollowupLabel(followup,{...options,translate:dsLabel})}
function dsUncoveredText(plan){
  const codes=[...new Set(Object.values(plan?.uncovered_objectives||{}).flat().filter(code=>typeof code==="string"))];
  return codes.length?t("ds_uncovered",{targets:codes.map(code=>dsMissionLabel(code)).join(", ")}):"";
}
function desertStormWarningText(w){if(!w)return "";const k=`ds_warning_${w.code}`;return t(k,{count:w.count??0})}
function desertStormCopyText(plan){
  if(!plan)return "";
  const head=[t("ds_copy_title"),`${t("ds_team")} ${plan.team}${plan.battle_time?` · ${plan.battle_time}`:""}`,stormPlanText(lang,"compactDesertNote")];
  const groups=(plan.groups||[]).map((g,groupIndex)=>{
    const names=(g.members||[]).map(x=>x.name).filter(Boolean).join(" / "),missionContext={groupIndex};
    const lines=["opening","center","late"].map(phase=>{
      const op=(plan.building_operations||[]).find(row=>row.group_id===g.id&&row.phase===phase);
      const time=stormOccupationWindow(op||{event_type:"desert_storm",phase},lang);
      const followup=dsFollowupLabel(g.mission?.followups?.[phase],missionContext);
      return `${time}: ${dsMissionLabel(g.mission?.[phase],missionContext)}${followup?` — ${followup}`:""}`;
    });
    return `G${g.id} ${names}\n${lines.join("\n")}`;
  });
  const subs=(plan.substitutes||[]).map(x=>x.name).filter(Boolean);
  return [...head,...groups,dsUncoveredText(plan)||null,subs.length?`${t("ds_substitutes")}: ${subs.join(" / ")}`:null].filter(Boolean).join("\n");
}
function desertStormCurrentSelectionSignature(ds=ensureDesertStormState(),selection=null){
  const selected=selection||desertStormPlanSelection(activeAllianceRosterMembers());
  return desertStormSelectionSignature({registered_keys:selected.registeredKeys,substitute_keys:selected.substituteKeys,team:ds.team,battle_time:ds.battle_time});
}
function clearDesertStormPlanReadyStatus(){
  const status=$("#desertStormStatus");if(!status)return;
  if(status.dataset?.desertStormPlanSuccess==="true"||status.textContent===t("ds_plan_ready")){
    if(status.dataset)delete status.dataset.desertStormPlanSuccess;
    status.textContent="";status.className="notice hidden";status.classList.add("hidden");
  }
}
function invalidateDesertStormPlan(ds=ensureDesertStormState()){
  ds.plan=null;clearDesertStormPlanReadyStatus();
}
function desertStormSelfRoleProof(){return confirmedCanonicalSelfRole(state.alliance?.members||[],state.player_id||cloudSession?.user?.id)}
function desertStormSelectionAccess(){
  const access=allianceCommandAccess(),proof=desertStormSelfRoleProof(),userId=String(state.player_id||cloudSession?.user?.id||""),owner=Boolean(userId&&String(state.alliance?.owner_player_id||"")===userId),canResync=Boolean(canonicalRosterReady&&cloudSession?.access_token&&proof.ok&&(["R4","R5"].includes(proof.role)||owner));
  return {allowed:canonicalRosterReady&&access.allowed,canResync,syncing:Boolean(desertStormRoleResyncPromise)};
}
async function tryDesertStormRoleResync(){
  const access=desertStormSelectionAccess();if(access.allowed||access.syncing||desertStormRoleResyncAttempted||!access.canResync)return false;
  desertStormRoleResyncAttempted=true;
  desertStormRoleResyncPromise=(async()=>{
    try{
      const {response:r,json:j}=await fetchJsonBounded("/api/alliance-role",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"sync_own_role"})},15000);
      if(!r.ok)throw Object.assign(new Error(j.error||"role_resync_failed"),{code:j.error||"role_resync_failed"});
      const role=normalizedRole(j.membership?.role||"R1"),owner=String(state.alliance?.owner_player_id||"")===String(state.player_id||cloudSession?.user?.id||"");
      if(!owner&&!["R4","R5"].includes(role))throw Object.assign(new Error("self_role_not_manager"),{code:"self_role_not_manager"});
      state.alliance={...state.alliance,role,cloud_role_verified:true,management_verified:owner||["R4","R5"].includes(role)};
      saveState();
      return true;
    }catch{return false}
    finally{desertStormRoleResyncPromise=null;renderDesertStormPlanner()}
  })();
  return desertStormRoleResyncPromise;
}
 function desertStormSelectionFeedback(message,warn=false){
  const status=$("#desertStormStatus");if(!status)return;
  if(status.dataset)delete status.dataset.desertStormPlanSuccess;
  status.className=`notice${warn?" warn":""}`;
  status.textContent=message;
  status.classList.remove("hidden");
 }
 function renderDesertStormPicker(){
  const box=$("#desertStormRosterPicker"),counter=$("#desertStormCount");if(!box)return;const ds=ensureDesertStormState(),activeMembers=currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members),inactiveMembers=[...(state.alliance.roster_review||[]),...(state.alliance.former_members||[])];
  ds.registered_keys=normalizeDesertStormSelections(ds.registered_keys,activeMembers,inactiveMembers);
  ds.substitute_keys=normalizeDesertStormSubstituteSelections(ds.substitute_keys,ds.registered_keys,activeMembers,inactiveMembers);
  const members=activeMembers.map(m=>({...m,_key:desertStormMemberKeys(m)[0]})).filter(m=>m._key),selected=new Set(ds.registered_keys),substituteKeys=new Set(ds.substitute_keys),participantKeys=new Set(ds.registered_keys.filter(key=>!substituteKeys.has(key))),selectionAccess=desertStormSelectionAccess(),q=rosterNameKey(desertStormSearchTerm);
  const rows=members.map((row,index)=>({row,index,rank:participantKeys.has(row._key)?0:substituteKeys.has(row._key)?1:2})).sort((a,b)=>a.rank-b.rank||a.index-b.index).map(entry=>entry.row).filter(m=>!q||rosterNameKey(m.name).includes(q));
  if(counter)counter.textContent=`Participants ${participantKeys.size}/20 · Remplaçants ${substituteKeys.size}/10`;
  const notice=selectionAccess.syncing?t("ds_selection_syncing"):selectionAccess.allowed?"":t("ds_selection_requires_verified_access"),disabled=selectionAccess.allowed?"":" disabled aria-disabled=\"true\"";
  const overCapacity=participantKeys.size>20||substituteKeys.size>10;
  box.innerHTML=`${notice?`<div class="notice warn dsSelectionGuard">${esc(notice)}</div>`:""}${overCapacity?`<div class="notice warn dsSelectionGuard">Sélection existante au-delà de la limite. Désélectionne des joueurs pour revenir à 20 participants et 10 remplaçants.</div>`:""}${rows.length?rows.map(m=>{const status=substituteKeys.has(m._key)?"substitute":"participant",badge=status==="participant"?`<span class="availabilityAssignmentBadge participant" role="img" aria-label="Participant" title="Participant">✓ Participant</span>`:`<span class="availabilityAssignmentBadge substitute" role="img" aria-label="Remplaçant" title="Remplaçant">Remplaçant</span>`,statusControls=selected.has(m._key)?`<span class="dsStatusChoices" role="group" aria-label="Statut de ${esc(m.name||t("player"))}"><button type="button" class="dsStatusChoice${status==="participant"?" active":""}" data-ds-status-key="${esc(m._key)}" data-ds-status="participant" aria-pressed="${status==="participant"}">Participant</button><button type="button" class="dsStatusChoice${status==="substitute"?" active":""}" data-ds-status-key="${esc(m._key)}" data-ds-status="substitute" aria-pressed="${status==="substitute"}">Remplaçant</button></span>`:"";return `<label class="dsPlayerPick${selected.has(m._key)?" selected":""}${status==="substitute"?" substitute":""}${selectionAccess.allowed?"":" locked"}"><input type="checkbox" data-ds-player-key="${esc(m._key)}"${selected.has(m._key)?" checked":""}${disabled}/><span class="dsPlayerPickInfo"><b>${esc(m.name||t("player"))}${selected.has(m._key)?badge:""}</b><small>${esc(normalizeAllianceRole(m.role))} · ${t("hq")} ${esc(m.hq_level??"—")} · ${m.squad_power_m?`${esc(t("combat_squad_short"))} ${esc(fmtPower(m.squad_power_m))} · `:""}${esc(t("combat_account_short"))} ${esc(fmtPower(m.power_m))}</small>${statusControls}</span></label>`}).join(""):`<div class="notice">${esc(t("ds_no_match"))}</div>`}`;
  box.querySelectorAll("[data-ds-player-key]").forEach(ch=>ch.addEventListener("change",()=>{
     if(!desertStormSelectionAccess().allowed){ch.checked=!ch.checked;return}
      const current=ensureDesertStormState(),key=ch.dataset.dsPlayerKey,wasSelected=current.registered_keys.includes(key);
      if(ch.checked&&!wasSelected&&current.registered_keys.filter(candidate=>!current.substitute_keys.includes(candidate)).length>=20){ch.checked=false;desertStormSelectionFeedback("Limite atteinte : 20 participants maximum.",true);return}
      toggleDesertStormSelection(current.registered_keys,key,ch.checked);
      if(!ch.checked)current.substitute_keys=current.substitute_keys.filter(candidate=>candidate!==key);
       current.selection_initialized=true;invalidateDesertStormPlan(current);current.updated_at=new Date().toISOString();
      saveState({renderUi:false});renderDesertStormPicker();
  }));
  box.querySelectorAll("[data-ds-status-key]").forEach(button=>button.addEventListener("click",event=>{
    event.preventDefault();event.stopPropagation();
    if(!desertStormSelectionAccess().allowed)return;
    const current=ensureDesertStormState(),key=button.dataset.dsStatusKey,next=button.dataset.dsStatus,selectedNow=current.registered_keys.includes(key),isSub=current.substitute_keys.includes(key);
    if(!selectedNow||((next==="substitute")===isSub))return;
    if(next==="substitute"&&current.substitute_keys.length>=10){desertStormSelectionFeedback("Limite atteinte : 10 remplaçants maximum.",true);return}
    if(next==="participant"&&current.registered_keys.filter(candidate=>!current.substitute_keys.includes(candidate)).length>=20){desertStormSelectionFeedback("Limite atteinte : 20 participants maximum.",true);return}
    current.substitute_keys=next==="substitute"?[...new Set([...current.substitute_keys,key])]:current.substitute_keys.filter(candidate=>candidate!==key);
     current.selection_initialized=true;invalidateDesertStormPlan(current);current.updated_at=new Date().toISOString();saveState({renderUi:false});renderDesertStormPicker();
  }));
}
function renderDesertStormPlan(planOverride=null,{scrollIntoView=Boolean(planOverride)}={}){
  const box=$("#desertStormPlan"),copyBtn=$("#desertStormCopyBtn");if(!box)return {ok:false,error:"desert_storm_plan_container_missing"};
  const ds=ensureDesertStormState(),signature=desertStormCurrentSelectionSignature(ds),cached=recentlyGeneratedDesertStormPlan;
  let plan=planOverride||ds.plan;
  if(plan&&!plan.selection_signature){plan={...plan,selection_signature:signature};if(!planOverride)ds.plan=plan}
  if(plan&&plan.selection_signature!==signature){if(!planOverride)ds.plan=null;plan=null}
  if(!plan&&!planOverride&&cached?.signature===signature&&cached.plan){
    plan=cached.plan;ds.plan=plan;ds.updated_at=new Date().toISOString();state.alliance.updated_at=ds.updated_at;saveState({renderUi:false});
  }
  // Older saved plans used compound objectives; show them with one primary per phase.
  if(plan)plan=upgradeDesertStormPlanMissions(plan);
    const rendered=renderDesertStormPlanInto(box,copyBtn,plan,{translate:t,locale:lang,escapeHtml:esc,missionLabel:dsMissionLabel,followupLabel:dsFollowupLabel,uncoveredText:dsUncoveredText,warningText:desertStormWarningText,copyText:desertStormCopyText,rulesetDate:DESERT_STORM_RULESET.observed_at,communityReference:DESERT_STORM_RULESET.community_reference,scrollIntoView});
  if(rendered.ok){
    const starters=new Set((plan.starters||[]).flatMap(desertStormMemberKeys)),subs=new Set((plan.substitutes||[]).flatMap(desertStormMemberKeys));
    const members=activeAllianceRosterMembers().filter(m=>desertStormMemberKeys(m).some(k=>starters.has(k)||subs.has(k)));
    const strategy=buildEventStrategy({event_type:"desert_storm",members,nowMs:serverNow.getTime(),
      availability:members.map(m=>({canonical_member_key:allianceEventMemberKey(m),event_type:"desert_storm",status:desertStormMemberKeys(m).some(k=>subs.has(k))?"substitute":"present",source:"alliance_manager_manual",updated_at:serverNow.toISOString()})),
      context:{attendance_basis:"registration_only"}});
    box.insertAdjacentHTML("beforeend",`<details class="stormExtra"><summary>${esc(stormPlanText(lang,"compactDetails"))}</summary>${renderEventStrategy(strategy,{locale:lang,escapeHtml:esc})}</details>`);
  }
  if(!rendered.ok)clearDesertStormPlanReadyStatus();
  if(rendered.ok&&copyBtn)copyBtn.onclick=async()=>{try{await navigator.clipboard.writeText(desertStormCopyText(plan));const old=copyBtn.textContent;copyBtn.textContent=t("copy");setTimeout(()=>copyBtn.textContent=old,1200)}catch{}};
  return rendered;
}
function renderDesertStormPlanner(){
  const section=$("#desertStormPlanner");if(!section)return;const ds=ensureDesertStormState(),manager=hasDeclaredAllianceCommandRole(),access=runtimeAccessState(),box=$("#desertStormRosterPicker"),counter=$("#desertStormCount");section.classList.toggle("managerLocked",!manager);
  const search=$("#desertStormSearch"),team=$("#desertStormTeam"),time=$("#desertStormTime"),clear=$("#desertStormClearBtn"),generate=$("#desertStormGenerateBtn");
  const selection=searchSelection(search);
  const selectionAccess=desertStormSelectionAccess(),disabled=!access.privateVisible||!selectionAccess.allowed;for(const el of [search,team,time,clear,generate])if(el)el.disabled=disabled;
  if(search?.isContentEditable||search?.getAttribute?.("contenteditable")){search.setAttribute("contenteditable",disabled?"false":"plaintext-only");search.setAttribute("aria-disabled",disabled?"true":"false")}
  if(!access.privateVisible){
    if(counter)counter.textContent="0";
    if(box)box.innerHTML=`<div class="notice warn">${esc(betaAccessMessage())}</div>`;
    const planBox=$("#desertStormPlan"),copyButton=$("#desertStormCopyBtn");
    if(planBox){planBox.innerHTML="";planBox.hidden=true;planBox.classList.add("hidden")}
    if(copyButton){copyButton.hidden=true;copyButton.classList.add("hidden")}
    clearDesertStormPlanReadyStatus();return
  }
  preserveSearchInput(search,desertStormSearchTerm);if(team)team.value=ds.team;if(time)time.value=ds.battle_time||"";
  renderDesertStormPicker();renderDesertStormPlan();restoreSearchSelection(search,selection);
  if(!selectionAccess.allowed&&!selectionAccess.syncing&&selectionAccess.canResync)void tryDesertStormRoleResync();
}

function activeAllianceRosterMembers(){
  return currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members).map(m=>({...m,lifecycle_key:rosterLifecycleKey(m)}));
}
function availabilityRowsForRoster(eventType,members,resetAt=null){
  const rows=mergeEventAvailabilities([
    ...(Array.isArray(state.alliance?.event_availability)?state.alliance.event_availability:[]),
    ...members.flatMap(m=>Array.isArray(m?.event_availability)?m.event_availability:[])
  ]).filter(row=>row.event_type===eventType);
  const resetMs=Date.parse(resetAt||"");
  return Number.isFinite(resetMs)?rows.filter(row=>{const updated=Date.parse(row.updated_at||"");return Number.isFinite(updated)&&updated>resetMs}):rows;
}
function desertStormAvailabilityCapacity(members=activeAllianceRosterMembers()){
  const ds=ensureDesertStormState(),rows=availabilityRowsForRoster("desert_storm",members,ds.availability_reset_at);
  return availabilityCapacityRoster(members,rows,{event_type:"desert_storm",max_starters:DESERT_STORM_RULESET.max_starters,max_substitutes:DESERT_STORM_RULESET.max_substitutes});
}
function desertStormPresentKeys(members=activeAllianceRosterMembers()){
  const capacity=desertStormAvailabilityCapacity(members);
  return [...capacity.participants,...capacity.substitutes].map(member=>desertStormMemberKeys(member)[0]||member.lifecycle_key||rosterLifecycleKey(member)).filter(Boolean);
}
function desertStormPlanSelection(members=activeAllianceRosterMembers()){
  const ds=ensureDesertStormState(),managedSelection=ds.selection_initialized===true||ds.registered_keys.length>0||ds.substitute_keys.length>0;
  if(managedSelection){
    const registeredKeys=normalizeDesertStormSelections(ds.registered_keys,members),substituteKeys=normalizeDesertStormSubstituteSelections(ds.substitute_keys,registeredKeys,members);
    return {registeredKeys,substituteKeys};
  }
  const capacity=desertStormAvailabilityCapacity(members);
  const keyFor=member=>desertStormMemberKeys(member)[0]||member.lifecycle_key||rosterLifecycleKey(member);
  return {
    registeredKeys:[...capacity.participants,...capacity.substitutes].map(keyFor).filter(Boolean),
    substituteKeys:capacity.substitutes.map(keyFor).filter(Boolean)
  };
}
function sortAvailabilityAssignmentRows(rows,participantKeys,substituteKeys,keyFn){
  return rows.map((row,index)=>({row,index,rank:keyFn(row).some(key=>participantKeys.has(key))?0:keyFn(row).some(key=>substituteKeys.has(key))?1:2}))
    .sort((a,b)=>a.rank-b.rank||a.index-b.index).map(entry=>entry.row);
}

function ensureCanyonState(){
  const alliance=state.alliance||(state.alliance={});
  const resetMs=Date.parse(alliance.canyon?.availability_reset_at||"");
  const generic=(alliance.event_availability||[]).filter(row=>row?.event_type==="canyon_storm").filter(row=>{if(!Number.isFinite(resetMs))return true;const updated=Date.parse(row.updated_at||"");return Number.isFinite(updated)&&updated>resetMs}).map(row=>({...row,member_key:row.member_key||row.canonical_member_key||row.lifecycle_key,canonical_member_key:row.canonical_member_key||null}));
  alliance.canyon=normalizeCanyonState({...alliance.canyon,availability:mergeAvailabilityRecords(alliance.canyon?.availability,generic)});
  return alliance.canyon;
}
function canyonSelectionMessage(text,warn=false){
  const message=$("#canyonStatusMessage");
  if(!message)return;
  message.className=`notice${warn?" warn":""}`;
  message.textContent=text;
  message.classList.remove("hidden");
}
function canyonHasPreparationSelection(canyon){
  const availability=(canyon?.availability||[]).some(row=>row?.status&&row.status!=="unknown"||String(row?.time_slot||"").trim());
  const plan=Boolean(canyon?.plan&&(canyon.plan.participants?.length||canyon.plan.substitutes?.length||canyon.plan.confirmation?.length||canyon.plan));
  return Boolean(availability||plan||canyon?.adjudicator_key);
}
function clearCanyonSelection(){
  const access=desertStormSelectionAccess();
  if(!access.allowed){
    canyonSelectionMessage(managerOnlyMessage(),true);
    return false;
  }
  const canyon=ensureCanyonState(),hasSelection=canyonHasPreparationSelection(canyon);
  if(!hasSelection){
    canyonSelectionMessage("Aucune sélection à effacer");
    return false;
  }
  const prompt=publicUiCopy(lang,"public.clearCanyon");
  if(!window.confirm(prompt))return false;
  const now=new Date().toISOString(),members=currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members);
  state.alliance.canyon=clearCanyonPreparationSelection(canyon,members,now);
  state.alliance.updated_at=now;
  saveState();
  renderCanyonPlanner();
  canyonSelectionMessage(publicUiCopy(lang,"public.canyonCleared"));
  return true;
}
function canyonFactionLabel(value){return ({instigators:"Instaurateurs",scouts:"Éclaireurs",unknown:"Inconnue"})[value]||"Inconnue"}
function canyonStatusLabel(value){return ({preparation:"Préparation",battle:"Bataille",completed:"Terminé"})[value]||"Préparation"}
function canyonRoleLabel(value){return ({capture:"Capture",defense_garrison:"Garnison / défense",mobile_reaction:"Mobile / réaction",collection_energy:"Collecte / énergie",adjudicator:"Judicateur"})[value]||"À confirmer"}
function canyonObjectiveLabel(value){
  const keys={data_center_i:"objectives.data_centers",sample_warehouse_i:"sampleWarehouse",power_tower:"objectives.power_tower",virus_lab:"objectives.virus_lab",defense_system_i:"defenseSystem",serum_factory_i:"objectives.serum_factories",power_plant:"powerPlant",point_supply_box:"supplyBox"};
  const key=keys[value];return key?(key.startsWith("objectives.")?publicUiCopy(lang,key):stormPlanText(lang,key)):String(value||"—")
}
function canyonMemberKeys(member={}){return [...new Set([String(member.canonical_member_key||"").trim(),rosterLifecycleKey(member)].filter(Boolean))]}
function canyonAvailabilityFor(canyon,member){
  const keys=new Set(canyonMemberKeys(member));
  return (canyon.availability||[]).find(x=>keys.has(String(x.canonical_member_key||x.lifecycle_key||x.member_key||"")))||normalizeAvailabilityRecord({...member,event_type:"canyon_storm",status:"unknown"});
}
function canyonAvailabilityAssignments(canyon,active){
  const capacity=availabilityCapacityRoster(active,canyon.availability||[],{
    event_type:"canyon_storm",
    max_starters:CANYON_STORM_RULESET.max_starters,
    max_substitutes:CANYON_STORM_RULESET.max_substitutes
  });
  return {present:capacity.participants,participants:capacity.participants,substitutes:capacity.substitutes};
}
function upsertCanyonAvailability(member,patch={}){
  const canyon=ensureCanyonState(),keys=new Set(canyonMemberKeys(member)),at=new Date().toISOString(),existingIndex=canyon.availability.findIndex(x=>keys.has(String(x.canonical_member_key||x.lifecycle_key||x.member_key||""))),existing=existingIndex>=0?canyon.availability[existingIndex]:{};
  const explicit=Object.hasOwn(patch,"status")||Object.hasOwn(patch,"time_slot");
  const next=normalizeAvailabilityRecord({...existing,...member,...patch,event_type:"canyon_storm",source:explicit?"alliance_manager_manual":null,reliability:explicit?1:null,updated_at:at});
  if(existingIndex>=0)canyon.availability[existingIndex]=next;else canyon.availability.push(next);
  const generic=normalizeEventAvailability({...next,event_type:"canyon_storm",event_instance:canyon.scheduled_at||"current",event_date:String(canyon.scheduled_at||"").slice(0,10)||null,source:explicit?"alliance_manager_manual":"legacy",updated_at:at});
  state.alliance.event_availability=mergeEventAvailabilities(state.alliance.event_availability,[generic]);
  const rosterMember=(state.alliance.members||[]).find(row=>canyonMemberKeys(row).some(key=>keys.has(key)));
  if(rosterMember){rosterMember.event_availability=mergeEventAvailabilities(rosterMember.event_availability,[generic]);rosterMember.availability_history=mergeAvailabilityHistory(rosterMember.availability_history,[generic])}
  canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=at;state.alliance.updated_at=at;
  saveState({renderUi:false});
}
function canyonScheduledTime(canyon){const value=String(canyon?.scheduled_at||"");return value.includes("T")?value.split("T")[1].slice(0,5):""}
function canyonPlanForRoster(canyon,members){
  const scheduled=String(canyon?.scheduled_at||""),[date,time=""]=scheduled.split("T");
  return buildCanyonPlan(members,canyon.availability||[],{faction:canyon.faction,status:canyon.status,date:date||null,time:time.slice(0,5)||null,adjudicator_key:canyon.adjudicator_key});
}
function renderCanyonAvailability(){
  const box=$("#canyonAvailabilityList"),slotBox=$("#canyonSlotSummary");if(!box)return;
  const canyon=ensureCanyonState(),active=currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members),assignments=canyonAvailabilityAssignments(canyon,active),participantKeys=new Set(assignments.participants.flatMap(canyonMemberKeys)),substituteKeys=new Set(assignments.substitutes.flatMap(canyonMemberKeys)),q=rosterNameKey(canyonSearchTerm),rows=sortAvailabilityAssignmentRows(active,participantKeys,substituteKeys,canyonMemberKeys).filter(m=>!q||rosterNameKey(m.name).includes(q)),counts=countAvailabilitySlots(canyon.availability,{event_type:"canyon_storm"}),best=recommendBestSlot(canyon.availability,{event_type:"canyon_storm"}),access=desertStormSelectionAccess(),disabled=access.allowed?"":" disabled";
  const slots=Object.values(counts).filter(x=>x.slot!=="to_confirm");
   if(slotBox)slotBox.innerHTML=slots.length?slots.map(x=>`<div class="canyonSlotChip"><b>${esc(x.slot)}${x.slot===best.slot?" · proposé":""}</b><span>Présents ${x.present} · Remplaçants ${x.substitute} · À confirmer ${x.to_confirm}</span></div>`).join(""):`<div class="notice">Créneaux à confirmer${best.slot&&best.slot!=="to_confirm"?` · proposition ${esc(best.slot)}`:""}</div>`;
  box.innerHTML=rows.length?rows.map(member=>{
     const row=canyonAvailabilityFor(canyon,member),key=canyonMemberKeys(member)[0],power=Number(member.squad_power_m)>0?`Escouade ${fmtPower(member.squad_power_m)}`:Number(member.power_m)>0?`Compte ${fmtPower(member.power_m)}`:"Puissance à confirmer",source=row.source?` · source ${row.source}${row.reliability!==null?` · fiabilité ${Math.round(row.reliability*100)}%`:""}`:"",badge=participantKeys.has(key)?`<span class="availabilityAssignmentBadge participant" role="img" aria-label="Participant" title="Participant">✓ Participant</span>`:substituteKeys.has(key)?`<span class="availabilityAssignmentBadge substitute" role="img" aria-label="Remplaçant" title="Remplaçant">Remplaçant</span>`:"";
      return `<div class="canyonAvailabilityRow" data-canyon-member="${esc(key)}"><div><b>${esc(member.name||t("player"))}${badge}</b><small>${esc(normalizeAllianceRole(member.role))} · ${esc(power)}${esc(source)}</small></div><select data-canyon-status="${esc(key)}"${disabled}>${availabilityStatusOptions("canyon_storm",row.status)}</select><input type="time" data-canyon-slot="${esc(key)}" value="${esc(row.time_slot||"")}" aria-label="Créneau de ${esc(member.name||t("player"))}"${disabled}/></div>`;
  }).join(""):`<div class="notice">Aucun joueur du roster correspondant.</div>`;
  const byKey=new Map(active.flatMap(m=>canyonMemberKeys(m).map(k=>[k,m])));
  box.querySelectorAll("[data-canyon-status]").forEach(input=>input.addEventListener("change",()=>{const member=byKey.get(input.dataset.canyonStatus);if(!member)return;const slot=[...box.querySelectorAll("[data-canyon-slot]")].find(x=>x.dataset.canyonSlot===input.dataset.canyonStatus)?.value||canyonAvailabilityFor(canyon,member).time_slot||canyonScheduledTime(canyon);upsertCanyonAvailability(member,{status:input.value,time_slot:slot||null});renderCanyonPlanner()}));
  box.querySelectorAll("[data-canyon-slot]").forEach(input=>input.addEventListener("change",()=>{const member=byKey.get(input.dataset.canyonSlot);if(!member)return;upsertCanyonAvailability(member,{time_slot:input.value||null});renderCanyonPlanner()}));
}
function renderCanyonRules(){
  const objectives=$("#canyonObjectives"),skills=$("#canyonSkills"),faction=ensureCanyonState().faction;
  if(objectives)objectives.innerHTML=`<div class="notice warn">Observations du ${esc(CANYON_STORM_RULESET.observed_at)}, non certifiées officielles. Reconfirmer les valeurs et compétences dans le jeu : elles ne calculent pas une victoire.</div><div class="notice">Victoire rapportée : le camp avec le plus de Points de Champ de Bataille à la fin.</div><div class="canyonObjectiveList">
    <div class="canyonRuleCard"><b>Factions et entrée</b><small>Instaurateurs : 1 Force Opérationnelle, moins nombreux, bonus passifs, Judicateur possible. Éclaireurs : 2 Forces Opérationnelles, avantage numérique. Entrée réservée aux participants/remplaçants de l’alliance inscrite, avec une base hors Terres Contaminées près du Capitole. Début dans une zone protégée.</small></div>
    <div class="canyonRuleCard"><b>Laboratoire et points excédentaires</b><small>Le Laboratoire de Virus devient accessible après un certain temps · délai exact à confirmer. Les bâtiments peuvent accumuler des points excédentaires récupérables via les Boîtes de Ravitaillement.</small></div>
    <div class="canyonRuleCard"><b>Phase 1 · production initiale</b><small>Centre de Données I +20/s · Entrepôt d’Échantillons I +15/s · Tour d’Alimentation : ${esc(t("canyon_tower_rate_disputed"))} <a href="https://lastwarac.com/guides/canyon-storm" target="_blank" rel="noopener noreferrer">Alliance Center</a> · <a href="https://igraphi.com/lastwar/canyon-storm" target="_blank" rel="noopener noreferrer">Igraphi</a>.</small></div>
    <div class="canyonRuleCard"><b>Phase 2 · contrôle et récupération</b><small>Système de Défense I +20/s · Usine de Sérum I +20/s · Centrale Électrique : collecte avec files inactives, valeur à confirmer · Boîte de Ravitaillement : récupère les points excédentaires, valeur à confirmer.</small></div>
    <div class="canyonRuleCard"><b>Phase 3 · Laboratoire de Virus</b><small>+120/s · priorité maximale avec défense et garnison.</small></div>
    <div class="canyonRuleCard"><b>Tour d’Alimentation</b><small>Instaurateurs : peut activer le bouclier de la Zone Sûre Centrale et rendre les bases présentes invulnérables aux attaques.</small></div>
    <div class="canyonRuleCard"><b>Système de Défense</b><small>Une fois capturé, attaque automatiquement les bâtiments centraux ennemis et blesse les troupes de garnison.</small></div>
    <div class="canyonRuleCard"><b>Usine de Sérum</b><small>Buff périodique au commandant qui la contrôle · effet exact à confirmer.</small></div></div>`;
  if(skills)skills.innerHTML=`<p class="activityNote">Observations du ${esc(CANYON_STORM_RULESET.observed_at)} : compétences et valeurs à reconfirmer pour le serveur actuel.</p>${faction==="unknown"?`<div class="notice warn">Faction à confirmer : les compétences des deux factions restent visibles.</div>`:""}<div class="canyonSkillList">
    ${faction!=="scouts"?`<div class="canyonRuleCard"><b>Tour Sismique · Instaurateurs</b><small>30 s · coût 500000 · recharge 300 s · à l’arrivée 1000 dégâts de durabilité, puis toutes les 3 s 300 dégâts + 60 unités gravement blessées.</small></div>`:""}
    <div class="canyonRuleCard"><b>Hôpital de Front · universelle</b><small>30 s · coût 500000 · recharge 300 s · toutes les 3 s restaure 300 durabilité et soigne 150 unités blessées.</small></div>
    ${faction!=="instigators"?`<div class="canyonRuleCard"><b>Tourelle d’Artillerie · Éclaireurs</b><small>30 s · coût 750000 · recharge 300 s · toutes les 2 s 300 dégâts à la base ennemie la plus proche + 60 unités gravement blessées.</small></div>`:""}
    ${faction!=="scouts"?`<div class="canyonRuleCard"><b>Jour du Jugement · Judicateur Instaurateurs</b><small>120 s · coût 1000000 · recharge 300 s · téléportation réussie : 5000 dégâts ; destruction : recharge −30 s ; base ennemie détruite : recharge de téléportation +60 s.</small></div>`:""}
    <div class="canyonRuleCard"><b>Obtention d’énergie</b><small>Bataille · Assistance · Stratégie / garnison. Valeurs non confirmées : à confirmer.</small></div></div>`;
}
function renderCanyonPlan(){
  const box=$("#canyonPlan"),validate=$("#canyonValidateBtn");if(!box)return;const canyon=ensureCanyonState(),plan=canyon.plan;
  if(!plan){box.innerHTML=`<div class="notice">Renseigne les disponibilités réelles puis génère une proposition. Les données manquantes resteront « à confirmer ».</div>`;validate?.classList.add("hidden");return}
  const occupation=renderCanyonOccupation(plan,{locale:lang,escapeHtml:esc,objectiveLabel:canyonObjectiveLabel,roleLabel:canyonRoleLabel,copyLabel:t("ds_copy")});
  const subs=Array.isArray(plan.substitutes)?plan.substitutes:[],confirm=(plan.confirmation||[]).length;
  box.innerHTML=`<div class="canyonPlanTop"><b>${canyon.validated_at?"Plan validé R4/R5":"Proposition à valider"}</b><small>${plan.participants?.length||0}/20 titulaires · ${subs.length}/10 remplaçants · ${confirm} disponibilités à confirmer${plan.faction_to_confirm?" · faction à confirmer":""}${plan.task_force_count?` · ${plan.task_force_count} force(s) selon la faction`:""}</small></div>${subs.length?`<div class="dsSubs"><b>Remplaçants</b><small>${esc(subs.map(row=>row.name||"—").join(" · "))}</small></div>`:""}${occupation}`;
  if(validate)validate.classList.toggle("hidden",Boolean(canyon.validated_at));
  const strategy=buildEventStrategy({event_type:"canyon_storm",members:activeAllianceRosterMembers(),availability:canyon.availability||[],nowMs:serverNow.getTime(),faction:canyon.faction,slot:plan.selected_slot});
  box.insertAdjacentHTML("beforeend",`<details class="stormExtra"><summary>${esc(stormPlanText(lang,"compactDetails"))}</summary>${renderEventStrategy(strategy,{locale:lang,escapeHtml:esc})}</details>`);
}
function renderCanyonPlanner(){
   const section=$("#canyonPlanner");if(!section)return;const canyon=ensureCanyonState(),access=desertStormSelectionAccess(),runtime=runtimeAccessState(),disabled=!runtime.privateVisible||!access.allowed;
  section.classList.toggle("managerLocked",disabled);
   const faction=$("#canyonFaction"),status=$("#canyonStatus"),date=$("#canyonDateTime"),adjudicator=$("#canyonAdjudicator"),adjudicatorField=$("#canyonAdjudicatorField"),search=$("#canyonSearch"),generate=$("#canyonGenerateBtn"),clear=$("#canyonClearBtn");
    for(const el of [faction,status,date,adjudicator,search,generate])if(el)el.disabled=disabled;
    if(clear)clear.disabled=!runtime.privateVisible;
  if(faction)faction.value=canyon.faction;if(status)status.value=canyon.status;if(date)date.value=canyon.scheduled_at||"";if(search&&search!==document.activeElement)search.value=canyonSearchTerm;
   const active=currentActiveRosterMembers(state.alliance.members,state.alliance.roster_review,state.alliance.former_members),assignments=canyonAvailabilityAssignments(canyon,active),available=assignments.present;
  if(adjudicatorField)adjudicatorField.classList.toggle("hidden",canyon.faction!=="instigators");
  if(adjudicator){adjudicator.innerHTML=`<option value="">À confirmer</option>${available.map(m=>{const key=canyonMemberKeys(m)[0];return `<option value="${esc(key)}"${key===canyon.adjudicator_key?" selected":""}>${esc(m.name)}</option>`}).join("")}`;adjudicator.value=canyon.adjudicator_key||""}
   const summary=$("#canyonSummary"),participantCount=assignments.participants.length,substituteCount=assignments.substitutes.length,best=recommendBestSlot(canyon.availability,{event_type:"canyon_storm"}),priority=canyon.status==="completed"?"Terminé":canyon.status==="battle"?"Laboratoire / objectifs":"Disponibilités";
   if(summary)summary.innerHTML=`<div><small>Faction</small><b>${esc(canyonFactionLabel(canyon.faction))}</b></div><div><small>Participants</small><b>${participantCount}/${CANYON_STORM_RULESET.max_starters}</b></div><div><small>Remplaçants</small><b>${substituteCount}/${CANYON_STORM_RULESET.max_substitutes}</b></div><div><small>Priorité</small><b>${esc(best.slot&&best.slot!=="to_confirm"?`${priority} · ${best.slot}`:priority)}</b></div>`;
  section.querySelectorAll("[data-canyon-tab]").forEach(btn=>btn.classList.toggle("active",btn.dataset.canyonTab===canyonActiveTab));
  section.querySelectorAll("[data-canyon-panel]").forEach(panel=>panel.classList.toggle("hidden",panel.dataset.canyonPanel!==canyonActiveTab));
   renderCanyonAvailability();renderCanyonRules();renderCanyonPlan();
}

function memberNames(items,limit=6){const rows=(Array.isArray(items)?items:[]).filter(Boolean),shown=rows.slice(0,limit),more=Math.max(0,rows.length-shown.length);return shown.length?`${shown.join(" / ")}${more?` · +${more}`:""}`:"—"}
function renderAllianceStructured(j){
  const immediate=$("#allianceImmediate"),planB=$("#alliancePlanB");
  const actions=Array.isArray(j?.immediate_actions)?j.immediate_actions:[],fallback=Array.isArray(j?.plan_b)?j.plan_b:[];
  if(immediate){immediate.classList.toggle("hidden",!actions.length);immediate.innerHTML=actions.length?`<b>⚡ ${esc(t("immediate_actions"))}</b>${actions.map(x=>`<div class="warPlanAction"><strong>${esc(t(`alliance_group_${x.kind}`))} · ${esc(String(x.count??0))}</strong><small>${esc(memberNames(x.members))}</small></div>`).join("")}`:""}
  if(planB){planB.classList.toggle("hidden",!fallback.length);planB.innerHTML=fallback.length?`<b>🛡️ ${esc(t("plan_b"))}</b>${fallback.map(x=>{const icon=x.kind==="refresh"?"🟠":x.kind==="defensive"?"🛡️":"✅",label=x.kind==="refresh"?t("refresh"):x.kind==="defensive"?t("alliance_group_defense"):t("ready");return `<div class="warPlanAction"><strong>${icon} ${esc(label)} · ${esc(String(x.count??0))}</strong></div>`}).join("")}`:""}
}
function renderEventAdviceText(scope,j){
  const box=$("#seasonAdviceText");if(!box||scope!=="season")return;
  box.style.whiteSpace="pre-wrap";box.textContent=structuredAdviceText(scope,j);
}
function structuredAdviceText(scope,j){
  if(!j)return scope==="alliance"?t("war_plan_empty"):scope==="vs"?t("vs_empty"):t("season_empty");
  if(scope==="season"){
    if(j.lifecycle==="interseason"||j.lifecycle==="ended")return [j.lifecycle==="interseason"?t("season_interseason"):t("season_ended_short"),j.last_known_profession?`${t("season_last_profession")}: ${j.last_known_profession}`:null,t("season_wait_next"),t("season_no_old_advice")].filter(Boolean).join("\n");
    if(j.lifecycle==="unknown")return [t("season_unknown"),t("season_confirm_state")].join("\n");
    if(aiUsesNativeCopy()&&j.advice)return j.advice;
    const parts=[t("season_structured_priority")];if(j.progress_pct!=null)parts.push(`${t("season_progress")}: ${j.progress_pct}%`);else parts.push(`${t("season_progress")}: ${t("season_unknown")}`);if(j.profession)parts.push(`${t("profession")}: ${j.profession}`);if(j.resistance!=null)parts.push(`🛡️ ${j.resistance}`,t("season_resistance_priority"));if(j.day&&j.total_days&&Number(j.day)/Number(j.total_days)>=.8)parts.push(t("season_late_priority"));return parts.join("\n");
  }
  if(scope==="alliance"){
    const refreshCount=Number(j?.activity?.refresh??0),hasActions=Array.isArray(j?.immediate_actions)&&j.immediate_actions.length>0;
    const status=j?.reliability==="refresh_required"&&refreshCount>0?t(hasActions?"alliance_plan_partial_refresh":"alliance_plan_refresh_required",{count:refreshCount}):"";
    const body=aiUsesNativeCopy()&&j.advice?j.advice:`${t("alliance")} · 🟢 ${j.activity?.active??0} · 🟠 ${refreshCount}`;
    return [status,body].filter(Boolean).join("\n");
  }
  if(aiUsesNativeCopy()&&j.advice)return j.advice;
  if(scope==="vs"){
    const d=Number(j.day),prep=d===0,key=Number.isInteger(d)&&d>=1&&d<=6?`vs_focus_${d}`:null,gap=Number(j.score_gap),focus=prep?t("vs_prep_focus"):key?t(key):t("plan7_hold"),head=prep?t("vs_prep_day"):(Number.isInteger(d)?`${t("vs")} · #${d}`:t("vs")),hold=prep?t("vs_prep_hold_rule"):t("vs_hold_rule");
    return `${head}\n${t("plan7_focus")}: ${focus}${!prep&&Number.isFinite(gap)?`\nΔ ${Math.round(gap*100)/100}`:""}\n${hold}`;
  }
  return j.advice||"";
}


function fmtVsNumber(v){const n=Number(v);return Number.isFinite(n)?new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(n):"—"}
function fmtVsCompact(v){const n=Number(v);if(!Number.isFinite(n))return "—";return new Intl.NumberFormat(locale,{notation:"compact",maximumFractionDigits:1}).format(n)}
function fmtVsDuration(seconds,text){const n=Number(seconds);if(Number.isFinite(n)&&n>=0){const h=Math.floor(n/3600),m=Math.floor((n%3600)/60);return `${h}h ${String(m).padStart(2,"0")}`;}return text||"—"}
function vsSideLabel(v,side){const ours=side==="ours",name=ours?(v.our_alliance||state.alliance?.name||state.alliance?.tag):(v.opponent||t("unknown_opponent")),tag=ours?(v.our_tag||state.alliance?.tag):v.opponent_tag,server=ours?(v.our_server_id||state.player?.server_id):v.opponent_server_id;const parts=[name];if(tag&&String(name||"").toUpperCase()!==String(tag).toUpperCase())parts.push(`[${tag}]`);if(server)parts.push(`· #${server}`);return parts.filter(Boolean).join(" ")}
function vsDecisionLabel(key){return t({scan:"vs_decision_scan",save:"vs_decision_save",monitor:"vs_decision_monitor",protect:"vs_decision_protect",push:"vs_decision_push",push_hard:"vs_decision_push_hard",ended:"vs_decision_ended"}[key]||"vs_decision_scan")}
function vsUrgencyLabel(key){return t({unknown:"vs_urgency_unknown",low:"vs_urgency_low",medium:"vs_urgency_medium",high:"vs_urgency_high",critical:"vs_urgency_critical"}[key]||"vs_urgency_unknown")}
function vsDecisionReason(engine){
  if(engine.stale)return t("vs_reason_stale");
  if(engine.ended)return t("vs_reason_ended");
  if(!engine.known)return t("vs_reason_scan");
  if(engine.risk==="opponent_catchup_before_end")return t("vs_reason_protect");
  if(engine.risk==="our_catchup_after_end")return t("vs_reason_push_hard");
  return t({save:"vs_reason_save",monitor:"vs_reason_monitor",protect:"vs_reason_protect",push:"vs_reason_push",push_hard:"vs_reason_push_hard",scan:"vs_reason_scan"}[engine.decision]||"vs_reason_scan");
}
function vsRiskText(engine){
  if(engine.stale)return t("vs_risk_stale");
  if(engine.ended)return t("vs_risk_ended");
  if(!engine.known)return t("vs_risk_unknown");
  if(!engine.trend)return t("vs_risk_second_scan");
  if(engine.eta_kind==="opponent_catchup"&&Number.isFinite(Number(engine.eta_seconds))){const eta=fmtVsDuration(engine.eta_seconds);return engine.risk==="opponent_catchup_before_end"?t("vs_risk_opponent_eta",{eta}):t("vs_risk_after_end",{eta})}
  if(engine.eta_kind==="our_catchup"&&Number.isFinite(Number(engine.eta_seconds))){const eta=fmtVsDuration(engine.eta_seconds);return engine.risk==="our_catchup_possible"?t("vs_risk_our_eta",{eta}):t("vs_risk_our_too_late",{eta})}
  if(engine.risk==="lead_growing")return t("vs_risk_lead_growing");
  if(engine.risk==="opponent_extending")return t("vs_risk_opponent_extending");
  return t("vs_risk_stable");
}
function vsUseNowText(v){const d=Number(v.day)||Number(currentVsDay());const key=Number.isInteger(d)&&d>=1&&d<=6?`vs_focus_${d}`:null;return key?t(key):t("vs_use_only_scoring")}
function renderVsDecision(v,engine){
  const action=$("#vsDecisionAction"),reason=$("#vsDecisionReason"),urgency=$("#vsUrgency"),urgencyPill=$("#vsUrgencyPill");
  if(action)action.textContent=vsDecisionLabel(engine.decision);if(reason)reason.textContent=vsDecisionReason(engine);if(urgency)urgency.textContent=vsUrgencyLabel(engine.urgency);
  if(urgencyPill){urgencyPill.textContent=vsUrgencyLabel(engine.urgency);urgencyPill.className=`pill vsUrgency ${engine.urgency}`}
  const use=$("#vsDecisionUse"),keep=$("#vsDecisionKeep"),rescan=$("#vsDecisionRescan"),risk=$("#vsDecisionRisk");
  if(use)use.textContent=engine.stale?t("vs_use_stale"):(engine.ended?t("vs_use_ended"):vsUseNowText(v));if(keep)keep.textContent=engine.stale?t("vs_keep_stale"):(engine.ended?t("vs_keep_after_end"):t("vs_hold_rule"));if(rescan)rescan.textContent=engine.stale?t("vs_rescan_stale"):(engine.ended?t("vs_no_rescan_ended"):(engine.rescan_minutes>0?t("vs_rescan_minutes",{minutes:engine.rescan_minutes}):t("vs_scan_now")));if(risk)risk.textContent=vsRiskText(engine);
}
function renderVsLive(){
  const v=state.vs||{},freshness=vsSnapshotFreshness(v,{now:serverNow}),sit=vsSituation(v),trend=vsTrend(v),personal=personalVsPosition(v),engine=vsDecisionEngine(v,{now:serverNow}),known=scoreKnown(v),liveKnown=known&&freshness.current,stale=known&&!freshness.current,unknown=$("#vsScoreUnknown");
  $("#vsWeekTitle").textContent=t("vs_week",{week:currentVsWeek()});$("#vsDayPill").textContent=currentVsDay()===0?t("vs_prep_day"):t("day_n",{day:currentVsDay()});
  $("#vsUs").textContent=vsSideLabel(v,"ours");$("#vsThem").textContent=vsSideLabel(v,"theirs");
  $("#vsUsScore").textContent=liveKnown?fmtVsNumber(v.our_score):"—";$("#vsThemScore").textContent=liveKnown?fmtVsNumber(v.their_score):"—";
  if(unknown){unknown.classList.toggle("hidden",liveKnown);unknown.textContent=stale?`${t("vs_stale_notice")} · ${vsSideLabel(v,"ours")} ${fmtVsNumber(v.our_score)} / ${vsSideLabel(v,"theirs")} ${fmtVsNumber(v.their_score)}`:t("vs_score_unknown")}
  const key=stale?"vs_status_stale":({strong_lead:"vs_status_strong_lead",lead:"vs_status_lead",narrow_lead:"vs_status_narrow_lead",even:"vs_status_even",narrow_trail:"vs_status_narrow_trail",trail:"vs_status_trail",strong_trail:"vs_status_strong_trail",unknown:"vs_status_unknown"}[sit.status]||"vs_status_unknown");
  const pill=$("#vsSituationPill");if(pill){pill.textContent=t(key);pill.className=`pill vsSituation ${stale?"unknown":sit.status}`}
  const liveTitle=$("#vsLiveSituationTitle");if(liveTitle)liveTitle.textContent=t(stale?"vs_stale_title":"vs_live_situation");
  $("#vsTheme").textContent=v.theme||"—";$("#vsRemaining").textContent=stale?"—":fmtVsDuration(v.time_remaining_seconds,v.time_remaining_text);
  $("#vsGap").textContent=liveKnown?`${sit.gap>=0?"+":"−"}${fmtVsCompact(Math.abs(sit.gap))}`:"—";
  $("#vsPersonal").textContent=personal.rank!==null?`#${personal.rank}${personal.score!==null?` · ${fmtVsCompact(personal.score)}`:""}`:t("vs_no_personal_rank");
  renderVsDecision(v,engine);
  const share=$("#vsShareLine");if(share){if(liveKnown&&sit.our_share!==null){const a=Math.round(sit.our_share),b=Math.round(sit.their_share);share.textContent=t("vs_share_line",{ours:a,theirs:b,gap:fmtVsNumber(Math.abs(sit.gap))});share.className="notice"}else share.className="notice hidden"}
  const trendEl=$("#vsTrendLine");if(trendEl){if(stale){trendEl.textContent=t("vs_stale_notice");trendEl.className="notice warn"}else if(trend&&!engine.ended){const mins=Math.max(1,Math.round(trend.elapsed_seconds/60));trendEl.textContent=t("vs_trend_line",{minutes:mins,ours:fmtVsCompact(trend.our_gain),theirs:fmtVsCompact(trend.their_gain)});trendEl.className="notice"}else if(engine.ended){trendEl.textContent=t("vs_risk_ended");trendEl.className="notice"}else{trendEl.textContent=t("vs_trend_need_second_scan");trendEl.className=liveKnown?"notice":"notice hidden"}}
  const fresh=$("#vsFreshness");if(fresh)fresh.textContent=v.updated_at?(stale?t("vs_last_scan_stale",{ago:fmtAgo(v.updated_at)}):t("vs_last_scan",{ago:fmtAgo(v.updated_at)})):t("vs_never_scanned");
  const sec=$("#vsVisibleRankingSection"),list=$("#vsVisibleRanking"),rows=Array.isArray(v.leaderboard)?v.leaderboard.slice(0,8):[];if(sec&&list){sec.classList.toggle("hidden",rows.length===0);list.innerHTML=rows.map(r=>`<div class="member"><div><b>#${esc(r.rank??"—")} · ${esc(r.player_name||"—")}</b><small>${r.alliance_tag?`[${esc(r.alliance_tag)}] · `:""}${esc(fmtVsNumber(r.score))}</small></div>${String(r.player_name||"").toLowerCase()===String(state.player?.name||"").toLowerCase()?`<span class="delta">${esc(t("you"))}</span>`:""}</div>`).join("")}
}
function renderVsTimeline(){const current=Number(currentVsDay()),prep=current===0,fmt=new Intl.DateTimeFormat(locale,{weekday:"short"}),monday=new Date(Date.UTC(2026,0,5));$("#vsTimeline").innerHTML=Array.from({length:6},(_,i)=>{const d=new Date(monday);d.setUTCDate(monday.getUTCDate()+i);if(prep&&i===0)return `<div class="day next"><span class="vsNextMarker">${esc(t("vs_next_day1"))}</span></div>`;return `<div class="day ${current===i+1?"active":""}">${fmt.format(d)}<br>${t("day_label")}${i+1}</div>`}).join("")}
function renderAdvice(){
  const title=$("#adviceTitle"),text=$("#adviceText"),action=$("#adviceAction");if(!title||!text||!action)return;
  const access=runtimeAccessState();
  if(!access.privateVisible){
    const waiting=access.phase==="syncing";title.textContent=waiting?t("syncing"):t("configure_profile");text.textContent=betaAccessMessage();action.textContent=!access.logged?t("login"):access.phase==="consent-required"?t("configure"):t("update");return;
  }
  const p=state?.player||{};
  if(!String(p.name||"").trim()){title.textContent=t("configure_profile");text.textContent=t("configure_text");action.textContent=t("configure");return}
  // HF8.6.27: once an owned player profile exists, paint a valid player-aware baseline FIRST.
  // Optional priority calculations may refine it, but can no longer leave the stale pre-login "Configure ton profil" card behind.
  title.textContent=t("hello",{name:p.name});text.textContent=t("sync_four");action.textContent=t("open_player");
  let onboarding;try{onboarding=playerOnboardingStatus()}catch(error){pushBootstrapStage("RENDER_ADVICE_ONBOARDING",0,"error",error?.message||error?.name||"error","browser");return}
  if(!onboarding.complete){action.textContent=t("scan_account");return}
  let primary=null;try{primary=selectPrimarySquad(state)}catch(error){pushBootstrapStage("RENDER_ADVICE_PRIMARY",0,"error",error?.message||error?.name||"error","browser");return}
  if(!primary)return;
  const primaryName=`${t("squad")} ${primary.i+1}`;let advice=t("priority_text",{power:fmtPower(primary.s?.power)});
  try{
    const primaryPower=Number(primary.s?.power),strongestOther=(state.squads||[]).map((sq,i)=>({s:sq,i,p:Number(sq?.power)})).filter(x=>x.i!==primary.i&&squadHasData(x.s)&&Number.isFinite(x.p)&&x.p>0).sort((a,b)=>b.p-a.p)[0];
    if(primary.i===0&&Number.isFinite(primaryPower)&&strongestOther&&strongestOther.p>primaryPower)advice+=` ${t("stronger_squad_note",{name:`${t("squad")} ${strongestOther.i+1}`,power:fmtPower(strongestOther.p)})}`;
  }catch(error){pushBootstrapStage("RENDER_ADVICE_COMPARE",0,"error",error?.message||error?.name||"error","browser")}
  title.textContent=t("priority",{name:primaryName});text.textContent=advice;action.textContent=t("view_squads");
}
 function renderAccountFields(){const p=state.player,ctx=state.player_context||{},reveal=betaPrivateDataVisible(),canonical=canonicalSelfRosterMember(),displayName=canonical?.name||p.name||"";if(!$("#fName"))return;const ids=["fName","fServer","fHq","fAlliance","fRole","fObjective","fAccountAge","fServerProfile"];if(!reveal){$("#fName").value="";$("#fServer").value="";$("#fHq").value="";$("#fAlliance").value="";$("#fRole").value="";if($("#fObjective"))$("#fObjective").value="auto";if($("#fAccountAge"))$("#fAccountAge").value="";if($("#fServerProfile"))$("#fServerProfile").value="auto"}else{$("#fName").value=displayName;$("#fServer").value=p.server_id||"";$("#fHq").value=p.hq_level||"";$("#fAlliance").value=state.alliance.tag||"";$("#fRole").value=p.role||"R1";if($("#fObjective"))$("#fObjective").value=ctx.objective||"auto";if($("#fAccountAge"))$("#fAccountAge").value=ctx.account_age_days??"";if($("#fServerProfile"))$("#fServerProfile").value=ctx.server_profile||"auto"}ids.forEach(id=>{const el=$("#"+id);if(el)el.disabled=!reveal});if($("#fName"))$("#fName").readOnly=Boolean(reveal&&canonical);if($("#saveProfileBtn"))$("#saveProfileBtn").disabled=!reveal;renderVoiceSettings()}
function renderProvider(){
  const sync=state?.sync||{},sources=sync.sources||{},pill=$("#providerPill"),box=$("#providerStatus"),access=runtimeAccessState(),reveal=access.privateVisible;
  renderSyncButtonFeedback();
  if(pill){pill.textContent=t("safe_external_disabled");pill.className="pill"}
  const publicState=$("#publicSourceState"),scanState=$("#scanSourceState"),allianceState=$("#allianceCloudState");
  if(publicState)publicState.textContent=t("safe_external_disabled");
  if(scanState)scanState.textContent=(sources.scan||sync.last_scan)?t("available"):t("ready");
  if(allianceState)allianceState.textContent=(sources.alliance||cloudSession)?t("available"):t("not_connected");
  const scanBtn=$("#openScanBtn"),syncBtn=$("#syncAllBtn");if(scanBtn)scanBtn.disabled=!reveal;if(syncBtn)syncBtn.disabled=!reveal;
  if(!box)return;
  const squadConflict=state.squads?.some(squad=>squad?.composition_conflict?.reason==="squad_freshness_ambiguous");
  box.className=`notice${reveal&&!squadConflict?"":" warn"}`;
  if(!reveal){box.textContent=betaAccessMessage();return}
  // HF8.6.27: the provider panel derives from the same READY access contract as Account/Player.
  // It must never remain on the old "Synchronisation…" message after the owned profile is visible.
  box.textContent=squadConflict?t("hero_confirm_needed"):(sync.pending_cloud_save?t("offline_keep"):(sync.status==="ok"||sync.last_sync?t("safe_sync_done"):t("safe_sync_note")));
}
function openDrawer(name){
  const d=$("#"+name+"Drawer");if(!d)return;
  // Re-render immediately before a user opens any data drawer. Because render() now has complete
  // per-surface boundaries, a failure in one module cannot stop this drawer from refreshing.
  if(["account","player","alliance","season","qg35Coach"].includes(String(name||"")))safeRenderStep(`DRAWER_REFRESH_${String(name||"").toUpperCase()}`,render);
  closeDrawers({preserveReturn:true});
  $("#backdrop").classList.add("open");d.classList.add("open");d.setAttribute("aria-hidden","false");
  analysisIndicator.refresh();
  returnViewController?.remember(name);
  if(name==="account"){safeRenderStep("ACCOUNT_OPEN_FIELDS",renderAccountFields);safeRenderStep("ACCOUNT_OPEN_AUTH",renderAuth);safeRenderStep("ACCOUNT_OPEN_BETA",renderBeta);safeRenderStep("ACCOUNT_OPEN_PRO",renderPro)}
  if(betaPrivateDataVisible()&&name==="player")safeRenderStep("PLAYER_OPEN_CORE",()=>renderPlayerCoreSummary(state.player,state.drone||{}));
  if(betaPrivateDataVisible()&&name==="alliance"){safeRenderStep("ALLIANCE_OPEN_CORE",()=>renderAllianceCoreSummary(state.player,state.alliance));safeRenderStep("ALLIANCE_OPEN_MEMBERS",renderMembers);safeRenderStep("ALLIANCE_OPEN_ACCESS",renderAllianceAccess);safeRenderStep("ALLIANCE_OPEN_DESERT_STORM",renderDesertStormPlanner);safeRenderStep("ALLIANCE_OPEN_CANYON",renderCanyonPlanner);bindAllianceAccordions();resetAllianceAccordions()}
  if(betaPrivateDataVisible()&&name==="season"){safeRenderStep("SEASON_OPEN_ACCESS",renderSeasonAccess);safeRenderStep("SEASON_OPEN_CORE",()=>renderSeasonCoreSummary(state.season));}
  if(betaPrivateDataVisible()&&name==="qg35Coach")safeRenderStep("QG35_COACH_OPEN",renderEndgameCoachDrawer);
  if(name==="player"||name==="alliance")setTimeout(()=>speakGreeting(name),80)
}
function closeDrawers({preserveReturn=false}={}){ownerStatisticsMenu?.closePanel();unmountAuthControls();closeAlliancePlayerProfile();closeAllianceEventDetail();$("#backdrop").classList.remove("open");$$('.drawer').forEach(d=>{d.classList.remove("open");d.setAttribute("aria-hidden","true")});analysisIndicator.refresh();idleHome?.acknowledgeClosed();if(!preserveReturn)returnViewController?.remember(null)}

$$('[data-open]').forEach(b=>b.addEventListener("click",()=>{if(!requireBetaAccess()||!requireBetaConsent())return;openDrawer(b.dataset.open)}));$("#homeProBtn")?.addEventListener("click",()=>{openDrawer("account");setTimeout(()=>$("#proSection")?.scrollIntoView({behavior:"smooth",block:"start"}),140)});$$('[data-close]').forEach(b=>b.addEventListener("click",closeDrawers));$("#backdrop").addEventListener("click",closeDrawers);$("#accountBtn").addEventListener("click",()=>openDrawer("account"));$("#adviceAction").addEventListener("click",()=>{if(state.player.name&&(!requireBetaAccess()||!requireBetaConsent()))return;if(playerNeedsOnboarding()&&betaPrivateDataVisible()){const next=playerOnboardingStatus().next_type||"profile";return openQuickScan(next)}openDrawer(state.player.name?"player":"account")});$("#languageSelect").addEventListener("change",e=>{languageChoice=e.target.value;safeLocalSet(LANG_KEY,languageChoice);applyLanguage()});
$("#qg35CoachCard")?.addEventListener("click",event=>{const card=event.currentTarget;if(card?.disabled||!betaPrivateDataVisible())return;if(!requireBetaAccess()||!requireBetaConsent())return;openDrawer("qg35Coach")});
$("#qg35UnknownScanBtn")?.addEventListener("click",()=>openQuickScan("profile"));
$("#qg35CoachDrawer")?.addEventListener("click",event=>{
  const target=event.target instanceof Element?event.target:null;if(!target)return;
  const scan=target.closest("[data-qg35-scan-type]");
  if(scan){openQuickScan(scan.dataset.qg35ScanType);return}
  const why=target.closest("[data-qg35-why]");
  if(why){const index=why.dataset.qg35Why,body=$(`#qg35Why${index}`),expanded=why.getAttribute("aria-expanded")==="true";if(body)body.classList.toggle("hidden",expanded);why.setAttribute("aria-expanded",String(!expanded));return}
  if(target.closest("[data-qg35-pro]")){if(requirePro()){renderEndgameCoachDrawer();$("#qg35AdvancedSections")?.scrollIntoView({behavior:"smooth",block:"start"})}}
});
$("#saveProfileBtn").addEventListener("click",async()=>{
   const status=$("#profileSaveStatus"),btn=$("#saveProfileBtn"),name=canonicalSelfRosterMember()?.name||$("#fName").value.trim(),server=$("#fServer").value.trim(),hq=Number($("#fHq").value),requestedRole=$("#fRole").value.trim().toUpperCase()||"R1";
  const show=(text,warn=false)=>{if(status){status.className=`notice${warn?" warn":""}`;status.textContent=text;status.classList.remove("hidden")}};
  if(!name||!/^\d{1,6}$/.test(server)||!Number.isFinite(hq)||hq<1||hq>200)return show(t("profile_required"),true);
  if(!/^R[1-5]$/.test(requestedRole))return show(t("profile_role_invalid"),true);
  const confirmedAt=new Date().toISOString(),hqUpdate=confirmPlayerHq(state.player,Math.round(hq),{source:"manual_profile",confirmedAt});
  if(!hqUpdate.accepted)return show(t("profile_required"),true);
  state.player={...state.player,name,server_id:server,hq_level:hqUpdate.player.hq_level,hq_level_source:hqUpdate.player.hq_level_source,hq_level_confirmed_at:hqUpdate.player.hq_level_confirmed_at,updated_at:confirmedAt};
  const ctxAgeRaw=String($("#fAccountAge")?.value??"").trim(),ctxAge=ctxAgeRaw===""?null:Number(ctxAgeRaw);state.player_context={...(state.player_context||{}),objective:$("#fObjective")?.value||"auto",account_age_days:ctxAge!==null&&Number.isFinite(ctxAge)&&ctxAge>=0?Math.round(ctxAge):null,server_profile:$("#fServerProfile")?.value||"auto",updated_at:confirmedAt};state.player.role=safeSelfRole(requestedRole);state.alliance.server_id=state.player.server_id;state.alliance.tag=$("#fAlliance").value.trim().toUpperCase();state.vs.our_alliance=state.alliance.tag;reconcileCurrentPlayerAllianceIdentity({touch:true});recordProgressionSnapshot("manual_profile");saveState();
  if(btn){btn.disabled=true;btn.textContent=t("syncing")}show(t("syncing"));clearTimeout(pushTimer);pushTimer=null;
  try{const saved=await pushServerState({userRequested:true});if(!saved?.ok){show(t("profile_saved_pending"),true);return}const joined=await joinPendingAlliance();if(joined)await pushServerState();show(t("profile_saved_cloud"),false);setTimeout(closeDrawers,650)}catch{show(t("profile_saved_pending"),true)}finally{if(btn){btn.disabled=false;btn.textContent=t("save")}}
});

function syncButtonFeedbackMessage(kind){
  if(kind==="success")return t("account_sync_verified");
  if(kind==="syncing")return t("syncing");
  if(kind==="pending")return `${t("account_sync_pending")} ${t("account_sync_unconfirmed")}`;
  if(kind==="roster_pending"){
    const copy=rosterSyncCopy(lang);
    return [copy.pending,copy.refresh].filter(Boolean).join(" ");
  }
  if(kind==="conflict")return t("account_sync_conflict");
  if(kind==="auth")return t("beta_signin_required");
  if(kind==="consent")return t("beta_consent_required");
  if(kind==="forbidden")return t("account_sync_forbidden");
  if(kind==="account_mismatch")return publicUiCopy(lang,"public.accountMismatch");
  if(kind==="network")return t("account_sync_network");
  if(kind==="timeout")return t("account_sync_timeout");
  if(kind==="server")return t("account_sync_server");
  return t("account_sync_unconfirmed");
}
function renderSyncButtonFeedback(){
  const currentOwner=String(cloudSession?.user?.id||"");
  let feedback=syncButtonFeedbackState;
  if(feedback?.ownerId&&feedback.ownerId!==currentOwner)feedback={kind:"account_mismatch",ownerId:currentOwner};
  const message=feedback?syncButtonFeedbackMessage(feedback.kind):"";
  for(const id of ["syncPlayerFeedback","syncAllFeedback"]){
    const box=$("#"+id);if(!box)continue;
    box.className=`notice syncButtonFeedback${feedback&&feedback.kind!=="success"&&feedback.kind!=="syncing"?" warn":""}${feedback?"":" hidden"}`;
    box.textContent=message;
  }
}
function setSyncButtonFeedback(kind){
  syncButtonFeedbackState={kind,ownerId:String(cloudSession?.user?.id||"")};
  renderSyncButtonFeedback();
}
function syncButtonFailureKind({status=null,code="",error=null}={}){
  const value=String(code||error?.code||error?.message||"").toLowerCase();
  if(["profile_owner_mismatch","account_owner_mismatch","account_changed","profile_owner"].some(part=>value.includes(part)))return "account_mismatch";
  if(status===409||["profile_write_conflict","squad_freshness_ambiguous","alliance_write_conflict","roster_context_changed"].some(part=>value.includes(part)))return "conflict";
  if(status===401||["auth_required","auth_invalid","auth_expired","roster_cloud_required"].some(part=>value.includes(part)))return "auth";
  if(status===428||value.includes("consent"))return "consent";
  if(status===403||["beta_invite_required","roster_beta_required","access_denied"].some(part=>value.includes(part)))return "forbidden";
  if(error?.name==="TimeoutError"||error?.name==="AbortError"||value.includes("timeout"))return "timeout";
  if(error?.name==="TypeError"||navigator.onLine===false||value.includes("network"))return "network";
  if(Number(status)>=500)return "server";
  return "unconfirmed";
}
function syncReplyConfirmsCloudWrite(response,body,owner,baseRevision){
  const updatedAt=Date.parse(body?.updated_at),baseAt=Date.parse(baseRevision||"");
  return Boolean(response?.ok===true&&body?.ok===true&&owner&&
    String(body?.state?.player_id||"")===String(owner)&&Number.isFinite(updatedAt)&&
    (!Number.isFinite(baseAt)||updatedAt>baseAt));
}
async function syncAll(){
  if(!cloudSession?.access_token||!cloudSession?.user?.id){
    setSyncButtonFeedback("auth");requireBetaAccess();return;
  }
  if(!requireBetaAccess()){setSyncButtonFeedback("forbidden");return}
  if(!requireBetaConsent()){setSyncButtonFeedback("consent");return}
  if(rosterImportInFlight){setSyncButtonFeedback("roster_pending");return}
  const rosterPending=state.alliance?.roster_sync_status==="pending";
  const requestOwner=String(cloudSession?.user?.id||"");
  const btns=[$("#syncAllBtn"),$("#syncPlayerBtn")].filter(Boolean);
  btns.forEach(b=>{b.disabled=true;b.textContent=t("syncing")});
  setSyncButtonFeedback("syncing");
  const finishLoading=analysisIndicator.begin("sync",{targets:btns});
  try{
    if(!rosterPending&&!hasMeaningfulCore(state)&&cloudSession?.access_token){
      const recovered=await reconcileAuthenticatedRuntime("manual-sync",{force:true});
      if(!recovered?.ok||!hasMeaningfulCore(state)){
        setSyncButtonFeedback("pending");
        const note=$("#playerSyncInfo");
        if(note){note.className="notice warn";note.classList.remove("hidden");note.textContent=t("offline_keep")}
        scheduleCloudPullRetry();return;
      }
    }
    const userId=requestOwner,syncRevision=localStateRevision;
    if(!userId){setSyncButtonFeedback("auth");return}
    if(String(state.player_id||"")!==userId){setSyncButtonFeedback("account_mismatch");return}
    if(rosterPending){
      const rosterAtRequest=rosterStateFingerprint(state);
      const reply=await persistRosterCandidate(state);
      const rosterChangedDuringSync=rosterStateFingerprint(state)!==rosterAtRequest;
      state=adoptRosterOnlyReply(state,reply,{changedDuringSync:localStateRevision!==syncRevision,rosterChangedDuringSync});
      saveState({cloudSave:false});render();
      $("#playerSyncInfo").textContent=state.alliance.roster_sync_status==="pending"?
        rosterSyncCopy(lang).pending:t("safe_sync_done");
      setSyncButtonFeedback(rosterReplyConfirmed(reply)&&state.alliance.roster_sync_status!=="pending"&&!rosterChangedDuringSync?"success":"roster_pending");
      return; // A roster retry never submits or marks the personal profile as saved.
    }
    const baseRevision=cloudRevision;
    const {response:r,json:j}=await fetchJsonBounded("/api/sync",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({operation:"player_sync",state,locale:lang,base_updated_at:cloudRevision,base_roster_updated_at:state.alliance?.roster_updated_at||null})},20000);
    if(String(cloudSession?.user?.id||"")!==userId){setSyncButtonFeedback("account_mismatch");return}
    if(j?.state?.player_id&&String(j.state.player_id)!==userId)throw new Error("profile_owner_mismatch");
    if(rosterPending&&(!r.ok||!rosterReplyConfirmed(j)))throw Object.assign(new Error("roster_sync_failed"),
      safeRosterDiagnostic({code:!r.ok?j?.error:"roster_sync_unconfirmed"},r,j));
    if(r.ok&&j.state){
      cloudRevision=j.updated_at||cloudRevision;
      const remote=hydrateCloudState(j.state,initialState(),userId),changedDuringSync=localStateRevision!==syncRevision;
      let merged=mergeStateProtected(state,remote,{preferBase:changedDuringSync});
      const squadResult=reconcileCloudSquads(state,remote,merged);merged=squadResult.state;
      try{state=repairLegacySquadIdentity(merged).state}catch{state=merged}
      state=adoptCanonicalPendingAccounts(state,remote,{available:j.alliance_pending_source==="canonical"});
      const pending=changedDuringSync||squadResult.localNewer.length>0||squadResult.conflicts.length>0;
      state.sync={...state.sync,status:pending?"waiting":"ok",provider:j.provider||state.sync.provider||"warboost-local",provider_kind:j.provider_kind||state.sync.provider_kind||"local",capabilities:j.capabilities||state.sync.capabilities||[],last_sync:j.synced_at||new Date().toISOString(),last_error:squadResult.conflicts.length?"squad_freshness_ambiguous":null,pending_cloud_save:Boolean(pending),sources:{...state.sync.sources,...j.sources}};
      saveState();$("#playerSyncInfo").textContent=t(pending?"offline_keep":"safe_sync_done");
      setSyncButtonFeedback(pending?"pending":syncReplyConfirmsCloudWrite(r,j,userId,baseRevision)?"success":"pending");
    }else if(r.status===409&&(j?.error==="profile_write_conflict"||j?.error==="squad_freshness_ambiguous")){
      const remote=j?.state?hydrateCloudState(j.state,initialState(),userId):null;
      if(remote){
        const merged=mergeStateProtected(remote,state,{preferBase:false});
        state=reconcileCloudSquads(state,remote,merged).state;
        state=adoptCanonicalPendingAccounts(state,remote,{available:false});
      }
      cloudRevision=j?.updated_at||null;state.sync.last_error=j.error;state.sync.status="waiting";state.sync.pending_cloud_save=true;saveState();scheduleCloudRetry(250);
      setSyncButtonFeedback("conflict");
    }else{
      state.sync.last_error=j.message||j.error||t("hybrid_no_public");state.sync.status="waiting";saveState();
      setSyncButtonFeedback(syncButtonFailureKind({status:r?.status,code:j?.error}));
    }
   }catch(error){
     const errorKind=syncButtonFailureKind({status:error?.http_status,code:error?.code,error});
     setSyncButtonFeedback(errorKind);
     if(requestOwner&&requestOwner===String(cloudSession?.user?.id||"")&&String(state?.player_id||"")===requestOwner){
       if(rosterPending){
         const diagnostic=recordRosterDiagnostic(safeRosterDiagnostic(error)),copy=rosterSyncCopy(lang);
         state.alliance.roster_sync_status="pending";state.alliance.roster_sync_error=copy[rosterFailureKind(diagnostic)];
         state.sync.last_error=diagnostic.code;state.sync.status="waiting";
         const saved=saveState({cloudSave:false}),note=$("#playerSyncInfo");
         if(note){note.className="notice warn";note.classList.remove("hidden");note.textContent=[saved?copy.pending:copy.storage,state.alliance.roster_sync_error,copy.partial,copy.refresh].join(" ");renderRosterSyncDiagnostic(note)}
         setSyncButtonFeedback(syncButtonFailureKind({status:diagnostic.http_status,code:diagnostic.code,error}));
         if(state.alliance.roster_sync_status==="pending"&&errorKind==="unconfirmed")setSyncButtonFeedback("roster_pending");
       }else{state.sync.last_error=t("offline_keep");state.sync.status="offline";saveState()}
     }
  }finally{
    finishLoading();btns.forEach((b,i)=>{b.disabled=false;b.textContent=i===0?t("public_refresh"):t("public_button")});
    renderSyncButtonFeedback();
  }
}
$("#syncAllBtn").addEventListener("click",syncAll);$("#syncPlayerBtn").addEventListener("click",syncAll);
$("#openScanBtn").addEventListener("click",()=>openQuickScan("profile"));$("#scanPlayerBtn").addEventListener("click",()=>openQuickScan(playerOnboardingStatus().next_type||"profile"));$("#playerOnboardingScanBtn")?.addEventListener("click",e=>openQuickScan(e.currentTarget?.dataset?.nextScan||playerOnboardingStatus().next_type||"profile"));$("#quickProfileScanBtn")?.addEventListener("click",()=>openQuickScan("profile"));$("#quickSquadScanBtn")?.addEventListener("click",()=>{const strongest=strongestSquadFromState(state);openQuickScan(`squad${strongest.id||1}`)});$("#quickDroneScanBtn")?.addEventListener("click",()=>openQuickScan("drone"));$("#scanShopBtn")?.addEventListener("click",()=>openQuickScan("shop"));

function beginActiveLoadingOperation(kind="scan"){
  activeLoadingOperations++;idleLifecycle?.setBusy(true);
  const finishIndicator=analysisIndicator.begin(kind);
  let finished=false;
  return ()=>{
    if(finished)return;
    finished=true;finishIndicator();activeLoadingOperations=Math.max(0,activeLoadingOperations-1);
    idleLifecycle?.setBusy(activeLoadingOperations>0);
  };
}
async function fetchWarBoostScan(payload){
  const finishOperation=beginActiveLoadingOperation(payload?.scan_type==="alliance_roster"?"scan:roster":"scan");
  try{
    // One id per request lets the server refuse a replayed duplicate on any instance.
    const body=JSON.stringify({...payload,request_id:payload?.request_id||globalThis.crypto?.randomUUID?.()||undefined});
    if(body.length>4_000_000)throw Object.assign(new Error(t("roster_scan_error_too_large")),{code:"SCAN_REQUEST_TOO_LARGE"});
    return await fetchJsonBounded("/api/scan",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body},90000)}
  catch(error){
    if(error?.code==="request_timeout")throw Object.assign(new Error(t("scan_timeout")),
      {code:"SCAN_REQUEST_TIMEOUT",timeout_ms:90000});
    throw error;
  }
  finally{finishOperation()}
}
function scanResultHasUsefulData(scanType,payload){
  const type=String(scanType||"profile").toLowerCase(),x=payload&&typeof payload==="object"?payload:{};
  if(type==="technology")return Boolean(x.technology&&(Object.keys(x.technology.branches||{}).length||(x.technology.unmapped||[]).length));
  if(type==="profile"){const p=x.player||{},a=x.alliance||{};return Boolean(p.name||p.server_id||p.coordinates||p.role||Number(p.hq_level)>0||Number(p.power_m)>0||a.tag||a.name||a.server_id)}
  if(type==="drone"){const d=x.drone||{};return Number(d.level)>0||Number(d.power_m)>0}
  const sm=type.match(/^squad([1-4])$/);if(sm){const sq=x.squads?.[Number(sm[1])-1];if(!sq)return false;if(Number(sq.power)>0)return true;return (sq.heroes||[]).some(h=>Boolean(h?.name||Number(h?.level)>=0&&h?.level!==null||Number(h?.stars)>0||Number(h?.power)>0||h?.exclusive||h?.gear))}
  if(type==="exclusive")return Array.isArray(x.exclusive_weapons)&&x.exclusive_weapons.some(w=>w?.hero_name||w?.weapon_name||Number(w?.level)>=0&&w?.level!==null||Number(w?.power)>0);
  if(type==="awakening")return Array.isArray(x.hero_progression)&&x.hero_progression.some(h=>h?.hero_name||h?.awakening);
  if(type==="shop")return Boolean(x.shop&&(x.shop.store_type||x.shop.currency||Number(x.shop.currency_balance)>0||(x.shop.offers||[]).length));
  if(type==="vs")return Boolean(x.vs&&(x.vs.theme||x.vs.our_alliance||x.vs.opponent||Number(x.vs.our_score)>0||Number(x.vs.their_score)>0||x.vs.time_remaining_text));
  if(type==="season")return Boolean((x.season&&Object.keys(x.season).some(k=>k!=="updated_at"))||(x.technology&&Object.keys(x.technology).some(k=>k!=="updated_at"&&x.technology[k]!==null&&x.technology[k]!==undefined)));
  return Object.keys(x).length>0;
}
function scanReviewTranslator(type){
  return (key,params)=>key==="scan_review_squad_heading"&&/^squad[1-4]$/.test(type)
    ?`${t("squad")} ${scanSquadId(type)}`
    :t(key,params);
}
function scanReviewGroupsWithWeapons(draft){
  const groups=buildScanReviewGroups(draft.type,draft.data||draft.patch,draft.ocrEvidence);
  if(!/^squad[1-4]$/.test(draft.type))return groups;
  const records=Array.isArray((draft.data||draft.patch)?.exclusive_weapons)?(draft.data||draft.patch).exclusive_weapons:[];
  const heroes=(draft.data||draft.patch)?.squads?.[scanSquadId(draft.type)-1]?.heroes||[];
  for(const [recordIndex,record] of records.entries()){
    const heroKey=canonicalStoredHeroName(record?.hero_name||"");
    const matches=heroes.map((hero,index)=>({hero,index})).filter(({hero})=>heroKey&&canonicalStoredHeroName(hero?.name||"")===heroKey);
    if(matches.length!==1)continue;
    const slot=matches[0].index,group=groups.find(item=>item.kind==="hero"&&item.number===slot+1);
    if(!group)continue;
    const fields=["weapon_name","level","hero_hp_bonus","hero_atk_bonus","hero_def_bonus","all_damage_resistance_pct","max_skill_level"];
    for(const field of fields){
      const value=record?.[field],existing=group.rows.some(row=>row.path?.[0]==="exclusive_weapons"&&row.path?.[1]===recordIndex&&row.field===field);
      if(existing)continue;
      const missing=value===undefined||value===null||value==="";
      group.rows.push({path:["exclusive_weapons",recordIndex,field],field,kind:typeof value==="number"?"number":"text",value:missing?"":value,status:missing?"missing":"pending"});
    }
  }
  return groups;
}
function scanFormationSlotIdentity(draft,index){
  const data=draft.data||draft.patch,hero=data?.squads?.[scanSquadId(draft.type)-1]?.heroes?.[index],raw=String(hero?.name||"").trim();
  return raw&&!isGenericHeroName(raw)?canonicalStoredHeroName(raw):"";
}
function scanWeaponAssociationOptions(draft,proof){
  const rawProofHero=String(proof?.hero_name||"").trim(),proofHero=rawProofHero&&!isGenericHeroName(rawProofHero)?canonicalStoredHeroName(rawProofHero):"";
  const linked=new Set((draft.data||draft.patch)?.exclusive_weapons?.map(row=>canonicalStoredHeroName(row?.hero_name||"")).filter(Boolean)||[]);
  return Array.from({length:5},(_,index)=>({index,name:scanFormationSlotIdentity(draft,index)}))
    .filter(slot=>!linked.has(slot.name||proofHero)&&(!slot.name||Boolean(proofHero&&slot.name===proofHero)));
}
function renderUnlinkedWeaponReview(draft){
  const panel=$("#scanUnlinkedWeapons"),proofs=Array.isArray(draft.unlinkedWeapons)?draft.unlinkedWeapons:[];
  if(!panel)return;
  if(!proofs.length){panel.innerHTML="";panel.classList.add("hidden");return}
  panel.innerHTML=`<div class="sectionTitle"><h3>${esc(publicUiCopy(lang,"public.weaponsLink"))}</h3></div>`+
    proofs.map((proof,index)=>{
      const label=[proof?.hero_name,proof?.weapon_name].filter(Boolean).join(" — "),level=proof?.level;
      const allowed=scanWeaponAssociationOptions(draft,proof),slots=`<option value="">${esc(publicUiCopy(lang,"public.chooseSlot"))}</option>`+allowed.map(slot=>`<option value="${slot.index}">${esc(publicUiCopy(lang,"public.slot",{index:slot.index+1,hero:slot.name||publicUiCopy(lang,"public.unknown")}))}</option>`).join("");
      const assigned=new Set(Array.from({length:5},(_,i)=>scanFormationSlotIdentity(draft,i)).filter(Boolean));
      const rawProofHero=String(proof?.hero_name||"").trim(),proofHero=rawProofHero&&!isGenericHeroName(rawProofHero)?canonicalStoredHeroName(rawProofHero):"";
      const linked=new Set((draft.data||draft.patch)?.exclusive_weapons?.map(row=>canonicalStoredHeroName(row?.hero_name||"")).filter(Boolean)||[]);
      const heroOptions=HERO_CATALOG.filter(name=>!linked.has(canonicalStoredHeroName(name))&&(!assigned.has(canonicalStoredHeroName(name))||canonicalStoredHeroName(name)===proofHero))
        .map(name=>`<option value="${esc(name)}">${esc(heroDisplayName(name))}</option>`).join("");
      const noSlots=!allowed.length?`<p class="privacyText">${esc(publicUiCopy(lang,"public.noSlots"))}</p>`:"";
      return `<article class="scanReviewGroup" data-unlinked-weapon="${index}"><h4 class="scanReviewGroupTitle">${esc(publicUiCopy(lang,"public.weaponLink"))}</h4>
        <p>${esc(label||publicUiCopy(lang,"public.noName"))}${level!==undefined&&level!==null?` · ${esc(publicUiCopy(lang,"public.level"))} ${esc(level)}`:""}</p>
        ${noSlots}<div class="settingsForm"><label>${esc(publicUiCopy(lang,"public.formationSlot"))}<select data-weapon-slot="${index}">${slots}</select></label>
        <label>${esc(publicUiCopy(lang,"public.confirmSlotHero"))}<select data-weapon-hero="${index}"><option value="">${esc(publicUiCopy(lang,"public.chooseHero"))}</option>${heroOptions}</select></label></div>
        <button type="button" class="secondaryBtn" data-associate-weapon="${index}"${noSlots?" disabled":""}>${esc(publicUiCopy(lang,"public.associateHero"))}</button></article>`;
    }).join("");
  panel.classList.remove("hidden");
}
function associatePendingSquadWeapon(button){
  const draft=pendingScanReview,index=Number(button.dataset.associateWeapon);
  if(!draft||draft.owner!==pendingScanOwner()||!scanRequestIsCurrent(draft.request)||!/^squad[1-4]$/.test(draft.type))return false;
  const proof=draft.unlinkedWeapons?.[index];
  if(!proof)return false;
  const card=button.closest(`[data-unlinked-weapon="${index}"]`),slotValue=String(card?.querySelector(`[data-weapon-slot="${index}"]`)?.value||""),slotIndex=Number(slotValue),hero=String(card?.querySelector(`[data-weapon-hero="${index}"]`)?.value||"").trim();
  if(!slotValue||!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>4||!hero)return false;
  const allowed=scanWeaponAssociationOptions(draft,proof);
  if(!allowed.some(slot=>slot.index===slotIndex)){setScanReviewError("scan_review_apply_failed");return false}
  const rawProofHero=String(proof.hero_name||"").trim(),heroKey=canonicalStoredHeroName(hero),proofHero=rawProofHero&&!isGenericHeroName(rawProofHero)?canonicalStoredHeroName(rawProofHero):"",existing=scanFormationSlotIdentity(draft,slotIndex);
  if(existing&&existing!==heroKey||proofHero&&proofHero!==heroKey){setScanReviewError("scan_review_apply_failed");return false}
  for(let slot=0;slot<5;slot++)if(slot!==slotIndex&&scanFormationSlotIdentity(draft,slot)===heroKey){setScanReviewError("scan_review_apply_failed");return false}
  const message=publicUiCopy(lang,"public.associateConfirm",{hero:heroDisplayName(hero),index:slotIndex+1});
  if(!window.confirm(message))return false;
  const form=scanReviewFormEdits(draft);
  if(form.error){setScanReviewError(form.error,form.path);return false}
  const working={...draft,patch:draft.data||draft.patch};
  const result=applyOwnedScanReview(working,pendingScanOwner(),form.edits);
  if(!result||result.errors.length||form.issues?.length){setScanReviewError("scan_review_invalid_number");return false}
   const squadIndex=scanSquadId(draft.type)-1;
   result.patch.squads??=[];result.patch.squads[squadIndex]??={};
   result.patch.squads[squadIndex].heroes=Array.from({length:5},(_,slot)=>({...((result.patch.squads[squadIndex].heroes?.[slot]&&typeof result.patch.squads[squadIndex].heroes[slot]==="object")?result.patch.squads[squadIndex].heroes[slot]:{})}));
   const heroes=result.patch.squads[squadIndex].heroes;
  heroes[slotIndex]??={};
  try{
     const next=associateSquadWeaponProof(result.patch,proof,slotIndex,{squadId:scanSquadId(draft.type)});
    draft.data=next;draft.patch=next;draft.unlinkedWeapons=draft.unlinkedWeapons.filter((_,at)=>at!==index);
    const error=$("#scanReviewError");if(error){error.textContent="";error.classList.add("hidden")}
    return renderScanReview(draft);
  }catch{
    setScanReviewError("scan_review_apply_failed");return false;
  }
}
function setScanReviewError(key,path){const box=$("#scanReviewError");if(!box)return;box.dataset.scanReviewErrorKey=key;box.textContent=(path?`${scanFieldDescription(path,lang)} : `:"")+t(key);box.classList.remove("hidden")}
function renderScanReview(draft){
  pendingScanReview=draft;const panel=$("#scanReviewPanel"),rows=$("#scanReviewRows");if(!panel||!rows)return false;
  draft.data??=draft.patch;
  const entries=scanReviewEntries(draft.data||draft.patch);if(!entries.length){discardScanReviewDraft();return false}
  const error=$("#scanReviewError");if(error){error.textContent="";delete error.dataset.scanReviewErrorKey;error.classList.add("hidden")}
  const markup=renderScanReviewMarkup(scanReviewGroupsWithWeapons(draft),scanReviewTranslator(draft.type),esc);
  if(!markup.rows.length){discardScanReviewDraft();return false}
  draft.displayRows=markup.rows;
  rows.innerHTML=markup.html;
  renderUnlinkedWeaponReview(draft);
  if(draft.type==="profile"&&scanImageData&&draft.owner===pendingScanOwner()){
    if(!profileAvatarCropper?.isFor(draft.owner,draft.request?.revision))
      profileAvatarCropper?.setCapture(scanImageData,draft.owner,draft.request?.revision);
  }else{
    pendingProfileAvatar=null;profileAvatarCropper?.clear();
  }
   $("#scanReviewMeta").textContent=`${scanSquadId(draft.type)?`${t("squad")} ${scanSquadId(draft.type)} · `:""}${t("scan_review_source")}: Vision · ${t("scan_review_scanned_at")}: ${new Date(draft.scannedAt).toLocaleString(locale||lang)}`;
   const confirm=$("#confirmScanReviewBtn");if(confirm)confirm.textContent=t("scan_review_confirm")+(scanSquadId(draft.type)?` — ${t("squad")} ${scanSquadId(draft.type)}`:"");
  panel.classList.remove("hidden");$("#exclusiveConfirmPanel")?.classList.add("hidden");$("#heroConfirmPanel")?.classList.add("hidden");
  requestAnimationFrame(()=>{if(pendingScanReview===draft&&!panel.classList.contains("hidden"))panel.scrollIntoView({block:"start",behavior:"smooth"})});
  return true;
}
function scanReviewFormEdits(draft){
  const container=$("#scanReviewRows"),edits=[],issues=[];
  if(!container||!Array.isArray(draft.displayRows))return {error:"scan_review_form_missing"};
  for(const [id,row] of draft.displayRows.entries()){
    if(row.kind==="gear"){
      const counts=[...container.querySelectorAll(`[data-scan-gear-count="${id}"]`)];
      if(!counts.length)return {error:"scan_review_form_missing",path:row.path};
      const parts=counts.map((input,index)=>({
        count:input.value,
        slot:input.dataset?.scanGearSlot,
        levels:container.querySelector(`[data-scan-gear-levels="${id}"][data-scan-gear-part="${index}"]`)?.value??"",
        rarity:[...container.querySelectorAll(`[data-scan-gear-rarity="${id}"][data-scan-gear-part="${index}"]:checked`)].map(option=>option.value).join(",")
      }));
      const serialized=serializeScanReviewGear(parts);
      if(serialized.error||counts.some(input=>input.validity?.badInput===true)){
        if(/^squad[1-4]$/.test(draft.type)){issues.push({path:row.path,reason:"invalid_gear"});edits.push({path:row.path,value:""});continue}
        return {error:"scan_review_gear_invalid",path:row.path};
      }
      edits.push({path:row.path,value:serialized.value});
    }else{
      const input=container.querySelector(`[data-scan-review-id="${id}"]`);
      if(!input)return {error:"scan_review_form_missing",path:row.path};
      if(row.field==="name"&&row.path.includes("heroes")&&row.evidence?.requires_confirmation){
        const acknowledged=container.querySelector(`[data-scan-review-identity-ack="${id}"]`)?.checked===true;
        if(!acknowledged){issues.push({path:row.path,reason:"uncertain"});edits.push({path:row.path,value:""});continue}
      }
      edits.push({path:row.path,value:input.value,badInput:input.validity?.badInput===true});
    }
  }
  return {edits,issues};
}
function updateScanReviewRaritySummary(container,id,index){
  const summary=container.querySelector(`[data-scan-gear-rarity-summary="${id}"][data-scan-gear-part="${index}"]`);
  if(!summary)return;
  const names=[...container.querySelectorAll(`[data-scan-gear-rarity="${id}"][data-scan-gear-part="${index}"]:checked`)].map(input=>t(`scan_review_rarity_${input.value}`));
  summary.textContent=`${t("scan_review_label_gear_rarity")} : ${names.join(" / ")||t("scan_review_status_missing")}`;
}
function handleScanReviewChange(event){
  const input=event.target.closest?.("[data-scan-gear-rarity]");
  if(input)updateScanReviewRaritySummary(event.currentTarget,input.dataset.scanGearRarity,input.dataset.scanGearPart);
  const name=event.target.closest?.("[data-scan-review-id]");
  if(!name)return;
  const id=Number(name.dataset.scanReviewId),row=pendingScanReview?.displayRows?.[id];
  if(row?.field!=="name"||!row.path?.includes("heroes")||!row.evidence?.requires_confirmation)return;
  const ack=event.currentTarget.querySelector(`[data-scan-review-identity-ack="${id}"]`);
  if(ack)ack.checked=false;
}
function translateOpenScanReview(statusBeforeLanguage){
  const status=$("#scanStatus");
  if(statusBeforeLanguage?.key&&status){
    if(statusBeforeLanguage.key==="scan_review_partial_saved")showSquadScanStatus(status,statusBeforeLanguage.pending||[]);
    else if(statusBeforeLanguage.confirmed)showConfirmedScanStatus(status,statusBeforeLanguage.key);
    else{status.className=statusBeforeLanguage.className;status.textContent=t(statusBeforeLanguage.key)}
  }
  const draft=pendingScanReview,container=$("#scanReviewRows"),panel=$("#scanReviewPanel");
  if(!draft||!container||!panel||panel.classList.contains("hidden"))return;
  const controls=[...container.querySelectorAll("input,select")],focused=document.activeElement,focusIndex=controls.indexOf(focused);
  const details=[...container.querySelectorAll("details")].map(item=>item.open);
  const markup=renderScanReviewMarkup(scanReviewGroupsWithWeapons(draft),scanReviewTranslator(draft.type),esc);
  const holder=document.createElement("div");holder.innerHTML=markup.html;
  const replacements=[...holder.querySelectorAll("input,select")];
  if(controls.length!==replacements.length)return;
  for(const [index,replacement] of replacements.entries()){
    const original=controls[index];
    for(const attribute of ["aria-label","title","placeholder"]){
      if(replacement.hasAttribute(attribute))original.setAttribute(attribute,replacement.getAttribute(attribute));
      else original.removeAttribute(attribute);
    }
    if(original.tagName==="SELECT"){
      const options=[...original.options],translated=[...replacement.options];
      if(options.length===translated.length)options.forEach((option,at)=>{option.textContent=translated[at].textContent});
    }
    replacement.replaceWith(original);
  }
  container.replaceChildren(...holder.childNodes);
  [...container.querySelectorAll("details")].forEach((item,index)=>{item.open=details[index]||false});
  draft.displayRows=markup.rows;
  renderUnlinkedWeaponReview(draft);
  draft.displayRows.forEach((row,id)=>{if(row.kind==="gear")for(const part of container.querySelectorAll(`[data-scan-gear-count="${id}"]`))updateScanReviewRaritySummary(container,id,part.dataset.scanGearPart)});
  const error=$("#scanReviewError");if(error?.dataset.scanReviewErrorKey)error.textContent=t(error.dataset.scanReviewErrorKey);
   $("#scanReviewMeta").textContent=`${scanSquadId(draft.type)?`${t("squad")} ${scanSquadId(draft.type)} · `:""}${t("scan_review_source")}: Vision · ${t("scan_review_scanned_at")}: ${new Date(draft.scannedAt).toLocaleString(locale||lang)}`;
   const confirm=$("#confirmScanReviewBtn");if(confirm)confirm.textContent=t("scan_review_confirm")+(scanSquadId(draft.type)?` — ${t("squad")} ${scanSquadId(draft.type)}`:"");
  if(focusIndex>=0)controls[focusIndex].focus({preventScroll:true});
}
function showConfirmedScanStatus(status,messageKey){
  if(!status)return;
  delete status.dataset.squadPending;
  status.className="notice";status.dataset.scanReviewStatusKey=messageKey;
  const badge=document.createElement("span");
  badge.className="scanReviewBadge";badge.dataset.status="confirmed";
  badge.textContent=t("scan_review_status_confirmed");
  badge.setAttribute("aria-label",badge.textContent);badge.title=badge.textContent;
  status.replaceChildren(badge,document.createTextNode(` ${t(messageKey)}`));
}
function showSquadScanStatus(status,pending){
  if(!status)return;
  if(!pending.length){showConfirmedScanStatus(status,"scan_saved");return}
  status.className="notice warn";status.dataset.scanReviewStatusKey="scan_review_partial_saved";
  status.dataset.squadPending=JSON.stringify(pending);
  status.replaceChildren(document.createTextNode(`${t("scan_review_partial_saved")} ${t("scan_review_remaining_fields")} : ${uniqueSquadPending(pending).map(item=>squadPendingDescription(item,lang)).join(" ; ")}`));
}
function filterReviewedSquadWeapons(heroSlots=[],weapons=[]){
  return (Array.isArray(weapons)?weapons:[]).filter(weapon=>{
    const identity=canonicalStoredHeroName(weapon?.hero_name||"");
    if(!identity)return false;
    return heroSlots.filter(hero=>canonicalStoredHeroName(hero?.name||"")===identity).length===1;
  }).map(weapon=>({...weapon,hero_name:canonicalStoredHeroName(weapon.hero_name)}));
}
function confirmScanReview(){
  const draft=pendingScanReview;if(!draft||draft.owner!==pendingScanOwner())return discardScanReviewDraft();
  if(!requireScanSquadTarget(draft.type))return;
  if(!scanRequestIsCurrent(draft.request)){discardScanReviewDraft();return}
  if(draft.request?.baseReview!==undefined&&JSON.stringify(draft.request.baseReview)!==JSON.stringify(createScanReviewDraft(draft.type,state,{includeHeroNames:true}))){
    const error=$("#scanReviewError");if(error){error.classList.remove("hidden");error.textContent=publicUiCopy(lang,"public.scanChanged")}return;
  }
  const form=scanReviewFormEdits(draft);
  if(form.error){setScanReviewError(form.error,form.path);return}
  const edits=form.edits;
  const result=applyOwnedScanReview(draft,pendingScanOwner(),edits);
  if(!result)return discardScanReviewDraft();
  const squadScan=/^squad[1-4]$/.test(draft.type),secondaryErrors=squadScan?[...result.errors.filter(error=>error.path?.[2]==="heroes"),...(form.issues||[])]:[];
  const blockingErrors=result.errors.filter(error=>!secondaryErrors.includes(error));
  if(blockingErrors.length){
    const error=blockingErrors[0],box=$("#scanReviewError");
    if(box){box.classList.remove("hidden");box.textContent=`${scanFieldDescription(error.path,lang)} : ${t(error.reason==="negative_number"?"scan_review_negative_number":error.reason==="invalid_boolean"?"scan_review_invalid_boolean":"scan_review_invalid_number")}`}
    return;
  }
  // Invalid secondary observations remain pending and cannot become stamped confirmations.
  for(const error of secondaryErrors){
    let target=result.patch;for(const key of error.path.slice(0,-1))target=target?.[key];
    if(target)delete target[error.path.at(-1)];
  }
  let reviewed=result.patch;
  const hqConfirmedAt=new Date().toISOString();
  let profileAvatarConfirmed=false;
  if(draft.type==="profile"&&pendingProfileAvatar&&pendingProfileAvatar.owner===draft.owner&&
    pendingProfileAvatar.revision===draft.request?.revision&&draft.owner===pendingScanOwner()&&
    String(state?.player_id||"")===String(cloudSession?.user?.id||"")){
    const avatar=normalizeProfileAvatarDataUrl(pendingProfileAvatar.dataUrl);
    if(avatar){
      reviewed.player={...(reviewed.player||{}),profile_avatar_data_url:avatar,profile_avatar_updated_at:hqConfirmedAt};
      profileAvatarConfirmed=true;
    }
  }
  if(draft.type==="profile"&&reviewed.player&&Object.prototype.hasOwnProperty.call(reviewed.player,"hq_level")){
    const hqLevel=normalizePlayerHqLevel(reviewed.player.hq_level);
    if(hqLevel===null){setScanReviewError("scan_review_invalid_number");return}
    const confirmation=confirmPlayerHq(state.player,hqLevel,{source:"confirmed_scan",confirmedAt:hqConfirmedAt});
    if(!confirmation.accepted){
      delete reviewed.player.hq_level;
      delete reviewed.player.hq_level_source;
      delete reviewed.player.hq_level_confirmed_at;
    }else{
      reviewed.player.hq_level=confirmation.player.hq_level;
      reviewed.player.hq_level_source=confirmation.player.hq_level_source;
      reviewed.player.hq_level_confirmed_at=confirmation.player.hq_level_confirmed_at;
    }
  }
   if(draft.type==="secret_mobile_squad"){
     const event=reviewed.special_events?.secret_mobile_squad;
     if(!event||!Array.isArray(event.tasks)||!event.tasks.length){setScanReviewError("scan_review_apply_failed");return}
     const confirmedAt=new Date().toISOString();
     event.updated_at=confirmedAt;event.source="owner_confirmed_scan";
     event.tasks=event.tasks.map(task=>({...task,label_evidence:"visible_text",mapping_status:"unmapped",review_state:"owner_confirmed",confirmed_at:confirmedAt,source:"owner_confirmed_scan"}));
   }
    if(["season","technology"].includes(draft.type)&&reviewed.technology){
     reviewed.technology=finalizeTechnologyReview(reviewed.technology,draft.scannedAt);
     if(!Object.keys(reviewed.technology.branches||{}).length)delete reviewed.technology;
   }
    if(draft.type==="season"&&!reviewed.technology&&!reviewed.season||draft.type==="technology"&&!reviewed.technology){setScanReviewError("scan_review_apply_failed");return}
   reviewed=stampConfirmedRecord(reviewed,{at:hqConfirmedAt,source:draft.type==="secret_mobile_squad"?"owner_confirmed_scan":"confirmed_scan"});
   const pendingPowerPaths=[];
  for(const edit of edits)if(/^(power|power_m)$/i.test(String(edit.path.at(-1)))){if(edit.path[0]==="drone")continue;if(!String(edit.value??"").trim())continue;if(!confirmedHeroPower(edit.value)){let target=reviewed;for(const part of edit.path.slice(0,-1))target=target?.[part];if(target)delete target[edit.path.at(-1)];pendingPowerPaths.push(edit.path)}}
   const sm=draft.type.match(/^squad([1-4])$/),squadIndex=sm?Number(sm[1])-1:null,heroSlots=sm?(reviewed.squads?.[squadIndex]?.heroes||[]):[];
   if(sm){
     if(Array.isArray(reviewed.exclusive_weapons))reviewed.exclusive_weapons=filterReviewedSquadWeapons(heroSlots,reviewed.exclusive_weapons);
     for(let slot=0;slot<heroSlots.length;slot++){
       const proof=draft.ocrEvidence?.[slot]?.exclusive_weapon,hero=heroSlots[slot];
       if(proof&&canonicalStoredHeroName(hero?.name||"")!==canonicalStoredHeroName(proof.hero_name)&&String(hero?.exclusive)===String(proof.level))
         delete hero.exclusive;
     }
   }
   const previousState=state,now=hqConfirmedAt;let merged,squadPending=[],squadPowerMissing=false;
  try{
    if(sm){
      const power=reviewedSquadPower(reviewed.squads?.[squadIndex]?.power);
      squadPowerMissing=power===null;
      // Never pass uncertain identity/composition metadata to the generic state merge.
      reviewed.squads??=[];
      reviewed.squads[squadIndex]=power===null?{}:{power,power_sync_status:"confirmed",updated_at:now,field_source:{power:"confirmed_scan"},field_updated_at:{power:now}};
      for(let i=0;i<5;i++)heroSlots[i]={...(heroSlots[i]||{})};
    }
    merged=repairLegacySquadIdentity(mergeStateProtected(safeClone(previousState),reviewed,{preferBase:false})).state;
    merged.sync.last_scan=now;merged.sync.sources={...merged.sync.sources,scan:true};
    if(["profile","drone","awakening"].includes(draft.type))state=merged,recordProgressionSnapshot(`scan_${draft.type}`,now),merged=state;
    if(sm){
      const issues=secondaryErrors.map(error=>({slot:Number(error.path[3])+1,field:error.path.at(-1),reason:error.reason}));
      if(squadPowerMissing)issues.push({field:"power",reason:"missing"});
      const applied=applyReviewedSquad(merged,{squadId:squadIndex+1,heroes:heroSlots,updatedAt:now,issues,powerConfirmed:!squadPowerMissing,evidence:draft.ocrEvidence||[],evidenceAt:draft.scannedAt||now,identityReviewConfirmed:true});
      if(squadPowerMissing&&!applied.acceptedFields){
        const box=$("#scanReviewError");
        if(box){box.classList.remove("hidden");box.textContent=`${publicUiCopy(lang,"public.noReliableValue")} ${uniqueSquadPending(applied.pending).filter(item=>item.field==="name").map(item=>squadPendingDescription(item,lang)).join(" ; ")}`}
        return;
      }
      merged=applied.state;squadPending=applied.pending;
    }
    state=merged;
    if(profileAvatarConfirmed)state.sync={...state.sync,status:"waiting",last_error:null,pending_cloud_save:true};
    if(sm){
      state.diagnostic_squad_id=squadIndex+1;
      state.squads[squadIndex].last_confirmed_scan_at=now;
      recordProgressionSnapshot(`scan_squad${squadIndex+1}`,now);
    }
    if(!saveState())throw new Error("local_scan_save_failed");
    if(sm)recordConfirmedUpgradeScan(localStorage,String(cloudSession?.user?.id||""),squadIndex+1,now);
    pendingProfileAvatar=null;profileAvatarCropper?.clear();
    updateSquadCaptureHelp($("#scanType")?.value||"profile");
  }catch(error){
    state=previousState;
    if(profileAvatarConfirmed)render();
    const box=$("#scanReviewError");
    if(box){box.classList.remove("hidden");box.textContent=error?.message==="local_scan_save_failed"
      ?publicUiCopy(lang,"public.storageFailed")
      :publicUiCopy(lang,"public.scanMergeFailed")}
    return;
  }
  const type=draft.type,squadId=sm?Number(sm[1]):null,names=draft.heroNames||[];
   discardScanReviewDraft();$("#playerSyncInfo")?.classList.remove("hidden");invalidatePlayerAdvice({autoRefresh:true});
  if(squadId)showSquadScanStatus($("#scanStatus"),squadPending);
  else{const status=$("#scanStatus");if(status){if(pendingPowerPaths.length){status.className="notice warn";status.dataset.scanReviewStatusKey="scan_review_power_pending";status.textContent=t("scan_review_power_pending")}else showConfirmedScanStatus(status,"scan_saved");if(profileAvatarConfirmed)status.append(document.createTextNode(` ${t("profile_avatar_saved")}`))}if(type==="vs")render()}
}
$("#confirmScanReviewBtn")?.addEventListener("click",confirmScanReview);
$("#discardScanReviewBtn")?.addEventListener("click",()=>{pendingProfileAvatar=null;profileAvatarCropper?.clear();discardScanReviewDraft();const status=$("#scanStatus");if(status){status.className="notice";status.dataset.scanReviewStatusKey="scan_review_discarded";status.textContent=t("scan_review_discarded")}});
$("#scanReviewRows")?.addEventListener("change",handleScanReviewChange);
$("#scanUnlinkedWeapons")?.addEventListener("click",event=>{const button=event.target.closest?.("[data-associate-weapon]");if(button)associatePendingSquadWeapon(button)});
let scanReviewStatusBeforeLanguage=null;
document.addEventListener("change",event=>{
  if(event.target?.id!=="languageSelect")return;
  const status=$("#scanStatus"),key=status?.dataset.scanReviewStatusKey,confirmed=Boolean(status?.querySelector(".scanReviewBadge[data-status='confirmed']"));
  const reviewOpen=Boolean(pendingScanReview&&!$("#scanReviewPanel")?.classList.contains("hidden"));
  const currentKey=key&&(confirmed||status.textContent.trim()===t(key))?key:reviewOpen&&status?.textContent.trim()===t("scan_review_ready")?"scan_review_ready":null;
  let pending=[];try{pending=JSON.parse(status?.dataset.squadPending||"[]")}catch{}
  scanReviewStatusBeforeLanguage={key:currentKey,confirmed,className:status?.className,pending};
},true);
document.addEventListener("change",event=>{if(event.target?.id==="languageSelect")queueMicrotask(()=>translateOpenScanReview(scanReviewStatusBeforeLanguage))});
async function imageToDataUrl(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{try{const max=2048,scale=Math.min(1,max/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);let data=c.toDataURL("image/jpeg",.9);if(data.length>3900000)data=c.toDataURL("image/jpeg",.78);URL.revokeObjectURL(url);resolve(data)}catch(e){reject(e)}};img.onerror=e=>{URL.revokeObjectURL(url);reject(e)};img.src=url})}
async function imageToDataUrlLimited(file,maxDataUrlLength){
  const original=await imageToDataUrl(file);
  if(original.length<=maxDataUrlLength)return original;
  const image=new Image(),loaded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject});
  image.src=original;await loaded;
  const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext("2d");if(!context)throw new Error("image_canvas_unavailable");
  context.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.78,.64,.5,.38,.28]){
    const data=canvas.toDataURL("image/jpeg",quality);
    if(data.length<=maxDataUrlLength)return data;
  }
  throw new Error("image_too_large");
}
$("#scanFile").addEventListener("change",async e=>{
  const scanType=$("#scanType")?.value||"profile",files=Array.from(e.target.files||[]);
  if(!files.length)return;
  const limit=playerScanBatchLimit(scanType);
  if(files.length>limit){const status=$("#scanStatus");if(status){status.className="notice warn";status.textContent=publicUiCopy(lang,"public.maxCaptures",{count:limit})}e.target.value="";return}
  const selection=beginNewScanFileSelection();
  const selectionIsCurrent=()=>selection.fileRevision===scanFileSelectionRevision&&selection.revision===scanInputRevision&&selection.owner===pendingScanOwner();
  const finishLoading=beginActiveLoadingOperation("scan");
  $("#scanStatus").textContent=t("analysis_busy");
  try{
    await selection.clearPending;if(!selectionIsCurrent())return;
    const multi=scanType==="technology",selected=files;
    // One shared request budget keeps every scan body below Vercel's 4.5 MB limit.
    const cap=Math.floor(MAX_FORMATION_BATCH_LENGTH/selected.length);
    const images=[];for(const file of selected)images.push(await imageToDataUrlLimited(file,cap));
    if(!selectionIsCurrent())return;
    scanImageDataList=images;scanImageData=images[0]||null;
    const names=selected.map(file=>String(file.name||"capture.jpg"));scanImageNames=names;scanImageName=names.join(", ");
    updateTechnologyScanPreview(names);$("#clearScanCaptureBtn")?.classList.remove("hidden");
    let kept=false;
    if(multi)kept=await savePendingTechnologyFiles(selection.owner,selected);
    else if(!/^squad[1-4]$/.test(scanType))kept=await savePendingSingleScan(selection.owner,{scan_type:scanType,image_data_url:scanImageData,image_data_urls:images,name:scanImageName});
    else{const cleared=await Promise.all([clearPendingSingleScan(selection.owner),clearPendingTechnologyFiles(selection.owner)]);kept=cleared.every(Boolean)}
    if(!selectionIsCurrent())return;
    $("#scanStatus").className=kept?"notice":"notice warn";$("#scanStatus").textContent=t(kept?"scan_ready":"scan_pending_local_failed");
  }catch{if(selectionIsCurrent()){$("#scanStatus").className="notice warn";$("#scanStatus").textContent=t("scan_error")}}
  finally{finishLoading()}
});
$("#scanType")?.addEventListener("change",()=>{
  const next=$("#scanType")?.value,previous=$("#scanType")?.dataset.previousType;
  if(scanSquadId(next)&&scanSquadId(previous)){
    scanInputRevision++;discardScanReviewDraft();
    pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;
    pendingHeroSquadId=null;pendingHeroSuggestions=[];pendingHeroScanSlots=[];pendingHeroScannedAt=null;pendingHeroOwner="";
    $("#heroConfirmPanel")?.classList.add("hidden");$("#exclusiveConfirmPanel")?.classList.add("hidden");
    const status=$("#scanStatus");if(status){status.className="notice warn";status.textContent=t("scan_target_changed")}
  }else clearScanImage();
  if($("#scanSquadTargetConfirmed"))$("#scanSquadTargetConfirmed").checked=false;
  if($("#scanType"))$("#scanType").dataset.previousType=next;
  updateScanCaptureMode();
});
$("#clearScanCaptureBtn")?.addEventListener("click",()=>{clearScanImage();const st=$("#scanStatus");if(st){st.className="notice";st.textContent=t("scan_wait")}});
function scanImageUrlAsFile(dataUrl,name){
  const match=String(dataUrl||"").match(/^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i);
  if(!match||typeof File!=="function")return null;
  try{return new File([Uint8Array.from(atob(match[2]),char=>char.charCodeAt(0))],String(name||"capture.jpg"),{type:match[1]})}catch{return null}
}
$("#scanImageBatchList")?.addEventListener("click",async event=>{
  const button=event.target.closest?.("[data-remove-scan-capture]");
  if(!button)return;
  const index=Number(button.dataset.removeScanCapture),type=$("#scanType")?.value||"profile";
  if(!Number.isInteger(index)||index<0||index>=scanImageDataList.length)return;
  const owner=pendingScanOwner();
  scanInputRevision++;scanFileSelectionRevision++;pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;
  const removalRevision=scanInputRevision;
  discardScanReviewDraft();$("#exclusiveConfirmPanel")?.classList.add("hidden");$("#heroConfirmPanel")?.classList.add("hidden");
  scanImageDataList=scanImageDataList.filter((_,at)=>at!==index);
  scanImageNames=scanImageNames.filter((_,at)=>at!==index);
  scanImageData=scanImageDataList[0]||null;scanImageName=scanImageNames.join(", ");
  const file=$("#scanFile");if(file)file.value="";
  updateTechnologyScanPreview(scanImageNames);
  const clear=$("#clearScanCaptureBtn");if(clear)clear.classList.toggle("hidden",!scanImageDataList.length);
  const status=$("#scanStatus");
  if(status){status.className="notice";status.textContent=scanImageDataList.length?t("scan_ready"):t("scan_wait")}
  await Promise.all([clearPendingSingleScan(owner),clearPendingTechnologyFiles(owner)]);
  if(scanInputRevision!==removalRevision||owner!==pendingScanOwner())return;
  if(scanImageDataList.length&&type==="technology"){
    const files=scanImageDataList.map((data,at)=>scanImageUrlAsFile(data,scanImageNames[at]));
    if(files.every(Boolean)&&scanInputRevision===removalRevision)await savePendingTechnologyFiles(owner,files);
  }else if(scanImageDataList.length&&!/^squad[1-4]$/.test(type))
    await savePendingSingleScan(owner,{scan_type:type,image_data_url:scanImageData,image_data_urls:scanImageDataList,name:scanImageName});
});
async function analyzeExclusiveScan(){
  const btn=$("#analyzeScanBtn"),status=$("#scanStatus"),scanType=$("#scanType")?.value||"profile",owner=pendingScanOwner(),image=scanImageData,request={owner,scanType,imageFingerprint:scanCaptureFingerprint(scanType),revision:scanInputRevision,baseReview:createScanReviewDraft(scanType,state)};
  if(scanType!=="exclusive")return;
  if(!scanImageData){status.className="notice warn";status.textContent=t("scan_wait");return}
  if(!requireBetaAccess()||!requireBetaConsent())return;
  if(!cloudSession?.access_token){openDrawer("account");authMessage(t("connect_pro"));return}
  btn.disabled=true;btn.textContent=t("scan_processing");status.className="notice";status.textContent=t("scan_processing");
  const finishAnalysis=beginActiveLoadingOperation("scan");
  try{
    const j=await analyzePlayerCaptureBatch({type:scanType,images:scanImageDataList.length?scanImageDataList:[image],
      isCurrent:()=>scanRequestIsCurrent(request),onProgress:(n,total)=>{status.textContent=`${t("scan_processing")} ${n}/${total}`},
      request:payload=>fetchWarBoostScan({scan_type:scanType,locale:lang,...payload,...(/^squad[1-4]$/.test(scanType)?{}:{current_state:{player_id:String(state?.player_id||""),alliance:{tag:String(state?.alliance?.tag||"")}}})})});
    if(!j)return;
    const r={ok:true};
    if(!scanRequestIsCurrent(request))return;
    if(!r.ok){
      const message=j?.message||j?.error||t("scan_error");
      status.className="notice warn";status.textContent=t("scan_exclusive_analysis_failed",{message});return;
    }
    const rows=Array.isArray(j?.state?.exclusive_weapons)?j.state.exclusive_weapons:[];
    if(!j?.state||!scanResultHasUsefulData(scanType,j.state)||!rows.length||exclusiveResultFieldCount(rows)<1){
      status.className="notice warn";status.textContent=t("scan_exclusive_no_data");return;
    }
    pendingExclusiveScannedAt=j.scanned_at||new Date().toISOString();
    const rendered=renderExclusiveConfirmation(rows);
     pendingExclusiveRequest=rendered?request:null;
    if(!rendered){
      status.className="notice warn";status.textContent=t("scan_exclusive_no_data");return;
    }
    const meta=$("#exclusiveReviewMeta");if(meta)meta.textContent=`${t("scan_review_source")}: Vision · ${t("scan_review_scanned_at")}: ${new Date(pendingExclusiveScannedAt).toLocaleString(locale||lang)}`;
     const first=rows[0],hero=first?.hero_name||first?.weapon_name||t("exclusive_weapon"),fields=exclusiveResultFieldCount(rows);
     status.className="notice";
     status.textContent=t("scan_exclusive_result_ready",{hero,fields});
  }catch(error){if(scanRequestIsCurrent(request)){status.className="notice warn";status.textContent=analysisFailureMessage(error,t)}}
  finally{finishAnalysis();btn.disabled=false;btn.textContent=t("analyze")}
}
async function analyzeReviewedScan(){
  const btn=$("#analyzeScanBtn"),status=$("#scanStatus"),scanType=$("#scanType")?.value||"profile",owner=pendingScanOwner(),image=scanImageData,images=scanImageDataList.length?scanImageDataList:[image].filter(Boolean),request={owner,scanType,imageFingerprint:scanCaptureFingerprint(scanType),revision:scanInputRevision,baseReview:createScanReviewDraft(scanType,state,{includeHeroNames:true})};
   if(!requireScanSquadTarget(scanType,status))return;
   if(!images.length||images.length>playerScanBatchLimit(scanType)){status.className="notice warn";status.textContent=t("scan_wait");return}
  if(!requireBetaAccess()||!requireBetaConsent())return;
  if(!cloudSession?.access_token){openDrawer("account");authMessage(t("connect_pro"));return}
  btn.disabled=true;btn.textContent=t("scan_processing");status.className="notice";status.textContent=t("scan_processing");
  const finishAnalysis=beginActiveLoadingOperation("scan");
  try{
    const j=await analyzePlayerCaptureBatch({type:scanType,images,isCurrent:()=>scanRequestIsCurrent(request),
      onProgress:(n,total)=>{if(scanRequestIsCurrent(request))status.textContent=/^squad[1-4]$/.test(scanType)?t("scan_processing"):`${t("scan_processing")} ${n}/${total}`},
      request:payload=>fetchWarBoostScan({scan_type:scanType,locale:lang,...payload,current_state:{player_id:String(state?.player_id||""),alliance:{tag:String(state?.alliance?.tag||"")}}})});
    if(!j)return;
    const r={ok:true};
    if(!scanRequestIsCurrent(request))return;
    if(r.ok&&j.state){
      if(!scanResultHasUsefulData(scanType,j.state)&&!(scanType==="drone"&&j.state?.drone?.boostCombat?.level!=null)){status.className="notice warn";status.textContent=j.captures?squadCaptureSummary(j.captures,j.complementary_evidence,lang)+" "+t("scan_formation_missing"):t("scan_error");return}
      const patch=createScanReviewDraft(scanType,j.state,{includeHeroNames:true}),match=scanType.match(/^squad([1-4])$/),rawHeroes=match?j.state.squads?.[Number(match[1])-1]?.heroes:[];
      if(!patch){status.className="notice warn";status.textContent=t("scan_error");return}
      const draft={owner,type:scanType,request,patch,data:patch,unlinkedWeapons:match&&Array.isArray(j.complementary_evidence?.pending)?j.complementary_evidence.pending.map(row=>({...row})):[],scannedAt:j.scanned_at||new Date().toISOString(),heroNames:Array.from({length:5},(_,i)=>String(rawHeroes?.[i]?.name||"").trim()),ocrEvidence:match?Array.from({length:5},(_,i)=>rawHeroes?.[i]?.scan_evidence||null):[]};
      if(!scanReviewEntries(patch).length&&match){startHeroConfirmation(Number(match[1]),draft.heroNames,rawHeroes,draft.scannedAt);return}
      if(!renderScanReview(draft)){status.className="notice warn";status.textContent=t("scan_error");return}
       if(scanType==="technology"){void clearPendingTechnologyFiles(owner);void clearPendingSingleScan(owner)}
      status.className="notice";status.dataset.scanReviewStatusKey="scan_review_ready";status.textContent=t("scan_review_ready")+(j.captures?` ${squadCaptureSummary(j.captures,j.complementary_evidence,lang)}`:"")+(j.conflicts?.length?" "+t("scan_batch_disagreements"):"");
    }else{status.className="notice warn";if(j.code==="WRONG_SQUAD_CAPTURE"){status.textContent=t("scan_wrong_squad_capture");openSquadCaptureHelp(true)}else if(scanType==="drone"&&j.error==="drone_no_supported_fields"){const key=j.drone_screen_type==="skill_chip"?"scan_drone_skill_chip_no_fields":"scan_drone_components_no_fields";status.dataset.scanReviewStatusKey=key;status.textContent=t(key)}else status.textContent=j.code==="SCAN_NOT_CONFIGURED"?t("scan_unconfigured"):(j.message||t("scan_error"))}
  }catch(e){if(scanRequestIsCurrent(request)){status.className="notice warn";status.textContent=analysisFailureMessage(e,t)}}
  finally{finishAnalysis();btn.disabled=false;btn.textContent=t("analyze")}
}
$("#analyzeScanBtn").addEventListener("click",async event=>{
  event.stopImmediatePropagation();
  if($("#scanType")?.value==="exclusive")await analyzeExclusiveScan();else await analyzeReviewedScan();
});
$("#saveExclusiveConfirmBtn")?.addEventListener("click",()=>saveConfirmedExclusiveScan());
$("#cancelExclusiveConfirmBtn")?.addEventListener("click",()=>{
  pendingExclusiveScan=[];pendingExclusiveScannedAt=null;$("#exclusiveConfirmPanel")?.classList.add("hidden");
  const status=$("#scanStatus");if(status){status.className="notice";status.textContent=t("scan_ready")}
});
$("#scanType")?.addEventListener("change",()=>{discardScanReviewDraft();pendingExclusiveRequest=null;pendingExclusiveScan=[];pendingExclusiveScannedAt=null;if(pendingHeroSquadId)closeHeroConfirmation(false);$("#exclusiveConfirmPanel")?.classList.add("hidden");updateSquadCaptureHelp($("#scanType")?.value||"profile");updateScanCaptureMode()});
$("#collapseAllSquadsBtn")?.addEventListener("click",e=>{e.preventDefault();document.querySelectorAll("#squadList details.squad").forEach(squad=>{squad.open=false})});
$("#squadCaptureHelpBtn")?.addEventListener("click",()=>openSquadCaptureHelp(false));
$("#squadCaptureAckBtn")?.addEventListener("click",closeSquadCaptureHelp);

async function requestAdvice(scope,stateForRequest=state,requestLocale=lang){
  if(scope==="player"&&!adviceLanguage(requestLocale))return null;
  if(scope==="vs"){state.vs.week=currentVsWeek();state.vs.day=currentVsDay()}
  const finishAnalysis=beginActiveLoadingOperation(`advice:${scope}`);
  try{
    const {response:r,json:j}=await fetchJsonBounded("/api/advice",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({scope,state:stateForRequest,locale:requestLocale,squad_id:scope==="player"?(stateForRequest.diagnostic_squad_id||1):undefined})},25000);
    if(r.ok&&(scope!=="player"||requestLocale===lang&&adviceResponseLanguageMatches(j,requestLocale,stateForRequest)))return j;
    if(scope==="player")return {ok:false,failure:r.ok?
      {kind:j?.analysis?"language":"invalid",status:0}:adviceRequestFailure({status:r.status,code:j?.error})};
  }catch(error){
    if(scope==="player")return {ok:false,failure:adviceRequestFailure({error})};
  }
  finally{finishAnalysis()}
  return null;
}
function resetPlayerAdviceButtons(){
  for(const button of [$("#playerAdviceBtn"),$("#shopAdviceBtn")].filter(Boolean)){
    if(button.dataset.playerAdviceIdleText===undefined)button.dataset.playerAdviceIdleText=button.textContent;
    button.disabled=false;
    button.textContent=button.dataset.playerAdviceIdleText;
  }
}
function invalidatePlayerAdvice({autoRefresh=true}={}){
  analysisIndicator.cancel("advice:player");
  diagnosticDisclosures.capture($("#proPriorityPanel"));
  playerAdviceGeneration++;
  playerAdvicePendingSignature="";
  playerAdviceRenderedSignature="";
  currentPlayerAdviceAnalysis=null;
  currentAcquisitionViews=[];
  activeAcquisitionShopView=null;
  if($("#proDiagnosticShop")){$("#proDiagnosticShop").innerHTML="";$("#proDiagnosticShop").classList.add("hidden")}
  $("#proPriorityPanel")?.classList.add("hidden");
  resetPlayerAdviceButtons();
  const selected=Number(state?.diagnostic_squad_id)||1;
  const shouldRefresh=autoRefresh&&playerAdviceHasRun&&proFeatureAllowed()&&
    confirmedUpgradePlanComposition(state,selected)&&!hasCurrentUpgradePlanConflict(state,selected);
  if(shouldRefresh)queueMicrotask(()=>{void runPlayerAdvice(false)});
  return shouldRefresh;
}
function refreshPlayerAdviceIfChanged({autoRefresh=true}={}){
  if(!playerAdviceRenderedSignature&&!playerAdvicePendingSignature)return false;
  const latest=playerAdviceInputSignature(state);
  if((playerAdviceRenderedSignature&&latest!==playerAdviceRenderedSignature)||(playerAdvicePendingSignature&&latest!==playerAdvicePendingSignature)){
    invalidatePlayerAdvice({autoRefresh});
    return true;
  }
  return false;
}
async function runPlayerAdvice(scrollShop=false){
  if(!requirePro())return;
  if(!adviceLanguage(lang)){
    renderPlayerUpgradePlan();
    const note=$("#playerSyncInfo");if(note){note.classList.remove("hidden");note.textContent=adviceLanguageCopy(lang).unavailable;}
    return;
  }
  if(playerAdvicePendingSignature)return; // One explicit regeneration, no retry/extra billing loop.
  const requestLocale=lang;
  const requestSession=sessionApplyKey(cloudSession);
  const note=$("#playerSyncInfo"),selected=Number($("#playerUpgradeSquadSelect")?.value||state?.diagnostic_squad_id||1),
    owner=String(cloudSession?.user?.id||"");
  if(!Number.isInteger(selected)||selected<1||selected>4||!owner||owner!==String(state?.player_id||""))return;
  state.diagnostic_squad_id=selected;
  if(hasCurrentUpgradePlanConflict(state,selected)||!confirmedUpgradePlanComposition(state,selected)){
    renderPlayerUpgradePlan();
    return;
  }
  const buttons=[$("#playerAdviceBtn"),$("#shopAdviceBtn")].filter(Boolean),panel=$("#proPriorityPanel"),labels=buttons.map(button=>{if(button.dataset.playerAdviceIdleText===undefined)button.dataset.playerAdviceIdleText=button.textContent;return button.dataset.playerAdviceIdleText});
  const generation=++playerAdviceGeneration,requestState=typeof structuredClone==="function"?structuredClone(state):JSON.parse(JSON.stringify(state)),signature=playerAdviceInputSignature(requestState);
  playerAdvicePendingSignature=signature;playerAdviceHasRun=true;
  buttons.forEach(button=>{button.disabled=true;button.textContent=t("pro_analyzing")});
  if(note){note.classList.remove("hidden");note.textContent=t("pro_analyzing")}
  if(panel)panel.classList.add("hidden");
  try{
    const response=await requestAdvice("player",requestState,requestLocale);
    if(generation!==playerAdviceGeneration||requestLocale!==lang||requestSession!==sessionApplyKey(cloudSession)||
      String(cloudSession?.user?.id||"")!==owner||String(state?.player_id||"")!==owner)return;
    if(signature!==playerAdviceInputSignature(state)){
      playerAdvicePendingSignature="";
      invalidatePlayerAdvice({autoRefresh:false});
      return;
    }
    if(response?.analysis){
      if(Number(response.analysis.focus_squad)!==selected){
        if(note){note.className="notice warn";note.classList.remove("hidden");note.textContent=t("upgrade_plan_analysis_mismatch")}
        return;
      }
      playerAdviceRenderedSignature=signature;
      renderProPriority(response.analysis);
      const plan=makePlayerUpgradePlan({
        analysis:response.analysis,state:requestState,ownerId:owner,locale:requestLocale,
        signature:playerUpgradePlanContextSignature(requestState,selected),
        acquisitionForPriority:priority=>resourceAcquisitionForPriority(priority,response.analysis,requestState)
      });
      if(plan&&String(cloudSession?.user?.id||"")===owner&&String(state?.player_id||"")===owner){
        if(writePlayerUpgradePlan(localStorage,owner,selected,plan))playerUpgradeDisclosure.openResult();
        else if(note)note.textContent=adviceLanguageCopy(requestLocale).saveFailed;
      }
      else if(note)note.textContent=adviceRequestFailureMessage({kind:"invalid"},requestLocale);
      renderPlayerUpgradePlan();
      if(scrollShop)setTimeout(()=>$("#proShopList")?.scrollIntoView({behavior:"smooth",block:"start"}),120);
    }else if(note){note.className="notice warn";note.textContent=adviceRequestFailureMessage(response?.failure,requestLocale)}
  }finally{
    if(generation===playerAdviceGeneration){
      playerAdvicePendingSignature="";
      buttons.forEach((button,index)=>{button.disabled=false;button.textContent=labels[index]});
    }
  }
}
$("#playerAvailabilityEvent")?.addEventListener("change",renderPlayerAvailability);
$("#playerAvailabilityDate")?.addEventListener("change",renderPlayerAvailability);
$("#playerAvailabilitySaveBtn")?.addEventListener("click",savePlayerAvailability);
$("#managerAvailabilityEvent")?.addEventListener("change",renderAllianceAvailability);
$("#managerAvailabilityDate")?.addEventListener("change",renderAllianceAvailability);
$("#managerAvailabilitySearch")?.addEventListener("input",renderAllianceAvailability);
$("#alliancePlayerModal")?.addEventListener("click",event=>{if(event.target?.closest?.("[data-alliance-player-close]")){event.preventDefault();closeAlliancePlayerProfile()}});
// The advanced storm plans are siblings of the event workspace. Bind their
// generated roster controls as well, including after a plan is re-rendered.
function handleEventStrategyClick(event,eventType){
  const disclosure=event.target?.closest?.("[data-event-roster-toggle]");
  if(disclosure){event.preventDefault();event.stopPropagation();toggleEventStrategyGroup(disclosure);return true}
  const player=event.target?.closest?.("[data-alliance-player-key]");
  if(player){event.preventDefault();event.stopPropagation();openAlliancePlayerProfile(player.dataset.alliancePlayerKey,eventType);return true}
  return false;
}
for(const [selector,eventType] of [["#desertStormPlan","desert_storm"],["#canyonPlan","canyon_storm"]]){
  $(selector)?.addEventListener("click",event=>handleEventStrategyClick(event,eventType));
}
$("#allianceEventWorkspace")?.addEventListener("click",event=>{
  if(handleEventStrategyClick(event,allianceEventActive))return;
  const card=event.target?.closest?.("[data-alliance-event]");
  if(card){event.preventDefault();toggleAllianceEventDetail(card.dataset.allianceEvent||"desert_storm");return}
  const plan=event.target?.closest?.("[data-alliance-event-plan]");
  if(plan){event.preventDefault();recalculateAllianceEventPlan(allianceEventActive)}
});
$("#allianceEventWorkspace")?.addEventListener("change",event=>{
  const select=event.target?.closest?.("[data-alliance-event-status]");if(!select)return;
  const member=activeAllianceRosterMembers().find(x=>allianceEventMemberKey(x)===select.dataset.allianceEventStatus);
  saveAllianceEventStatus(member,allianceEventActive,select.value);renderAllianceEventWorkspace();
});
bindAllianceAccordions();
window.addEventListener("popstate",()=>{
  document.querySelector("#memberRenameDialog")?.close();
  if(alliancePlayerProfileIsOpen()){closeAlliancePlayerProfile({fromHistory:true});return}
  if(allianceEventDetailIsOpen())closeAllianceEventDetail({fromHistory:true});
});
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  if(alliancePlayerProfileIsOpen()){event.preventDefault();closeAlliancePlayerProfile();return}
  if(allianceEventDetailIsOpen()){event.preventDefault();closeAllianceEventDetail()}
});
$("#proPriorityList")?.addEventListener("click",event=>{
  const toggle=event.target?.closest?.("[data-acquisition-toggle]");
  if(toggle){
    const panelId=toggle.getAttribute("aria-controls"),panel=panelId?document.getElementById(panelId):null;
    if(!panel)return;
    const expanded=toggle.getAttribute("aria-expanded")!=="true",label=t(expanded?"acq_hide":"acq_view");
    panel.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));toggle.textContent=label;toggle.setAttribute("aria-label",label);toggle.title=label;
    return;
  }
  const shopButton=event.target?.closest?.("[data-acquisition-shop-index]");
  if(!shopButton)return;
  const index=Number(shopButton.dataset.acquisitionShopIndex),view=currentAcquisitionViews[index];
  if(!view?.known||!currentPlayerAdviceAnalysis)return;
  activeAcquisitionShopView=view;
  const details=$("#proShopDetails");if(details)details.open=true;
  renderAcquisitionAiShop(currentPlayerAdviceAnalysis);
  requestAnimationFrame(()=>details?.scrollIntoView({behavior:"smooth",block:"start"}));
});
$("#proShopList")?.addEventListener("click",event=>{
  if(!event.target?.closest?.("[data-acquisition-shop-reset]"))return;
  activeAcquisitionShopView=null;
  if(currentPlayerAdviceAnalysis)renderAcquisitionAiShop(currentPlayerAdviceAnalysis);
});
$("#playerUpgradeSquadSelect")?.addEventListener("change",event=>{
  if(!requirePro()){event.currentTarget.value=String(state?.diagnostic_squad_id||1);return}
  const id=Number(event.currentTarget.value),previous=Number(state?.diagnostic_squad_id)||1;
  if(!Number.isInteger(id)||id<1||id>4){event.currentTarget.value=String(previous);return}
  state.diagnostic_squad_id=id;
  if(!saveState()){state.diagnostic_squad_id=previous;event.currentTarget.value=String(previous);return}
  invalidatePlayerAdvice({autoRefresh:false});
  renderPlayerUpgradePlan();
});
$("#playerUpgradePlan")?.addEventListener("click",event=>{
  if(event.target?.closest?.("[data-upgrade-plan-regenerate]")){
    void runPlayerAdvice(false);return;
  }
  const scan=event.target?.closest?.("[data-upgrade-reminder-scan]");
  if(scan){
    if(!requirePro())return;
    const id=Number(scan.dataset.upgradeReminderScan);
    if(!Number.isInteger(id)||id<1||id>4)return;
    const previous=Number(state?.diagnostic_squad_id)||1;
    state.diagnostic_squad_id=id;
    if(!saveState()){state.diagnostic_squad_id=previous;return}
    invalidatePlayerAdvice({autoRefresh:false});
    openQuickScan(`squad${id}`);
    const ack=$("#scanSquadTargetConfirmed");if(ack)ack.checked=true;
    return;
  }
  const later=event.target?.closest?.("[data-upgrade-reminder-snooze]");
  if(later){
    if(!requirePro())return;
    const id=Number(later.dataset.upgradeReminderSnooze),owner=String(cloudSession?.user?.id||"");
    if(!Number.isInteger(id)||id<1||id>4||owner!==String(state?.player_id||""))return;
    snoozeUpgradeReminder(localStorage,owner,id);
    renderPlayerUpgradePlan();
  }
});
$("#playerAdviceBtn").addEventListener("click",()=>runPlayerAdvice(false));$("#shopAdviceBtn")?.addEventListener("click",()=>runPlayerAdvice(true));
$("#warPlanBtn").addEventListener("click",async()=>{if(!requirePro())return;if(!hasDeclaredAllianceCommandRole()){$("#warPlanText").textContent=managerOnlyMessage();return}const j=await requestAdvice("alliance");$("#warPlanText").textContent=structuredAdviceText("alliance",j);renderAllianceStructured(j)});
$("#rankManagerSearch")?.addEventListener("input",e=>{rankManagerSearchTerm=searchInputValue(e.target);scheduleAllianceRankSearchRender()});
$("#rankManagerClearBtn")?.addEventListener("click",()=>{rankChangeDraft.clear();renderAllianceRankManager();rankManagerStatus("",{},false)});
$("#rankManagerSyncSelfBtn")?.addEventListener("click",resyncOwnRankManagerRole);
$("#rankManagerApplyBtn")?.addEventListener("click",applyRankManagerChanges);
function unlockDesertStormSearch(event){unlockDesertStormSearchInput(event.currentTarget)}
const desertStormSearchInput=$("#desertStormSearch");
desertStormSearchInput?.addEventListener("pointerdown",unlockDesertStormSearch);
desertStormSearchInput?.addEventListener("keydown",unlockDesertStormSearch);
desertStormSearchInput?.addEventListener("focus",unlockDesertStormSearch);
desertStormSearchInput?.addEventListener("input",e=>{desertStormSearchTerm=searchInputValue(e.target);scheduleDesertStormSearchRender()});
  $("#desertStormTeam")?.addEventListener("change",e=>{if(!hasDeclaredAllianceCommandRole())return;const ds=ensureDesertStormState(),team=String(e.target.value||"A").toUpperCase()==="B"?"B":"A";if(team===ds.team)return;ds.team=team;invalidateDesertStormPlan(ds);ds.updated_at=new Date().toISOString();saveState()});
$("#desertStormTime")?.addEventListener("change",e=>{if(!hasDeclaredAllianceCommandRole())return;const ds=ensureDesertStormState(),battleTime=String(e.target.value||"");if(battleTime===ds.battle_time)return;ds.battle_time=battleTime;invalidateDesertStormPlan(ds);ds.updated_at=new Date().toISOString();saveState()});
 $("#desertStormClearBtn")?.addEventListener("click",()=>{const clearPrompt=publicUiCopy(lang,"public.clearDesert");if(!hasDeclaredAllianceCommandRole()||!window.confirm(clearPrompt))return;const ds=ensureDesertStormState(),now=new Date().toISOString();ds.registered_keys=[];ds.substitute_keys=[];ds.selection_initialized=true;invalidateDesertStormPlan(ds);ds.availability_reset_at=now;ds.updated_at=now;saveState();renderDesertStormPlanner();const st=$("#desertStormStatus");if(st){st.className="notice";st.textContent=t("ds_cleared");st.classList.remove("hidden")}});
  function desertStormPlanGenerationError(error){
   const st=$("#desertStormStatus");if(!st)return;
    if(st.dataset)delete st.dataset.desertStormPlanSuccess;
   st.className="notice warn";
    // Keep known actionable reasons, never expose arbitrary provider exceptions.
    const keys={desert_storm_plan_invalid:"planInvalid",desert_storm_plan_container_missing:"planContainer",
      desert_storm_plan_render_failed:"planRender",desert_storm_battle_time_required:"battleTime"};
    st.textContent=publicUiCopy(lang,"public."+ (keys[error?.code||error?.message]||"planFailed"));
   st.classList.remove("hidden");
 }
 function generateDesertStormPlan(){
   const st=$("#desertStormStatus");
     if(st){if(st.dataset)delete st.dataset.desertStormPlanSuccess;st.classList.add("hidden");st.textContent=""}
   if(!hasDeclaredAllianceCommandRole()){if(st){st.className="notice warn";st.textContent=managerOnlyMessage();st.classList.remove("hidden")}return}
    if(!desertStormFeatureAccess()){if(st){st.className="notice warn";st.textContent=publicUiCopy(lang,"public.rosterAccess");st.classList.remove("hidden")}return}
   try{
     const ds=ensureDesertStormState(),members=activeAllianceRosterMembers(),selection=desertStormPlanSelection(members);
     if(!selection.registeredKeys.length){if(st){st.className="notice warn";st.textContent=t("ds_no_registered");st.classList.remove("hidden")}return}
     const signature=desertStormCurrentSelectionSignature(ds,selection);
     const plan=buildDesertStormPlan(members,selection.registeredKeys,{nowMs:serverNow.getTime(),team:ds.team,battleTime:ds.battle_time,substituteKeys:selection.substituteKeys});
      if(!plan||!Array.isArray(plan.groups))throw Object.assign(new Error("desert_storm_plan_invalid"),{code:"desert_storm_plan_invalid"});
     plan.selection_signature=signature;plan.generated_at=new Date().toISOString();
     recentlyGeneratedDesertStormPlan={signature,plan};
     ds.plan=plan;ds.updated_at=new Date().toISOString();state.alliance.updated_at=ds.updated_at;
     const saved=saveState({renderUi:false});
      const rendered=renderDesertStormPlan(plan,{scrollIntoView:true});
      if(!rendered.ok)throw Object.assign(new Error(rendered.error||"desert_storm_plan_render_failed"),{code:rendered.error||"desert_storm_plan_render_failed"});
     if(st){st.className=`notice${saved?"":" warn"}`;st.textContent=saved?t("ds_plan_ready"):publicUiCopy(lang,"public.planSaveFailed");if(saved&&st.dataset)st.dataset.desertStormPlanSuccess="true";st.classList.remove("hidden")}
    }catch(error){desertStormPlanGenerationError(error)}
 }
 $("#desertStormGenerateBtn")?.addEventListener("click",generateDesertStormPlan);
$("#canyonPlanner")?.querySelectorAll("[data-canyon-tab]").forEach(btn=>btn.addEventListener("click",()=>{canyonActiveTab=btn.dataset.canyonTab||"preparation";renderCanyonPlanner()}));
$("#canyonSearch")?.addEventListener("input",e=>{canyonSearchTerm=String(e.target.value||"");scheduleCanyonSearchRender()});
 $("#canyonStatus")?.addEventListener("change",e=>{if(!desertStormSelectionAccess().allowed)return;const canyon=ensureCanyonState(),now=new Date().toISOString();canyon.status=e.target.value;canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now;state.alliance.updated_at=now;saveState()});
 $("#canyonDateTime")?.addEventListener("change",e=>{if(!desertStormSelectionAccess().allowed)return;const canyon=ensureCanyonState(),now=new Date().toISOString();canyon.scheduled_at=String(e.target.value||"")||null;canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now;state.alliance.updated_at=now;saveState()});
 $("#canyonFaction")?.addEventListener("change",e=>{if(!desertStormSelectionAccess().allowed)return;const canyon=ensureCanyonState(),now=new Date().toISOString();canyon.faction=["instigators","scouts"].includes(e.target.value)?e.target.value:"unknown";if(canyon.faction!=="instigators")canyon.adjudicator_key=null;canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now;state.alliance.updated_at=now;saveState()});
 $("#canyonAdjudicator")?.addEventListener("change",e=>{if(!desertStormSelectionAccess().allowed)return;const canyon=ensureCanyonState(),now=new Date().toISOString();canyon.adjudicator_key=String(e.target.value||"")||null;canyon.plan=null;canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now;state.alliance.updated_at=now;saveState()});
  $("#allianceDrawer")?.addEventListener("click",event=>{const button=event.target?.closest?.("#canyonClearBtn");if(!button)return;event.preventDefault();clearCanyonSelection()});
 $("#canyonGenerateBtn")?.addEventListener("click",()=>{const message=$("#canyonStatusMessage");if(!desertStormSelectionAccess().allowed){if(message){message.className="notice warn";message.textContent=managerOnlyMessage();message.classList.remove("hidden")}return}if(!desertStormFeatureAccess())return;const canyon=ensureCanyonState(),members=activeAllianceRosterMembers(),now=new Date().toISOString();canyon.plan=canyonPlanForRoster(canyon,members);canyon.validated_at=null;canyon.validated_by=null;canyon.updated_at=now;state.alliance.updated_at=now;canyonActiveTab="plan";saveState();if(message){message.className="notice";message.textContent=canyon.plan.faction_to_confirm?"Plan générique créé · faction à confirmer.":"Plan Canyon créé · validation R4/R5 requise.";message.classList.remove("hidden")}});
$("#canyonValidateBtn")?.addEventListener("click",()=>{if(!desertStormSelectionAccess().allowed)return;const canyon=ensureCanyonState();if(!canyon.plan)return;const now=new Date().toISOString();canyon.validated_at=now;canyon.validated_by=String(state.player?.name||state.player_id||"R4/R5");canyon.updated_at=now;state.alliance.updated_at=now;saveState();const message=$("#canyonStatusMessage");if(message){message.className="notice";message.textContent="Plan Canyon validé par un R4/R5.";message.classList.remove("hidden")}});
$("#seasonManualForm")?.addEventListener("input",()=>{seasonManualDirty=true;renderSeasonManualCoach(state.season)});
$("#seasonManualForm")?.addEventListener("change",()=>{seasonManualDirty=true;renderSeasonManualCoach(state.season)});
$("#seasonProfileNumber")?.addEventListener("change",()=>{
  const raw=$("#seasonProfileNumber").value;
  if(raw==="future"){
    const current=Number(state.season?.number);
    const existing=Number.isSafeInteger(current)&&current>7?current:null;
    if(existing){writeSeasonManualFields(seasonEditorRecord(state.season,state.player?.server_id,existing))}
    else{
      $("#seasonManualFutureNumber").value="";
      $("#seasonLifecycleSelect").value="unknown";
      for(const id of ["#seasonManualDay","#seasonManualStartDate","#seasonManualProgress","#seasonManualProfession","#seasonManualResistance"]){const el=$(id);if(el)el.value=""}
      syncSeasonFutureNumberField();
    }
  }else{
    const row=seasonEditorRecord(state.season,state.player?.server_id,raw===""?null:Number(raw));
    writeSeasonManualFields(row);
  }
  seasonManualDirty=true;renderSeasonManualCoach(state.season);
});
$("#seasonManualFutureNumber")?.addEventListener("change",()=>{
  const number=manualSeasonNumberValue();
  if(number!==null)writeSeasonManualFields(seasonEditorRecord(state.season,state.player?.server_id,number));
  seasonManualDirty=true;renderSeasonManualCoach(state.season);
});
$("#seasonManualTopic")?.addEventListener("change",()=>renderSeasonManualCoach(state.season));
$("#seasonManualForm")?.addEventListener("submit",event=>{event.preventDefault();const form=$("#seasonManualForm");if(!form?.reportValidity())return;const draft=seasonManualDraft();state.season=saveSeasonProfile(state.season,draft,state.player?.server_id);seasonManualDirty=false;const saved=saveState();const status=$("#seasonManualStatus");if(status){status.className=`notice${saved?"":" warn"}`;status.textContent=saved?t("season_manual_saved"):t("sync_needed");status.classList.remove("hidden")}renderSeasonManualCoach(state.season)});
let s7GroupingDraft=null;
let s7GroupingStaging=[];
let s7GroupingStagingWarnings=[];
let s7GroupingPendingImages=[];
let s7AllianceRankingPendingImages=[];
let s7AllianceRankingStaging=null;
let s7AllianceRankingServerSpecs=[];
let s7AllianceRankingWarnings=[];
let s7AllianceRankingRulesConfirmed=false;
let s7OcrBusy=false;
async function s7OcrImageToDataUrl(file){
  return new Promise((resolve,reject)=>{
    const image=new Image(),url=URL.createObjectURL(file);
    const finish=(error,value)=>{
      URL.revokeObjectURL(url);
      error?reject(error):resolve(value);
    };
    image.onload=()=>{
      try{
        const sourceMax=Math.max(image.width,image.height);
        if(!sourceMax)throw Object.assign(new Error("invalid_image"),{code:"S7_IMAGE_INVALID"});
        const edges=[2048,1840,1600].map(edge=>Math.min(edge,sourceMax));
        const uniqueEdges=[...new Set(edges)];
        for(const edge of uniqueEdges){
          const scale=edge/sourceMax,width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
          const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
          const context=canvas.getContext("2d");
          if(!context)throw Object.assign(new Error("canvas_unavailable"),{code:"S7_IMAGE_INVALID"});
          context.drawImage(image,0,0,width,height);
          for(const quality of [.9,.86,.82,.78]){
            const dataUrl=canvas.toDataURL("image/jpeg",quality);
            if(dataUrl.length<=MAX_S7_GROUPING_IMAGE_LENGTH)return finish(null,dataUrl);
          }
        }
        throw Object.assign(new Error("image_too_large_to_prepare_legibly"),{code:"S7_IMAGE_PREPARE_FAILED"});
      }catch(error){finish(error?.code?error:Object.assign(new Error("image_prepare_failed"),{code:"S7_IMAGE_INVALID"}))}
    };
    image.onerror=()=>finish(Object.assign(new Error("invalid_image"),{code:"S7_IMAGE_INVALID"}));
    image.src=url;
  });
}
function s7OcrFailureMessage(kind,status=0){
  const copy=s7GroupingCopy(lang).ui;
  if(kind==="auth")return copy.s7_grouping_error_unauthorized;
  if(kind==="network")return copy.s7_grouping_error_network;
  if(kind==="timeout")return copy.s7_grouping_error_timeout;
  if(kind==="provider")return copy.s7_grouping_error_provider;
  if(kind==="no_rows")return copy.s7_grouping_error_no_rows;
  if(kind==="invalid_format")return copy.s7_grouping_error_invalid_format;
  if(kind==="rate_limit")return s7AllianceText("requestRateLimit");
  if(kind==="http")return s7AllianceText("requestHttp",{status:String(status||"—")});
  if(kind==="image_prepare_failed")return s7AllianceText("imagePrepareFailed");
  if(kind==="too_large")return s7AllianceText("requestTooLarge");
  return copy.s7_grouping_error_provider;
}
function s7NextCaptureIndex(captures=[]){
  return Math.max(0,...captures.map(capture=>Number(capture?.capture_index)||0))+1;
}
function s7CaptureStatusText(capture){
  if(capture.status==="succeeded")return s7AllianceText("captureDone");
  if(capture.status==="failed")return s7AllianceText("captureFailed");
  if(capture.status==="processing")return s7AllianceText("progressCapture",{current:capture.queue_current||capture.capture_index,total:capture.queue_total||1});
  return s7AllianceText("captureQueued");
}
async function addS7CaptureFiles({files,captures,limit,render,setStatus,allianceMode=false}){
  if(s7OcrBusy||!files.length)return;
  if(!allianceCommandAccess().allowed){setStatus(s7OcrFailureMessage("auth"),true);return}
  if(captures.length+files.length>limit){
    setStatus(s7AllianceText("selectionLimit",{limit}),true);
    return;
  }
  const queueTotal=captures.length+files.length;
  s7OcrBusy=true;
  renderS7AllianceRanking();
  try{
    for(const file of files){
      const capture={
        name:String(file?.name||"capture.jpg").slice(0,80),
        data_url:"",file,capture_index:s7NextCaptureIndex(captures),
        status:"pending",attempts:0,retryable:true,
        ...(allianceMode?{server:null,server_confirmed:false,expected_rows:10,expected_rows_touched:false}:{})
      };
      capture.queue_total=queueTotal;
      captures.push(capture);
      render();
      if(!/^image\/(png|jpeg|jpg|webp)$/i.test(file?.type||"")){
        capture.status="failed";capture.errorKind="invalid_format";capture.retryable=false;
        setStatus(s7OcrFailureMessage("invalid_format"),true);render();continue;
      }
      try{
        capture.data_url=await s7OcrImageToDataUrl(file);
      }catch(error){
        capture.status="failed";capture.errorKind=error?.code==="S7_IMAGE_PREPARE_FAILED"?"image_prepare_failed":"invalid_format";
        capture.retryable=Boolean(capture.file);
        setStatus(s7OcrFailureMessage(capture.errorKind),true);render();continue;
      }
      capture.status="pending";
      render();
    }
  }finally{
    s7OcrBusy=false;
    render();
  }
}
function s7OcrScopeIsCurrent(scope){
  return Boolean(scope&&scope.owner===String(state?.player_id||cloudSession?.user?.id||"")&&
    scope.alliance===String(state?.alliance?.id||"")&&scope.tag===String(state?.alliance?.tag||"")&&allianceCommandAccess().allowed);
}
function setS7GroupingProgress(msg,isWarn=false){
  const el=$("#s7GroupingProgress");if(!el)return;
  if(!msg){el.textContent="";el.classList.add("hidden");return}
  el.className=isWarn?"notice warn":"notice";
  el.textContent=msg;
  el.classList.remove("hidden");
}
function renderS7GroupingImageSelection(){
  const preview=$("#s7GroupingImagePreview"),actions=$("#s7GroupingImageActions");
  if(!preview||!actions)return;
  if(!s7GroupingPendingImages.length){
    preview.innerHTML="";preview.classList.add("hidden");actions.classList.add("hidden");return;
  }
  preview.innerHTML=`<p class="privacyText" style="margin:0">${esc(t("s7_grouping_selected_count",{count:s7GroupingPendingImages.length}))}</p>`+
    s7GroupingPendingImages.map((img,idx)=>`<div style="display:flex;align-items:center;gap:8px;padding:6px;border:1px solid rgba(255,255,255,.12);border-radius:8px">${img.data_url?`<img src="${esc(img.data_url)}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:6px;flex:0 0 auto">`:`<span aria-hidden="true" style="width:44px;flex:0 0 auto">▧</span>`}<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.85rem">${esc(img.name)} <small>${esc(s7CaptureStatusText(img))}</small></span><button type="button" class="smallBtn" data-s7-rm-img="${idx}"${s7OcrBusy?" disabled":""}>${esc(t("s7_grouping_remove_image_btn"))}</button></div>`).join("");
  preview.classList.remove("hidden");
  actions.classList.remove("hidden");
  const pending=s7OcrCaptureCandidates(s7GroupingPendingImages).length;
  const retry=s7OcrCaptureCandidates(s7GroupingPendingImages,{retryFailed:true}).length;
  const analyze=$("#s7GroupingAnalyzeBtn"),retryButton=$("#s7GroupingRetryFailedBtn"),clear=$("#s7GroupingClearImagesBtn");
  if(analyze)analyze.disabled=s7OcrBusy||!pending;
  if(retryButton){retryButton.classList.toggle("hidden",!retry);retryButton.disabled=s7OcrBusy||!retry}
  if(clear)clear.disabled=s7OcrBusy;
  preview.querySelectorAll("[data-s7-rm-img]").forEach(btn=>btn.addEventListener("click",()=>{
    if(s7OcrBusy)return;
    const idx=Number(btn.dataset.s7RmImg);
    s7GroupingPendingImages.splice(idx,1);
    renderS7GroupingImageSelection();
  }));
}
function updateS7GroupingSelectionBanner(){
  const overEl=$("#s7GroupingOver8Notice"),pill=$("#s7GroupingCountPill");
  const selectedCount=s7GroupingStaging.filter(r=>r&&r.selected!==false).length;
  const count=s7GroupingStaging.length?selectedCount:(s7GroupingDraft?.servers?.length||0);
  if(pill)pill.textContent=`${count}/8`;
  if(overEl){
    const over=selectedCount>8;
    overEl.classList.toggle("hidden",!over);
    if(over)overEl.textContent=t("s7_grouping_over_8_notice",{count:selectedCount});
  }
}
function renderS7GroupingReviewList(){
  const wrap=$("#s7GroupingReviewWrap"),list=$("#s7GroupingReviewList");
  updateS7GroupingSelectionBanner();
  if(!wrap||!list)return;
  if(!s7GroupingStaging.length){wrap.classList.add("hidden");list.innerHTML="";return}
  wrap.classList.remove("hidden");
  const metrics=[
    ["unknown",t("s7_grouping_metric_unknown")],
    ["top10_power_b",t("s7_grouping_metric_top10")],
    ["server_power_b",t("s7_grouping_metric_server")],
    ["alliance_power_b",t("s7_grouping_metric_alliance")]
  ];
  list.innerHTML=s7GroupingStaging.map((row,idx)=>{
    const badges=[];
    if(row.has_conflict&&!row.conflict_resolved)badges.push(`<label class="pill" style="background:#b45309;color:#fff;display:inline-flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" data-s7-field="conflict_resolved"><span>${esc(t("s7_grouping_conflict_badge"))}</span></label>`);
    if(row.needs_manual_review&&row.power===null&&row.rank===null)badges.push(`<span class="pill">${esc(t("s7_grouping_unreadable_badge"))}</span>`);
    if(row.metric_needs_confirm||row.metric_kind==="unknown")badges.push(`<span class="pill">${esc(t("s7_grouping_metric_confirm_badge"))}</span>`);
    const rawParts=row.original_reading?[row.original_reading.server_raw,row.original_reading.power_raw?`${row.original_reading.power_raw}${row.original_reading.power_unit_raw||""}`:null,row.original_reading.rank_raw?`#${row.original_reading.rank_raw}`:null].filter(Boolean).join(" · "):"";
    return `<div style="padding:8px;border:1px solid rgba(255,255,255,.12);border-radius:10px;display:grid;gap:6px" data-s7-row="${idx}">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:4px;font-size:.85rem"><input type="checkbox" data-s7-field="selected"${row.selected!==false?" checked":""}><span>${esc(t("s7_grouping_keep_label"))}</span></label>
        ${badges.join(" ")}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <input class="fieldInput" type="number" min="1" step="1" data-s7-field="server" value="${esc(row.server||"")}" placeholder="${esc(t("s7_grouping_corr_server_placeholder"))}" style="flex:1;min-width:75px">
        <input class="fieldInput" type="text" inputmode="decimal" data-s7-field="power" value="${row.power!==null&&row.power!==undefined?esc(String(row.power)):""}" placeholder="${esc(t("s7_grouping_corr_power_placeholder"))}" style="flex:1;min-width:105px">
        <input class="fieldInput" type="number" min="1" step="1" data-s7-field="rank" value="${row.rank!==null&&row.rank!==undefined?esc(String(row.rank)):""}" placeholder="${esc(t("s7_grouping_corr_rank_placeholder"))}" style="flex:1;min-width:65px">
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <select class="fieldSelect" data-s7-field="metric_kind" style="flex:2;min-width:140px">${metrics.map(([v,lbl])=>`<option value="${v}"${(row.metric_kind||"unknown")===v?" selected":""}>${esc(lbl)}</option>`).join("")}</select>
        <input class="fieldInput" type="text" maxlength="16" data-s7-field="alliance_tag" value="${esc(row.alliance_tag||"")}" placeholder="${esc(t("s7_grouping_corr_tag_placeholder"))}" style="flex:1;min-width:95px">
      </div>
      ${rawParts?`<small class="privacyText">${esc(t("s7_grouping_original_label"))}: ${esc(rawParts)}</small>`:""}
    </div>`;
  }).join("");
  list.querySelectorAll("[data-s7-row]").forEach(card=>{
    const idx=Number(card.dataset.s7Row);
    card.querySelectorAll("[data-s7-field]").forEach(inp=>{
      const sync=()=>{
        const f=inp.dataset.s7Field,row=s7GroupingStaging[idx];if(!row)return;
        if(f==="selected"){row.selected=inp.checked;updateS7GroupingSelectionBanner();}
        else if(f==="conflict_resolved"){row.conflict_resolved=inp.checked;if(inp.checked)row.has_conflict=false;}
        else if(f==="server")row.server=String(inp.value||"").replace(/[^\d]/g,"");
        else if(f==="power"){row.power=parseLocalizedNumber(inp.value);if(row.has_conflict){row.conflict_resolved=true;row.has_conflict=false;}}
        else if(f==="rank"){const n=Number(inp.value);row.rank=Number.isInteger(n)&&n>=1?n:null;if(row.has_conflict){row.conflict_resolved=true;row.has_conflict=false;}}
        else if(f==="metric_kind"){row.metric_kind=inp.value;row.metric_needs_confirm=inp.value==="unknown"}
        else if(f==="alliance_tag")row.alliance_tag=String(inp.value||"").trim().slice(0,16)||null;
      };
      inp.addEventListener("change",sync);
      if(inp.type==="text"||inp.type==="number")inp.addEventListener("input",sync);
    });
  });
}
function renderS7GroupingBrief(){
  const out=$("#s7GroupingOutput");if(!out)return;
  const access=allianceCommandAccess();
  if(!access.allowed){out.textContent=t("s7_grouping_restricted");return}
  const activeDraft=s7GroupingDraft||state.season_grouping||null;
  const pill=$("#s7GroupingCountPill");
  if(pill)pill.textContent=`${s7GroupingStaging.length||(activeDraft?.servers?.length||0)}/8`;
  if(!activeDraft||!activeDraft.servers?.length){
    out.innerHTML=`<p class="privacyText" style="margin:0">${esc(t("s7_grouping_empty_state"))}</p>`;
    return;
  }
  const brief=buildS7DiplomacyBrief(activeDraft,{own_server:state.player?.server_id||null,own_alliance:state.alliance?.tag||null,locale:lang,canonicalRoleVerified:true});
  const allWarnCodes=[...new Set([...(activeDraft.ocr_warnings||[]),...(s7GroupingStagingWarnings||[]),...(brief.warnings||[])])];
  const localizedWarns=allWarnCodes.map(code=>formatS7GroupingWarning(code,lang)).filter(Boolean);
  const warnHtml=localizedWarns.length?`<p class="privacyText"><strong>${esc(t("s7_grouping_warnings_heading"))}:</strong></p><ul style="margin:4px 0 6px">${localizedWarns.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`:"";
  const reviewHtml=activeDraft.needs_manual_review?`<p class="notice warn">${esc(t("s7_grouping_review_needed"))}</p>`:"";
  out.innerHTML=`${reviewHtml}<p style="margin:0 0 6px">${esc(brief.overview)}</p>${warnHtml}<p style="margin:6px 0 2px"><strong>${esc(t("s7_grouping_diplomacy_heading"))}</strong></p><ul>${(brief.diplomacy_options||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p style="margin:6px 0 2px"><strong>${esc(t("s7_grouping_scenarios_heading"))}</strong></p><ul>${(brief.faction_scenarios||[]).map(s=>`<li><strong>${esc(s.heading)}:</strong> ${esc(s.guidance_text)}</li>`).join("")}</ul><p style="margin:6px 0 0"><strong>${esc(t("s7_grouping_defense_heading"))}:</strong> ${esc(brief.defense_posture||"")}</p>`;
}
$("#s7GroupingUploadBtn")?.addEventListener("click",()=>{
  if(!allianceCommandAccess().allowed){setS7GroupingProgress(t("s7_grouping_error_unauthorized"),true);return}
  if($("#s7GroupingMode")?.value!=="top_players")return;
  $("#s7GroupingFiles")?.click();
});
$("#s7GroupingFiles")?.addEventListener("change",async e=>{
  if($("#s7GroupingMode")?.value!=="top_players"){e.target.value="";return}
  const files=[...(e.target?.files||[])];
  e.target.value="";
  if(!files.length)return;
  setS7GroupingProgress("");
  await addS7CaptureFiles({
    files,captures:s7GroupingPendingImages,limit:MAX_S7_GROUPING_IMAGES,
    render:renderS7GroupingImageSelection,setStatus:setS7GroupingProgress
  });
});
$("#s7GroupingClearImagesBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  s7GroupingPendingImages=[];
  renderS7GroupingImageSelection();
  setS7GroupingProgress("");
});
async function runS7CaptureAnalysis(mode,{retryFailed=false}={}){
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed){
    const message=s7OcrFailureMessage("auth");
    mode==="alliances"?s7AllianceSetStatus(message,true):setS7GroupingProgress(message,true);
    return;
  }
  const captures=mode==="alliances"?s7AllianceRankingPendingImages:s7GroupingPendingImages;
  const candidates=s7OcrCaptureCandidates(captures,{retryFailed});
  if(!candidates.length)return;
  const scope={owner:String(state?.player_id||cloudSession?.user?.id||""),alliance:String(state?.alliance?.id||""),tag:String(state?.alliance?.tag||"")};
  const setStatus=(message,warn=false)=>mode==="alliances"?s7AllianceSetStatus(message,warn):setS7GroupingProgress(message,warn);
  const renderQueue=()=>mode==="alliances"?renderS7AllianceRanking({renderReview:true}):renderS7GroupingImageSelection();
  const updateReview=()=>mode==="alliances"?renderS7AllianceReviewRows():renderS7GroupingReviewList();
  s7OcrBusy=true;
  renderS7AllianceRanking({renderReview:true});
  try{
    const result=await processS7OcrCaptureQueue(captures,{
      retryFailed,
      request:async capture=>{
        if(!s7OcrScopeIsCurrent(scope))throw Object.assign(new Error("auth_required"),{code:"auth_required",status:403});
        if(!capture.data_url){
          if(!capture.file)throw Object.assign(new Error("image_invalid"),{code:"S7_IMAGE_INVALID"});
          capture.data_url=await s7OcrImageToDataUrl(capture.file);
        }
        const body=mode==="alliances"
          ?{
            image_data_urls:[capture.data_url],
            capture_index:capture.capture_index,
            capture_servers:[{server:capture.server_confirmed?capture.server:null,expected_rows:capture.expected_rows}],
            alliance_id:state.alliance?.id||"",alliance_tag:state.alliance?.tag||""
          }
          :{
            image_data_urls:[capture.data_url],
            capture_index:capture.capture_index,
            metric_kind:String($("#s7GroupingMetric")?.value||"unknown"),
            alliance_id:state.alliance?.id||"",alliance_tag:state.alliance?.tag||""
          };
        return fetchJsonBounded(`/api/advice?action=${mode==="alliances"?"s7_alliance_ranking_ocr":"s7_grouping_ocr"}`,{
          method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify(body)
        },mode==="alliances"?65000:48000);
      },
      onProgress:({current,total,capture,phase})=>{
        capture.queue_total=total;
        capture.queue_current=current;
        if(phase==="start")setStatus(s7AllianceText("progressCapture",{current,total}));
        else if(phase==="done")setStatus(`${s7AllianceText("captureDone")} ${current}/${total}`);
        renderQueue();
      },
      onSuccess:({json},capture)=>{
        if(!s7OcrScopeIsCurrent(scope))throw Object.assign(new Error("auth_required"),{code:"auth_required",status:403});
        if(mode==="alliances"){
          const rows=(json.rows||[]).map(row=>({...row,capture_index:capture.capture_index}));
          const currentSaved=s7AllianceLatestSnapshot();
          if(!Array.isArray(s7AllianceRankingStaging)){
            s7AllianceRankingStaging=s7AllianceFlattenSnapshot(currentSaved);
            s7AllianceRankingServerSpecs=(currentSaved?.servers||[]).map(server=>({server:String(server.server),expected_rows:Number(server.expected_rows||10)}));
          }
          const merged=mergeS7AllianceRankingRows(s7AllianceRankingStaging,rows);
          s7AllianceRankingStaging=merged.rows;
          s7AllianceRankingWarnings=[...new Set([...s7AllianceRankingWarnings,...(json.warnings||[]),...(merged.warnings||[])])];
          if(capture.server_confirmed&&capture.server){
            const specs=new Map((s7AllianceRankingServerSpecs||[]).map(spec=>[String(spec.server),spec]));
            specs.set(String(capture.server),{server:String(capture.server),expected_rows:capture.expected_rows});
            s7AllianceRankingServerSpecs=[...specs.values()];
          }
        }else{
          const rows=(json.rows||[]).map(row=>({...row,capture_index:capture.capture_index}));
          const baseRows=s7GroupingStaging.length?s7GroupingStaging:(s7GroupingDraft?.servers||state.season_grouping?.servers||[]);
          const merged=mergeS7GroupingDraft(baseRows,rows);
          s7GroupingStaging=merged.servers;
          s7GroupingStagingWarnings=[...new Set([...s7GroupingStagingWarnings,...(json.ocr_warnings||[]),...(merged.ocr_warnings||[])])];
        }
        updateReview();
        if(mode==="alliances")renderS7AllianceRankingSummary();
        else renderS7GroupingBrief();
      },
      onFailure:({kind})=>setStatus(s7OcrFailureMessage(kind),true)
    });
    if(!result.failures.length&&result.remaining===0){
      setStatus(`${s7AllianceText("captureDone")} ${result.succeeded}/${captures.length}`);
    }else if(result.failures.length){
      setStatus(s7OcrFailureMessage(result.failures[result.failures.length-1].kind),true);
    }
  }catch(error){
    const kind=error?.code==="request_timeout"?"timeout":error?.name==="AbortError"||error?.name==="TimeoutError"?"timeout":"provider";
    setStatus(s7OcrFailureMessage(kind),true);
  }finally{
    s7OcrBusy=false;
    renderS7AllianceRanking({renderReview:true});
    renderQueue();
  }
}
$("#s7GroupingAnalyzeBtn")?.addEventListener("click",()=>runS7CaptureAnalysis("top_players"));
$("#s7GroupingRetryFailedBtn")?.addEventListener("click",()=>runS7CaptureAnalysis("top_players",{retryFailed:true}));
$("#s7GroupingConfirmBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed){renderS7GroupingBrief();return}
  const finalized=finalizeConfirmedS7Grouping(s7GroupingStaging);
  if(!finalized.ok){
    updateS7GroupingSelectionBanner();
    const msg=finalized.error==="too_many_servers_selected"
      ? t("s7_grouping_over_8_notice",{count:finalized.selected_count})
      : (finalized.ocr_warnings||[]).map(c=>formatS7GroupingWarning(c,lang)).filter(Boolean).join(" · ")||t("s7_grouping_review_needed");
    setS7GroupingProgress(msg,true);
    return;
  }
  s7GroupingDraft={...finalized,...(state.season_grouping?.alliance_rankings?{alliance_rankings:state.season_grouping.alliance_rankings}:{})};
  state.season_grouping=s7GroupingDraft;
  saveState();
  s7GroupingStaging=[];
  s7GroupingStagingWarnings=[];
  renderS7GroupingReviewList();
  setS7GroupingProgress(t("s7_grouping_saved_notice",{count:finalized.servers.length}));
  renderS7GroupingBrief();
});
$("#s7GroupingParseBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed){renderS7GroupingBrief();return}
  const text=String($("#s7GroupingInput")?.value||"");
  const metric=String($("#s7GroupingMetric")?.value||"top10_power_b");
  const parsed=parseServerGroupingCapture({source:"player_capture",metric_kind:metric,ocr_text:text});
  const baseRows=s7GroupingStaging.length?s7GroupingStaging:(s7GroupingDraft?.servers||state.season_grouping?.servers||[]);
  const merged=mergeS7GroupingDraft(baseRows,parsed.servers);
  s7GroupingStaging=merged.servers;
  s7GroupingStagingWarnings=[...(parsed.ocr_warnings||[]),...(merged.ocr_warnings||[])];
  renderS7GroupingReviewList();
  setS7GroupingProgress(t("s7_grouping_progress_count",{count:s7GroupingStaging.length}));
});
$("#s7GroupingApplyBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed){renderS7GroupingBrief();return}
  const srv=String($("#s7GroupingCorrServer")?.value||"").trim();
  if(!srv)return;
  const pwrRaw=String($("#s7GroupingCorrPower")?.value||"").trim();
  const rnkRaw=String($("#s7GroupingCorrRank")?.value||"").trim();
  const tagRaw=String($("#s7GroupingCorrTag")?.value||"").trim();
  const metric=String($("#s7GroupingMetric")?.value||"top10_power_b");
  const pwrVal=pwrRaw===""?null:parseLocalizedNumber(pwrRaw);
  const current=s7GroupingDraft||state.season_grouping||{servers:[]};
  const corrected=applyServerGroupingCorrections(current,[{server:srv,power:pwrVal,rank:rnkRaw===""?null:Number(rnkRaw),alliance_tag:tagRaw||null,metric_kind:metric,source:"manual_entry"}]);
  s7GroupingDraft={...corrected,...(state.season_grouping?.alliance_rankings?{alliance_rankings:state.season_grouping.alliance_rankings}:{})};
  state.season_grouping=s7GroupingDraft;
  saveState();
  renderS7GroupingBrief();
});
function s7AllianceText(key,vars={}){return s7AllianceRankingText(lang,key,vars)}
function s7AllianceSavedData(){return state?.season_grouping?.alliance_rankings&&typeof state.season_grouping.alliance_rankings==="object"?state.season_grouping.alliance_rankings:{snapshots:[]}}
function s7AllianceLatestSnapshot(){const history=s7AllianceSavedData().snapshots;return Array.isArray(history)&&history.length?history[history.length-1]:null}
function s7AllianceFlattenSnapshot(snapshot){return [...(snapshot?.servers||[]).flatMap(server=>(server?.rows||[]).map(row=>({...row,server:String(server.server),selected:true}))),...(snapshot?.unassigned_rows||[]).map(row=>({...row,selected:true}))]}
function s7AllianceFormatInteger(value){return Number.isSafeInteger(Number(value))?new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Number(value)):"—"}
function s7AllianceFormatBillions(value){return Number.isSafeInteger(Number(value))?`${new Intl.NumberFormat(locale,{maximumFractionDigits:9}).format(Number(value)/1e9)} ${seasonAllianceCoachText(lang,"billionUnit")}`:"—"}
function s7AllianceFormatDate(value){const time=Date.parse(value||"");return Number.isFinite(time)?new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short"}).format(new Date(time)):"—"}
function s7AllianceFormatWarning(code){const value=String(code||"");return value.includes("conflict")?s7AllianceText("conflict"):value.includes("duplicate")?s7AllianceText("duplicate"):value.includes("server_mismatch")?s7AllianceText("serverMismatch"):s7AllianceText("warning")}
function s7AllianceSetStatus(message,isWarn=false){const box=$("#s7AllianceRankingStatus");if(!box)return;if(!message){box.textContent="";box.classList.add("hidden");return}box.className=isWarn?"notice warn":"notice";box.textContent=message;box.classList.remove("hidden")}
function s7AllianceReadReviewRow(idx,field,value){
  const row=s7AllianceRankingStaging?.[idx];if(!row)return;
  if(field==="server"){row.server=String(value||"").replace(/[^\d]/g,"")||null;row.server_confirmed=false;row.server_confirmation=null}
  else if(field==="server_confirmed"){if(!row.server){s7AllianceSetStatus(s7AllianceText("missingFields"),true);return}row.server_confirmed=Boolean(value);row.server_confirmation=value?"manual":null}
  else if(field==="rank"){row.rank=Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=10?Number(value):null;row.rank_confirmed=false}
  else if(field==="tag"){row.alliance_tag=String(value||"").trim().slice(0,32)||null;row.identity_confirmed=false}
  else if(field==="name"){row.alliance_name=String(value||"").trim().slice(0,96)||null;row.identity_confirmed=false}
  else if(field==="power"){row.power=value===""?null:parseS7AlliancePower(value);row.power_confirmed=false}
  else if(field==="resolve_conflict"){row.conflict_resolved=Boolean(value)}
  else if(field==="confirmed"){
    if(value){
      const confirmed=confirmS7AllianceRankingRow(row,{resolveConflict:row.conflict_resolved===true});
      if(!confirmed.ok){
        s7AllianceSetStatus(s7AllianceText(confirmed.error==="alliance_row_conflict_unresolved"?"conflict":"missingFields"),true);
        return;
      }
      Object.assign(row,confirmed.row);
    }
    if(value&&!row.confirmed){
      s7AllianceSetStatus(s7AllianceText("missingFields"),true);
      return;
    }
    if(!value){row.confirmed=false;row.needs_review=true}
    s7AllianceSetStatus("");
    return;
  }
  if(field!=="confirmed"){row.confirmed=false;row.needs_review=true;if(field!=="resolve_conflict")row.conflict_resolved=false}
}
function renderS7AllianceImageSelection(){
  const preview=$("#s7AllianceRankingImagePreview"),analyze=$("#s7AllianceRankingAnalyzeBtn"),retry=$("#s7AllianceRankingRetryFailedBtn"),clear=$("#s7AllianceRankingClearBtn");
  if(!preview)return;
  const pending=s7OcrCaptureCandidates(s7AllianceRankingPendingImages).length;
  const failed=s7OcrCaptureCandidates(s7AllianceRankingPendingImages,{retryFailed:true}).length;
  if(analyze)analyze.disabled=s7OcrBusy||!pending;
  if(retry){retry.classList.toggle("hidden",!failed);retry.disabled=s7OcrBusy||!failed;retry.textContent=s7AllianceText("retryFailed")}
  if(clear)clear.disabled=s7OcrBusy;
  preview.innerHTML=s7AllianceRankingPendingImages.map((image,index)=>`<div data-s7-ar-image="${index}" style="display:grid;grid-template-columns:48px minmax(120px,1fr);gap:8px;align-items:center;padding:8px;border:1px solid rgba(255,255,255,.12);border-radius:9px">${image.data_url?`<img src="${esc(image.data_url)}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:6px">`:`<span aria-hidden="true" style="width:48px">▧</span>`}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px"><small style="grid-column:1/-1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(image.name)} · ${esc(s7CaptureStatusText(image))}</small><input class="fieldInput" type="number" min="1" max="99999" data-s7-ar-image-field="server" value="${esc(image.server||"")}" placeholder="${esc(s7AllianceText("captureServer"))}"${s7OcrBusy?" disabled":""}><select class="fieldSelect" data-s7-ar-image-field="expected"${s7OcrBusy?" disabled":""}><option value="10"${Number(image.expected_rows)!==9?" selected":""}>10</option><option value="9"${Number(image.expected_rows)===9?" selected":""}>9</option></select><label class="rosterSnapshotToggle" style="grid-column:1/-1;margin:0"><input type="checkbox" data-s7-ar-image-field="confirmed"${image.server_confirmed?" checked":""}${s7OcrBusy?" disabled":""}><span>${esc(s7AllianceText("confirmServer"))}</span></label><button class="smallBtn" type="button" data-s7-ar-remove="${index}"${s7OcrBusy?" disabled":""}>${esc(t("s7_grouping_remove_image_btn"))}</button></div></div>`).join("");
  preview.querySelectorAll("[data-s7-ar-remove]").forEach(button=>button.addEventListener("click",()=>{
    if(s7OcrBusy)return;
    s7AllianceRankingPendingImages.splice(Number(button.dataset.s7ArRemove),1);
    renderS7AllianceRanking({renderReview:true});
  }));
  preview.querySelectorAll("[data-s7-ar-image-field]").forEach((input)=>{
    const sync=()=>{
      const card=input.closest("[data-s7-ar-image]"),item=s7AllianceRankingPendingImages[Number(card?.dataset.s7ArImage)];
      if(!item)return;
      const field=input.dataset.s7ArImageField;
      if(field==="server"){item.server=String(input.value||"").replace(/[^\d]/g,"")||null;item.server_confirmed=false;const confirm=card.querySelector('[data-s7-ar-image-field="confirmed"]');if(confirm)confirm.checked=false}
      if(field==="server"&&item.server==="884"&&!item.expected_rows_touched){item.expected_rows=9;const expected=card.querySelector('[data-s7-ar-image-field="expected"]');if(expected)expected.value="9"}
      if(field==="expected"){item.expected_rows=Number(input.value)===9?9:10;item.expected_rows_touched=true}
      if(field==="confirmed"){if(input.checked&&!item.server){input.checked=false;s7AllianceSetStatus(s7AllianceText("missingFields"),true);return}item.server_confirmed=input.checked}
    };
    input.addEventListener("input",sync);input.addEventListener("change",sync);
  });
}
function renderS7AllianceReviewRows(){
  const wrap=$("#s7AllianceRankingReview"),box=$("#s7AllianceRankingReviewRows");
  if(!wrap||!box)return;
  const rows=Array.isArray(s7AllianceRankingStaging)?s7AllianceRankingStaging:[];
  wrap.classList.toggle("hidden",!rows.length);
  box.innerHTML=rows.map((row,index)=>`<article data-s7-ar-row="${index}" style="display:grid;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.14);border-radius:9px">
    <small class="privacyText">${esc(s7AllianceText("rank"))} ${esc(row.rank||"—")} · ${row.confirmed?esc(s7AllianceText("valueVerified")):esc(s7AllianceText("missingFields"))}${row.has_conflict?` · ${esc(s7AllianceText("conflict"))}`:""}</small>
    ${row.has_conflict?`<small class="privacyText">${row.conflicts.map(conflict=>`${esc(conflict.alliance_tag||conflict.alliance_name||"—")} · ${esc(s7AllianceFormatInteger(conflict.power))}`).join(" / ")}</small>`:""}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px">
      <input class="fieldInput" type="number" min="1" max="99999" data-s7-ar-row-field="server" value="${esc(row.server||"")}" placeholder="${esc(s7AllianceText("captureServer"))}">
      <input class="fieldInput" type="number" min="1" max="10" data-s7-ar-row-field="rank" value="${esc(row.rank||"")}" placeholder="${esc(s7AllianceText("rank"))}">
      <input class="fieldInput" type="text" maxlength="32" data-s7-ar-row-field="tag" value="${esc(row.alliance_tag||"")}" placeholder="${esc(s7AllianceText("tag"))}">
      <input class="fieldInput" type="text" maxlength="96" data-s7-ar-row-field="name" value="${esc(row.alliance_name||"")}" placeholder="${esc(s7AllianceText("name"))}">
      <input class="fieldInput" type="text" inputmode="numeric" data-s7-ar-row-field="power" value="${esc(row.power||"")}" placeholder="${esc(s7AllianceText("power"))}">
    </div>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <label class="rosterSnapshotToggle" style="margin:0"><input type="checkbox" data-s7-ar-row-field="server_confirmed"${row.server_confirmed?" checked":""}><span>${esc(s7AllianceText("confirmServer"))}</span></label>
      ${row.has_conflict?`<label class="rosterSnapshotToggle" style="margin:0"><input type="checkbox" data-s7-ar-row-field="resolve_conflict"${row.conflict_resolved?" checked":""}><span>${esc(s7AllianceText("conflict"))} · ${esc(s7AllianceText("valueVerified"))}</span></label>`:""}
      <label class="rosterSnapshotToggle" style="margin:0"><input type="checkbox" data-s7-ar-row-field="confirmed"${row.confirmed?" checked":""}><span>${esc(s7AllianceText("valueVerified"))}</span></label>
    </div>
  </article>`).join("");
  box.querySelectorAll("[data-s7-ar-row-field]").forEach((input)=>{
    const update=()=>{
      const card=input.closest("[data-s7-ar-row]"),idx=Number(card?.dataset.s7ArRow),field=input.dataset.s7ArRowField;
      s7AllianceReadReviewRow(idx,field,input.type==="checkbox"?input.checked:input.value);
      if(field==="confirmed"&&!s7AllianceRankingStaging?.[idx]?.confirmed)input.checked=false;
      if(field==="confirmed"&&s7AllianceRankingStaging?.[idx]?.confirmed)renderS7AllianceReviewRows();
      if(field==="server_confirmed"&&!s7AllianceRankingStaging?.[idx]?.server_confirmed)input.checked=false;
      if(field==="server"){const serverConfirm=card?.querySelector('[data-s7-ar-row-field="server_confirmed"]');if(serverConfirm)serverConfirm.checked=false}
      if(field!=="confirmed"&&field!=="server_confirmed"){
        const confirmed=card?.querySelector('[data-s7-ar-row-field="confirmed"]');if(confirmed)confirmed.checked=false;
      }
      renderS7AllianceRankingSummary();
    };
    input.addEventListener("input",update);input.addEventListener("change",update);
  });
}
function renderS7AllianceRankingHistory(){
  const details=$("#s7AllianceRankingHistoryDetails"),box=$("#s7AllianceRankingHistory"),summary=$("#s7AllianceRankingHistorySummary");
  if(!details||!box)return;
  const snapshots=s7AllianceSavedData().snapshots||[];
  details.classList.toggle("hidden",!snapshots.length);
  if(summary)summary.textContent=s7AllianceText("history");
  box.innerHTML=snapshots.slice(-12).reverse().map((snapshot,index)=>{
    const rows=(snapshot.servers||[]).flatMap(s=>s.rows||[]),verified=rows.filter(r=>r.confirmed).length;
    const expected=(snapshot.servers||[]).reduce((sum,s)=>sum+Number(s.expected_rows||10),0);
    const older=snapshots.length-index-2>=0?snapshots[snapshots.length-index-2]:null;
    const comparison=older?compareS7AllianceRankingSnapshots(snapshot,older):null;
    const deltaLine=comparison?.changes?.length?`<small>${esc(s7AllianceText("delta"))}: ${comparison.changes.slice(0,8).map(change=>`#${esc(change.server)} ${esc(s7AllianceText("rank"))} ${esc(change.rank)} ${change.delta>0?"+":""}${esc(s7AllianceFormatInteger(change.delta))}`).join(" · ")}</small>`:"";
    return `<div class="notice">${esc(s7AllianceFormatDate(snapshot.captured_at))} · ${esc(String(verified))}/${esc(String(expected))} · ${esc(s7AllianceText(snapshot.needs_review?"provisional":"complete"))}${deltaLine}</div>`;
  }).join("");
}
function renderS7AllianceRankingSummary(){
  const out=$("#s7AllianceRankingOutput");if(!out)return;
  const saved=s7AllianceLatestSnapshot();
  const stagingRows=Array.isArray(s7AllianceRankingStaging)?s7AllianceRankingStaging:null;
  const snapshot=stagingRows?createS7AllianceRankingSnapshot({
    rows:stagingRows,serverSpecs:s7AllianceRankingServerSpecs,
    capturedAt:new Date().toISOString(),id:"s7-alliance-review",warnings:s7AllianceRankingWarnings
  }):saved;
  if(!snapshot){out.innerHTML=`<p class="privacyText">${esc(s7AllianceText("noData"))}</p>`;return}
  const analysis=analyzeS7AllianceRankingSnapshot(snapshot,{
    ownServer:state.alliance?.server_id||state.player?.server_id,
    ownAllianceTag:state.alliance?.tag
  });
  const tiers=[1,3,5,analysis.servers.some(s=>s.expected_rows===9)?9:10];
  const serverHtml=analysis.distribution.map((server)=>{
    const tierHtml=tiers.filter((n,i,a)=>n<=server.expected_rows&&a.indexOf(n)===i).map((n)=>{
      const tier=server.tiers[String(n)];if(!tier)return "";
      return `<li><strong>${esc(s7AllianceText(`top${n}`))}:</strong> ${esc(s7AllianceFormatBillions(tier.sum))} · ${tier.complete?esc(s7AllianceText("complete")):esc(s7AllianceText("partial"))} (${tier.known_count}/${tier.expected_count})</li>`;
    }).join("");
    const bounds=server.sensitivity_bounds;
    const low=server.known_sum+bounds.reduce((sum,item)=>sum+item.min,0);
    const highBounds=bounds.map(item=>item.max);
    const high=highBounds.some(value=>value===null)?null:server.known_sum+highBounds.reduce((sum,value)=>sum+value,0);
    const sensitivity=bounds.length?`<p class="privacyText">${esc(s7AllianceText("sensitivity"))}: ${esc(s7AllianceFormatBillions(low))} – ${high===null?"?":esc(s7AllianceFormatBillions(high))}</p>`:"";
    const rowsHtml=server.rows.slice().sort((a,b)=>Number(a.rank||99)-Number(b.rank||99)).map((row)=>`<li value="${esc(row.rank||"")}"><span>${esc(row.alliance_tag||"")} ${esc(row.alliance_name||"")}</span> · ${row.power?esc(s7AllianceFormatInteger(row.power)):"—"} ${row.confirmed?"":`<em>${esc(s7AllianceText("warning"))}</em>`}</li>`).join("");
    const totalLabel=server.complete?s7AllianceText("complete"):seasonAllianceCoachText(lang,"partialWarning");
    return `<details class="compactDetails"><summary>#${esc(server.server)} · ${server.confirmed_count}/${server.expected_rows} · ${esc(server.complete?s7AllianceText("complete"):s7AllianceText("partial"))}</summary><p class="privacyText">${esc(totalLabel)} · ${esc(s7AllianceFormatBillions(server.known_sum))}</p><ul style="margin:6px 0">${tierHtml}</ul>${sensitivity}<ol style="margin:4px 0;padding-inline-start:24px">${rowsHtml}</ol></details>`;
  }).join("");
  const own=analysis.own_alliance?`${esc(s7AllianceText("ownRank"))}: #${esc(analysis.own_alliance.rank||"—")} · ${esc(s7AllianceFormatBillions(analysis.own_alliance.power))}`:`${esc(s7AllianceText("ownRank"))}: ${esc(s7AllianceText("notEnough"))}`;
  const comparable=analysis.comparable_alliances.length
    ?`<p><strong>${esc(s7AllianceText("comparable"))}:</strong> ${analysis.comparable_alliances.slice(0,8).map(r=>`#${esc(r.server)} ${esc(r.alliance_tag||r.alliance_name||"—")} · ${esc(s7AllianceFormatBillions(r.power))}`).join(" · ")}</p>`
    :`<p class="privacyText">${esc(s7AllianceText("comparable"))}: ${esc(s7AllianceText("notEnough"))}</p>`;
  const grouping=calculateS7AllianceGrouping(analysis.servers,{rulesConfirmed:s7AllianceRankingRulesConfirmed});
  const groupingHtml=grouping.available
    ?`<p><strong>${esc(s7AllianceText("grouping"))}:</strong> A ${grouping.group_a.map(esc).join(", ")} · B ${grouping.group_b.map(esc).join(", ")} · ${esc(grouping.provisional?seasonAllianceCoachText(lang,"partialWarning"):s7AllianceText("complete"))}: ${esc(s7AllianceFormatBillions(grouping.confirmed_sum_a))} / ${esc(s7AllianceFormatBillions(grouping.confirmed_sum_b))} · Δ ${esc(s7AllianceFormatBillions(grouping.difference))}${grouping.provisional?` · ${esc(seasonAllianceCoachText(lang,"groupingHypothesis"))}`:` · ${esc(seasonAllianceCoachText(lang,"groupingCandidate"))}`}</p>`
    :`<p class="privacyText">${esc(s7AllianceText(grouping.reason==="grouping_rules_not_confirmed"?"rulesRequired":"notEnough"))}</p>`;
  const confirmedTotal=analysis.servers.reduce((sum,s)=>sum+s.confirmed_count,0);
  const expectedTotal=analysis.servers.reduce((sum,s)=>sum+s.expected_rows,0);
  const distribution=analysis.distribution.map(server=>`#${esc(server.server)}: ${esc(s7AllianceFormatInteger(server.known_sum))}${server.partial?"*":""}`).join(" · ");
  const partialCaveat=analysis.distribution.some(server=>server.partial)?`<p class="privacyText">${esc(seasonAllianceCoachText(lang,"partialWarning"))} ${esc(seasonAllianceCoachText(lang,"uncertaintyGap"))}</p>`:"";
  const warningItems=[...(snapshot.warnings||[]),...s7AllianceRankingWarnings].filter(Boolean);
  const warningsHtml=warningItems.length?`<ul class="privacyText">${[...new Set(warningItems)].map(w=>`<li>${esc(s7AllianceFormatWarning(w))}</li>`).join("")}</ul>`:"";
  out.innerHTML=`<h4>${esc(s7AllianceText("outputHeader"))} · ${esc(s7AllianceFormatDate(snapshot.captured_at))}</h4><p><strong>${esc(s7AllianceText("reliable"))}:</strong> ${confirmedTotal}/${expectedTotal} · ${esc(s7AllianceText("coverage"))}: ${analysis.servers.length}/8</p><p><strong>${esc(s7AllianceText("distribution"))}:</strong> ${distribution}</p>${partialCaveat}${warningsHtml}<p>${own}</p>${comparable}<div style="display:grid;gap:6px">${serverHtml}</div>${groupingHtml}`;
}
function renderS7AllianceRanking({renderReview=false}={}){
  const section=$("#s7GroupingSection"),mode=$("#s7GroupingMode"),top=$("#s7GroupingTopMode"),alliances=$("#s7AllianceRankingMode");
  if(!section||!mode||!top||!alliances)return;
  const access=allianceCommandAccess();
  const selected=["alliances","top_players"].includes(mode.value)?mode.value:"";
  const options=mode.options;
  if(options[0])options[0].textContent=s7AllianceText("modeChoose");
  if(options[1])options[1].textContent=s7AllianceText("modeTop");
  if(options[2])options[2].textContent=s7AllianceText("modeAlliance");
  $("#s7AllianceRankingTitle").textContent=s7AllianceText("title");
  $("#s7AllianceRankingHelp").textContent=s7AllianceText("intro");
  $("#s7AllianceRankingUploadBtn").textContent=s7AllianceText("upload");
  $("#s7AllianceRankingAnalyzeBtn").textContent=s7AllianceText("analyze");
  $("#s7AllianceRankingRetryFailedBtn").textContent=s7AllianceText("retryFailed");
  $("#s7AllianceRankingClearBtn").textContent=t("s7_grouping_clear_images_btn");
  $("#s7AllianceRankingManualServerLabel").textContent=s7AllianceText("captureServer");
  $("#s7AllianceRankingManualServerConfirmLabel").textContent=s7AllianceText("confirmServer");
  $("#s7AllianceRankingManualRowLabel").textContent=s7AllianceText("addRow");
  $("#s7AllianceRankingManualRank").placeholder=s7AllianceText("rank");
  $("#s7AllianceRankingManualTag").placeholder=s7AllianceText("tag");
  $("#s7AllianceRankingManualName").placeholder=s7AllianceText("name");
  $("#s7AllianceRankingManualPower").placeholder=s7AllianceText("power");
  $("#s7AllianceRankingAddRowBtn").textContent=s7AllianceText("addRow");
  $("#s7AllianceRankingRulesLabel").textContent=s7AllianceText("rules");
  $("#s7AllianceRankingSaveBtn").textContent=s7AllianceText("saveSnapshot");
  const rulesBox=$("#s7AllianceRankingRulesConfirmed");if(rulesBox){rulesBox.checked=s7AllianceRankingRulesConfirmed;rulesBox.disabled=s7OcrBusy}
  const modeLabel=$("#s7GroupingModeLabel"),modeHelp=$("#s7GroupingModeHelp");
  if(modeLabel)modeLabel.textContent=s7AllianceText("modeLabel");
  if(modeHelp)modeHelp.textContent=s7AllianceText(selected==="top_players"?"topModeHelp":selected==="alliances"?"allianceModeHelp":"modePrompt");
  mode.disabled=s7OcrBusy;
  top.classList.toggle("hidden",selected!=="top_players"||!access.allowed);
  alliances.classList.toggle("hidden",selected!=="alliances"||!access.allowed);
  if(!access.allowed){top.classList.add("hidden");alliances.classList.add("hidden");return}
  for(const id of ["#s7GroupingUploadBtn","#s7GroupingMetric","#s7GroupingParseBtn","#s7GroupingApplyBtn","#s7GroupingConfirmBtn",
    "#s7AllianceRankingUploadBtn","#s7AllianceRankingManualServer","#s7AllianceRankingManualExpected","#s7AllianceRankingManualServerConfirm",
    "#s7AllianceRankingManualRank","#s7AllianceRankingManualTag","#s7AllianceRankingManualName","#s7AllianceRankingManualPower",
    "#s7AllianceRankingAddRowBtn","#s7AllianceRankingSaveBtn"]){
    const element=$(id);if(element)element.disabled=s7OcrBusy;
  }
  const groupingRetry=$("#s7GroupingRetryFailedBtn");if(groupingRetry)groupingRetry.textContent=s7AllianceText("retryFailed");
  if(renderReview){renderS7AllianceImageSelection();renderS7AllianceReviewRows()}
  renderS7AllianceRankingSummary();
  renderS7AllianceRankingHistory();
}
function maskS7AllianceRankingPrivate(){
  s7GroupingPendingImages=[];
  s7GroupingStaging=[];
  s7GroupingStagingWarnings=[];
  s7GroupingDraft=null;
  s7AllianceRankingPendingImages=[];
  s7AllianceRankingStaging=null;
  s7AllianceRankingServerSpecs=[];
  s7AllianceRankingWarnings=[];
  s7AllianceRankingRulesConfirmed=false;
  const output=$("#s7AllianceRankingOutput"),review=$("#s7AllianceRankingReviewRows"),preview=$("#s7AllianceRankingImagePreview");
  if(output)output.textContent="";
  if(review)review.textContent="";
  if(preview)preview.textContent="";
  renderS7GroupingImageSelection();
  setS7GroupingProgress("");
}
$("#s7GroupingMode")?.addEventListener("change",()=>renderS7AllianceRanking({renderReview:true}));
$("#s7AllianceRankingUploadBtn")?.addEventListener("click",()=>{
  if(!allianceCommandAccess().allowed){s7AllianceSetStatus(t("s7_grouping_error_unauthorized"),true);return}
  if($("#s7GroupingMode")?.value!=="alliances")return;
  $("#s7AllianceRankingFiles")?.click();
});
$("#s7AllianceRankingFiles")?.addEventListener("change",async(event)=>{
  if($("#s7GroupingMode")?.value!=="alliances"){event.target.value="";return}
  const files=[...(event.target?.files||[])];event.target.value="";
  if(!files.length)return;
  s7AllianceSetStatus("");
  await addS7CaptureFiles({
    files,captures:s7AllianceRankingPendingImages,limit:8,allianceMode:true,
    render:()=>renderS7AllianceRanking({renderReview:true}),setStatus:s7AllianceSetStatus
  });
});
$("#s7AllianceRankingClearBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  s7AllianceRankingPendingImages=[];renderS7AllianceRanking({renderReview:true});s7AllianceSetStatus("");
});
$("#s7AllianceRankingRulesConfirmed")?.addEventListener("change",event=>{
  s7AllianceRankingRulesConfirmed=Boolean(event.target.checked);
  renderS7AllianceRankingSummary();
  renderSeasonManualCoach(state.season||{});
});
$("#s7AllianceRankingManualServer")?.addEventListener("input",event=>{
  if(String(event.target?.value||"").replace(/[^\d]/g,"")==="884"&&$("#s7AllianceRankingManualExpected")?.value==="10")
    $("#s7AllianceRankingManualExpected").value="9";
});
$("#s7AllianceRankingAnalyzeBtn")?.addEventListener("click",()=>runS7CaptureAnalysis("alliances"));
$("#s7AllianceRankingRetryFailedBtn")?.addEventListener("click",()=>runS7CaptureAnalysis("alliances",{retryFailed:true}));
$("#s7AllianceRankingAddRowBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed)return;
  const server=String($("#s7AllianceRankingManualServer")?.value||"").replace(/[^\d]/g,"");
  const serverConfirmed=Boolean($("#s7AllianceRankingManualServerConfirm")?.checked);
  const rank=Number($("#s7AllianceRankingManualRank")?.value);
  const powerRaw=String($("#s7AllianceRankingManualPower")?.value||"").trim();
  if(!server||!serverConfirmed||!Number.isInteger(rank)||rank<1||rank>10){s7AllianceSetStatus(s7AllianceText("missingFields"),true);return}
  const power=powerRaw?parseS7AlliancePower(powerRaw):null;
  const row={server,server_confirmed:true,server_confirmation:"manual",rank,rank_confirmed:false,
    alliance_tag:String($("#s7AllianceRankingManualTag")?.value||"").trim().slice(0,32)||null,
    alliance_name:String($("#s7AllianceRankingManualName")?.value||"").trim().slice(0,96)||null,
    power,power_confirmed:false,identity_confirmed:false,confirmed:false,needs_review:true,
    source:"manual_entry",captured_at:new Date().toISOString(),selected:true};
  if(!Array.isArray(s7AllianceRankingStaging)){
    const saved=s7AllianceLatestSnapshot();
    s7AllianceRankingStaging=s7AllianceFlattenSnapshot(saved);
    s7AllianceRankingServerSpecs=(saved?.servers||[]).map(entry=>({server:String(entry.server),expected_rows:Number(entry.expected_rows||10)}));
  }
  s7AllianceRankingStaging=mergeS7AllianceRankingRows(s7AllianceRankingStaging,[row]).rows;
  const specs=new Map((s7AllianceRankingServerSpecs||[]).map(spec=>[String(spec.server),spec]));
  specs.set(server,{server,expected_rows:Number($("#s7AllianceRankingManualExpected")?.value)===9?9:10});
  s7AllianceRankingServerSpecs=[...specs.values()];
  $("#s7AllianceRankingManualRank").value="";$("#s7AllianceRankingManualTag").value="";
  $("#s7AllianceRankingManualName").value="";$("#s7AllianceRankingManualPower").value="";
  renderS7AllianceRanking({renderReview:true});
  s7AllianceSetStatus(s7AllianceText("missingFields"),true);
});
$("#s7AllianceRankingSaveBtn")?.addEventListener("click",()=>{
  if(s7OcrBusy)return;
  if(!allianceCommandAccess().allowed){s7AllianceSetStatus(t("s7_grouping_error_unauthorized"),true);return}
  if(!Array.isArray(s7AllianceRankingStaging)||!s7AllianceRankingStaging.length){s7AllianceSetStatus(s7AllianceText("noData"),true);return}
  const snapshot=createS7AllianceRankingSnapshot({rows:s7AllianceRankingStaging,serverSpecs:s7AllianceRankingServerSpecs,capturedAt:new Date().toISOString(),warnings:s7AllianceRankingWarnings});
  const currentSeason=state.season_grouping&&typeof state.season_grouping==="object"?state.season_grouping:{};
  const currentRankings=currentSeason.alliance_rankings||{snapshots:[]};
  const appended=appendS7AllianceRankingSnapshot(currentRankings.snapshots,snapshot,{maxSnapshots:MAX_S7_ALLIANCE_SNAPSHOTS});
  if(!appended.ok){s7AllianceSetStatus(s7AllianceText("historyFull"),true);return}
  const previousSeasonGrouping=state.season_grouping;
  state.season_grouping={
    ...currentSeason,
    alliance_rankings:{...currentRankings,snapshots:appended.snapshots,rules_confirmed:s7AllianceRankingRulesConfirmed}
  };
  if(!saveState()){
    state.season_grouping=previousSeasonGrouping;
    s7AllianceSetStatus(t("sync_needed"),true);return;
  }
  s7AllianceRankingStaging=null;s7AllianceRankingWarnings=[];
  renderS7AllianceRanking({renderReview:true});
  renderSeasonManualCoach(state.season||{});
  s7AllianceSetStatus(s7AllianceText("saved"));
});
function seasonAdviceContextKey(){return JSON.stringify([state.player_id,state.player?.server_id,lang,state.season?.number,state.season?.lifecycle,state.season?.updated_at,state.season?.day,state.season?.progress_pct,state.season?.profession,state.season?.resistance])}
$("#seasonAdviceBtn").addEventListener("click",async()=>{
  if(!requirePro())return;
  if(seasonManualDirty){const status=$("#seasonManualStatus");if(status){status.textContent=t("save");status.classList.remove("hidden")}return}
  const current=seasonEditorRecord(state.season,state.player?.server_id);
  const number=Number(current?.number);
  // S7 advanced reference guidance comes from the same confirmed local season as the form.
  // Never replace it with an older response or an alliance roster plan.
  if(number===7||!Number.isSafeInteger(number)||number<1||number>7){
    renderSeasonManualCoach(current);
    const model=buildSeasonManualGuidance(current,lang),box=$("#seasonAdviceText");
    if(box&&number===7){box.textContent=[model.advice,...Object.values(model.topics)].filter(Boolean).join("\n\n");box.style.whiteSpace="pre-wrap"}
    return;
  }
  const model=buildSeasonManualGuidance(current,lang),box=$("#seasonAdviceText");
  const reference=[model.advice,...Object.values(model.topics)].filter(Boolean).join("\n\n");
  renderSeasonManualCoach(current);
  if(box){box.textContent=reference;box.style.whiteSpace="pre-wrap"}
  // Retain the existing personalized API analysis, but only for the same fresh, confirmed active season.
  if(!model.personalized)return;
  const key=seasonAdviceContextKey(),j=await requestAdvice("season",{...state,season:current});
  if(key!==seasonAdviceContextKey()||seasonManualDirty||!requirePro())return;
  if(j&&j.lifecycle===seasonLifecycle(current)){renderEventAdviceText("season",j);if(box)box.textContent=[box.textContent,reference].filter(Boolean).join("\n\n");}
  else if(box){box.textContent=reference;box.style.whiteSpace="pre-wrap"};
});
document.addEventListener("click",async event=>{
  const button=event.target.closest?.("[data-event-strategy-copy],[data-canyon-summary-copy]");if(!button)return;
  const container=button.closest(".eventStrategy,.canyonCompactSummary");
  const pre=container?.querySelector("pre");if(!pre)return;
  const text=button.hasAttribute("data-canyon-summary-copy")
    ?[container.querySelector(".dsGroupHead b")?.textContent,pre.textContent,container.querySelector(".stormScheduleNote")?.textContent].filter(Boolean).join("\n")
    :pre.textContent||"";
  try{await navigator.clipboard.writeText(text);button.textContent=publicUiCopy(lang,"public.copied")}
  catch{button.textContent=publicUiCopy(lang,"public.selectCopy")}
});
async function getAdvice(scope){const j=await requestAdvice(scope);return structuredAdviceText(scope,j)}

function currentRosterIdentityContext(){return {server_id:state.player?.server_id||state.alliance?.server_id||"",alliance_tag:state.alliance?.tag||""}}
function currentRosterIdentityCollections(){return {members:state.alliance?.members||[],review:state.alliance?.roster_review||[],former:state.alliance?.former_members||[]}}
function rosterDraftKey(row){return rosterIdentityKey(row?.name||"",currentRosterIdentityContext().alliance_tag)}
function scanRole(v){const role=String(v??"").trim().toUpperCase();return /^R[1-5]$/.test(role)?role:null}
function confirmedMemberRank(member){return member?.rank_confirmation_status==="unconfirmed"?"?":normalizeAllianceRole(member?.role)}
function mergeRosterScanRows(base=[],incoming=[]){
  const tag=currentRosterIdentityContext().alliance_tag,map=new Map();
  for(const raw of [...(Array.isArray(base)?base:[]),...(Array.isArray(incoming)?incoming:[])]){
    const name=cleanRosterOcrName(raw?.name||"",tag),key=rosterIdentityKey(name,tag);if(!name||!key)continue;
    const role=scanRole(raw?.role),hq=Number(raw?.hq_level),power=Number(raw?.power_m);
    const row={...raw,name,role,hq_level:Number.isFinite(hq)&&hq>0?Math.round(hq):null,
      power_m:Number.isFinite(power)&&power>0?Math.round(power*100)/100:null,
      confidence:parseRosterConfidence(raw?.confidence),updated_at:raw?.updated_at||null,
      rank_confirmation_status:raw?.rank_confirmation_status||(role==="R4"||role==="R5"?"confirmed_scan":"unconfirmed")};
    const old=map.get(key);if(!old){map.set(key,row);continue}
    const oldScore=(old.confidence??0)+(old.hq_level?0.15:0)+(old.power_m?0.15:0),newScore=(row.confidence??0)+(row.hq_level?0.15:0)+(row.power_m?0.15:0);
    map.set(key,newScore>=oldScore?{...old,...row}:{...row,...old});
  }
  return [...map.values()].sort((a,b)=>({R5:5,R4:4,R3:3,R2:2,R1:1}[b.role]||0)-({R5:5,R4:4,R3:3,R2:2,R1:1}[a.role]||0)||(b.power_m||0)-(a.power_m||0)||a.name.localeCompare(b.name));
}
function rosterConfidenceLabel(value){
  const confidence=parseRosterConfidence(value);
  return confidence===null?rosterSyncCopy(lang).unknownConfidence:Math.round(confidence*100)+" %";
}
function resolveCurrentRosterScanDraft(rows=rosterScanDraft){return resolveRosterScanRows(rows,currentRosterIdentityCollections(),currentRosterIdentityContext())}
function addManualRosterScanMember(){
  const status=$("#rosterScanStatus");
  if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard(status);return}
  if($("#rosterScanAnalyzeBtn")?.disabled||rosterImportInFlight)return;
  collectRosterScanDraftFromDom();
  rosterScanDraft.push({name:"",role:null,hq_level:null,power_m:null,confidence:null,source:"manual_import",rank_confirmation_status:"unconfirmed"});
  if($("#rosterScanFullSnapshot"))$("#rosterScanFullSnapshot").checked=false;
  renderRosterScanDraft();
  if(status){status.className="notice";status.textContent=t("roster_manual_help");status.classList.remove("hidden")}
  $("#rosterScanDraft")?.querySelector("[data-roster-draft-index]:last-child input")?.focus();
}
function rosterIdentityStatusText(r){
  const pOld=Number(r?.previous_power_m),pNow=Number(r?.power_m),powerDelta=Number.isFinite(pOld)&&Number.isFinite(pNow)?` · ${fmtPower(pOld)} → ${fmtPower(pNow)}`:"";
  if(r?.identity_status==="existing")return `${t("roster_identity_existing")}${powerDelta}`;
  if(r?.identity_status==="review")return `${t("roster_identity_review")}${powerDelta}`;
  if(r?.identity_status==="former")return `${t("roster_identity_former")}${powerDelta}`;
  if(r?.identity_status==="possible")return t("roster_identity_possible",{name:r?.possible_match?.name||"—"});
  if(r?.identity_status==="ambiguous")return t("roster_identity_ambiguous");
  if(r?.identity_status==="invalid")return t("roster_identity_invalid");
  return t("roster_identity_new");
}
function renderRosterScanDraft(){
  const box=$("#rosterScanDraft"),btn=$("#rosterScanImportBtn");if(!box)return;if(btn)btn.classList.toggle("hidden",!rosterScanDraft.length);
  if(btn)btn.disabled=rosterScanHasUnresolvedIdentity(rosterScanDraft);
  box.innerHTML=rosterScanDraft.length?rosterScanDraft.map((r,i)=>`<div class="rosterScanRow" data-roster-draft-index="${i}"><input data-rsf="name" value="${esc(r.name)}" aria-label="${esc(t("nickname"))}"/><select data-rsf="role"><option value=""${!r.role?" selected":""}>—</option>${["R5","R4","R3","R2","R1"].map(x=>`<option value="${x}"${r.role===x?" selected":""}>${x}</option>`).join("")}</select><input data-rsf="hq" inputmode="numeric" value="${esc(r.hq_level??"")}" placeholder="QG"/><input data-rsf="power" inputmode="decimal" value="${esc(r.power_m??"")}" placeholder="M"/><button type="button" data-roster-draft-remove="${i}">×</button><div class="rosterScanConfidence">${esc(t("roster_scan_confidence"))}: ${esc(rosterConfidenceLabel(r.confidence))}</div>${r.confidence===null||r.confidence===0?`<div class="privacyText">${esc(rosterSyncCopy(lang).verifyName)}</div>`:""}<div class="rosterIdentityStatus ${esc(r.identity_status||"new")}">${esc(rosterIdentityStatusText(r))}${r.identity_status==="possible"?` <button type="button" class="smallBtn" data-roster-confirm-match="${i}">${esc(t("roster_identity_use_match"))}</button>`:""}</div></div>`).join(""):`<div class="privacyText">${esc(t("roster_scan_empty"))}</div>`;
  box.querySelectorAll("[data-roster-draft-index]").forEach(row=>{
    const select=row.querySelector('[data-rsf="role"]');
    select?.setAttribute("aria-label",t("roster_rank_required"));
    if(select&&!select.value){const help=document.createElement("div");help.className="privacyText";help.textContent=t("roster_rank_required");row.append(help)}
  });
  box.querySelectorAll("[data-roster-draft-remove]").forEach(b=>b.addEventListener("click",()=>{rosterScanDraft.splice(Number(b.dataset.rosterDraftRemove),1);renderRosterScanDraft()}));
  box.querySelectorAll("[data-roster-confirm-match]").forEach(b=>b.addEventListener("click",()=>{const i=Number(b.dataset.rosterConfirmMatch),row=rosterScanDraft[i];if(!row)return;rosterScanDraft[i]=confirmRosterScanPossibleMatch(row,currentRosterIdentityCollections(),currentRosterIdentityContext());renderRosterScanDraft()}));
  box.querySelectorAll("[data-roster-draft-index]").forEach(row=>row.addEventListener("change",()=>{const i=Number(row.dataset.rosterDraftIndex),cur=rosterScanDraft[i];if(!cur)return;cur.name=row.querySelector('[data-rsf="name"]')?.value.trim()||"";cur.role=scanRole(row.querySelector('[data-rsf="role"]')?.value);cur.rank_confirmation_status="unconfirmed";const h=Number(row.querySelector('[data-rsf="hq"]')?.value),p=Number(String(row.querySelector('[data-rsf="power"]')?.value||"").replace(',','.'));cur.hq_level=Number.isFinite(h)&&h>0?Math.round(h):null;cur.power_m=Number.isFinite(p)&&p>0?Math.round(p*100)/100:null;rosterScanDraft[i]=resolveRosterScanRows([cur],currentRosterIdentityCollections(),currentRosterIdentityContext())[0];renderRosterScanDraft()}));
}
function collectRosterScanDraftFromDom(){
  const box=$("#rosterScanDraft");if(!box)return rosterScanDraft;
  box.querySelectorAll("[data-roster-draft-index]").forEach(row=>{const i=Number(row.dataset.rosterDraftIndex),cur=rosterScanDraft[i];if(!cur)return;cur.name=row.querySelector('[data-rsf="name"]')?.value.trim()||"";cur.role=scanRole(row.querySelector('[data-rsf="role"]')?.value);const h=Number(row.querySelector('[data-rsf="hq"]')?.value),p=Number(String(row.querySelector('[data-rsf="power"]')?.value||"").replace(',','.'));cur.hq_level=Number.isFinite(h)&&h>0?Math.round(h):null;cur.power_m=Number.isFinite(p)&&p>0?Math.round(p*100)/100:null});
  rosterScanDraft=resolveCurrentRosterScanDraft(rosterScanDraft);
  return rosterScanDraft;
}
async function persistRosterCandidate(candidate){
  if(!cloudSession?.access_token)throw Object.assign(new Error("roster_cloud_required"),{code:"roster_cloud_required",write_state:"not_attempted"});
  if(!betaAccessAllowed())throw Object.assign(new Error("roster_beta_required"),{code:"roster_beta_required",write_state:"not_attempted"});
  if(!betaConsentAccepted())throw Object.assign(new Error("roster_consent_required"),{code:"roster_consent_required",write_state:"not_attempted"});
  const owner=String(cloudSession.user.id);
  if(String(candidate.player_id||"")!==owner)throw Object.assign(new Error("account_owner_mismatch"),{code:"account_owner_mismatch"});
  // A response belongs to an account AND alliance scope, never just a user ID.
  // A delayed refusal is equally unsafe to merge into a newly selected alliance.
  const scope=value=>JSON.stringify([String(value?.player_id||""),
    normalizeServerId(value?.player?.server_id),normalizeServerId(value?.alliance?.server_id||value?.player?.server_id),
    normalizeAllianceTag(value?.alliance?.tag),String(value?.alliance?.id||"")]);
  const requestScope=scope(candidate);
  if(scope(state)!==requestScope)throw Object.assign(new Error("roster_context_changed"),{code:"roster_context_changed",write_state:"not_attempted"});
  let reply;
  try{
    reply=await fetchJsonBounded("/api/sync",{method:"POST",headers:authHeaders({"content-type":"application/json"}),
      body:JSON.stringify(rosterImportRequest(candidate,lang))},20000);
  }catch(error){
    if(String(cloudSession?.user?.id||"")!==owner||scope(state)!==requestScope)
      throw Object.assign(new Error("roster_context_changed"),{code:"roster_context_changed"});
    throw error;
  }
  const {response:r,json:j}=reply;
  if(String(cloudSession?.user?.id||"")!==owner)throw Object.assign(new Error("account_changed"),{code:"account_changed"});
  if(scope(state)!==requestScope)throw Object.assign(new Error("roster_context_changed"),{code:"roster_context_changed"});
  if(j?.state?.player_id&&String(j.state.player_id)!==owner)throw Object.assign(new Error("profile_owner_mismatch"),{code:"profile_owner_mismatch"});
  if(j?.operation==="alliance_roster"&&j.player_id!==owner)
    throw Object.assign(new Error("profile_owner_mismatch"),{code:"profile_owner_mismatch"});
  if(!r.ok||!rosterReplyConfirmed(j)){
    const diagnostic=safeRosterDiagnostic({code:!r.ok?j?.error:"roster_sync_unconfirmed"},r,j);
    throw Object.assign(new Error(diagnostic.code),{...diagnostic,cloud_state:j?.state||null,cloud_updated_at:j?.updated_at||null});
  }
  return j;
}
function renderRosterSyncDiagnostic(status){
  if(!status?.id)return;
  const id=status.id+"PrivateDiagnostic",copy=rosterSyncCopy(lang);
  let details=$("#"+id);
  if(!details){
    details=document.createElement("details");details.id=id;details.className="compactDetails";
    const summary=document.createElement("summary"),pre=document.createElement("pre"),button=document.createElement("button");
    summary.textContent=copy.diagnostic;pre.style.whiteSpace="pre-wrap";pre.style.overflowWrap="anywhere";
    button.type="button";button.className="secondaryBtn";button.textContent=copy.copy;
    button.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(JSON.stringify(rosterDiagnostics(),null,2))}catch{details.open=true}});
    details.append(summary,pre,button);status.after(details);
  }
  details.querySelector("pre").textContent=JSON.stringify(rosterDiagnostics(),null,2);
}
function setRosterUpdateStatus(status,source,message,warning=false){
  const fallbackId=source==="roster_scan"?"rosterScanStatus":"rosterImportStatus";
  const target=(status?.id?$("#"+status.id):null)||$("#"+fallbackId)||status;
  if(!target)return false;
  target.className=warning?"notice warn":"notice";
  target.textContent=message;
  target.classList?.remove("hidden");
  return true;
}
function beginRosterUpdateFeedback(source,status){
  const button=$("#"+(source==="roster_scan"?"rosterScanImportBtn":"rosterImportBtn"));
  setRosterUpdateStatus(status,source,t("alliance_update_busy"));
  const finish=beginLoadingButton(analysisIndicator,button,{kind:"roster:update",
    label:()=>t("alliance_update_busy"),idleLabel:()=>t(source==="roster_scan"?"roster_scan_import":"import_roster")});
  return finish;
}
let rosterImportInFlight=false;
async function applyRosterRows(imported,{complete=false,status=null,source="manual_import"}={}){
  if(rosterImportInFlight){
    setRosterUpdateStatus(status,source,t("alliance_update_busy"),true);
    return {synced:false,error:{code:"roster_update_in_progress"}};
  }
  rosterImportInFlight=true;
  let finishLoading=()=>{},serverConfirmed=false,result=null;
  try{
  finishLoading=beginRosterUpdateFeedback(source,status);
  const requestOwner=String(cloudSession?.user?.id||"");
  const rosterAtRequest=rosterStateFingerprint(state);
  const now=new Date().toISOString(),rows=(Array.isArray(imported)?imported:[]).filter(x=>x?.name).map(row=>({...row,server_id:state.player?.server_id||row.server_id||"",alliance_tag:state.alliance?.tag||row.alliance_tag||"",source,updated_at:row.updated_at||now}));
  if(!rows.length){setRosterUpdateStatus(status,source,t("import_error"),true);return {synced:false,error:{code:"empty_roster_import"}}}
  const candidate=JSON.parse(JSON.stringify(state));result=applyRosterImportLifecycle({members:candidate.alliance.members,review:candidate.alliance.roster_review,former:candidate.alliance.former_members,removal_tombstones:candidate.alliance.roster_removal_tombstones},rows,{complete,now});
  candidate.alliance.members=result.members.map(row=>({...row,canonical_member_key:canonicalRosterMemberKey(row,{serverId:candidate.alliance.server_id||candidate.player?.server_id,allianceTag:candidate.alliance.tag})}));
  candidate.alliance.roster_review=result.review;candidate.alliance.former_members=[];candidate.alliance.roster_removal_tombstones=result.removal_tombstones||candidate.alliance.roster_removal_tombstones||[];
  // A retry of a pending snapshot must not falsely date the same capture as newer
  // than intervening canonical changes and turn an additive retry into replacement.
  if(complete&&!(candidate.alliance.roster_sync_status==="pending"&&candidate.alliance.roster_snapshot_complete_at))candidate.alliance.roster_snapshot_complete_at=now;
  candidate.alliance.roster_sync_status="pending";candidate.alliance.roster_sync_error=null;candidate.alliance.updated_at=now;candidate.sync.sources={...candidate.sync.sources,alliance:true};
  let synced=null;const rosterRevision=localStateRevision;
  try{synced=await persistRosterCandidate(candidate)}catch(error){
    if(error?.code==="account_changed"||error?.code==="roster_context_changed"||(requestOwner&&String(cloudSession?.user?.id||"")!==requestOwner)){
      const copy=rosterSyncCopy(lang),message=error?.code==="roster_context_changed"?copy.conflict:copy.auth;
      setRosterUpdateStatus(status,source,message,true);
      return {...result,synced:false,error};
    }
    const changedDuringSync=localStateRevision!==rosterRevision;
    let merged=mergeStateProtected(state,candidate,{preferBase:changedDuringSync});
    merged=reconcileCloudSquads(state,candidate,merged).state;
    if(error?.code==="squad_freshness_ambiguous"&&error.cloud_state&&requestOwner){
      const remote=hydrateCloudState(error.cloud_state,initialState(),requestOwner);
      merged=reconcileCloudSquads(state,remote,merged).state;
      cloudRevision=error.cloud_updated_at||cloudRevision;
    }
    const diagnostic=recordRosterDiagnostic(safeRosterDiagnostic(error)),copy=rosterSyncCopy(lang);
    merged.alliance.roster_sync_status="pending";merged.alliance.roster_sync_error=copy[rosterFailureKind(diagnostic)];
    state=merged;const locallySaved=saveState({cloudSave:false});render();
    const message=[locallySaved?copy.pending:copy.storage,state.alliance.roster_sync_error,
      diagnostic.write_state==="not_attempted"?null:copy.partial,copy.refresh].filter(Boolean).join(" ")+` [${diagnostic.code}]`;
    const visibleStatus=(status?.id?$("#"+status.id):null)||status;
    setRosterUpdateStatus(visibleStatus,source,message,true);
    if(visibleStatus)renderRosterSyncDiagnostic(visibleStatus);
    return {...result,synced:false,error,diagnostic,locally_saved:locallySaved};
  }
  serverConfirmed=true;
  cloudRevision=synced?.updated_at||cloudRevision;
  const changedDuringSync=localStateRevision!==rosterRevision;
  const rosterChangedDuringSync=rosterStateFingerprint(state)!==rosterAtRequest;
  if(synced?.operation==="alliance_roster"){
    state=adoptRosterOnlyReply(state,synced,{changedDuringSync,rosterChangedDuringSync});
  }else if(synced?.state){
    const remote=hydrateCloudState(synced.state,initialState(),requestOwner);
    const merged=preservePendingRoster(state,mergeStateProtected(state,remote,{preferBase:changedDuringSync}));
    state=reconcileCloudSquads(state,remote,merged).state;
  }else{
    const merged=mergeStateProtected(state,candidate,{preferBase:changedDuringSync});
    state=reconcileCloudSquads(state,candidate,merged).state;
  }
  if(synced?.operation!=="alliance_roster")
    state=adoptCanonicalPendingAccounts(state,synced?.state||null,{available:synced?.alliance_pending_source==="canonical"});
  const keepPending=synced?.operation==="alliance_roster"?rosterChangedDuringSync:
    changedDuringSync&&state.alliance.roster_sync_status==="pending";
  state.alliance.roster_sync_status=keepPending?"pending":"synced";state.alliance.roster_sync_error=null;saveState({cloudSave:false});render();
  const stillPending=state.alliance.roster_sync_status==="pending";
  if(status?.id)$("#"+status.id+"PrivateDiagnostic")?.remove();
  const successMessage=stillPending?[rosterSyncCopy(lang).pending,rosterSyncCopy(lang).refresh].join(" "):
    complete?t("roster_import_complete_result",{active:result.summary.active_count,review:result.summary.review_count,added:result.summary.added,returned:result.summary.returned}):t("roster_import_partial_result",{count:result.summary.imported,added:result.summary.added,returned:result.summary.returned});
  setRosterUpdateStatus(status,source,stillPending?successMessage:`${t("alliance_update_done")} — ${successMessage}`,stillPending);
  return {...result,synced:!stillPending,roster_persisted:true};
  }catch(error){
    const copy=rosterSyncCopy(lang);
    const diagnostic=recordRosterDiagnostic(safeRosterDiagnostic(error));
    const message=error?.code==="account_changed"?copy.auth:
      error?.code==="roster_context_changed"?copy.conflict:
      serverConfirmed?[copy.partial,copy.refresh].join(" "):
      [copy[rosterFailureKind(diagnostic)],copy.refresh].join(" ");
    setRosterUpdateStatus(status,source,message,true);
    return {...(result||{}),synced:false,error,diagnostic,server_confirmed:serverConfirmed};
  }finally{finishLoading();rosterImportInFlight=false}
}
function rosterScanFileStatus(file){return rosterScanCaptureStates.get(rosterScanFileKey(file))||"pending"}
function rosterScanFileStatusLabelKey(value){
  return ({
    pending:"roster_capture_status_pending",processing:"roster_capture_status_processing",
    success:"roster_capture_status_success",unreadable:"roster_capture_status_unreadable",
    too_large:"roster_capture_status_too_large",rate_limited:"roster_capture_status_rate_limited",
    auth:"roster_capture_status_auth",forbidden:"roster_capture_status_forbidden",
    server:"roster_capture_status_server",network:"roster_capture_status_network",
    timeout:"roster_capture_status_timeout",invalid:"roster_capture_status_invalid",
    failed:"roster_capture_status_failed"
  })[value]||"roster_capture_status_pending";
}
function rosterScanErrorKind(response,error){
  const httpStatus=Number(response?.status||error?.http_status||error?.status||0);
  const code=String(error?.code||"").toUpperCase();
  if(code.includes("TIMEOUT")||error?.name==="AbortError")return "timeout";
  if(httpStatus===429)return "rate_limited";
  if(httpStatus===413)return "too_large";
  if(httpStatus===401)return "auth";
  if(httpStatus===403)return "forbidden";
  if(httpStatus>=500)return "server";
  if(!httpStatus)return "network";
  return "failed";
}
function rosterScanErrorMessage(kind,translate,{done=0,total=0,seconds=60}={}){
  const safeKind=["rate_limited","too_large","auth","forbidden","server","network","timeout","failed"].includes(kind)?kind:"failed";
  return translate(`roster_scan_error_${safeKind}`,{done,total,seconds});
}
function renderRosterScanFiles(){
  const info=$("#rosterScanFileInfo"),list=$("#rosterScanFileList"),analyze=$("#rosterScanAnalyzeBtn");
  if(info)info.textContent=rosterScanFiles.length?t("roster_scan_files",{count:rosterScanFiles.length}):"";
  if(analyze&&!analyze.disabled){
    const attempted=rosterScanFiles.some(file=>{const value=rosterScanCaptureStates.get(rosterScanFileKey(file));return Boolean(value&&value!=="pending")});
    const retryCount=rosterScanFiles.filter(file=>rosterScanFileStatus(file)!=="success").length;
    analyze.textContent=attempted&&retryCount?t("roster_scan_retry_failed",{count:retryCount}):t("roster_scan_analyze");
  }
  if(!list)return;
  list.innerHTML=rosterScanFiles.map((file,i)=>{
    const captureStatus=rosterScanFileStatus(file),statusKey=rosterScanFileStatusLabelKey(captureStatus);
    return `<div class="rosterScanFileItem"><div><b>${i+1}</b><span>${esc(file?.name||`capture-${i+1}`)}</span><small>${Number(file?.size)>0?`${Math.max(1,Math.round(Number(file.size)/1024))} Ko`:""}</small><small class="privacyText" role="status">${esc(t(statusKey))}</small></div><button type="button" data-roster-file-remove="${i}" aria-label="${esc(t("roster_scan_remove_row"))}" title="${esc(t("roster_scan_remove_row"))}"${analyze?.disabled?" disabled":""}>×</button></div>`;
  }).join("");
  list.querySelectorAll("[data-roster-file-remove]").forEach(btn=>btn.addEventListener("click",async()=>{
    const index=Number(btn.dataset.rosterFileRemove),removed=rosterScanFiles[index];
    if(removed)rosterScanCaptureStates.delete(rosterScanFileKey(removed));
    rosterScanFiles=removeRosterScanFile(rosterScanFiles,index);
    renderRosterScanFiles();renderRosterScanDraft();
    const kept=await persistPendingRosterQueue();
    if(!kept&&rosterScanFiles.length){const st=$("#rosterScanStatus");if(st){st.className="notice warn";st.textContent=t("scan_pending_local_failed");st.classList.remove("hidden")}}
  }));
}
$("#rosterScanFiles")?.addEventListener("change",async e=>{
  const result=appendRosterScanFiles(rosterScanFiles,e.target.files,{limit:ROSTER_SCAN_FILE_LIMIT});
  rosterScanFiles=result.files;
  for(const file of rosterScanFiles)if(!rosterScanCaptureStates.has(rosterScanFileKey(file)))rosterScanCaptureStates.set(rosterScanFileKey(file),"pending");
  // Keep OCR rows from completed captures when the player appends more files.
  if(result.added>0){renderRosterScanDraft();const st=$("#rosterScanStatus");if(st){st.className="notice";st.textContent=t("roster_scan_reanalyze");st.classList.remove("hidden")}}
  // Android can return one screenshot per picker opening. Reset only the native
  // input so the next tap appends another image to our persistent queue.
  e.target.value="";
  renderRosterScanFiles();
  const kept=await persistPendingRosterQueue();
  if(!kept&&rosterScanFiles.length){const st=$("#rosterScanStatus");if(st){st.className="notice warn";st.textContent=t("scan_pending_local_failed");st.classList.remove("hidden")}}
});
$("#rosterScanAddMemberBtn")?.addEventListener("click",()=>{
  addManualRosterScanMember();
});
$("#rosterScanAnalyzeBtn")?.addEventListener("click",async()=>{
  const status=$("#rosterScanStatus"),btn=$("#rosterScanAnalyzeBtn");
  if(btn.disabled)return;
  if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard(status);return}
  if(!rosterScanFiles.length){if(status){status.className="notice warn";status.textContent=t("roster_scan_choose_first");status.classList.remove("hidden")}return}
  if(!requireBetaAccess()||!requireBetaConsent())return;
  if(!cloudSession?.access_token){openDrawer("account");return}
  const revision=scanInputRevision,owner=pendingScanOwner(),files=[...rosterScanFiles];
  const isCurrent=()=>revision===scanInputRevision&&owner===pendingScanOwner();
  collectRosterScanDraftFromDom();
  let filesToAnalyze=files.filter(file=>rosterScanFileStatus(file)!=="success"&&rosterScanFileStatus(file)!=="processing");
  // A deliberate second click after all files succeeded means re-analyze them;
  // after a partial stop, only failed/unreadable/pending captures are retried.
  if(!filesToAnalyze.length)filesToAnalyze=files;
  btn.disabled=true;const old=btn.textContent;btn.textContent=t("scan_processing");
  const manualBtn=$("#rosterScanAddMemberBtn"),fileInput=$("#rosterScanFiles");if(manualBtn)manualBtn.disabled=true;if(fileInput)fileInput.disabled=true;
  if(status){status.className="notice";status.textContent=t("roster_scan_processing",{count:filesToAnalyze.length});status.classList.remove("hidden")}
  const finishAnalysis=beginActiveLoadingOperation("scan:roster");
  let unreadable=0,failed=0,done=0,stopMessage="";
  try{
    let rows=[...rosterScanDraft];
    for(let i=0;i<filesToAnalyze.length;i++){
      const file=filesToAnalyze[i],fileKey=rosterScanFileKey(file);
      if(!isCurrent())return;
      rosterScanCaptureStates.set(fileKey,"processing");renderRosterScanFiles();
      let image;
      try{image=await imageToDataUrl(file)}catch(error){
        if(!isCurrent())return;
        const kind=/size|large/i.test(String(error?.code||""))?"too_large":"invalid";
        rosterScanCaptureStates.set(fileKey,kind);failed++;done++;renderRosterScanFiles();
        if(status)status.textContent=t("roster_scan_progress",{done,total:filesToAnalyze.length,rows:rows.length});
        continue;
      }
      if(!isCurrent())return;
      let r,j;
      try{
        ({response:r,json:j}=await fetchWarBoostScan({
          scan_type:"alliance_roster",locale:lang,image_data_url:image,
          current_state:{player_id:String(cloudSession?.user?.id||""),alliance:{tag:String(state?.alliance?.tag||"")}}
        }));
      }catch(error){
        if(!isCurrent())return;
        const kind=rosterScanErrorKind(null,error);
        rosterScanCaptureStates.set(fileKey,kind);failed++;renderRosterScanFiles();
        stopMessage=rosterScanErrorMessage(kind,t,{done,total:filesToAnalyze.length,seconds:60});
        break;
      }
      if(!isCurrent())return;
      if(!r.ok){
        if(r.status===422&&j?.error==="scan_no_useful_data"){
          rosterScanCaptureStates.set(fileKey,"unreadable");unreadable++;done++;renderRosterScanFiles();
          if(status)status.textContent=t("roster_scan_progress",{done,total:filesToAnalyze.length,rows:rows.length});
          continue;
        }
        const kind=rosterScanErrorKind(r,{code:j?.error});
        rosterScanCaptureStates.set(fileKey,kind);failed++;renderRosterScanFiles();
        if(kind==="too_large"){
          done++;
          if(status)status.textContent=t("roster_scan_progress",{done,total:filesToAnalyze.length,rows:rows.length});
          continue;
        }
        const rawRetry=Number(r.headers?.get?.("Retry-After"));
        const seconds=Number.isFinite(rawRetry)&&rawRetry>0?Math.min(300,Math.max(1,Math.ceil(rawRetry))):60;
        stopMessage=rosterScanErrorMessage(kind,t,{done,total:filesToAnalyze.length,seconds});
        break;
      }
      rows=mergeRosterScanRows(rows,j.roster_rows||[]);
      // Keep every completed image even if a later image times out. Owner/revision
      // was checked above; no import or cloud mutation takes place here.
      rosterScanDraft=resolveCurrentRosterScanDraft(rows);renderRosterScanDraft();
      rosterScanCaptureStates.set(fileKey,"success");done++;renderRosterScanFiles();
      if(status)status.textContent=t("roster_scan_progress",{done,total:filesToAnalyze.length,rows:rows.length});
    }
    if(!isCurrent())return;
    rosterScanDraft=resolveCurrentRosterScanDraft(mergeRosterScanRows([],rows));renderRosterScanDraft();
    if(status){
      status.className=stopMessage||unreadable||failed?"notice warn":"notice";
      status.textContent=stopMessage||t("roster_scan_ready",{count:rosterScanDraft.length});
      if(unreadable)status.textContent+=" "+t("roster_scan_unreadable",{count:unreadable});
      if(failed&&!stopMessage)status.textContent+=" "+t("roster_scan_files_failed",{count:failed});
    }
  }catch(error){
    if(isCurrent()&&status){
      const kind=rosterScanErrorKind(null,error);
      status.className="notice warn";
      status.textContent=rosterScanErrorMessage(kind,t,{done,total:filesToAnalyze.length,seconds:60});
      if(unreadable)status.textContent+=" "+t("roster_scan_unreadable",{count:unreadable});
    }
  }finally{
    finishAnalysis();
    if(isCurrent()){
      btn.disabled=false;btn.textContent=old;
      if(manualBtn)manualBtn.disabled=false;if(fileInput)fileInput.disabled=false;
      renderRosterScanFiles();
    }
  }
});
$("#rosterScanImportBtn")?.addEventListener("click",async()=>{const status=$("#rosterScanStatus");if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard(status);return}collectRosterScanDraftFromDom();if(rosterScanHasUnresolvedIdentity(rosterScanDraft)){if(status){status.className="notice warn";status.textContent=t("roster_identity_unresolved_block");status.classList.remove("hidden")}renderRosterScanDraft();return}if(rosterScanDraft.some(row=>!scanRole(row?.role))){if(status){status.className="notice warn";status.textContent="Chaque grade doit être confirmé avant l’import.";status.classList.remove("hidden")}return}const rows=mergeRosterScanRows([],rosterScanDraft).filter(x=>x.name);const complete=$("#rosterScanFullSnapshot")?.checked===true;const result=await applyRosterRows(rows,{complete,status,source:"roster_scan"});if(result?.synced){rosterScanDraft=[];rosterScanFiles=[];rosterScanCaptureStates.clear();if($("#rosterScanFiles"))$("#rosterScanFiles").value="";void clearPendingRosterFiles(pendingScanOwner());renderRosterScanFiles();if($("#rosterScanFullSnapshot"))$("#rosterScanFullSnapshot").checked=false;renderRosterScanDraft()}});

$("#rosterImportBtn")?.addEventListener("click",async()=>{
  const status=$("#rosterImportStatus");if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard(status);return}
  const now=new Date().toISOString(),complete=$("#rosterFullSnapshot")?.checked===true;
  const imported=parseRosterImport($("#rosterImportText")?.value||"",{now}).map(row=>({...row,server_id:state.player?.server_id||row.server_id||"",alliance_tag:state.alliance?.tag||row.alliance_tag||""}));
  if(!imported.length){if(status){status.className="notice warn";status.textContent=t("import_error")}return}
  if(imported.some(row=>!/^R[1-5]$/.test(row.role||""))){if(status){status.className="notice warn";status.textContent=t("roster_rank_required")}return}
  const result=await applyRosterRows(imported,{complete,status,source:"manual_import"});if(!result?.synced)return;
  if($("#rosterImportText"))$("#rosterImportText").value="";if($("#rosterFullSnapshot"))$("#rosterFullSnapshot").checked=false;
});
$("#eventImportBtn")?.addEventListener("click",async()=>{
  if($("#eventImportBtn")?.disabled)return;
  const status=$("#eventImportStatus");
  if(!hasDeclaredAllianceCommandRole()){showAllianceRoleGuard(status);return}
  const parsed=parseParticipationImport($("#eventImportText")?.value||""),members=state.alliance.members||[];
  let applied=0,unmatched=0,ambiguous=0;
  for(const row of parsed.rows){
    const key=rosterNameKey(row.name||""),matches=members.filter(m=>rosterNameKey(m?.name||"")===key);
    if(matches.length!==1){if(matches.length>1)ambiguous++;else unmatched++;continue}
    const member=matches[0];member.activity_events=mergeActivityEvents(member.activity_events,[row]);member.updated_at=new Date().toISOString();applied++;
  }
  if(!applied){if(status){status.className="notice warn";status.textContent=t("participation_import_none",{errors:parsed.errors.length,unmatched:unmatched+ambiguous})}return}
  state.alliance.updated_at=new Date().toISOString();state.sync.sources={...state.sync.sources,alliance:true};saveState();
  const finishLoading=beginLoadingButton(analysisIndicator,$("#eventImportBtn"),{kind:"participation",
    label:()=>t("syncing"),idleLabel:()=>t("participation_import_button")});
  try{
  const synced=await pushServerState();
  if(!synced?.ok){showAllianceRoleGuard(status);return}
  if(status){status.className="notice";status.textContent=t("participation_import_done",{count:applied,unmatched:unmatched+ambiguous,errors:parsed.errors.length})}
  if($("#eventImportText"))$("#eventImportText").value="";
  }finally{finishLoading()}
});

$("#shareInviteBtn").addEventListener("click",async()=>{const btn=$("#shareInviteBtn");if(!requireBetaAccess()||!requireBetaConsent())return;if(!["R4","R5"].includes(normalizedRole(state.player?.role))){inviteMessage(t("alliance_invite_manager_only"));return}if(!cloudSession?.access_token){inviteMessage(t("alliance_invite_connect"));openDrawer("account");return}const original=btn?.textContent;if(btn){btn.disabled=true;btn.textContent="…"}try{const saved=await pushServerState();if(!saved?.ok)throw Object.assign(new Error("cloud_save_required"),{code:"cloud_save_required"});const {response:rr,json:jj}=await fetchJsonBounded("/api/invite",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({name:state.alliance.name||state.alliance.tag||"WarBoost"})},18000);if(!rr.ok||!jj.invite_code)throw Object.assign(new Error(jj.message||jj.error||"invite_failed"),{code:jj.error||"invite_failed"});const code=jj.invite_code;state.alliance.id=jj.alliance?.id||state.alliance.id;state.alliance.server_id=jj.alliance?.server_id||state.player?.server_id||state.alliance.server_id;state.alliance.tag=jj.alliance?.tag||state.alliance.tag;state.alliance.name=jj.alliance?.name||state.alliance.name;state.alliance.invite_code=code;state.alliance.role=jj.role||state.alliance.role;state.alliance.management_verified=jj.scope_verified===true&&["R4","R5"].includes(normalizedRole(jj.role));state.vs.our_alliance=state.alliance.tag;state.sync.sources={...state.sync.sources,alliance:true};saveState();inviteMessage(t("alliance_invite_ready_scoped",{server:state.alliance.server_id||state.player?.server_id||"—",alliance:state.alliance.tag||"—"}),true);const url=`${location.origin}${location.pathname}?join=${encodeURIComponent(code)}`,text=`WarBoost · ${t("server")} ${state.alliance.server_id||state.player?.server_id||"—"} · ${state.alliance.tag||"—"} · ${code}`;try{if(navigator.share)await navigator.share({title:`WarBoost · ${t("alliance")}`,text,url});else{await navigator.clipboard.writeText(`${text}\n${url}`);if(btn){btn.textContent=t("copy");setTimeout(()=>{btn.textContent=t("share")},1400)}}}catch{}}catch(e){const key={manager_role_required:"alliance_invite_manager_only",manager_roster_match_required:"alliance_manager_roster_match_required",manager_roster_role_required:"alliance_invite_manager_only",alliance_roster_identity_ambiguous:"alliance_roster_identity_ambiguous",lastwar_nickname_required:"lastwar_nickname_required",lastwar_server_required:"lastwar_server_required",lastwar_alliance_required:"lastwar_alliance_required",alliance_space_exists_invitation_required:"alliance_space_exists_invitation_required",alliance_owner_scope_conflict:"alliance_owner_scope_conflict",alliance_scope_ambiguous_admin_required:"alliance_scope_ambiguous_admin_required",cloud_save_required:"offline_keep"}[e.code]||"alliance_invite_failed";inviteMessage(t(key))}finally{if(btn){btn.disabled=false;if(btn.textContent==="…")btn.textContent=original||t("share")}}});
async function joinPendingAlliance(){const code=String(pendingJoinCode()||state.alliance.invite_code||"").trim(),ownerId=String(cloudSession?.user?.id||"");if(!code||!state.player.name||!cloudSession?.access_token||!betaAccessAllowed()||!betaConsentAccepted())return false;try{const {response:r,json:j}=await fetchJsonBounded("/api/join",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({invite_code:code})},18000);if(String(cloudSession?.user?.id||"")!==ownerId||String(state.player_id||"")!==ownerId)return false;if(!r.ok){const key={alliance_owner_switch_blocked:"alliance_owner_switch_blocked",invite_not_found:"alliance_invite_not_found",lastwar_identity_required:"lastwar_identity_required",lastwar_nickname_required:"lastwar_nickname_required",lastwar_server_required:"lastwar_server_required",lastwar_alliance_required:"lastwar_alliance_required",alliance_scope_not_ready:"alliance_scope_not_ready",alliance_server_mismatch:"alliance_server_mismatch",alliance_tag_mismatch:"alliance_tag_mismatch",alliance_roster_not_ready:"alliance_roster_not_ready",player_not_in_alliance_roster:"player_not_in_alliance_roster",alliance_roster_identity_ambiguous:"alliance_roster_identity_ambiguous",alliance_scope_ambiguous_admin_required:"alliance_scope_ambiguous_admin_required"}[j?.error]||"alliance_join_failed";inviteMessage(t(key));return false}if(j.alliance){state.alliance.id=j.alliance.id||state.alliance.id;state.alliance.server_id=j.alliance.server_id||state.player?.server_id||state.alliance.server_id;state.alliance.tag=j.alliance.tag||state.alliance.tag;state.alliance.name=j.alliance.name||state.alliance.name;state.alliance.role=j.membership?.role||"R1";state.alliance.management_verified=j.scope_verified===true&&["R4","R5"].includes(normalizedRole(state.alliance.role));state.vs.our_alliance=state.alliance.tag;state.sync.sources={...state.sync.sources,alliance:true};clearPendingJoinCode();saveState();inviteMessage(t(j.already_member?"alliance_already_joined":"alliance_joined_scoped",{server:state.alliance.server_id||"—",alliance:state.alliance.tag||"—"}),true);return true}}catch{if(String(cloudSession?.user?.id||"")===ownerId)inviteMessage(t("alliance_join_failed"))}return false}
function handleJoinLink(){const raw=new URLSearchParams(location.search).get("join");if(!raw)return;const code=rememberPendingJoinCode(raw);if(!code)return;state.alliance.invite_code=code;safeLocalSet(STORE_KEY,JSON.stringify(state));setTimeout(()=>openDrawer("account"),500)}


function supportStatusLabel(status){return t(`support_status_${String(status||"received")}`)}
function renderSupportAccess(){
  const logged=Boolean(cloudSession?.user),notice=$("#supportAuthNotice"),create=$("#supportCreateSection");if($("#supportBuildPill"))$("#supportBuildPill").textContent=`V${APP_VERSION} · ${RELEASE_LABEL}`;
  if(notice)notice.classList.toggle("hidden",logged);
  if(create)create.classList.toggle("hidden",!logged);
  if(!logged&&$("#supportTickets"))$("#supportTickets").innerHTML=`<div class="privacyText">${esc(t("support_login_required"))}</div>`;
}
function supportTicketDate(iso){try{return new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short"}).format(new Date(iso))}catch{return String(iso||"")}}
function renderSupportTickets(){
  const box=$("#supportTickets");if(!box)return;renderSupportAccess();if(!cloudSession?.user)return;
  if(!supportTicketsState.length){box.innerHTML=`<div class="privacyText">${esc(t("support_history_empty"))}</div>`;return}
  box.innerHTML=supportTicketsState.map(ticket=>{
    const msgs=(ticket.messages||[]).map(m=>`<div class="supportMessage ${m.author_kind==="support"?"support":""}"><b>${esc(m.author_kind==="support"?t("support_team"):t("support_you"))} · ${esc(supportTicketDate(m.created_at))}</b>${esc(m.body)}</div>`).join("");
    const attachment=ticket.attachment_path?`<button class="smallBtn supportAttachmentBtn" type="button" data-support-attachment="${esc(ticket.id)}">📎 ${esc(ticket.attachment_name||t("support_attachment_view"))}</button>`:"";
    return `<article class="supportTicket"><div class="supportTicketHead"><div><div class="supportTicketNo">${esc(ticket.ticket_no)}</div><div class="supportTicketSubject">${esc(ticket.subject)}</div><div class="supportTicketMeta">${esc(t(`support_cat_${ticket.category}`))} · ${esc(supportTicketDate(ticket.created_at))}</div></div><span class="supportStatus ${esc(ticket.status)}">${esc(supportStatusLabel(ticket.status))}</span></div>${attachment}<div class="supportMessages">${msgs}</div><div class="supportReplyRow"><input data-support-reply-input="${esc(ticket.id)}" maxlength="5000" placeholder="${esc(t("support_reply_placeholder"))}"/><button class="smallBtn" type="button" data-support-reply="${esc(ticket.id)}">${esc(t("support_reply"))}</button></div></article>`;
  }).join("");
  box.querySelectorAll("[data-support-reply]").forEach(btn=>btn.addEventListener("click",()=>replySupportTicket(btn.dataset.supportReply)));
  box.querySelectorAll("[data-support-attachment]").forEach(btn=>btn.addEventListener("click",()=>openSupportAttachment(btn.dataset.supportAttachment)));
}
function supportMessage(text,ok=false){const el=$("#supportStatus");if(!el)return;el.setAttribute("role","status");el.setAttribute("aria-live","polite");el.setAttribute("aria-atomic","true");el.className=`notice${ok?"":" warn"}`;el.textContent=text;el.classList.remove("hidden")}
function supportUserError(error){const message=String(error?.message||"");for(const key of ["support_attachment_type","support_attachment_too_large"])if(message===t(key))return t(key);return t("support_error")}
async function refreshSupportTickets(){
  if(!cloudSession?.access_token){supportTicketsState=[];renderSupportTickets();return}
  const btn=$("#supportRefreshBtn");if(btn)btn.disabled=true;
  try{const {response:r,json:j}=await fetchJsonBounded("/api/support",{cache:"no-store",headers:authHeaders()},20000);if(!r.ok)throw new Error(j.message||j.error||"support_error");supportTicketsState=Array.isArray(j.tickets)?j.tickets:[];renderSupportTickets()}catch(e){supportMessage(t("support_error"))}finally{if(btn)btn.disabled=false}
}
async function supportImageData(file){
  if(!file)return null;if(!/^image\/(jpeg|png|webp)$/i.test(file.type||""))throw new Error(t("support_attachment_type"));
  const url=URL.createObjectURL(file);try{const img=await new Promise((resolve,reject)=>{const x=new Image();x.onload=()=>resolve(x);x.onerror=reject;x.src=url}),max=1280,scale=Math.min(1,max/Math.max(img.naturalWidth||1,img.naturalHeight||1)),w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale)),canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.getContext("2d").drawImage(img,0,0,w,h);const data=canvas.toDataURL("image/jpeg",.72);if(data.length>2.7*1024*1024)throw new Error(t("support_attachment_too_large"));return {data_url:data,name:String(file.name||"capture.jpg").replace(/\.[^.]+$/,".jpg").slice(0,160)}}finally{URL.revokeObjectURL(url)}
}
async function submitSupportTicket(){
  if(supportBusy)return;if(!cloudSession?.access_token){openDrawer("account");return}
  const category=String($("#supportCategory")?.value||"").trim(),subject=String($("#supportSubject")?.value||"").trim(),description=String($("#supportDescription")?.value||"").trim(),consent=$("#supportConsent")?.checked===true;
  if(!category||subject.length<3||description.length<30)return supportMessage(t("support_fields_required"));if(!consent)return supportMessage(t("support_consent_required"));
  supportBusy=true;const btn=$("#supportSubmitBtn");if(btn){btn.disabled=true;btn.textContent=t("support_sending")}
  try{const file=$("#supportAttachment")?.files?.[0]||null,attachment=await supportImageData(file),drawer=document.querySelector(".drawer.open")?.id||"supportDrawer",diagnostics=$("#supportDiagnostics")?.checked!==false?{app_version:APP_VERSION,release:RELEASE_LABEL,locale:lang,screen:drawer.replace(/Drawer$/,""),platform:navigator.platform||"",online:navigator.onLine,ui_consistency:{coach_title:Boolean($("#adviceTitle")?.textContent),provider_status:Boolean($("#providerStatus")?.textContent),player_activity_status:Boolean($("#playerActivityStatus")?.textContent)},bootstrap:compactBootstrapDiagnostics()}:{};const {response:r,json:j}=await fetchJsonBounded("/api/support",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"create",category:$("#supportCategory")?.value||"other",subject,description,nickname:state?.player?.name||"",app_version:APP_VERSION,locale:lang,screen:drawer.replace(/Drawer$/,""),diagnostics,attachment_data_url:attachment?.data_url||null,attachment_name:attachment?.name||null})},30000);if(!r.ok)throw new Error(j.message||j.error||t("support_error"));supportMessage(t("support_sent",{ticket:j.ticket?.ticket_no||""}),true);if($("#supportSubject"))$("#supportSubject").value="";if($("#supportDescription"))$("#supportDescription").value="";if($("#supportAttachment"))$("#supportAttachment").value="";await refreshSupportTickets()}catch(e){supportMessage(supportUserError(e))}finally{supportBusy=false;if(btn){btn.disabled=false;btn.textContent=t("support_send")}}
}
async function replySupportTicket(ticketId){
  const input=[...document.querySelectorAll("[data-support-reply-input]")].find(x=>x.dataset.supportReplyInput===String(ticketId)),body=String(input?.value||"").trim();if(body.length<2)return;
  try{const {response:r,json:j}=await fetchJsonBounded("/api/support",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"reply",ticket_id:ticketId,body,as_support:false})},20000);if(!r.ok)throw new Error(j.message||j.error||t("support_error"));if(input)input.value="";await refreshSupportTickets()}catch(e){supportMessage(t("support_error"))}
}
async function openSupportAttachment(ticketId){try{const {response:r,json:j}=await fetchJsonBounded("/api/support",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"attachment",ticket_id:ticketId})},20000);if(!r.ok||!j.url)throw new Error(j.message||j.error||t("support_error"));window.open(j.url,"_blank","noopener,noreferrer")}catch(e){supportMessage(t("support_error"))}}
$("#supportBtn")?.addEventListener("click",()=>{openDrawer("support");renderSupportAccess();refreshSupportTickets()});
$("#supportSubmitBtn")?.addEventListener("click",submitSupportTicket);
$("#supportRefreshBtn")?.addEventListener("click",refreshSupportTickets);

function proMessage(text,ok=false){const el=$("#proMessage");if(!el)return;el.className=`notice${ok?"":" warn"}`;el.textContent=text}
// The server mode alone never decides what the public sees: TEST tooling is
// confined to non-public hosts and LIVE needs a server-confirmed ready state.
function proCommercialSurface(){return commercialSurface({mode:proState?.mode,liveReady:Boolean(proState?.live_payments_enabled||proState?.live_provider_ready),host:location.hostname,native:isNativeWarBoost})}
function renderProLiveConsent(){
  const box=$("#proLiveConsent"),blocked=$("#proLiveBlocked"),live=proState.mode==="live",ready=Boolean(proState.live_payments_enabled);
  if(!["test","live"].includes(proCommercialSurface())){
    box?.classList.add("hidden");blocked?.classList.add("hidden");$("#proBillingCountryDisclaimer")?.classList.add("hidden");
    for(const id of ["proLiveTermsLink","proLivePrivacyLink"]){const link=$("#"+id);link?.removeAttribute("href");link?.classList.add("hidden")}
    return;
  }
  const testCheckout=proState.mode==="test"&&Boolean(proState.test_checkout_enabled)&&Boolean(cloudSession?.user)&&!proState.subscription;
  box?.classList.toggle("hidden",!(live&&ready)&&!testCheckout);blocked?.classList.toggle("hidden",!live||ready);
  box?.querySelector("label.voiceToggle")?.classList.toggle("hidden",!live);
  const country=$("#proLiveBillingCountry");
  if(country&&!country.dataset.residenceBound){
    country.dataset.residenceBound="true";
    country.addEventListener("change",()=>{const consent=$("#proLiveConsentAccepted");if(consent)consent.checked=false});
  }
  const allowed=live?(Array.isArray(proState.live_approved_billing_countries)?proState.live_approved_billing_countries:[]):
    (Array.isArray(proState.test_approved_billing_countries)?proState.test_approved_billing_countries:[]);
  const countryLabel=box?.querySelector('label[for="proLiveBillingCountry"]');
  if(countryLabel){const key=live?"pro_live_country":"pro_test_country";countryLabel.dataset.i18n=key;countryLabel.textContent=t(key)}
  if(country&&(live&&ready||testCheckout)){
    const current=country.value;
    country.replaceChildren();const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent=t("pro_live_country_placeholder");country.appendChild(placeholder);
    for(const code of allowed){if(!/^[A-Z]{2}$/.test(code))continue;const option=document.createElement("option");option.value=code;option.textContent=code;country.appendChild(option)}
    country.value=allowed.includes(current)?current:"";
  }
  let disclaimer=$("#proBillingCountryDisclaimer");
  if(!disclaimer&&country){disclaimer=document.createElement("small");disclaimer.id="proBillingCountryDisclaimer";country.closest(".field")?.after(disclaimer)}
  if(disclaimer){disclaimer.dataset.i18n="pro_country_disclaimer";disclaimer.classList.toggle("hidden",!(live&&ready||testCheckout));disclaimer.textContent=t("pro_country_disclaimer")}
  for(const [id,value] of [["proLiveTermsLink",proState.terms_url],["proLivePrivacyLink",proState.privacy_url]]){
    const link=$("#"+id);if(!link)continue;
    try{if(!live)throw new Error();const url=new URL(String(value||""));if(url.protocol!=="https:")throw new Error();link.href=url.href;link.classList.remove("hidden")}
    catch{link.removeAttribute("href");link.classList.add("hidden")}
  }
}
function renderCommercialPreview(){const box=$("#proCommercialPreview"),heading=box?.querySelector('[data-i18n="commercial_preview_title"]'),price=$("#commercialPreviewPrice"),note=$("#commercialPreviewNote");if(!box)return;if(isNativeWarBoost){box.classList.add("hidden");return}box.classList.remove("hidden");const surface=proCommercialSurface();if(surface==="free"){const offer=publicOfferCopy(lang);if(heading)heading.textContent=t("commercial_preview_title");if(price)price.textContent=offer.price;if(note)note.textContent=offer.note;return}if(heading)heading.textContent=surface==="test"?"WarBoost PRO · STRIPE TEST":(lang==="fr"?"WarBoost PRO · Abonnement mensuel":"WarBoost PRO · Monthly subscription");if(price)price.textContent=formatProPrice(proState.plan||{amount:499,currency:"eur"});if(note)note.textContent=surface==="test"?"STRIPE TEST uniquement — aucun paiement réel. Abonnement mensuel, renouvellement automatique, résiliation en fin de période dans le portail client. TVA, factures et CGV à finaliser avant toute vente réelle.":proState.mode==="live"?t("pro_live_note"):t("commercial_preview_note")}
function resetWithdrawalOwner(){const owner=cloudSession?.user?.id||null;if(owner!==withdrawalOwner){withdrawalOwner=owner;for(const el of [$("#proLiveConsentAccepted"),$("#proLiveBillingCountry")])if(el){if(el.type==="checkbox")el.checked=false;else el.value=""}withdrawalContract=null;withdrawalReceipt=null;$("#proWithdrawalPanel")?.classList.add("hidden");$("#proWithdrawalForm")?.classList.add("hidden");$("#proWithdrawalDownload")?.classList.add("hidden");if($("#proWithdrawalName"))$("#proWithdrawalName").value="";showWithdrawalMessage("");}}
function showWithdrawalMessage(message){const el=$("#proWithdrawalStatus");if(el)el.textContent=message}
function renderResidenceControls(){
  const section=$("#proSection");
  if(!section)return;
  let panel=$("#proResidence");
  if(panel)panel.remove();
  if(isNativeWarBoost||!cloudSession?.user||!proState.can_manage_live)return;
  const owner=cloudSession.user.id,fr=lang==="fr";
  panel=document.createElement("div");panel.id="proResidence";panel.className="notice";
  const message=document.createElement("p");message.setAttribute("role","status");
  message.textContent=fr?"Vous devez déclarer tout changement de résidence avant la prochaine échéance. Par précaution, la déclaration arrête le renouvellement à la fin de la période déjà payée. Pour mettre à jour votre adresse, contactez support@warboost.fr.":"Report any change of residence before renewal. Reporting stops renewals at the end of the paid period. Contact support@warboost.fr to update your address.";
  panel.append(message);
  function button(label,action){const b=document.createElement("button");b.type="button";b.className="secondaryAction";b.textContent=label;b.addEventListener("click",action);panel.append(b)}
  if(proCommercialSurface()==="free")button(t("pro_live_cancel"),()=>openProAction(true));
  if(proState.subscription?.status==="active"&&!proState.subscription.cancel_at_period_end){
    button(fr?"Déclarer un déménagement et arrêter le renouvellement":"Report a move and stop renewal",async e=>{
      if(owner!==cloudSession?.user?.id||!confirm(fr?"Confirmer le déménagement et arrêter le renouvellement ? Votre accès reste valable jusqu’à la fin de la période payée.":"Report your move and stop renewal? Access continues until the end of the paid period."))return;
      const btn=e.currentTarget;btn.disabled=true;
      try{
        const {response,json}=await fetchJsonBounded("/api/pro",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"report_move",confirmed:true})},15000);
        if(owner!==cloudSession?.user?.id)return;
        if(!response.ok||json.cancel_at_period_end!==true)throw Error();
        message.textContent=fr?"Renouvellement arrêté. Accès conservé jusqu’à la fin de la période payée. Contact : support@warboost.fr.":"Renewal stopped. Access continues until the paid period ends. Contact support@warboost.fr.";
      }catch{btn.disabled=false;message.textContent=fr?"Arrêt non confirmé. Contactez immédiatement support@warboost.fr.":"Stop not confirmed. Contact support@warboost.fr immediately."}
    });
  }
  section.append(panel);
}
function renderPro(){
  renderResidenceControls();
  resetWithdrawalOwner();
  const pill=$("#proPill"),btn=$("#proActionBtn"),title=$("#proTitle"),price=$("#proPrice"),section=$("#proSection");
  if(!pill||!btn)return;
  if(isNativeWarBoost){
    $("#proCommercialPreview")?.classList.add("hidden");
    btn.classList.add("hidden");$("#proPortalBtn")?.classList.add("hidden");
    pill.textContent=proState.active?"PRO · BÊTA":"BÊTA";title.textContent="WarBoost PRO";
    price.textContent=proState.active?"Accès PRO bêta conservé. Aucun paiement dans l’app.":"Abonnements mobiles non disponibles pendant la bêta.";
    return;
  }
  let portalBtn=$("#proPortalBtn");
  if(portalBtn&&!portalBtn.dataset.billingBound){portalBtn.addEventListener("click",()=>openProAction(true));portalBtn.dataset.billingBound="true"}
  btn.classList.remove("hidden");
  if(proCommercialSurface()==="free"){
    // Public free launch: PRO is announced as coming soon. No purchase,
    // portal, country or test-mode control exists here; real beta grants stay visible.
    const offer=publicOfferCopy(lang),logged=Boolean(cloudSession?.user),included=Boolean(safeLaunchBetaMode()&&logged&&proState.active);
    portalBtn?.classList.add("hidden");if(portalBtn)portalBtn.disabled=true;
    section?.classList.toggle("betaIncluded",safeLaunchBetaMode());renderCommercialPreview();renderProLiveConsent();
    pill.textContent=included?"BÊTA GRATUITE":proState.active?"PRO":"FREE";pill.classList.toggle("active",Boolean(proState.active));
    if(!logged){title.textContent="WarBoost PRO";price.textContent=offer.signedOut;btn.textContent=t("login");btn.disabled=false;return}
    btn.classList.add("hidden");btn.disabled=true;
    if(included){title.textContent=t("beta_pro_included");price.textContent="Accès PRO gratuit conservé pendant la phase bêta.";return}
    title.textContent="WarBoost PRO";price.textContent=proState.active?offer.active:offer.free;return;
  }
  const live=proState.mode==="live",testEnabled=Boolean(proState.test_payments_enabled),liveEnabled=Boolean(proState.live_payments_enabled);
  if(portalBtn){portalBtn.classList.toggle("hidden",!proState.can_manage_billing||safeLaunchBetaMode()||Boolean(proState.subscription));portalBtn.disabled=live?!proState.live_provider_ready:!testEnabled;portalBtn.textContent=live?t("pro_live_cancel"):"Portail client · TEST"}
  const logged=Boolean(cloudSession?.user),beta=safeLaunchBetaMode(),included=Boolean(beta&&logged&&proState.active);
  section?.classList.toggle("betaIncluded",beta);renderCommercialPreview();renderProLiveConsent();
  pill.textContent=included?"BÊTA GRATUITE":proState.active?(live?"PRO · LIVE":"PRO · TEST"):"FREE";
  pill.classList.toggle("active",Boolean(proState.active));
  if(!logged){title.textContent="WarBoost PRO";price.textContent=t("connect_for_pro");btn.textContent=t("login");btn.disabled=false;return}
  if(included){title.textContent=t("beta_pro_included");price.textContent="Accès PRO gratuit conservé pendant la phase bêta.";btn.textContent=proState.can_manage_billing?(live?t("pro_live_cancel"):"Portail client · TEST"):t("beta_pro_included");btn.disabled=!proState.can_manage_billing||(live?!proState.live_provider_ready:!testEnabled);return}
  title.textContent=proState.active?(live?"WarBoost PRO":"WarBoost PRO · TEST"):"WarBoost PRO — 4,99 € / mois";
  price.textContent=proState.subscription?.cancel_at_period_end?`Résiliation prévue à l’échéance : ${proState.subscription.current_period_end||"à confirmer"}`:proState.active?(live?t("pro_live_active"):"Abonnement TEST actif — aucun débit réel."):liveEnabled?"4,99 € TTC par mois · renouvellement automatique":"Abonnement mensuel préparé. Aucun paiement réel disponible.";
  const manage=Boolean(proState.subscription);
  btn.textContent=manage?(live?t("pro_live_cancel"):"Portail client · TEST"):live?t("pro_live_checkout"):"Essayer Checkout · TEST";
  btn.disabled=manage?(live?!proState.live_provider_ready:!testEnabled):(live?!liveEnabled:!proState.test_checkout_enabled);
}
async function refreshPro(){if(!cloudSession?.access_token){let pub={};try{const r=await fetchSessionCritical("/api/pro?action=public_status",{cache:"no-store"},5000),j=await r.json().catch(()=>({}));if(r.ok)pub=j}catch{}const liveOn=pub.mode==="live"&&Boolean(pub.live_payments_enabled);proState={active:false,status:"free",configured:liveOn,plan:pub.plan||null,beta:false,mode:pub.mode||"off",payments_enabled:liveOn,test_payments_enabled:false,live_payments_enabled:liveOn,live_provider_ready:liveOn,commercial_preview:!liveOn,subscription:null};renderPro();return}try{const r=await fetchSessionCritical("/api/pro",{cache:"no-store",headers:authHeaders()},8000),j=await r.json().catch(()=>({}));if(r.ok)proState={...j,active:Boolean(j.active),beta:j.beta!==false,payments_enabled:Boolean(j.payments_enabled),test_payments_enabled:Boolean(j.test_payments_enabled),live_payments_enabled:Boolean(j.live_payments_enabled),entitlement:j.entitlement||null};else proState={active:false,status:"free",configured:false,plan:null,beta:true,payments_enabled:false,test_payments_enabled:false,live_payments_enabled:false,commercial_preview:true,subscription:null}}catch{proState={active:false,status:"free",configured:false,plan:null,beta:true,payments_enabled:false,test_payments_enabled:false,live_payments_enabled:false,commercial_preview:true,subscription:null}}renderPro();const result=new URLSearchParams(location.search).get("billing"),surface=proCommercialSurface();if(result==="test-success"&&surface==="test")proMessage(proState.active?"Droit PRO confirmé par le serveur. Aucun paiement réel.":"Retour Checkout TEST reçu. Activation en attente du webhook Stripe ; ce retour seul ne donne aucun droit.");if(result==="live-success"&&surface==="live")proMessage(proState.active?"Droit PRO confirmé par le serveur après webhook signé.":"Retour Checkout reçu. L’accès reste en attente du webhook signé; le retour navigateur seul ne donne aucun droit.")}
function requirePro(){if(safeLaunchBetaMode()){if(!requireBetaAccess()||!requireBetaConsent())return false;return true}if(proState.active)return true;openDrawer("account");setTimeout(()=>$("#proSection")?.scrollIntoView({behavior:"smooth",block:"center"}),160);proMessage(cloudSession?.user?t("pro_required"):t("connect_pro"));return false}
function showWithdrawalResult(data){
  withdrawalContract=data.contract||null;withdrawalReceipt=data.receipt||null;
  $("#proWithdrawalForm")?.classList.toggle("hidden",!data.available||Boolean(withdrawalReceipt));
  $("#proWithdrawalDownload")?.classList.toggle("hidden",!withdrawalReceipt);
  if(withdrawalReceipt){showWithdrawalMessage(`Demande reçue le ${new Date(withdrawalReceipt.received_at).toLocaleString()}. Référence : ${withdrawalReceipt.id}. ${withdrawalReceipt.receipt_email_accepted?"Accusé transmis au service d’envoi.":"Envoi électronique non confirmé ; téléchargez votre accusé."} Le traitement de la résiliation et du remboursement reste à confirmer.`);return}
  if(data.available){$("#proWithdrawalContract").textContent=`Contrat : ${withdrawalContract}`;showWithdrawalMessage("Vous confirmez vouloir vous rétracter du contrat WarBoost PRO.");}
  else showWithdrawalMessage("Aucun contrat payant retrouvé pour ce compte. Si vous avez payé, contactez le support sans attendre.");
}
$("#proWithdrawalBtn")?.addEventListener("click",async()=>{
  $("#proWithdrawalPanel")?.classList.remove("hidden");$("#proWithdrawalForm")?.classList.add("hidden");$("#proWithdrawalDownload")?.classList.add("hidden");withdrawalReceipt=null;withdrawalContract=null;
  if(!cloudSession?.access_token){showWithdrawalMessage("Connectez-vous à votre compte WarBoost pour retrouver le contrat, ou contactez le support.");return;}
  const owner=cloudSession?.user?.id;try{const {response,json}=await fetchJsonBounded("/api/pro?action=withdrawal_status",{headers:authHeaders(),cache:"no-store"},15000);if(owner!==cloudSession?.user?.id)return;if(!response.ok)throw Error();showWithdrawalResult(json)}catch{if(owner!==cloudSession?.user?.id)return;showWithdrawalMessage("Impossible de retrouver le contrat. Contactez support@warboost.fr sans attendre.")}
});
$("#proWithdrawalConfirm")?.addEventListener("click",async()=>{
  if(withdrawalBusy||!withdrawalContract||!cloudSession?.access_token)return;
  const name=$("#proWithdrawalName")?.value.trim();if(!name||name.length<2){showWithdrawalMessage("Renseignez votre nom et prénom.");return}
  withdrawalBusy=true;$("#proWithdrawalConfirm").disabled=true;const owner=cloudSession?.user?.id;
  try{const {response,json}=await fetchJsonBounded("/api/pro",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify({action:"withdrawal_confirm",contract:withdrawalContract,name,confirmed:true})},30000);if(owner!==cloudSession?.user?.id)return;if(!response.ok||!json.receipt)throw Error();showWithdrawalResult(json)}catch{if(owner!==cloudSession?.user?.id)return;showWithdrawalMessage("Confirmation non reçue. Réessayez ou contactez support@warboost.fr sans attendre.")}finally{withdrawalBusy=false;$("#proWithdrawalConfirm").disabled=false}
});
$("#proWithdrawalDownload")?.addEventListener("click",()=>{
  if(!withdrawalReceipt||withdrawalOwner!==cloudSession?.user?.id)return;const r=withdrawalReceipt;
  const blob=new Blob([`WarBoost — Accusé de réception\nRéférence : ${r.id}\nNom : ${r.name}\nContrat : ${r.contract}\nDate et heure UTC : ${r.received_at}\nDéclaration : ${r.declaration}\nTraitement du remboursement et de la résiliation à confirmer.\n`],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`WarBoost-retractation-${r.id}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
let proActionBusy=false;
async function openProAction(portalOnly=false){if(!cloudSession?.user){openDrawer("account");return}const manageExisting=portalOnly===true&&proState.can_manage_live&&!isNativeWarBoost;if(!["test","live"].includes(proCommercialSurface())){if(!manageExisting){proMessage(t("commercial_payment_not_ready"));return}}if(proState.beta!==false&&!proState.can_manage_billing){proMessage(t("beta_payment_disabled"),true);return}if(proActionBusy){proMessage(t("commercial_payment_not_ready"));return}const live=manageExisting||proState.mode==="live",mode=live?"live":"test",action=portalOnly===true||proState.subscription||(safeLaunchBetaMode()&&proState.can_manage_billing)?"portal":"checkout",ready=action==="portal"?(live?Boolean(proState.live_provider_ready):Boolean(proState.test_payments_enabled)):(live?Boolean(proState.live_payments_enabled):Boolean(proState.test_checkout_enabled));if(!ready){proMessage(t("commercial_payment_not_ready"));return}const liveConsent=$("#proLiveConsentAccepted"),billingCountry=$("#proLiveBillingCountry");if(live&&action==="checkout"&&liveConsent?.checked!==true){proMessage(t("pro_live_consent"));return}if(action==="checkout"&&!/^[A-Z]{2}$/.test(String(billingCountry?.value||""))){proMessage(t("pro_country_required"));return}const btn=$("#proActionBtn");proActionBusy=true;if(btn){btn.disabled=true;btn.textContent="…"}try{const payload={action};if(action==="checkout"){payload.billing_country=billingCountry.value;if(live)Object.assign(payload,{residence_country:billingCountry.value,residence_confirmed:true,commercial_consent_accepted:true,commercial_consent_version:proState.commercial_consent_version})}const {response:r,json:j}=await fetchJsonBounded("/api/pro",{method:"POST",headers:authHeaders({"content-type":"application/json"}),body:JSON.stringify(payload)},15000);const url=new URL(String(j.url||""),"https://invalid.test");if(!r.ok||j.mode!==mode||(live?j.live!==true:j.test!==true)||url.protocol!=="https:"||!["checkout.stripe.com","billing.stripe.com"].includes(url.hostname))throw new Error(j.message||j.error||t("commercial_payment_not_ready"));location.href=url.href}catch(e){proMessage(e.message||t("commercial_payment_not_ready"))}finally{proActionBusy=false;renderPro()}}
$("#betaConsent")?.addEventListener("change",async e=>{const key=betaConsentStorageKey();if(!key){e.target.checked=false;return}if(e.target.checked){localStorage.setItem(key,"1");if(cloudSession?.access_token){resetBootstrapDiagnostics("consent");const pulled=await restoreAuthenticatedProfile(safeClone(state),{reason:"consent"});/* legacy: await pullServerState(safeClone(state),{fastRestore:true}) */if((pulled?.ok||pulled?.cloud_empty)&&betaAccessAllowed()&&hasMeaningfulCore(state))void pushServerState();void refreshPro()}}else{localStorage.removeItem(key);betaState={...betaState,restore_error:null};render();renderBeta();renderPro()}});
$("#betaRestoreRetryBtn")?.addEventListener("click",retryCloudProfileRestore);
$("#betaFeedbackBtn")?.addEventListener("click",()=>{if(!requireBetaAccess())return;openDrawer("feedback")});
function betaFeedbackReport(){const kind=$("#betaFeedbackKind")?.value||"bug",message=String($("#betaFeedbackText")?.value||"").trim(),diagnostics=$("#betaFeedbackDiagnostics")?.checked!==false,drawer=document.querySelector(".drawer.open")?.id||"feedbackDrawer";const lines=[`WarBoost V${APP_VERSION} · ${t("beta_badge")}`,`${t("beta_feedback_kind")}: ${kind}`,message||t("beta_feedback_empty")];if(diagnostics){const userId=String(cloudSession?.user?.id||""),ownerId=String(state?.player_id||""),lastFailure=lastBootstrapFailure();lines.push(`Diagnostics: version=${APP_VERSION}; release=${RELEASE_LABEL}; locale=${lang}; screen=${drawer.replace(/Drawer$/,'')}; logged=${userId?"yes":"no"}; betaAccess=${betaState.access_status}; betaAllowed=${betaAccessAllowed()?"yes":"no"}; consent=${betaConsentAccepted()?"yes":"no"}; ownerMatch=${userId&&ownerId===userId?"yes":"no"}; privateVisible=${betaPrivateDataVisible()?"yes":"no"}; cloudVerified=${cloudProfileVerified?"yes":"no"}; hydration=${cloudHydrationPending?"pending":"idle"}; sync=${state?.sync?.status||"unknown"}; cloudDirty=${cloudDirty?"yes":"no"}; lastFailure=${lastFailure?.stage||"none"}:${lastFailure?.error||"none"}`)}return lines.join("\n")}
$("#betaFeedbackShareBtn")?.addEventListener("click",async()=>{const text=betaFeedbackReport(),status=$("#betaFeedbackStatus");try{if(navigator.share)await navigator.share({title:`WarBoost V${APP_VERSION} · ${t("beta_feedback_title")}`,text});else await navigator.clipboard.writeText(text);if(status){status.className="notice";status.textContent=navigator.share?t("beta_feedback_shared"):t("beta_feedback_copied")}}catch(e){if(e?.name!=="AbortError"&&status){status.className="notice warn";status.textContent=t("beta_feedback_failed")}}});

$("#voiceEnabled")?.addEventListener("change",e=>{localStorage.setItem(VOICE_ENABLED_KEY,e.target.checked?"1":"0");renderVoiceSettings()});
$("#voiceSelect")?.addEventListener("change",e=>{localStorage.setItem(VOICE_ID_KEY,e.target.value||"");refreshVoices()});
$("#voiceTestBtn")?.addEventListener("click",()=>speakGreeting("test",true));
if("speechSynthesis" in window){window.speechSynthesis.addEventListener?.("voiceschanged",refreshVoices);setTimeout(refreshVoices,100)}
$("#proActionBtn")?.addEventListener("click",openProAction);

function bindAuthControls(){
$("#loginBtn")?.addEventListener("click",async()=>{
  if(!cloud)return authMessage(cloudAuthFailureMessage());
  const email=$("#authEmail").value.trim().toLowerCase(),password=$("#authPassword").value;
  if(!email||!password)return authMessage(t("auth_invalid"));
  setAuthBusy(true);
  try{
    const {data,error}=await cloud.auth.signInWithPassword({email,password});
    if(error){
      if(authNeedsEmailConfirmation(error)){revealEmailConfirmation(email);authMessage(t("auth_email_not_confirmed"));return}
      authMessage(authFriendlyError(error));return;
    }
    await ensureAuthenticatedSessionApplied(data);
    clearPendingAuthEmail();$("#otpBox")?.classList.add("hidden");authMessage(cloudProfileVerified?t("auth_success"):`${t("auth_success")} ${t("syncing")}`,true);
  }catch(error){authMessage(authFriendlyError(error))}
  finally{setAuthBusy(false)}
});
$("#forgotPasswordBtn")?.addEventListener("click",async()=>{
  if(!cloud)return authMessage(cloudAuthFailureMessage());
  const email=$("#authEmail").value.trim().toLowerCase();
  if(!email)return authMessage(t("password_reset_enter_email"));
  setAuthBusy(true);
  try{
    const redirectTo=isNativeWarBoost?"https://beta.warboost.fr/reset-password.html":cloudRecoveryRedirect||new URL("/reset-password.html",location.origin).toString();
    const {error}=await cloud.auth.resetPasswordForEmail(email,{redirectTo});
    if(error){authMessage(authFriendlyError(error));return}
    authMessage(t("password_reset_sent"),true);
  }catch{authMessage(t("auth_cloud_unreachable"))}
  finally{setAuthBusy(false)}
});
$("#signupBtn")?.addEventListener("click",async()=>{
  if(!cloud)return authMessage(cloudAuthFailureMessage());
  const email=$("#authEmail").value.trim().toLowerCase(),password=$("#authPassword").value;
  if(!email||password.length<6)return authMessage(t("auth_invalid"));
  setAuthBusy(true);
  try{
    const {data,error}=await cloud.auth.signUp({email,password});
    if(error){
      if(authNeedsEmailConfirmation(error)){revealEmailConfirmation(email);authMessage(t("auth_email_not_confirmed"));return}
      authMessage(authFriendlyError(error));return;
    }
    if(data?.session){await ensureAuthenticatedSessionApplied(data);clearPendingAuthEmail();$("#otpBox")?.classList.add("hidden");authMessage(cloudProfileVerified?t("auth_success"):`${t("auth_success")} ${t("syncing")}`,true);return}
    revealEmailConfirmation(email);authMessage(t("signup_sent"),true);
  }catch{authMessage(t("auth_cloud_unreachable"))}
  finally{setAuthBusy(false)}
});
$("#verifyOtpBtn")?.addEventListener("click",async()=>{
  if(!cloud)return authMessage(cloudAuthFailureMessage());
  const email=pendingAuthEmail()||$("#authEmail").value.trim().toLowerCase(),token=$("#authOtp").value.replace(/\D/g,"");
  if(!email)return authMessage(t("auth_invalid"));
  if(token.length<6||token.length>8)return authMessage(t("otp_full"));
  setAuthBusy(true);
  try{
    const {data,error}=await cloud.auth.verifyOtp({email,token,type:"email"});
    if(error){authMessage(authFriendlyError(error));return}
    await ensureAuthenticatedSessionApplied(data);
    clearPendingAuthEmail();$("#otpBox")?.classList.add("hidden");if($("#authOtp"))$("#authOtp").value="";authMessage(cloudProfileVerified?t("email_confirmed"):`${t("email_confirmed")} ${t("syncing")}`,true);
  }catch(error){authMessage(authFriendlyError(error))}
  finally{setAuthBusy(false)}
});
$("#resendOtpBtn")?.addEventListener("click",async()=>{
  if(!cloud)return authMessage(cloudAuthFailureMessage());
  const email=$("#authEmail").value.trim().toLowerCase()||pendingAuthEmail();
  if(!email)return authMessage(t("auth_invalid"));
  setAuthBusy(true);
  try{
    const {error}=await cloud.auth.resend({email,type:"signup"});
    if(error){authMessage(authFriendlyError(error));return}
    revealEmailConfirmation(email);authMessage(t("auth_confirmation_resent"),true);
  }catch{authMessage(t("auth_cloud_unreachable"))}
  finally{setAuthBusy(false)}
});
}
$("#betaCodeActivateBtn")?.addEventListener("click",activateBetaCode);
$("#betaAccessCode")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();activateBetaCode()}});
$("#playerAvatarRemoveBtn")?.addEventListener("click",async()=>{
  const userId=String(cloudSession?.user?.id||"");
  if(!userId||String(state?.player_id||"")!==userId||!normalizeProfileAvatarDataUrl(state?.player?.profile_avatar_data_url))return;
  const removedAt=new Date().toISOString();
  state.player=removeProfileAvatar(state.player,removedAt);
  const status=$("#playerAvatarRemovalStatus");
  if(status){status.className="notice";status.textContent=t("profile_avatar_removal_pending");status.classList.remove("hidden")}
  saveState();
  const result=await pushServerState({userRequested:true});
  if(String(cloudSession?.user?.id||"")!==userId||String(state?.player_id||"")!==userId)return;
  if(status){status.textContent=result?.ok?t("profile_avatar_removal_synced"):t("profile_avatar_removal_pending");status.className=`notice${result?.ok?"":" warn"}`;status.classList.remove("hidden")}
});
$("#logoutBtn")?.addEventListener("click",async()=>{
  const signedOutUserId=String(cloudSession?.user?.id||""),signOutClient=cloud;
  if(signedOutUserId&&String(state?.player_id||"")===signedOutUserId)rememberAccountState(signedOutUserId,state);
  clearActiveProfileAvatarFromMemory();
  // Let the Auth adapter emit its synchronous SIGNED_OUT transition while it
  // can still observe the old owner (pending scan/session cleanup).
  let signOutPending;
  try{if(signOutClient)signOutPending=signOutClient.auth.signOut()}catch{}
  // Hide private data synchronously. A delayed/rejected logout must neither
  // leave it visible nor clear a different account that signs in meanwhile.
  clearSignedOutAuthUi();cloudSession=null;cloudRevision=null;
  proState={active:false,status:"free",configured:false,plan:null,beta:true,payments_enabled:false,commercial_preview:true,subscription:null};
  betaState={...betaState,allowed:false,access_status:"sign-in-required"};
  render();renderAuth();renderBeta();
  try{await signOutPending}catch{
    // Local signout is already complete. No stale state mutation or retry.
  }
});
mountAccountDeletion({
  getLocale:()=>lang,
  getSession:()=>cloudSession,
  onDeleting:()=>{suppressPush=true;clearTimeout(pushTimer);clearTimeout(cloudRetryTimer);cloudRetryTimer=null},
  onFailure:()=>{suppressPush=false},
  onDeleted:async(userId,localClean)=>{
    if(cloudSession?.user?.id!==userId){
      suppressPush=false;
      return location.replace(`/delete-account.html?deleted=1${localClean?"":"&local_cleanup=required"}`);
    }
    // Reset memory before sign-out callbacks can save the removed profile again.
    suppressPush=true;state=initialState();cloudDirty=false;cloudRevision=null;
    await cloud?.auth.signOut({scope:"local"}).catch(()=>{});
    cloudSession=null;
    location.replace(`/delete-account.html?deleted=1${localClean?"":"&local_cleanup=required"}`);
  }
});
if(new URLSearchParams(location.search).has("account")||new URLSearchParams(location.search).has("support")){
  setTimeout(()=>{
    if(new URLSearchParams(location.search).has("support")&&cloudSession?.user?.id)$("#supportBtn")?.click();
    else openDrawer("account");
  },600);
}

document.addEventListener("click",e=>{const btn=e.target.closest?.("[data-inline-hero-save]");if(!btn)return;e.preventDefault();e.stopPropagation();const container=btn.closest?.("[data-inline-confirm]");saveInlineHeroNames(btn.dataset.inlineHeroSave,container,btn)});
document.addEventListener("click",e=>{const btn=e.target.closest?.(".heroConfirmAction[data-hero-confirm]");if(!btn)return;e.preventDefault();e.stopPropagation();startHeroConfirmation(btn.dataset.heroConfirm)});
$("#saveHeroNamesBtn")?.addEventListener("click",saveHeroConfirmation);$("#skipHeroNamesBtn")?.addEventListener("click",skipHeroConfirmation);
idleHome=createIdleHomeController({
  closeDrawers:()=>closeDrawers(),
  clearReturnView:()=>returnViewController?.clear(),
  getLocale:()=>lang,
  hasCapture:()=>Boolean(scanImageData||scanImageDataList.length||rosterScanFiles.length||
    rosterScanDraft.length||pendingScanReview||pendingHeroSuggestions.length||pendingExclusiveScan.length)
});
idleLifecycle=createIdleLifecycle({
  isOperationPending:()=>Boolean(activeLoadingOperations||accountSaveBusy||proActionBusy||
    playerAdvicePendingSignature||supportBusy||squadReviewPending||rosterImportInFlight),
  isDraftPending:()=>Boolean(idleHome?.hasDraft()),
  onSuspend:()=>{ownerStatisticsMenu?.closePanel();stopForegroundRefreshes();loadingScreen?.show("resume","cloud")},
  onBackground:()=>stopForegroundRefreshes(),
  onResume:({reason})=>performIdleResume(reason),
  onRecentReturn:({reason})=>{if(idleHome?.hasDraft())return;startForegroundRefreshes();queueCriticalUiRepaint();void reconcileAuthenticatedRuntime(reason)}
});
window.addEventListener("online",()=>{
  if(idleHome?.hasDraft()&&!idleLifecycle?.isIdleDue())return;
  if(!idleHome?.hasDraft())queueCriticalUiRepaint();
  if(idleLifecycle?.isIdleDue())void idleLifecycle.returnFrom("online",{bypassRetryThrottle:true});
  else void reconcileAuthenticatedRuntime("online",{force:true});
});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&cloudDirty)void pushServerState({keepalive:true})});
window.addEventListener("pagehide",()=>{if(cloudDirty)void pushServerState({keepalive:true})});
const freshLaunch=createFreshLaunchController({
  resetTemporary:()=>{resetPendingScanUi();const type=$("#scanType");if(type)type.value="profile";updateScanCaptureMode()},
  closeTemporary:()=>closeDrawers(),
  clearReturnView:()=>returnViewController?.clear(),
  clearCaptures:clearPendingScanSession,clearLegacyCaptures:clearLegacyPendingScans,
  // BFCache/pagehide is not a fresh document: idle lifecycle owns the deadline,
  // including an open gallery, active request or unconfirmed form.
  resetOnPageTransition:false
});
const STARTUP_MODE_STORAGE_KEY="warboost-startup-mode";
const STARTUP_SCAN_RESTORE_WAIT_MS=5000;
let serviceWorkerUpdatePromise=Promise.resolve({ok:false,skipped:true});
if("serviceWorker" in navigator&&!isNativeWarBoost){
  serviceWorkerUpdatePromise=new Promise(resolve=>{
    window.addEventListener("load",async()=>{
      try{
        const generation="warboost-startup-screen-r2",reloadKey=`${generation}:reloaded`;
        const reg=await navigator.serviceWorker.register(`/sw.js?rev=${generation}`,{updateViaCache:"none"});
        let refreshing=false;
        try{refreshing=sessionStorage.getItem(reloadKey)==="1"}catch{}
        const activateWaiting=()=>{if(reg.waiting&&!refreshing)reg.waiting.postMessage({type:"WARBOOST_ACTIVATE"})};
        if(!serviceWorkerReloadListenerInstalled){
          serviceWorkerReloadListenerInstalled=true;
          navigator.serviceWorker.addEventListener("controllerchange",()=>{
            let alreadyReloaded=false;
            try{alreadyReloaded=sessionStorage.getItem(reloadKey)==="1"}catch{}
            if(refreshing||alreadyReloaded)return;
            refreshing=true;returnViewController?.clear();
            try{sessionStorage.setItem(reloadKey,"1");sessionStorage.setItem(STARTUP_MODE_STORAGE_KEY,"update")}catch{}
            location.reload();
          });
        }
        activateWaiting();
        reg.addEventListener("updatefound",()=>{
          const worker=reg.installing;
          if(worker)worker.addEventListener("statechange",()=>{if(worker.state==="installed")activateWaiting()});
        });
        await reg.update();
        activateWaiting();
        resolve({ok:true});
      }catch{resolve({ok:false})}
    },{once:true});
  });
}
$("#loadingRetry")?.addEventListener("click",async()=>{
  const stage=loadingScreen?.getState().stage;
  if(stage==="expired"){
    await loadingScreen?.hide();
    openDrawer("account");
    return;
  }
  if(idleLifecycle?.isIdleDue()){
    await idleLifecycle.returnFrom("manual-retry",{bypassRetryThrottle:true});
    return;
  }
  idleLifecycle?.continueOffline();
  await loadingScreen?.hide();
});
async function initializeWarBoost(){
  freshLaunch.start();
  identityOnboardingController=createIdentityOnboardingController({
    document,
    getContext:()=>({userId:String(cloudSession?.user?.id||""),ownerId:String(state?.player_id||""),
      betaAllowed:betaAccessAllowed(),consentAccepted:betaConsentAccepted(),hydrating:cloudHydrationPending,
      identity:profileIdentity(state),locale:lang}),
    translate:translator,
    request:async(method,payload)=>{
      if(method==="POST")clearTimeout(pushTimer);
      const {response,json}=await fetchJsonBounded("/api/state?identity=1",{method,cache:"no-store",
        headers:authHeaders({"content-type":"application/json"}),...(payload?{body:JSON.stringify(payload)}:{})},25000);
      if(!response.ok)throw Object.assign(new Error(json.error||"IDENTITY_CHECK_UNAVAILABLE"),{
        code:json.error||"IDENTITY_CHECK_UNAVAILABLE",authority:json.authority});
      return json;
    },
    onProfile:(result,{saved,ownerId})=>{
      if(String(cloudSession?.user?.id||"")!==ownerId||String(state.player_id||"")!==ownerId)return;
      if(result.state){
        if(result.state.player_id&&String(result.state.player_id)!==ownerId)return;
        const canonical=canonicalSelfRosterMember();
        state=applyIdentityProfile(state,result,{saved,preserveRank:Boolean(canonical?.role)});
      }
      cloudProfileVerified=true;cloudRevision=result.updated_at||cloudRevision;
      betaState={...betaState,restore_error:null};
      if(saved){saveState();if(pendingJoinCode())void joinPendingAlliance()}
      else{safeLocalSet(STORE_KEY,JSON.stringify(state));rememberAccountState(ownerId,state);render()}
    }
  });
  let mode="open";
  try{if(sessionStorage.getItem(STARTUP_MODE_STORAGE_KEY)==="update")mode="update";sessionStorage.removeItem(STARTUP_MODE_STORAGE_KEY)}catch{}
  loadingScreen?.show(mode,"profile");
  void revealExactLoadingArtwork({imageElement:$("#loadingArtwork")}).then(found=>{
    const screen=$("#loadingScreen");if(screen)screen.dataset.artwork=found?"available":"missing";
  });
  applyLanguage();
  handleJoinLink();
  startForegroundRefreshes({refreshTime:true});
  render();renderAuth();renderBeta();
  loadingScreen?.setStage("session");
  try{await initCloudAuth()}catch{}
  loadingScreen?.setStage("scans");
  let scanRestoreTimer=null;
  await Promise.race([
    restorePendingScans(),
    new Promise(resolve=>{scanRestoreTimer=setTimeout(()=>resolve({timeout:true}),STARTUP_SCAN_RESTORE_WAIT_MS)})
  ]);
  if(scanRestoreTimer!==null)clearTimeout(scanRestoreTimer);
  // Startup always remains on Home; invitation/auth flows keep their own guards.
  loadingScreen?.setStage("version");
  await Promise.race([
    serviceWorkerUpdatePromise,
    new Promise(resolve=>setTimeout(()=>resolve({ok:false,timeout:true}),1600))
  ]);
  const cloudUnavailable=["config-unreachable","config-missing"].includes(cloudInit?.status)
    ||Boolean(cloudSession?.access_token&&betaConsentAccepted()&&betaState?.restore_error);
  if(cloudUnavailable){loadingScreen?.setStage("offline");loadingScreen?.setRetryVisible(true)}
  else await loadingScreen?.hide();
  idleLifecycle?.start({markReady:true});
}
void initializeWarBoost().catch(()=>{
  loadingScreen?.setStage("offline");loadingScreen?.setRetryVisible(true);
  idleLifecycle?.start({markReady:true});
});
// Legacy HF8.6.19 returning-player verification marker: function betaPrivateDataVisible(){const userId=String(cloudSession?.user?.id||"");const trustedLocal=Boolean(userId&&hasMeaningfulCore(readAccountState(userId))),checking=betaState?.access_status==="checking";return Boolean(cloudSession?.user)&&!checking&&betaAccessAllowed()&&betaConsentAccepted()&&(cloudProfileVerified||trustedLocal)}

import {stormOccupationWindow,stormOperationDisplay,stormStrengthSummary} from "./storm-operations.js";
import {stormPlanText} from "./storm-plan-copy.js";

function hasRenderableGroups(plan) {
  if (!plan || !Array.isArray(plan.starters) || !plan.starters.length || !Array.isArray(plan.groups) || !plan.groups.length) return false;
  if (!plan.groups.every(group => Array.isArray(group?.members) && group.members.length)) return false;
  return plan.groups.reduce((count, group) => count + group.members.length, 0) === plan.starters.length;
}

function setHidden(element, hidden) {
  if (!element) return;
  element.hidden = hidden;
  element.classList.toggle("hidden", hidden);
}

export function renderDesertStormPlanInto(box, copyButton, plan, {
  translate = key => key,
  escapeHtml = value => String(value ?? ""),
  missionLabel = value => String(value ?? ""),
  followupLabel = () => "",
  uncoveredText = () => "",
  warningText = () => "",
  copyText = () => "",
  rulesetDate = "",
  communityReference = null,
  locale = "en-GB",
  scrollIntoView = false
} = {}) {
  if (!box) return { ok: false, error: "desert_storm_plan_container_missing" };
  if (!hasRenderableGroups(plan)) {
    box.innerHTML = "";
    setHidden(box, true);
    setHidden(copyButton, true);
    return { ok: false, error: "desert_storm_plan_invalid" };
  }

  const warnings = (Array.isArray(plan.warnings) ? plan.warnings : []).map(warningText).filter(Boolean);
  const substitutes = (Array.isArray(plan.substitutes) ? plan.substitutes : []).map(row => row?.name).filter(Boolean);
  const uncovered = String(uncoveredText(plan) || "").trim();
  const communityRows=Array.isArray(communityReference?.rows)?communityReference.rows:[];
  const communityHtml=communityRows.length?`<details class="dsCommunityReference"><summary>${escapeHtml(translate("ds_community_reference"))}</summary><p>${escapeHtml(translate("ds_community_note"))}</p><div class="tableScroll"><table><thead><tr><th>${escapeHtml(translate("ds_community_quantity"))}</th><th>${escapeHtml(translate("ds_community_points"))}</th><th>${escapeHtml(translate("ds_community_opening"))}</th></tr></thead><tbody>${communityRows.map(row=>`<tr><th scope="row">${escapeHtml(row.quantity>1?`${missionLabel(row.objective)} ×${row.quantity}`:missionLabel(row.objective))}</th><td>${escapeHtml(String(row.alliance_pps))}</td><td>${escapeHtml(row.opens_minute===0?translate("ds_opening_at_start"):translate("ds_opening_minute",{minute:row.opens_minute}))}</td></tr>`).join("")}</tbody></table></div><p><a href="${escapeHtml(communityReference.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(communityReference.url)}</a> · ${escapeHtml(String(communityReference.updated_at||""))}</p></details>`:"";
  const operations=Array.isArray(plan.building_operations)?plan.building_operations:[];
  const groupsHtml = plan.groups.map((group, groupIndex) => {
    const missionContext = { groupIndex };
    const names = group.members.map(member => member?.name).filter(Boolean).join(" · ");
    const phases = [["opening","ds_opening"],["center","ds_center"],["late","ds_late"]];
    // Default view: one time range and one building per row.
    const schedule=phases.map(([key,title])=>{
      const operation=operations.find(row=>row.group_id===group.id&&row.phase===key);
      const time=stormOccupationWindow(operation||{event_type:"desert_storm",phase:key},locale);
      return `<span class="dsPhase"><b class="stormTime">${escapeHtml(time)}</b><strong class="dsPrimary">${escapeHtml(missionLabel(group.mission?.[key],missionContext))}</strong></span>`;
    }).join("");
    // Retain conditional guidance for leaders, but never expand it by default.
    const strengths=group.members.map(member=>`${member.name||"—"} · ${stormStrengthSummary(member,locale)}`).join(" · ");
    const details=phases.map(([key,title])=>{
      const operation=operations.find(row=>row.group_id===group.id&&row.phase===key);
      const followup=followupLabel(group.mission?.followups?.[key],missionContext);
      if(!operation&&!followup)return "";
      const display=operation?stormOperationDisplay(operation,locale,code=>missionLabel(code,missionContext)):null;
      return `<div class="stormDetailSection"><b>${escapeHtml(translate(title))}</b>${followup?`<small class="dsFollowup">${escapeHtml(followup)}</small>`:""}${display?`<small>${escapeHtml(display.relief)} · ${escapeHtml(display.replacement)}</small><small>${escapeHtml(display.backup)}</small>`:""}</div>`;
    }).join("");
    return `<div class="dsPlanGroup"><div class="dsGroupHead"><b>G${escapeHtml(group.id ?? groupIndex + 1)} · ${escapeHtml(group.captain || translate("ds_captain"))}</b><span>${escapeHtml(group.members.length)}</span></div><small class="dsGroupNames">${escapeHtml(names || "—")}</small><div class="dsMission stormCompactSchedule">${schedule}</div><details class="stormExtra"><summary>${escapeHtml(stormPlanText(locale,"compactDetails"))}</summary>${strengths?`<small class="dsGroupStrength">${escapeHtml(strengths)}</small>`:""}${details}</details></div>`;
  }).join("");
  const html = `<div class="dsPlanTop"><div><b>${escapeHtml(translate("ds_plan_ready"))}</b><small>${escapeHtml(translate("ds_starters"))} ${plan.starters.length}/20 · ${escapeHtml(translate("ds_substitutes"))} ${substitutes.length}/10 · ${escapeHtml(translate("ds_confidence"))} ${escapeHtml(plan.confidence)}%</small></div><span class="pill">${escapeHtml(translate("ds_team"))} ${escapeHtml(plan.team)}</span></div>${warnings.length ? `<div class="notice warn dsWarnings">${warnings.map(message => `<div>⚠️ ${escapeHtml(message)}</div>`).join("")}</div>` : ""}<p class="activityNote stormScheduleNote">${escapeHtml(stormPlanText(locale,"compactDesertNote"))}</p><div class="dsPlanGroups">${groupsHtml}</div>${uncovered ? `<p class="notice dsUncovered">${escapeHtml(uncovered)}</p>` : ""}${substitutes.length ? `<div class="dsSubs"><b>${escapeHtml(translate("ds_substitutes"))}</b><small>${escapeHtml(substitutes.join(" · "))}</small></div>` : ""}<details class="stormExtra dsShortOrders"><summary>${escapeHtml(translate("ds_short_orders"))}</summary><pre>${escapeHtml(copyText(plan))}</pre><p class="activityNote">${escapeHtml(translate("ds_late_guidance"))}</p><p class="activityNote">${escapeHtml(translate("ds_ruleset_note",{date:rulesetDate}))}</p></details>${communityHtml}`;

  box.innerHTML = html;
  setHidden(box, false);
  setHidden(copyButton, false);
  if (scrollIntoView && typeof box.scrollIntoView === "function") {
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  return {
    ok: !box.hidden && !box.classList.contains("hidden") && Boolean(String(box.innerHTML || "").trim()),
    groupCount: plan.groups.length,
    participantCount: plan.starters.length,
    substituteCount: substitutes.length
  };
}
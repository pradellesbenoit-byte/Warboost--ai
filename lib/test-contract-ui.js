import {notificationCopy} from "./test-notification-copy.js";
import { getTestContractCopy } from "./test-contract-copy.js";
import { installTestContractStyle } from "./test-contract-style.js";
import { getTestOperationCopy } from "./test-contract-operation-copy.js";
import {MAIL_KINDS,mailCopy} from "./test-mail-copy.js";

export function createTestContractUi({
  getSession,
  request,
  host,
  onManageBilling,
  onStartPayment,
  onSettlementReconciled,
  getLocale = () => "fr",
  translate
} = {}) {
  if (!host || typeof host.appendChild !== "function") {
    throw new TypeError("Un hôte DOM est requis.");
  }

  const doc = host.ownerDocument || document;
  installTestContractStyle(doc);
  const root = doc.createElement("div");
  root.setAttribute("data-warboost-contract-test-ui", "");
  const opener = doc.createElement("button");
  opener.type = "button";
  opener.className = "wct-opener";
  const panel = doc.createElement("section");
  panel.className = "wct-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", " ");
  opener.setAttribute("aria-controls", "warboost-test-contract-panel");
  panel.id = "warboost-test-contract-panel";
  root.append(opener, panel);
  host.appendChild(root);

  let generation = 0;
  let activeUserId = null;
  let isOpen = false;
  let busy = false;
  let statusText = "";
  let statusKind = "note";
  let errorCode = "";
  let data = null;
  let selectedContractId = "";
  let documentData = null;
  let operationData = null;
  let invoiceHostedUrl = "";
  let invoiceStatus = "";
  let operatorConfirmed = false;
  let invoiceParametersReceived = false;
  let withdrawalPreview = null;
  let withdrawalResult = null;
  let acceptedProof = null;
  let acknowledgedEventIds = new Set();
  let checkboxAccepted = false;
  let confirmationChecked = false;
  let disposed = false;
  let acceptanceRequestId = null;
  let renderedLocale = null;

  function locale() {
    try {
      return typeof getLocale === "function" ? String(getLocale() || "fr") : "fr";
    } catch {
      return "fr";
    }
  }

  function text(key, vars = {}) {
    const code = locale();
    const fallback = getTestOperationCopy(code)[key] || getTestContractCopy(code)[key] || getTestContractCopy("fr")[key] || key;
    let result = fallback;
    if (typeof translate === "function") {
      try {
        const translated = translate(`testContract.${key}`, vars);
        if (typeof translated === "string" && translated && translated !== `testContract.${key}`) {
          result = translated;
        }
      } catch {
        // Standalone fixture and older translators use the built-in copy.
      }
    }
    return String(result).replace(/\{([a-zA-Z]+)\}/g, (_, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : ""
    );
  }

  function makeButton(label, handler, kind = "secondary") {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = `wct-btn${kind === "primary" ? " wct-btn-primary" : ""}${kind === "danger" ? " wct-btn-danger" : ""}`;
    button.textContent = label;
    if (handler) button.addEventListener("click", handler);
    return button;
  }

  function sessionSnapshot() {
    try {
      const session = typeof getSession === "function" ? getSession() : null;
      const userId = session?.user?.id;
      if (userId === undefined || userId === null || !session?.access_token) return null;
      return { userId: String(userId) };
    } catch {
      return null;
    }
  }

  function clearPrivateState({ hide = true, resetIdentity = false } = {}) {
    generation += 1;
    busy = false;
    statusText = "";
    errorCode = "";
    data = null;
    selectedContractId = "";
    documentData = null;
    operationData = null;
    invoiceHostedUrl = "";
    invoiceStatus = "";
    operatorConfirmed = false;
    invoiceParametersReceived = false;
    withdrawalPreview = null;
    withdrawalResult = null;
    acceptedProof = null;
    acknowledgedEventIds = new Set();
    checkboxAccepted = false;
    confirmationChecked = false;
    if (hide) isOpen = false;
    if (resetIdentity) {
      activeUserId = null;
      acceptanceRequestId = null;
    }
    render();
  }

  function current(g, userId) {
    if (disposed || g !== generation || doc.visibilityState === "hidden") return false;
    const latest = sessionSnapshot();
    return Boolean(latest && latest.userId === userId && activeUserId === userId);
  }

  async function invoke(action, body, options, g, userId) {
    if (typeof request !== "function") throw new Error("SERVICE_UNAVAILABLE");
    const result = await request(action, body, options);
    if (!current(g, userId)) return null;
    return result;
  }

  function safeErrorCode(error) {
    const candidate = typeof error?.code === "string" ? error.code : error?.message;
    return typeof candidate === "string" && /^[A-Z][A-Z0-9_]{1,79}$/.test(candidate) ? candidate : "";
  }

  function setError(error) {
    errorCode = safeErrorCode(error);
    statusText = text("error");
    statusKind = "error";
  }

  function beginOperation() {
    if (busy || !isOpen || !activeUserId) return null;
    busy = true;
    statusText = "";
    errorCode = "";
    const operation = { g: generation, userId: activeUserId };
    render();
    return operation;
  }

  async function run(action, body, options, onSuccess, onError) {
    const operation = beginOperation();
    if (!operation) return;
    try {
      const result = await invoke(action, body, options, operation.g, operation.userId);
      if (result === null || !current(operation.g, operation.userId)) return;
      onSuccess?.(result);
    } catch (error) {
      if (current(operation.g, operation.userId)) {
        setError(error);
        onError?.(error);
      }
    } finally {
      if (current(operation.g, operation.userId)) {
        busy = false;
        render();
      }
    }
  }

  function formatTimestamp(value) {
    if (typeof value !== "string" && typeof value !== "number") return text("notProvided");
    if (value === "") return text("notProvided");
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return text("invalidDate");
    try {
      return new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(parsed);
    } catch {
      return new Intl.DateTimeFormat("fr", { dateStyle: "medium", timeStyle: "short" }).format(parsed);
    }
  }

  function addText(parent, tag, value, className) {
    const node = doc.createElement(tag);
    node.textContent = value == null ? "" : String(value);
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  }

  function addNotice(parent, value, kind = "note", role) {
    const node = addText(parent, "p", value, "wct-notice");
    node.dataset.kind = kind;
    if (role) node.setAttribute("role", role);
    return node;
  }

  function addStatus(parent, value, state = "neutral") {
    const row = doc.createElement("div");
    row.className = "wct-status";
    row.dataset.state = state;
    row.setAttribute("role", "status");
    const mark = doc.createElement("span");
    mark.className = "wct-status-mark";
    mark.setAttribute("aria-hidden", "true");
    row.append(mark, doc.createTextNode(value));
    parent.appendChild(row);
    return row;
  }

  function addAction(parent, label, handler, disabled = false, kind = "secondary", ariaLabel = label) {
    const button = makeButton(label, handler, kind);
    button.disabled = Boolean(disabled || busy);
    button.setAttribute("aria-label", ariaLabel);
    parent.appendChild(button);
    return button;
  }

  function addDetails(parent, label, open = false) {
    const details = doc.createElement("details");
    details.className = "wct-details";
    details.open = open;
    const summary = addText(details, "summary", label);
    summary.setAttribute("tabindex", "0");
    const body = doc.createElement("div");
    body.className = "wct-detail-body";
    details.appendChild(body);
    parent.appendChild(details);
    return body;
  }

  function contractId() {
    return selectedContractId || "";
  }

  function contractsList() {
    return Array.isArray(data?.contracts) ? data.contracts : [];
  }

  function selectedContract() {
    return contractsList().find(item => String(item?.id ?? "") === selectedContractId) || null;
  }

  function matchingAcceptedContract() {
    const version = data?.offer?.version;
    if (!version) return null;
    return contractsList().find(item => item?.terms_version === version) || null;
  }

  function mergeServerEvent(event) {
    if (!documentData || !event || !event.id) return;
    const events = Array.isArray(documentData.events) ? documentData.events : [];
    documentData = { ...documentData, events: [...events.filter(item => item.id !== event.id), event] };
  }

  function loadProtocol() {
    const operation = beginOperation();
    if (!operation) return;
    let loaded = false;
    Promise.resolve()
      .then(() => request("contract_test_initialize", {}, { method: "POST" }))
      .then(result => {
        if (!current(operation.g, operation.userId)) return;
        if (!result || result.ok !== true || result.test !== true) throw new Error("INVALID_TEST_RESPONSE");
        data = result;
        loaded = true;
        const list = Array.isArray(result.contracts) ? result.contracts : [];
        if (!list.some(item => String(item?.id ?? "") === selectedContractId)) {
          selectedContractId = list[0]?.id == null ? "" : String(list[0].id);
        }
        const selected = selectedContract();
        if (selected && result.offer?.version === selected.terms_version) {
          acceptedProof = { contract_id: selected.id, accepted_at: selected.accepted_at };
        } else {
          acceptedProof = null;
        }
        statusText = text("status");
        statusKind = "success";
      })
      .catch(error => {
        if (current(operation.g, operation.userId)) setError(error);
      })
      .finally(() => {
        if (!current(operation.g, operation.userId)) return;
        busy = false;
        render();
        if (loaded && selectedContractId) fetchDocument(selectedContractId);
      });
  }

  function openPanel() {
    const session = sessionSnapshot();
    if (!session) {
      clearPrivateState({ hide: true, resetIdentity: true });
      return;
    }
    if (activeUserId !== session.userId) {
      clearPrivateState({ hide: true });
      activeUserId = session.userId;
    }
    isOpen = true;
    opener.setAttribute("aria-expanded", "true");
    render();
    loadProtocol();
  }

  function closePanel() {
    clearPrivateState({ hide: true });
    opener.setAttribute("aria-expanded", "false");
    opener.focus();
  }

  opener.addEventListener("click", () => isOpen ? closePanel() : openPanel());

  function fetchDocument(id) {
    if (!id || busy) return;
    documentData = null;
    operationData = null;
    invoiceHostedUrl = "";
    invoiceStatus = "";
    operatorConfirmed = false;
    invoiceParametersReceived = false;
    withdrawalPreview = null;
    withdrawalResult = null;
    acknowledgedEventIds = new Set();
    render();
    run("contract_test_document", { contract_id: id }, { method: "GET" }, result => {
      documentData = result && typeof result === "object" ? result : null;
      const events = Array.isArray(documentData?.events) ? documentData.events : [];
      acknowledgedEventIds = new Set(events.filter(event => event?.kind === "ack")
        .map(event => String(event.payload?.event_id || "")));
      statusText = text("status");
      statusKind = "success";
      const contract = documentData?.contract;
      if (contract && data && !contractsList().some(item => String(item?.id) === String(contract.id))) {
        data = { ...data, contracts: [{ id: contract.id, accepted_at: contract.accepted_at, terms_version: contract.terms_version }, ...contractsList()] };
      }
      if (contract && data?.offer?.version === contract.terms_version) {
        acceptedProof = { contract_id: contract.id, accepted_at: contract.accepted_at };
      }
      queueMicrotask(() => run("contract_test_operations", {contract_id:id}, {method:"GET"}, result => {
        operationData = result;
        if(result?.operation?.cancellation_verified===true)onSettlementReconciled?.();
      },()=>{
        operationData=null;
      }));
    });
  }

  function performAccept() {
    const offer = data?.offer;
    const alreadyAccepted = matchingAcceptedContract();
    const cryptoApi = doc.defaultView?.crypto || globalThis.crypto;
    if (alreadyAccepted) {
      acceptedProof = { contract_id: alreadyAccepted.id, accepted_at: alreadyAccepted.accepted_at };
      statusText = text("accepted");
      statusKind = "success";
      render();
      return;
    }
    if (!offer || !checkboxAccepted || !cryptoApi || typeof cryptoApi.randomUUID !== "function") {
      statusText = !checkboxAccepted ? text("missingConfirmation") : text("browserUnavailable");
      statusKind = "error";
      render();
      return;
    }
    const body = {
      request_id: acceptanceRequestId || (acceptanceRequestId = cryptoApi.randomUUID()),
      version: offer.version,
      locale: "fr",
      sha256: offer.sha256,
      confirmed: true
    };
    run("contract_test_accept", body, { method: "POST" }, result => {
      acceptedProof = result;
      checkboxAccepted = false;
      selectedContractId = result?.contract_id == null ? selectedContractId : String(result.contract_id);
      statusText = text("accepted");
      statusKind = "success";
      if (data && Array.isArray(data.contracts) && result?.contract_id != null) {
        data = {
          ...data,
          contracts: [
            { id: result.contract_id, accepted_at: result.accepted_at, terms_version: data.offer?.version },
            ...data.contracts.filter(item => String(item.id) !== String(result.contract_id))
          ]
        };
      }
      queueMicrotask(() => fetchDocument(selectedContractId));
    });
  }

  function downloadDocument() {
    if (!documentData?.contract || !activeUserId || busy) return;
    const g = generation;
    if (!current(g, activeUserId)) return;
    const payload = {
      contract: documentData.contract,
      events: Array.isArray(documentData.events) ? documentData.events : [],
      medium: documentData.medium ?? null,
      email_sent: documentData.email_sent === true
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = doc.createElement("a");
      link.href = url;
      link.download = "warboost-preuve-test-" + String(documentData.contract.id).replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
      link.setAttribute("aria-label", text("download"));
      link.style.display = "none";
      doc.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      statusText = text("downloadStarted");
      statusKind = "success";
      errorCode = "";
    } catch {
      statusText = text("downloadError");
      statusKind = "error";
    }
    render();
  }

  function downloadPdf(action) {
    const id=contractId();
    if(!id)return;
    run(action,{contract_id:id},{method:"GET",binary:true},blob=>{
      if(!(blob instanceof Blob)||blob.type!=="application/pdf")throw new Error("INVALID_TEST_PDF");
      const url=URL.createObjectURL(blob),link=doc.createElement("a");
      link.href=url;
      link.download=action==="contract_test_pdf"?"warboost-contract-test.pdf":"stripe-invoice-test.pdf";
      link.style.display="none";
      doc.body.appendChild(link);link.click();link.remove();
      const cleanup=setTimeout(()=>URL.revokeObjectURL(url),1000);
      cleanup.unref?.();
      statusText=text("downloadStarted");statusKind="success";
    });
  }

  function prepareInvoiceLink() {
    invoiceStatus="";
    run("contract_test_invoice_link",{contract_id:contractId()},{method:"GET"},result=>{
      const u=new URL(result?.url);
      if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||
        !(u.hostname==="invoice.stripe.com"&&/^\/i\/[A-Za-z0-9_/-]+$/.test(u.pathname)||
          u.hostname==="pay.stripe.com"&&/^\/invoice\/[A-Za-z0-9_/-]+$/.test(u.pathname))||
        u.pathname.endsWith("/pdf"))throw new Error("TEST_INVOICE_LINK_UNAVAILABLE");
      invoiceHostedUrl=u.href;
    },()=>{invoiceHostedUrl="";invoiceStatus=text("invoiceFailed")});
  }

  function executeOperatorWithdrawal() {
    if(!operatorConfirmed||operationData?.withdrawal_execution_available!==true)return;
    operatorConfirmed=false;
    run("contract_test_execute_withdrawal",{contract_id:contractId(),confirmed:true},{method:"POST"},result=>{
      operationData={...operationData,operation:result};
      statusText=result?.refunded===true&&result?.cancellation_verified===true?
        text("refundConfirmed"):text("operatorPending");
      statusKind=result?.refunded===true&&result?.cancellation_verified===true?"success":"warning";
    },()=>{
      // Network ambiguity is not proof of success or failure. Refresh reads the
      // persistent operation ledger; retries use the same server reservation.
      statusText=text("operatorPending");
      if(operationData)operationData={...operationData,operation:null};
    });
  }

  function renderOperationStatus(parent) {
    const op=operationData?.operation;
    addText(parent,"p",text(op?.refunded===true?"settlementRefund":"refundPending"),"wct-muted");
    addText(parent,"p",text(op?.cancellation_verified===true?"cancelConfirmed":"cancelUnknown"),"wct-muted");
    if(op?.cancellation_verified===true)addText(parent,"p",text("settlementAccess"),"wct-muted");
    if(!operationData?.schema_ready)addText(parent,"p",text("operationUnknown"),"wct-muted");
  }

  function renderMailStatus(parent){
    const op=operationData?.operation;
    const copy=mailCopy(locale()),mail=operationData?.mail||[];
    if(operationData?.mail_capability?.send_available!==true||operationData?.mail_schema_ready!==true)
      addText(parent,"p",copy.blocked_configuration,"wct-muted");
    else addText(parent,"p",copy.send,"wct-muted");
    for(const kind of MAIL_KINDS){
      const entry=mail.find(x=>x.kind===kind);
      const eligible=kind==="document"||kind==="order"&&documentData?.events?.some(e=>e.kind==="order")||
        kind==="withdrawal"&&documentData?.events?.some(e=>e.kind==="withdrawal")||
        kind==="cancellation"&&op?.cancellation_verified===true||kind==="refund"&&op?.refunded===true;
      if(!eligible)continue;
      if(entry&&entry.state!=="blocked_configuration")addText(parent,"p",`${copy[kind]} · ${copy[entry.state]||copy.indeterminate}`+
        (entry.accepted_at?` · ${new Date(entry.accepted_at).toLocaleString(locale())}`:""),"wct-muted");
      if(operationData?.mail_capability?.send_available===true&&operationData?.mail_schema_ready===true&&
        (!entry||entry.state==="blocked_configuration"||entry.retry_available===true)){
        // A button opens a native confirmation: configuring SMTP never sends.
        addAction(parent,`${copy.action} · ${copy[kind]} · TEST`,()=>{
          if(doc.defaultView?.confirm?.(copy.send)!==true)return;
          run("contract_test_prepare_mail",{contract_id:contractId(),send:true,confirmed:true,kind,locale:locale(),
            ...(entry?.retry_available?{retry:true}:{})},
            {method:"POST"},result=>{
              operationData={...operationData,...result};
              statusText=copy[result?.mail_result?.state]||copy.indeterminate;
              statusKind=result?.mail_result?.state==="accepted"?"note":"warning";
            },()=>{
              if(operationData)operationData={...operationData,mail:[
                ...(operationData.mail||[]).filter(m=>m.kind!==kind),{kind,state:"indeterminate"}]};
              statusText=copy.indeterminate;statusKind="warning";
            });
        },busy);
      }
    }
    const notifications=operationData?.notifications;
    if(notifications?.schema_ready===true){
      const ncopy=notificationCopy(locale()),jobs=notifications.jobs||[];
      addText(parent,"p",ncopy.intro,"wct-muted");
      if(jobs.length&&jobs.every(j=>["simulated","suppressed"].includes(j.state)))
        addText(parent,"p",ncopy.done,"wct-muted");
      if(jobs.some(j=>j.state==="indeterminate"))addText(parent,"p",copy.indeterminate,"wct-muted");
      if(jobs.some(j=>j.state==="queued"))addAction(parent,ncopy.action,()=>{
        run("contract_test_simulate_notifications",{contract_id:contractId(),confirmed:true},
          {method:"POST"},result=>{
            operationData={...operationData,notifications:result};
            statusText=result?.results?.some(r=>r.state==="indeterminate")||
              result?.jobs?.some(j=>j.state==="indeterminate")?copy.indeterminate:ncopy.done;
            statusKind="note";
          });
      },busy,"secondary");
    }
  }

  function requestInvoiceParameters() {
    const id = contractId();
    if (!id) return;
    run("contract_test_invoice_parameters", { contract_id: id, phase: "initial" }, { method: "POST" }, () => {
      invoiceParametersReceived = true;
      statusText = text("invoiceReceived");
      statusKind = "note";
    });
  }

  function synchronizeOrder() {
    const id = contractId();
    if (!id) return;
    operationData=null;
    run("contract_test_sync_order", { contract_id: id }, { method: "POST" }, result => {
      mergeServerEvent(result?.order);
      operationData=result?.operations||null;
      if(operationData?.operation?.cancellation_verified===true)onSettlementReconciled?.();
      statusText = result?.order ? text("paymentVerified") : text("orderUnconfirmed");
      statusKind = result?.order ? "success" : "warning";
    });
  }

  function previewWithdrawal() {
    const id = contractId();
    if (!id) return;
    run("contract_test_withdraw_preview", { contract_id: id }, { method: "POST" }, result => {
      withdrawalPreview = result;
      withdrawalResult = null;
      confirmationChecked = false;
      statusText = result?.recorded === true ? text("withdrawRecorded") : text("withdrawPreviewNote");
      statusKind = result?.recorded === true ? "success" : "warning";
      if (result?.receipt) mergeServerEvent(result.receipt);
    });
  }

  function submitWithdrawal() {
    const id = contractId();
    const preview = withdrawalPreview;
    if (!id || !preview?.confirmation_token || !confirmationChecked) {
      statusText = !confirmationChecked ? text("missingConfirmation") : text("browserUnavailable");
      statusKind = "error";
      render();
      return;
    }
    if (preview.expires_at) {
      const expiry = new Date(preview.expires_at).getTime();
      if (Number.isFinite(expiry) && expiry <= Date.now()) {
        statusText = text("previewExpired");
        statusKind = "error";
        withdrawalPreview = null;
        confirmationChecked = false;
        render();
        return;
      }
    }
    run("contract_test_withdraw", {
      contract_id: id,
      confirmation_token: preview.confirmation_token,
      confirmed: true
    }, { method: "POST" }, result => {
      withdrawalResult = result;
      mergeServerEvent(result?.receipt);
      confirmationChecked = false;
      statusText = result?.recorded === true ? text("withdrawSent") : text("withdrawNotRecorded");
      statusKind = result?.recorded === true ? "success" : "warning";
    });
  }

  function acknowledgeEvent(eventId) {
    const id = contractId();
    if (!id || eventId == null) return;
    run("contract_test_ack", { contract_id: id, event_id: eventId, received: true }, { method: "POST" }, () => {
      acknowledgedEventIds = new Set(acknowledgedEventIds);
      acknowledgedEventIds.add(String(eventId));
      statusText = text("acknowledged");
      statusKind = "success";
    });
  }

  function manageBilling() {
    if (typeof onManageBilling !== "function" || busy) return;
    try {
      onManageBilling();
      statusText = text("billing");
      statusKind = "note";
    } catch {
      statusText = text("requestFailed");
      statusKind = "error";
    }
    render();
  }

  function startPayment() {
    if (typeof onStartPayment !== "function" || busy || !acceptedProof) return;
    try {
      onStartPayment();
      statusText = text("paymentNote");
      statusKind = "note";
    } catch {
      statusText = text("requestFailed");
      statusKind = "error";
    }
    render();
  }

  function eventHeading(event) {
    if (event.kind === "order") return `${text("paymentVerified")} · ${formatTimestamp(event.created_at)}`;
    if (event.kind === "withdrawal") return `${text("withdrawRecorded")} · ${formatTimestamp(event.created_at)}`;
    return `${text("acknowledged")} · ${formatTimestamp(event.created_at)}`;
  }

  function renderEvents(parent) {
    const events = Array.isArray(documentData?.events) ? documentData.events : [];
    addText(parent, "h4", text("events"));
    if (!events.length) {
      addNotice(parent, text("noEvents"), "note", "status");
      return;
    }
    for (const event of events) {
      if (!event || !["order", "withdrawal", "ack"].includes(event.kind)) continue;
      const card = doc.createElement("article");
      card.className = "wct-event";
      addText(card, "strong", eventHeading(event));
      if (event.kind === "order") {
        addStatus(card, text("paymentVerified"), "good");
      } else if (event.kind === "withdrawal") {
        addStatus(card, text("withdrawRecorded"), "pending");
        renderOperationStatus(card);
      }
      const eventId = String(event.id ?? "");
      if (event.kind !== "ack" && eventId && acknowledgedEventIds.has(eventId)) {
        addStatus(card, text("acknowledged"), "good");
      } else if (event.kind === "order" || event.kind === "withdrawal") {
        addAction(card, text("acknowledge"), () => acknowledgeEvent(event.id), busy || !eventId);
      }
      parent.appendChild(card);
    }
  }

  function render() {
    const nextLocale = locale();
    if (renderedLocale !== nextLocale) {
      // Recompute visible labels rather than retaining a status in the old language.
      statusText = "";
      renderedLocale = nextLocale;
    }
    const session = sessionSnapshot();
    if (activeUserId && (!session || session.userId !== activeUserId)) {
      clearPrivateState({ hide: true, resetIdentity: true });
      return;
    }
    opener.hidden = disposed || doc.visibilityState === "hidden" || !sessionSnapshot();
    opener.textContent = text("opener");
    opener.setAttribute("aria-label", text("openLabel"));
    opener.setAttribute("aria-expanded", String(isOpen && !panel.hidden));
    panel.replaceChildren();
    panel.hidden = !isOpen || disposed || doc.visibilityState === "hidden";
    opener.setAttribute("aria-expanded", String(!panel.hidden));
    if (panel.hidden) return;
    panel.setAttribute("aria-label", text("title"));
    panel.setAttribute("aria-busy", String(busy));
    panel.lang = locale();
    panel.dir = locale().split("-")[0] === "ar" ? "rtl" : "ltr";

    const banner = addText(panel, "div", text("banner"), "wct-banner");
    banner.setAttribute("role", "note");
    addText(panel, "p", text("intro"), "wct-intro");

    const header = doc.createElement("header");
    header.className = "wct-head";
    const titleWrap = doc.createElement("div");
    addText(titleWrap, "p", "WARBOOST · TEST", "wct-kicker");
    addText(titleWrap, "h2", text("title"));
    header.appendChild(titleWrap);
    const headActions = doc.createElement("div");
    headActions.className = "wct-actions";
    addAction(headActions, text("refresh"), loadProtocol, busy);
    const close = addAction(headActions, text("close"), closePanel);
    close.classList.add("wct-close");
    close.disabled = false;
    header.appendChild(headActions);
    panel.appendChild(header);

    if (errorCode) {
      addNotice(panel, statusText || text("error"), "error", "alert");
      const details = addDetails(panel, text("technical"));
      addText(details, "p", text("errorDetail"), "wct-muted");
      addText(details, "div", errorCode, "wct-code");
    } else if (statusText) {
      addNotice(panel, statusText, statusKind, statusKind === "error" ? "alert" : "status");
    }
    if (busy) addNotice(panel, text("loading"), "note", "status");

    const utilities = doc.createElement("div");
    utilities.className = "wct-actions";
    addAction(utilities, text("billing"), manageBilling, typeof onManageBilling !== "function");
    const paymentConfirmed = documentData?.events?.some(event => event?.kind === "order");
    addAction(utilities, text("payment"), startPayment, !acceptedProof || paymentConfirmed || typeof onStartPayment !== "function", "secondary");
    panel.appendChild(utilities);

    if (!data) {
      if (!busy) addNotice(panel, text("loadPrompt"), "note", "status");
      return;
    }

    const offer = data.offer && typeof data.offer === "object" ? data.offer : null;
    const accepted = matchingAcceptedContract();
    const acceptCard = doc.createElement("section");
    acceptCard.className = "wct-card";
    const step = doc.createElement("div");
    step.className = "wct-step";
    addText(step, "span", "1", "wct-stepnum");
    const stepBody = doc.createElement("div");
    addText(stepBody, "h3", text("acceptance"));
    if (!offer) {
      addNotice(stepBody, text("offerMissing"), "warning", "status");
    } else {
      const offerHeading = addText(stepBody, "p", text("offerLabel"), "wct-muted");
      offerHeading.setAttribute("aria-label", text("offerLabel"));
      const content = addText(stepBody, "div", offer.content ?? "", "wct-document");
      content.setAttribute("role", "document");
      content.setAttribute("aria-label", text("offerLabel"));
      if (accepted) {
        addStatus(stepBody, text("accepted"), "good");
      } else {
        const label = doc.createElement("label");
        const checkbox = doc.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = checkboxAccepted;
        checkbox.disabled = busy;
        checkbox.setAttribute("aria-label", text("acceptCheckbox"));
        checkbox.addEventListener("change", () => {
          checkboxAccepted = checkbox.checked;
          statusText = "";
          errorCode = "";
          render();
        });
        label.append(checkbox, doc.createTextNode(text("acceptCheckbox")));
        stepBody.appendChild(label);
        addAction(stepBody, text("acceptAction"), performAccept, !checkboxAccepted, "primary");
      }
    }
    step.appendChild(stepBody);
    acceptCard.appendChild(step);
    panel.appendChild(acceptCard);

    const selected = selectedContract();
    const contracts = contractsList();
    const contractSection = doc.createElement("section");
    contractSection.className = "wct-card";
    const contractStep = doc.createElement("div");
    contractStep.className = "wct-step";
    addText(contractStep, "span", "2", "wct-stepnum");
    const contractBody = doc.createElement("div");
    addText(contractBody, "h3", text("contracts"));
    if (!contracts.length) {
      addNotice(contractBody, text("noContracts"), "note", "status");
    } else {
      const label = doc.createElement("label");
      label.style.display = "block";
      label.textContent = text("selectContract");
      const select = doc.createElement("select");
      select.setAttribute("aria-label", text("selectContract"));
      select.disabled = busy;
      if (!contracts.some(item => String(item?.id ?? "") === selectedContractId)) {
        selectedContractId = contracts[0]?.id == null ? "" : String(contracts[0].id);
      }
      for (const [index, item] of contracts.entries()) {
        const option = doc.createElement("option");
        option.value = String(item.id ?? "");
        option.textContent = text("contractOption", {
          n: index + 1,
          date: formatTimestamp(item.accepted_at)
        });
        select.appendChild(option);
      }
      select.value = selectedContractId;
      label.appendChild(select);
      contractBody.appendChild(label);
      select.addEventListener("change", () => {
        selectedContractId = select.value;
        documentData = null;
        operationData = null;
        invoiceHostedUrl = "";
        invoiceStatus = "";
        operatorConfirmed = false;
        withdrawalPreview = null;
        withdrawalResult = null;
        const newlySelected = contractsList().find(item => String(item?.id ?? "") === selectedContractId);
        acceptedProof = newlySelected && newlySelected.terms_version === offer?.version
          ? { contract_id: newlySelected.id, accepted_at: newlySelected.accepted_at }
          : null;
        render();
        fetchDocument(selectedContractId);
      });
      const actionRow = doc.createElement("div");
      actionRow.className = "wct-actions";
      addAction(actionRow, text("documentAction"), () => fetchDocument(contractId()), busy || !contractId(), "primary");
      addAction(actionRow, text("syncAction"), synchronizeOrder, busy || !contractId());
      contractBody.appendChild(actionRow);
      const selectedEvents = Array.isArray(documentData?.events) ? documentData.events : [];
      const paidOrder = selectedEvents.some(event => event?.kind === "order");
      addStatus(contractBody, paidOrder ? text("paymentVerified") : text("paymentNotVerified"), paidOrder ? "good" : "neutral");
      if(paidOrder){
        if(invoiceStatus)addNotice(contractBody,invoiceStatus,"note","status");
        if(busy)addNotice(contractBody,text("loading"),"note","status");
        if(invoiceHostedUrl){
          // A real second user gesture, not an async window.open blocked by PWA.
          const link=addText(contractBody,"a",text("invoiceView"),"wct-btn");
          link.href=invoiceHostedUrl;link.target="_blank";link.rel="noopener noreferrer";
          link.referrerPolicy="no-referrer";
          link.setAttribute("aria-label",text("invoiceView"));
        }else addAction(contractBody,text("invoiceView"),prepareInvoiceLink,busy);
      }
      else addText(contractBody, "p", text("invoiceUnavailable"), "wct-muted");
      const withdrawalEvent = selectedEvents.find(event => event?.kind === "withdrawal");
      if (withdrawalEvent) addStatus(contractBody, text("withdrawRecorded"), "pending");
      if(documentData)renderMailStatus(contractBody);

      const withdrawal = doc.createElement("section");
      withdrawal.className = "wct-card";
      addText(withdrawal, "h3", text("withdrawal"));
      addText(withdrawal, "p", text("withdrawPreviewNote"), "wct-muted");
      if (!withdrawalEvent && !withdrawalPreview) {
        addAction(withdrawal, text("withdrawPreview"), previewWithdrawal, busy || !contractId(), "danger");
      } else if (withdrawalEvent || withdrawalPreview?.recorded === true) {
        addStatus(withdrawal, text("withdrawRecorded"), "pending");
        renderOperationStatus(withdrawal);
        if(operationData?.withdrawal_execution_available===true&&operationData?.schema_ready===true&&
          !["completed","review_required"].includes(operationData?.operation?.state)){
          const label=doc.createElement("label"),checkbox=doc.createElement("input");
          checkbox.type="checkbox";checkbox.checked=operatorConfirmed;checkbox.disabled=busy;
          checkbox.setAttribute("aria-label",text("operatorConfirm"));
          checkbox.addEventListener("change",()=>{operatorConfirmed=checkbox.checked;render()});
          label.append(checkbox,doc.createTextNode(text("operatorConfirm")));
          withdrawal.appendChild(label);
          addAction(withdrawal,text("operatorExecute"),executeOperatorWithdrawal,busy||!operatorConfirmed,"danger");
        }
      } else {
        addNotice(withdrawal, text("withdrawPreviewNote"), "warning", "status");
      }
      contractBody.appendChild(withdrawal);

      const tech = addDetails(contractBody, text("technical"));
      addNotice(tech, text("invoiceNote"), "note");
      addAction(tech, text("invoiceAction"), requestInvoiceParameters, busy || !contractId());
      addAction(tech, text("syncAction"), synchronizeOrder, busy || !contractId());
      if (invoiceParametersReceived) addNotice(tech, text("invoiceReceived"), "note", "status");
    }
    contractStep.appendChild(contractBody);
    contractSection.appendChild(contractStep);
    panel.appendChild(contractSection);

    if (selected && acceptedProof && String(acceptedProof.contract_id ?? "") === String(selected.id)) {
      addText(panel, "p", text("acceptedAt", { date: formatTimestamp(acceptedProof.accepted_at) }), "wct-muted");
    }

    if (documentData?.contract) {
      const contract = documentData.contract;
      const evidence = doc.createElement("section");
      evidence.className = "wct-card";
      addText(evidence, "h3", text("documentTitle"));
      addText(evidence, "p", text("acceptedAt", { date: formatTimestamp(contract.accepted_at) }), "wct-muted");
      const fullText = addText(evidence, "div", contract.terms_content ?? "", "wct-document");
      fullText.setAttribute("role", "document");
      fullText.setAttribute("aria-label", text("documentTitle"));
      if (operationData?.mail?.some(m=>m.state==="accepted")) {
        addText(evidence,"p",mailCopy(locale()).accepted,"wct-muted");
      } else if (documentData.email_sent === true) {
        addText(evidence, "p", text("emailStatus", { state: text("yes") }), "wct-muted");
      } else {
        addText(evidence, "p", text("noEmail"), "wct-muted");
      }
      addAction(evidence, text("download"), downloadDocument, busy, "primary");
      addAction(evidence, text("pdf"), ()=>downloadPdf("contract_test_pdf"), busy);
      renderEvents(evidence);
      panel.appendChild(evidence);
    } else if (selectedContractId) {
      addNotice(panel, busy ? text("documentLoading") : text("documentUnavailable"), "note", "status");
    }

    if (withdrawalPreview && withdrawalPreview.recorded !== true) {
      const previewCard = doc.createElement("section");
      previewCard.className = "wct-card";
      addText(previewCard, "h3", text("withdrawal"));
      addNotice(previewCard, `${text("withdrawPreviewNote")} ${formatTimestamp(withdrawalPreview.expires_at)}`, "warning");
      const label = doc.createElement("label");
      const checkbox = doc.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = confirmationChecked;
      checkbox.disabled = busy;
      checkbox.setAttribute("aria-label", text("withdrawConfirm"));
      checkbox.addEventListener("change", () => {
        confirmationChecked = checkbox.checked;
        render();
      });
      label.append(checkbox, doc.createTextNode(text("withdrawConfirm")));
      previewCard.appendChild(label);
      addAction(previewCard, text("withdrawSend"), submitWithdrawal, !confirmationChecked, "danger");
      panel.appendChild(previewCard);
    }
    if (withdrawalResult) {
      const resultCard = doc.createElement("section");
      resultCard.className = "wct-card";
      addText(resultCard, "h3", text("withdrawal"));
      addNotice(resultCard, withdrawalResult.recorded === true ? text("withdrawRecorded") : text("withdrawNotRecorded"),
        withdrawalResult.recorded === true ? "success" : "warning", "status");
      if (withdrawalResult.recorded === true) {
        renderOperationStatus(resultCard);
      }
      panel.appendChild(resultCard);
    }
  }

  function handleVisibility() {
    if (doc.visibilityState === "hidden") {
      clearPrivateState({ hide: true, resetIdentity: true });
      opener.hidden = true;
    } else {
      const session = sessionSnapshot();
      if (!session) clearPrivateState({ hide: true, resetIdentity: true });
      else if (activeUserId && activeUserId !== session.userId) {
        clearPrivateState({ hide: true });
        activeUserId = session.userId;
      } else render();
    }
  }
  doc.addEventListener("visibilitychange", handleVisibility);

  function sync({ mode } = {}) {
    if (disposed) return;
    const session = sessionSnapshot();
    if (mode !== "test" || !session || doc.visibilityState === "hidden") {
      clearPrivateState({ hide: true, resetIdentity: true });
      opener.hidden = true;
      return;
    }
    if (activeUserId !== null && activeUserId !== session.userId) clearPrivateState({ hide: true });
    activeUserId = session.userId;
    opener.hidden = false;
    render();
  }

  function clear() {
    clearPrivateState({ hide: true, resetIdentity: true });
    opener.hidden = true;
  }

  return { sync, clear };
}

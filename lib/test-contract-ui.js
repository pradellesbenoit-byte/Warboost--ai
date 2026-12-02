export function createTestContractUi({
  getSession,
  request,
  host,
  onManageBilling,
  onStartPayment
} = {}) {
  if (!host || typeof host.appendChild !== "function") {
    throw new TypeError("Un hôte DOM est requis.");
  }

  const doc = host.ownerDocument || document;
  const root = doc.createElement("div");
  root.setAttribute("data-warboost-contract-test-ui", "");
  root.style.maxWidth = "100%";

  const opener = makeButton("Protocole contractuel TEST");
  opener.className = "btn";
  opener.type = "button";
  opener.setAttribute("aria-expanded", "false");
  opener.setAttribute("aria-label", "Ouvrir le protocole contractuel de test");
  opener.style.marginBlock = "0.5rem";
  const panel = doc.createElement("section");
  panel.className = "section";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Protocole de contrat de test");
  panel.style.boxSizing = "border-box";
  panel.style.width = "100%";
  panel.style.maxWidth = "100%";
  panel.style.marginBlock = "0.5rem";
  panel.style.overflowWrap = "anywhere";
  root.append(opener, panel);
  host.appendChild(root);

  let generation = 0;
  let activeUserId = null;
  let isOpen = false;
  let busy = false;
  let status = "";
  let errorMessage = "";
  let data = null;
  let selectedContractId = "";
  let documentData = null;
  let invoiceParameters = null;
  let syncedOrder = null;
  let withdrawalPreview = null;
  let withdrawalResult = null;
  let acceptedProof = null;
  let acknowledgedEventIds = new Set();
  let checkboxAccepted = false;
  let confirmationChecked = false;
  let disposed = false;
  let acceptanceRequestId = null;

  function makeButton(label, onClick) {
    const button = doc.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (onClick) button.addEventListener("click", onClick);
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
    status = "";
    errorMessage = "";
    data = null;
    selectedContractId = "";
    documentData = null;
    invoiceParameters = null;
    syncedOrder = null;
    withdrawalPreview = null;
    withdrawalResult = null;
    acceptedProof = null;
    acknowledgedEventIds = new Set();
    checkboxAccepted = false;
    confirmationChecked = false;
    if (hide) isOpen = false;
    if (resetIdentity) activeUserId = null;
    if (resetIdentity) acceptanceRequestId = null;
    render();
  }

  function current(g, userId) {
    if (disposed || g !== generation || doc.visibilityState === "hidden") return false;
    const latest = sessionSnapshot();
    return Boolean(latest && latest.userId === userId && activeUserId === userId);
  }

  async function invoke(action, body, options, g, userId) {
    if (typeof request !== "function") throw new Error("Service indisponible");
    const result = await request(action, body, options);
    if (!current(g, userId)) return null;
    return result;
  }

  function setError(error) {
    const code=/^[A-Z][A-Z0-9_]{1,79}$/.test(error?.message||"")?error.message:"NETWORK_OR_REQUEST_ERROR";
    errorMessage = "La demande n’a pas abouti ("+code+"). Aucun succès n’est présumé.";
    status = "";
  }

  function beginOperation() {
    if (busy || !isOpen || !activeUserId) return null;
    busy = true;
    errorMessage = "";
    status = "";
    const g = generation;
    render();
    return { g, userId: activeUserId };
  }

  async function run(action, body, options, onSuccess) {
    const operation = beginOperation();
    if (!operation) return;
    try {
      const result = await invoke(action, body, options, operation.g, operation.userId);
      if (result === null || !current(operation.g, operation.userId)) return;
      onSuccess?.(result);
    } catch(error) {
      if (current(operation.g, operation.userId)) setError(error);
    } finally {
      if (current(operation.g, operation.userId)) {
        busy = false;
        render();
      }
    }
  }

  function contractId() {
    return selectedContractId || "";
  }

  function loadProtocol() {
    const operation = beginOperation();
    if (!operation) return;
    try {
      Promise.resolve(request("contract_test_initialize", {}, { method: "POST" }))
        .then(result => {
          if (!current(operation.g, operation.userId)) return;
          if (!result || result.ok !== true || result.test !== true) {
            throw new Error("Réponse de test invalide");
          }
          data = result;
          const contracts = Array.isArray(result.contracts) ? result.contracts : [];
          if (selectedContractId && contracts.some(item => String(item.id) === selectedContractId)) {
            // Conserver le choix explicite de la personne pendant un rafraîchissement.
          } else {
            selectedContractId = contracts[0]?.id == null ? "" : String(contracts[0].id);
          }
          status = "État du protocole actualisé depuis le serveur.";
        })
        .catch(error => {
          if (current(operation.g, operation.userId)) setError(error);
        })
        .finally(() => {
          if (current(operation.g, operation.userId)) {
            busy = false;
            render();
          }
        });
    } catch(error) {
      if (current(operation.g, operation.userId)) {
        busy = false;
        setError(error);
        render();
      }
    }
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

  opener.addEventListener("click", () => {
    if (isOpen) closePanel();
    else openPanel();
  });

  function addText(parent, tag, text, className) {
    const node = doc.createElement(tag);
    node.textContent = text == null ? "" : String(text);
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  }

  function addNotice(parent, text, role = "note") {
    const note = addText(parent, "p", text, "notice");
    note.setAttribute("role", role);
    note.style.maxWidth = "100%";
    note.style.overflowWrap = "anywhere";
    return note;
  }

  function addAction(parent, label, handler, disabled = false, ariaLabel = label) {
    const button = makeButton(label, handler);
    button.className = "btn";
    button.disabled = Boolean(disabled || busy);
    button.setAttribute("aria-label", ariaLabel);
    button.style.margin = "0.25rem 0.5rem 0.25rem 0";
    parent.appendChild(button);
    return button;
  }

  function formatTimestamp(value) {
    if (!value) return "Non communiqué par le serveur";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "medium",
        timeZone: "UTC"
      }).format(parsed) + " UTC";
    } catch {
      return parsed.toISOString();
    }
  }

  function prettyJson(value) {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return "Données indisponibles.";
    }
  }

  function addJson(parent, value, label) {
    addText(parent, "h4", label);
    const pre = addText(parent, "pre", prettyJson(value));
    pre.style.whiteSpace = "pre-wrap";
    pre.style.overflowWrap = "anywhere";
    pre.style.maxWidth = "100%";
    pre.style.boxSizing = "border-box";
    pre.style.padding = "0.75rem";
    pre.style.borderRadius = "0.4rem";
    pre.style.background = "rgba(0,0,0,0.04)";
    return pre;
  }

  function fetchDocument(id) {
    if (!id) return;
    documentData = null;
    invoiceParameters = null;
    syncedOrder = null;
    withdrawalPreview = null;
    withdrawalResult = null;
    acknowledgedEventIds = new Set();
    render();
    run("contract_test_document", { contract_id: id }, { method: "GET" }, result => {
      documentData = result;
      acknowledgedEventIds = new Set((result.events||[]).filter(e=>e.kind==="ack")
        .map(e=>String(e.payload?.event_id||"")));
      status = "Document et événements chargés depuis le serveur.";
    });
  }

  function performAccept() {
    const offer = data?.offer;
    const cryptoApi = doc.defaultView?.crypto || globalThis.crypto;
    if (!offer || !checkboxAccepted || !cryptoApi || typeof cryptoApi.randomUUID !== "function") {
      errorMessage = !checkboxAccepted
        ? "Cochez la confirmation explicite avant de poursuivre."
        : "Le navigateur ne permet pas de créer l’identifiant de demande requis.";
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
      status = "Acceptation enregistrée par le serveur. Horodatage de preuve : " + formatTimestamp(result?.accepted_at) + ".";
      if (data && Array.isArray(data.contracts) && result?.contract_id != null) {
        data = {
          ...data,
          contracts: [
            { id: result.contract_id, accepted_at: result.accepted_at, terms_version: data.offer?.version },
            ...data.contracts.filter(item => String(item.id) !== String(result.contract_id))
          ]
        };
      }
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
      link.setAttribute("aria-label", "Télécharger le document et les événements au format JSON");
      link.style.display = "none";
      doc.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status = "Téléchargement JSON lancé à votre demande. Aucun accusé de réception n’a été envoyé.";
      errorMessage = "";
    } catch {
      errorMessage = "Le téléchargement n’a pas pu démarrer dans ce navigateur.";
    }
    render();
  }

  function requestInvoiceParameters() {
    const id = contractId();
    if (!id) return;
    run("contract_test_invoice_parameters", { contract_id: id, phase: "initial" }, { method: "POST" }, result => {
      invoiceParameters = result;
      status = "Paramètres initiaux reçus. Cela ne constitue pas une facture.";
    });
  }

  function synchronizeOrder() {
    const id = contractId();
    if (!id) return;
    run("contract_test_sync_order", { contract_id: id }, { method: "POST" }, result => {
      syncedOrder = result;
      mergeServerEvent(result.order);
      status = "Résultat de synchronisation reçu du serveur.";
    });
  }

  function mergeServerEvent(event) {
    if (!documentData || !event?.id) return;
    const events=Array.isArray(documentData.events)?documentData.events:[];
    documentData={...documentData,events:[...events.filter(e=>e.id!==event.id),event]};
  }

  function previewWithdrawal() {
    const id = contractId();
    if (!id) return;
    run("contract_test_withdraw_preview", { contract_id: id }, { method: "POST" }, result => {
      withdrawalPreview = result;
      withdrawalResult = null;
      confirmationChecked = false;
      status = result?.recorded === true
        ? "Le serveur indique qu’une demande existe déjà. Consultez le reçu retourné."
        : "Aperçu obtenu. Aucune rétractation n’a encore été enregistrée.";
    });
  }

  function submitWithdrawal() {
    const id = contractId();
    const preview = withdrawalPreview;
    if (!id || !preview?.confirmation_token || !confirmationChecked) {
      errorMessage = !confirmationChecked
        ? "Confirmez explicitement cette demande avant l’envoi."
        : "Aucun jeton de confirmation valide n’est disponible.";
      render();
      return;
    }
    if (preview.expires_at) {
      const expiry = new Date(preview.expires_at).getTime();
      if (Number.isFinite(expiry) && expiry <= Date.now()) {
        errorMessage = "L’aperçu a expiré. Demandez-en un nouveau.";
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
      mergeServerEvent(result.receipt);
      confirmationChecked = false;
      status = result?.recorded === true
        ? "La demande de rétractation est enregistrée par le serveur. L’annulation n’est pas exécutée."
        : "Le serveur n’a pas confirmé l’enregistrement.";
    });
  }

  function acknowledgeEvent(eventId) {
    const id = contractId();
    if (!id || eventId == null) return;
    run("contract_test_ack", { contract_id: id, event_id: eventId, received: true }, { method: "POST" }, () => {
      acknowledgedEventIds = new Set(acknowledgedEventIds);
      acknowledgedEventIds.add(String(eventId));
      status = "Accusé de réception explicite enregistré par le serveur.";
    });
  }

  function manageBilling() {
    if (typeof onManageBilling !== "function" || busy) return;
    try {
      onManageBilling();
      status = "Ouverture de la gestion de facturation existante.";
      render();
    } catch {
      errorMessage = "La gestion de facturation n’a pas pu être ouverte.";
      render();
    }
  }

  function startPayment() {
    if (typeof onStartPayment !== "function" || busy || !acceptedProof) return;
    try {
      onStartPayment();
      status = "Le parcours TEST de paiement existant a été demandé séparément. Ce panneau ne déclenche aucun débit.";
      render();
    } catch {
      errorMessage = "Le parcours TEST existant n’a pas pu être ouvert.";
      render();
    }
  }

  function render() {
    const session = sessionSnapshot();
    if (activeUserId && (!session || session.userId !== activeUserId)) {
      clearPrivateState({ hide: true, resetIdentity: true });
      return;
    }
    opener.hidden = disposed || doc.visibilityState === "hidden" || !sessionSnapshot();
    opener.setAttribute("aria-expanded", String(isOpen && !panel.hidden));
    panel.replaceChildren();
    panel.hidden = !isOpen || disposed || doc.visibilityState === "hidden";
    if (panel.hidden) return;

    const banner = addNotice(panel,
      "NON CONTRACTUEL — TEST. Environnement de test isolé : aucun paiement réel, aucune offre commerciale et aucun conseil juridique. Le texte affiché est le document de test du serveur, pas une traduction de conditions juridiques.",
      "alert");
    banner.style.fontWeight = "700";
    banner.style.borderInlineStart = "4px solid currentColor";
    banner.style.padding = "0.7rem";

    const header = doc.createElement("div");
    header.style.display = "flex";
    header.style.flexWrap = "wrap";
    header.style.alignItems = "center";
    header.style.justifyContent = "space-between";
    header.style.gap = "0.5rem";
    addText(header, "h2", "Protocole contractuel de test");
    const headerActions = doc.createElement("div");
    addAction(headerActions, "Actualiser", loadProtocol, busy, "Actualiser l’état auprès du serveur");
    const closeButton=addAction(headerActions, "Fermer", closePanel, false, "Fermer et effacer les données privées du panneau");
    closeButton.disabled=false;
    header.appendChild(headerActions);
    panel.appendChild(header);

    if (errorMessage) addNotice(panel, errorMessage, "alert");
    if (status) addNotice(panel, status, "status");
    if (busy) addNotice(panel, "Demande en cours auprès du serveur…", "status");

    const links = doc.createElement("div");
    links.style.display = "flex";
    links.style.flexWrap = "wrap";
    links.style.gap = "0.25rem";
    addAction(links, "Gérer la facturation", manageBilling, typeof onManageBilling !== "function");
    addAction(links, "Parcours de paiement TEST existant", startPayment, !acceptedProof || typeof onStartPayment !== "function");
    panel.appendChild(links);
    addNotice(panel, "La gestion de facturation ouvre le portail existant. Le parcours de paiement TEST est distinct et ne démarre qu’après votre clic explicite ; ce panneau ne lance aucun débit.", "note");

    if (!data) {
      if (!busy) addNotice(panel, "Aucun état de protocole chargé. Actualisez pour interroger le serveur.", "status");
      return;
    }

    const capabilities = data.capabilities && typeof data.capabilities === "object" ? data.capabilities : {};
    addJson(panel, {
      environnement_test: data.test === true,
      capacités_serveur: capabilities
    }, "État communiqué par le serveur");

    const offer = data.offer;
    if (offer && typeof offer === "object") {
      addText(panel, "h3", "Offre de test — version " + String(offer.version ?? "non communiquée"));
      addNotice(panel, "Langue : " + String(offer.locale ?? "non communiquée") + " · Empreinte SHA-256 : " + String(offer.sha256 ?? "non communiquée"), "note");
      const content = addText(panel, "div", offer.content ?? "Aucun texte fourni.");
      content.setAttribute("role", "document");
      content.setAttribute("aria-label", "Texte intégral de l’offre de test, sans valeur contractuelle");
      content.style.whiteSpace = "pre-wrap";
      content.style.overflowWrap = "anywhere";
      content.style.maxWidth = "100%";
      content.style.padding = "0.75rem";
      content.style.border = "1px solid currentColor";
      content.style.borderRadius = "0.4rem";
      const checkboxLabel = doc.createElement("label");
      checkboxLabel.style.display = "flex";
      checkboxLabel.style.alignItems = "flex-start";
      checkboxLabel.style.gap = "0.55rem";
      checkboxLabel.style.marginBlock = "0.75rem";
      const checkbox = doc.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = checkboxAccepted;
      checkbox.disabled = busy;
      checkbox.setAttribute("aria-label", "Confirmer explicitement l’acceptation du protocole de test");
      checkbox.addEventListener("change", () => {
        checkboxAccepted = checkbox.checked;
        errorMessage = "";
        render();
      });
      checkboxLabel.append(checkbox, doc.createTextNode("Je confirme explicitement l’acceptation de ce protocole de test, sans portée commerciale."));
      panel.appendChild(checkboxLabel);
      addAction(panel, "Enregistrer l’acceptation TEST", performAccept, !checkboxAccepted || busy);
    } else {
      addNotice(panel, "Aucune offre de test n’est actuellement fournie par le serveur.", "status");
    }

    if (acceptedProof) {
      addNotice(panel,
        "Preuve d’acceptation enregistrée — identifiant : " + String(acceptedProof.contract_id ?? "non communiqué") +
        " · Horodatage serveur : " + formatTimestamp(acceptedProof.accepted_at) + ".",
        "status");
    }

    const contracts = Array.isArray(data.contracts) ? data.contracts : [];
    addText(panel, "h3", "Contrats de test enregistrés");
    if (!contracts.length) {
      addNotice(panel, "Aucun contrat enregistré selon le serveur.", "status");
    } else {
      const selectorLabel = doc.createElement("label");
      selectorLabel.style.display = "block";
      selectorLabel.style.maxWidth = "100%";
      selectorLabel.textContent = "Sélectionner un contrat : ";
      const select = doc.createElement("select");
      select.setAttribute("aria-label", "Sélectionner un contrat de test");
      select.style.maxWidth = "100%";
      for (const item of contracts) {
        const option = doc.createElement("option");
        option.value = String(item.id ?? "");
        option.textContent = "Contrat " + String(item.id ?? "inconnu") + " · version " + String(item.terms_version ?? "non communiquée") + " · " + formatTimestamp(item.accepted_at);
        select.appendChild(option);
      }
      if (!contracts.some(item => String(item.id) === selectedContractId)) {
        selectedContractId = contracts[0]?.id == null ? "" : String(contracts[0].id);
      }
      select.value = selectedContractId;
      selectorLabel.appendChild(select);
      panel.appendChild(selectorLabel);
      select.addEventListener("change", () => {
        selectedContractId = select.value;
        documentData = null;
        invoiceParameters = null;
        syncedOrder = null;
        withdrawalPreview = null;
        withdrawalResult = null;
        acknowledgedEventIds = new Set();
        fetchDocument(selectedContractId);
      });

      const contractActions = doc.createElement("div");
      contractActions.style.display = "flex";
      contractActions.style.flexWrap = "wrap";
      contractActions.style.marginBlock = "0.5rem";
      addAction(contractActions, "Consulter le document et les événements", () => fetchDocument(contractId()), busy || !contractId());
      addAction(contractActions, "Obtenir les paramètres initiaux", requestInvoiceParameters, busy || !contractId());
      addAction(contractActions, "Vérifier la synchronisation de commande", synchronizeOrder, busy || !contractId());
      addAction(contractActions, "Préparer une demande de rétractation", previewWithdrawal, busy || !contractId());
      panel.appendChild(contractActions);
      addNotice(panel, "Les paramètres initiaux ne sont pas une facture. La synchronisation vérifie la facture TEST payée liée côté serveur ; aucun numéro de facture n’est demandé ici. Une rétractation ne réalise pas l’annulation d’un paiement.", "note");
    }

    if (documentData?.contract) {
      const contract = documentData.contract;
      addText(panel, "h3", "Document complet");
      addNotice(panel,
        "Contrat " + String(contract.id ?? "non communiqué") +
        " · version " + String(contract.terms_version ?? "non communiquée") +
        " · accepté le " + formatTimestamp(contract.accepted_at),
        "note");
      const fullText = addText(panel, "div", contract.terms_content ?? "Le serveur n’a fourni aucun texte de document.");
      fullText.setAttribute("role", "document");
      fullText.setAttribute("aria-label", "Document intégral du contrat de test");
      fullText.style.whiteSpace = "pre-wrap";
      fullText.style.overflowWrap = "anywhere";
      fullText.style.maxWidth = "100%";
      addNotice(panel, "Canal de remise : " + String(documentData.medium ?? "non communiqué") +
        " · Courriel envoyé : " + (documentData.email_sent === true ? "oui, selon le serveur" : "non, selon le serveur"),
        "note");
      addAction(panel, "Télécharger la preuve JSON", downloadDocument, busy);
      const events = Array.isArray(documentData.events) ? documentData.events : [];
      addText(panel, "h4", "Événements et accusés de réception");
      if (!events.length) addNotice(panel, "Aucun événement communiqué.", "status");
      for (const event of events) {
        const card = doc.createElement("div");
        card.style.padding = "0.65rem";
        card.style.marginBlock = "0.45rem";
        card.style.border = "1px solid currentColor";
        card.style.borderRadius = "0.35rem";
        addText(card, "strong", String(event.kind ?? "Événement") + " · " + formatTimestamp(event.created_at));
        addJson(card, event.payload ?? {}, "Données de l’événement");
        const eventId = String(event.id ?? "");
        if (eventId && acknowledgedEventIds.has(eventId)) {
          addNotice(card, "Accusé de réception enregistré par le serveur.", "status");
        } else if (["order","withdrawal"].includes(event.kind)) {
          addAction(card, "Confirmer la réception de cet événement", () => acknowledgeEvent(event.id), busy || !eventId);
        }
        panel.appendChild(card);
      }
    }

    if (invoiceParameters !== null) {
      addJson(panel, invoiceParameters, "Paramètres initiaux — aucune facture émise ou déclarée");
    }
    if (syncedOrder !== null) {
      addJson(panel, syncedOrder, "Résultat réel de synchronisation communiqué par le serveur");
    }
    if (withdrawalPreview !== null) {
      addText(panel, "h3", "Aperçu de rétractation");
      if (withdrawalPreview.recorded === true) {
        addNotice(panel, "Le serveur indique une demande déjà enregistrée. Aucun nouvel envoi n’est nécessaire.", "status");
        if (withdrawalPreview.receipt !== undefined) addJson(panel, withdrawalPreview.receipt, "Reçu déjà enregistré");
      } else {
        addNotice(panel, "Expiration de l’aperçu : " + formatTimestamp(withdrawalPreview.expires_at) + ". La demande n’est pas encore enregistrée et l’annulation n’est pas exécutée.", "note");
        const confirmLabel = doc.createElement("label");
        confirmLabel.style.display = "flex";
        confirmLabel.style.alignItems = "flex-start";
        confirmLabel.style.gap = "0.55rem";
        confirmLabel.style.marginBlock = "0.5rem";
        const confirm = doc.createElement("input");
        confirm.type = "checkbox";
        confirm.checked = confirmationChecked;
        confirm.disabled = busy;
        confirm.setAttribute("aria-label", "Confirmer explicitement l’envoi de la demande de rétractation");
        confirm.addEventListener("change", () => {
          confirmationChecked = confirm.checked;
          render();
        });
        confirmLabel.append(confirm, doc.createTextNode("Je confirme l’envoi de la demande de rétractation. Je comprends que l’annulation n’est pas exécutée ici."));
        panel.appendChild(confirmLabel);
        addAction(panel, "Envoyer la demande confirmée", submitWithdrawal, !confirmationChecked || busy);
      }
    }
    if (withdrawalResult !== null) {
      addText(panel, "h3", "Résultat de la demande");
      addNotice(panel, withdrawalResult.recorded === true
        ? "Enregistrement confirmé par le serveur. Remboursement : " + (withdrawalResult.refunded === true ? "oui, confirmé par le serveur" : "non") +
          " · Courriel envoyé : " + (withdrawalResult.email_sent === true ? "oui, confirmé par le serveur" : "non") +
          ". L’annulation n’est pas exécutée."
        : "Le serveur n’a pas confirmé l’enregistrement de la demande.", "status");
      if (withdrawalResult.receipt !== undefined) addJson(panel, withdrawalResult.receipt, "Reçu de rétractation");
    }
  }

  function handleVisibility() {
    if (doc.visibilityState === "hidden") {
      clearPrivateState({ hide: true, resetIdentity: true });
      opener.hidden = true;
    } else {
      const session = sessionSnapshot();
      if (!session) {
        clearPrivateState({ hide: true, resetIdentity: true });
      } else if (activeUserId && activeUserId !== session.userId) {
        clearPrivateState({ hide: true });
        activeUserId = session.userId;
      } else {
        render();
      }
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
    if (activeUserId !== null && activeUserId !== session.userId) {
      clearPrivateState({ hide: true });
    }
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

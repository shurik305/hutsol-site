"use strict";

const serviceOptions = new Map([
  ["vedligehold", { title: "Vedligehold af bolig og sommerhus", scope: "F.eks. 4 små opgaver i ét hus" }],
  ["fraflytning", { title: "Istandsættelse ved fraflytning", scope: "F.eks. 75 m², 3 rum, klar 1. marts" }],
  ["indvendigt", { title: "Laminatgulv og indvendige døre", scope: "F.eks. 18 m² og én dør" }],
  ["hegn", { title: "Hegn og havelåger", scope: "F.eks. 12 meter, 180 cm højt, én låge" }],
  ["isolering", { title: "Efterisolering af loft", scope: "F.eks. 90 m² loft" }],
  ["andet", { title: "Anden opgave", scope: "F.eks. 12 meter eller 18 m²" }],
]);

function quoteDraft(serviceKey, fields, source = "") {
  const service = serviceOptions.get(serviceKey);
  if (!service || !/^[0-9]{4}$/.test(fields.postal) || !fields.description.trim()) {
    throw new Error("Forespørgslen mangler oplysninger.");
  }

  const lines = [
    "Hej Hutsol Byg",
    "",
    "Jeg vil gerne bede om et skriftligt tilbud.",
    "",
    "Opgave: " + service.title,
    "Postnummer: " + fields.postal,
  ];
  if (fields.scope) lines.push("Omtrentlige mål: " + fields.scope);
  if (fields.timing) lines.push("Ønsket tidspunkt: " + fields.timing);
  if (source && bygSources.has(source)) lines.push("Kanal: " + bygSources.get(source));
  lines.push("", "Beskrivelse:", fields.description.trim(), "", "Venlig hilsen");

  const body = lines.join("\n").replace(/\r?\n/g, "\r\n");
  const subject = "Forespørgsel Hutsol Byg — " + service.title;
  return { body, subject };
}

function encodeMailField(value) {
  const wellFormed = Array.from(value, (character) => (
    /^[\uD800-\uDFFF]$/.test(character) ? "\uFFFD" : character
  )).join("");
  return encodeURIComponent(wellFormed);
}

function mailLink(draft) {
  const address = "mailto:kontakt@hutsol.dk?subject=" + encodeMailField(draft.subject);
  const body = draft.body.replace(/\r\n|\r|\n/g, "\r\n");
  const full = address + "&body=" + encodeMailField(body);
  // Keep the full text available to copy when a mail client has a short URL limit.
  const requiresCopy = full.length > 1800;
  return { href: requiresCopy ? address : full, requiresCopy };
}

function setupQuoteForm(form) {
  const service = form.elements.service;
  const scope = form.elements.scope;
  const description = form.elements.description;
  const result = document.getElementById("quote-result");
  const output = document.getElementById("draft-body");
  const email = document.getElementById("open-email");
  const status = document.getElementById("copy-status");
  const longEmail = document.getElementById("long-email");
  const submit = form.querySelector('button[type="submit"]');
  const requested = new URLSearchParams(location.search).get("opgave");
  const source = bygSource(location.search);
  let draftSubject = "";

  function updateMailLink() {
    const link = mailLink({ subject: draftSubject, body: output.value });
    email.href = link.href;
    email.textContent = link.requiresCopy ? "Åbn e-mail uden tekst" : "Åbn e-mailkladde";
    longEmail.hidden = !link.requiresCopy;
    status.textContent = "";
  }

  function updateScope() {
    scope.placeholder = (serviceOptions.get(service.value) || serviceOptions.get("andet")).scope;
  }

  function clearDraft() {
    description.setCustomValidity("");
    result.hidden = true;
    output.value = "";
    email.removeAttribute("href");
    longEmail.hidden = true;
    status.textContent = "";
  }

  if (serviceOptions.has(requested)) service.value = requested;
  updateScope();
  form.addEventListener("input", clearDraft);
  form.addEventListener("change", updateScope);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!description.value.trim()) {
      description.setCustomValidity("Beskriv, hvad du vil have lavet.");
      description.reportValidity();
      return;
    }
    const draft = quoteDraft(service.value, {
      postal: form.elements.postal.value,
      description: description.value,
      scope: scope.value.trim(),
      timing: form.elements.timing.value.trim(),
    }, source);
    draftSubject = draft.subject;
    output.value = draft.body;
    updateMailLink();
    result.hidden = false;
    document.getElementById("draft-title").focus();
  });

  output.addEventListener("input", updateMailLink);
  document.getElementById("copy-email").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = "Teksten er kopieret.";
    } catch {
      output.focus();
      output.select();
      status.textContent = "Teksten er markeret. Kopiér den med Ctrl+C eller Cmd+C.";
    }
  });

  submit.disabled = false;
}

if (typeof document !== "undefined") setupQuoteForm(document.getElementById("quote-form"));

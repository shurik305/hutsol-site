"use strict";

const bygSources = new Map([
  ["google_ads", "Google Ads"],
  ["google_business", "Google Virksomhedsprofil"],
  ["facebook", "Facebook"],
]);

function bygSource(search) {
  const values = new URLSearchParams(search).getAll("kilde");
  return values.length === 1 && bygSources.has(values[0]) ? values[0] : "";
}

function markBygLinks(root, search) {
  const source = bygSource(search);
  if (!source) return;

  for (const link of root.querySelectorAll("a[data-byg-link]")) {
    const href = link.getAttribute("href");
    const [path, query] = href.split("?");
    const params = new URLSearchParams(query);
    params.set("kilde", source);
    link.setAttribute("href", path + "?" + params.toString());
  }
}

if (typeof document !== "undefined") markBygLinks(document, location.search);

/* 首頁第一格：AI 上架小幫手的分頁選取、鍵盤操作與 CTA。 */

import { DEFAULT_MODE, MODES } from "./home-assistant-content.js";

let mode = DEFAULT_MODE;

function elements() {
  return {
    body: document.getElementById("ha-body"),
    panel: document.getElementById("ha-panel"),
    status: document.getElementById("ha-status"),
    cta: document.getElementById("ha-cta"),
    tabs: Array.prototype.slice.call(document.querySelectorAll(".ha-tabs [role=tab]"))
  };
}

function render(next) {
  const data = MODES[next] || MODES[DEFAULT_MODE];
  const refs = elements();
  mode = next;
  let selectedTab = refs.tabs[0];

  refs.tabs.forEach(function (tab) {
    const selected = tab.getAttribute("data-mode") === mode;
    tab.setAttribute("aria-selected", selected ? "true" : "false");
    tab.setAttribute("tabindex", selected ? "0" : "-1");
    if (selected) {
      selectedTab = tab;
      refs.panel.setAttribute("aria-labelledby", tab.id);
    }
  });

  refs.status.textContent = selectedTab ? selectedTab.querySelector("b").textContent : "";
  refs.cta.setAttribute("data-ha-prompt", data.prompt);
  refs.body.innerHTML = data.html();
  refs.body.querySelectorAll("input, button").forEach(function (node) {
    node.tabIndex = -1;
  });
}

function openAssistant(prompt) {
  if (!window.FishMatchBot || typeof window.FishMatchBot.openWithPrompt !== "function") {
    if (window.toast) window.toast("助手尚未載入，請重新整理頁面");
    return;
  }
  window.FishMatchBot.openWithPrompt(prompt);
}

function bindTabs(refs) {
  refs.tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      render(tab.getAttribute("data-mode"));
    });
    tab.addEventListener("keydown", function (event) {
      const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
      if (keys.indexOf(event.key) === -1) return;
      event.preventDefault();
      let next = index;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = refs.tabs.length - 1;
      else {
        const step = (event.key === "ArrowUp" || event.key === "ArrowLeft") ? -1 : 1;
        next = (index + step + refs.tabs.length) % refs.tabs.length;
      }
      refs.tabs[next].focus();
      render(refs.tabs[next].getAttribute("data-mode"));
    });
  });
}

function bindCta(refs) {
  refs.cta.addEventListener("click", function () {
    openAssistant(refs.cta.getAttribute("data-ha-prompt"));
  });
}

document.addEventListener("DOMContentLoaded", function () {
  const refs = elements();
  if (!refs.body || !refs.cta || !refs.tabs.length) return;
  bindTabs(refs);
  bindCta(refs);
  render(mode);
});

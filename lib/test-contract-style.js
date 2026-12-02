const css = `
[data-warboost-contract-test-ui]{--wct-bg:#0a1320;--wct-panel:#101d2c;--wct-line:#294159;--wct-text:#eff8ff;--wct-muted:#b0c5d6;--wct-aqua:#65e8e2;--wct-aqua-ink:#082126;--wct-danger:#ffb6b8;--wct-danger-bg:#30171d;color:var(--wct-text);font:inherit;min-width:0}
[data-warboost-contract-test-ui] *{box-sizing:border-box}
[data-warboost-contract-test-ui] .wct-opener{min-height:44px;border:1px solid #3e817f;border-radius:12px;padding:10px 15px;background:#10252c;color:#d9fffc;font:inherit;font-weight:800;cursor:pointer}
[data-warboost-contract-test-ui] .wct-panel{width:100%;margin:10px 0;padding:clamp(12px,3vw,18px);border:1px solid var(--wct-line);border-radius:20px;background:linear-gradient(155deg,#111f30,#0b1421 76%);box-shadow:0 16px 44px rgba(0,0,0,.28);overflow:hidden}
[data-warboost-contract-test-ui] .wct-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:0 0 14px}
[data-warboost-contract-test-ui] .wct-head h2{margin:0;font-size:clamp(19px,5vw,24px);line-height:1.2;letter-spacing:-.02em}
[data-warboost-contract-test-ui] .wct-kicker{margin:0 0 6px;color:var(--wct-aqua);font-size:11px;font-weight:850;letter-spacing:.11em;text-transform:uppercase}
[data-warboost-contract-test-ui] .wct-banner{padding:12px 13px;border:1px solid #936f39;border-left:4px solid #ffd278;border-radius:13px;background:#2b2417;color:#fff0cc;font-size:13px;line-height:1.5}
[data-warboost-contract-test-ui] .wct-intro{margin:9px 0 15px;color:var(--wct-muted);font-size:13px;line-height:1.5}
[data-warboost-contract-test-ui] .wct-card{min-width:0;margin:11px 0;padding:13px;border:1px solid #283e54;border-radius:15px;background:rgba(8,18,29,.72)}
[data-warboost-contract-test-ui] h3{margin:0 0 9px;font-size:16px;line-height:1.35}
[data-warboost-contract-test-ui] h4{margin:12px 0 7px;font-size:14px}
[data-warboost-contract-test-ui] p{line-height:1.5}
[data-warboost-contract-test-ui] .wct-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
[data-warboost-contract-test-ui] .wct-btn{min-height:44px;max-width:100%;padding:10px 13px;border:1px solid #3a5269;border-radius:12px;background:#18283a;color:var(--wct-text);font:inherit;font-size:13px;font-weight:750;line-height:1.3;white-space:normal;overflow-wrap:anywhere;cursor:pointer}
[data-warboost-contract-test-ui] .wct-btn-primary{border-color:var(--wct-aqua);background:var(--wct-aqua);color:var(--wct-aqua-ink)}
[data-warboost-contract-test-ui] .wct-btn-danger{border-color:#a84f59;background:var(--wct-danger-bg);color:#ffe0e1}
[data-warboost-contract-test-ui] .wct-btn:disabled{opacity:.48;cursor:not-allowed;filter:saturate(.55)}
[data-warboost-contract-test-ui] .wct-close{flex:none;min-height:40px}
[data-warboost-contract-test-ui] .wct-notice{margin:9px 0;padding:10px 12px;border:1px solid #36516b;border-radius:12px;background:#112236;color:#d5e7f5;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
[data-warboost-contract-test-ui] .wct-notice[data-kind="success"]{border-color:#347666;background:#102a28;color:#c6fff0}
[data-warboost-contract-test-ui] .wct-notice[data-kind="error"]{border-color:#98606a;background:#301c24;color:#ffe0e2}
[data-warboost-contract-test-ui] .wct-notice[data-kind="warning"]{border-color:#90703d;background:#2a2418;color:#ffebc4}
[data-warboost-contract-test-ui] .wct-document{max-height:330px;overflow:auto;margin:10px 0;padding:13px;border:1px solid #37536b;border-radius:12px;background:#0b1725;color:#e4eff8;font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
[data-warboost-contract-test-ui] label{display:flex;align-items:flex-start;gap:10px;margin:12px 0;color:#e3edf5;font-size:13px;line-height:1.5}
[data-warboost-contract-test-ui] input[type="checkbox"]{flex:none;width:19px;height:19px;margin:1px 0 0;accent-color:var(--wct-aqua)}
[data-warboost-contract-test-ui] select{display:block;width:100%;min-height:46px;margin-top:7px;padding:10px 12px;border:1px solid #3a566e;border-radius:11px;background:#0b1725;color:var(--wct-text);font:inherit}
[data-warboost-contract-test-ui] select:disabled{opacity:.55}
[data-warboost-contract-test-ui] .wct-step{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start}
[data-warboost-contract-test-ui] .wct-stepnum{display:grid;place-items:center;width:27px;height:27px;border:1px solid #408a88;border-radius:9px;background:#12353a;color:#a8fffa;font-size:12px;font-weight:900}
[data-warboost-contract-test-ui] .wct-muted{margin:5px 0;color:var(--wct-muted);font-size:12px;line-height:1.5}
[data-warboost-contract-test-ui] .wct-status{display:flex;align-items:flex-start;gap:9px;margin:8px 0;padding:10px;border:1px solid #31495f;border-radius:12px;background:#0d1a29}
[data-warboost-contract-test-ui] .wct-status-mark{flex:none;width:9px;height:9px;margin-top:5px;border-radius:50%;background:#9bb1c4}
[data-warboost-contract-test-ui] .wct-status[data-state="good"] .wct-status-mark{background:#72e3c3}
[data-warboost-contract-test-ui] .wct-status[data-state="pending"] .wct-status-mark{background:#ffd278}
[data-warboost-contract-test-ui] .wct-event{margin:9px 0;padding:11px;border:1px solid #2b4056;border-radius:13px;background:#0d1927}
[data-warboost-contract-test-ui] .wct-event strong{display:block;font-size:13px}
[data-warboost-contract-test-ui] .wct-details{margin-top:11px;border:1px solid #2b4056;border-radius:12px;background:#0b1724}
[data-warboost-contract-test-ui] .wct-details>summary{min-height:44px;padding:12px;color:#c3d5e4;font-size:13px;font-weight:750;cursor:pointer}
[data-warboost-contract-test-ui] .wct-detail-body{padding:0 12px 12px}
[data-warboost-contract-test-ui] .wct-detail-body .wct-btn{font-size:12px}
[data-warboost-contract-test-ui] .wct-code{margin:8px 0;padding:9px;border-radius:9px;background:#07111b;color:#ffd2a6;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}
[data-warboost-contract-test-ui] .wct-contract-copy{margin:0;color:#dceaf5;font-size:13px}
[data-warboost-contract-test-ui] button:focus-visible,[data-warboost-contract-test-ui] input:focus-visible,[data-warboost-contract-test-ui] select:focus-visible,[data-warboost-contract-test-ui] summary:focus-visible{outline:3px solid #93fff5;outline-offset:2px}
@media(max-width:430px){[data-warboost-contract-test-ui] .wct-head{gap:8px}[data-warboost-contract-test-ui] .wct-head .wct-actions{flex-direction:column;align-items:stretch;margin:0}[data-warboost-contract-test-ui] .wct-head .wct-btn{min-width:78px}[data-warboost-contract-test-ui] .wct-actions .wct-btn{flex:1 1 100%}[data-warboost-contract-test-ui] .wct-panel{border-radius:16px}}
@media(prefers-reduced-motion:reduce){[data-warboost-contract-test-ui] *{scroll-behavior:auto!important}}
`;

export function installTestContractStyle(doc) {
  if (!doc || doc.querySelector("style[data-wct-style]")) return;
  const style = doc.createElement("style");
  style.setAttribute("data-wct-style", "");
  style.textContent = css;
  (doc.head || doc.documentElement).appendChild(style);
}

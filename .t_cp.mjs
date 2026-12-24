// lib/post-fundos.js
var POST_FUNDOS = [
  { id: 1, css: "linear-gradient(135deg,#16A34A,#0D7A38)" },
  { id: 2, css: "linear-gradient(135deg,#D4A017,#B8860B)" },
  { id: 3, css: "linear-gradient(135deg,#0B8F6A,#065F46)" },
  { id: 4, css: "linear-gradient(135deg,#1E3A8A,#1E40AF)" },
  { id: 5, css: "linear-gradient(135deg,#701A75,#581C87)" },
  { id: 6, css: "linear-gradient(135deg,#0F766E,#134E4A)" },
  { id: 7, css: "linear-gradient(135deg,#BE123C,#881337)" },
  { id: 8, css: "linear-gradient(135deg,#334155,#0F172A)" }
];
var fundoPorId = (id) => POST_FUNDOS.find((b) => b.id === Number(id)) || POST_FUNDOS[0];

// lib/anuncio-texto.js
var textoDe = (c) => String(c?.text ?? c?.body ?? c?.content ?? c?.caption ?? "");
function parseAnuncio(raw) {
  const s = String(raw || "");
  const m = /^\[([^\]]+)\]\n?/.exec(s);
  const quick = m ? m[1].split("\xB7").map((x) => x.trim()).filter(Boolean) : [];
  const resto = m ? s.slice(m[0].length) : s;
  const h = /\n\n(#[^\n]+)$/.exec(resto);
  const tags = h ? h[1].split(/\s+/).map((t) => t.replace(/^#/, "")).filter(Boolean) : [];
  return { quick, tags, body: (h ? resto.slice(0, h.index) : resto).trim() };
}

// components/social/Sondagem.jsx
import { useState } from "/opt/npm-tools/node_modules/react";

// m:link
import React2 from "/opt/npm-tools/node_modules/react";
var link_default = ({ href, children }) => React2.createElement("a", { href }, children);

// m:api
var request = async () => ({});

// m:sess
var useSession = () => ({ logado: true });

// components/social/Sondagem.jsx
function Sondagem({ poll: inicial }) {
  const { logado } = useSession();
  const [poll, setPoll] = useState(inicial);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  if (!poll?.options?.length) return null;
  const fechada = !!poll.isExpired, votou = (poll.myOptionIds || []).length > 0, mostrar = votou || fechada;
  async function votar(optionId) {
    if (busy || fechada) return;
    setBusy(true);
    setErro("");
    try {
      const r = await request("POST", `/polls/${encodeURIComponent(poll.id)}/vote`, { body: { optionId } });
      if (r?.data?.poll) setPoll(r.data.poll);
    } catch (e) {
      setErro(e?.message || "N\xE3o foi poss\xEDvel votar.");
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ React.createElement("div", { className: "poll-card2" }, poll.question && /* @__PURE__ */ React.createElement("div", { className: "poll2-q" }, /* @__PURE__ */ React.createElement("span", null, poll.question)), /* @__PURE__ */ React.createElement("div", { className: "poll2-options" }, poll.options.map((o) => {
    const meu = (poll.myOptionIds || []).includes(o.id);
    return /* @__PURE__ */ React.createElement("button", { key: o.id, type: "button", className: "poll2-opt" + (meu ? " is-mine" : "") + (mostrar ? " is-reveal" : ""), disabled: fechada || busy || !logado, onClick: () => votar(o.id) }, mostrar && /* @__PURE__ */ React.createElement("span", { className: "poll2-fill", style: { width: (o.pct || 0) + "%" } }), /* @__PURE__ */ React.createElement("span", { className: "poll2-opt-row" }, /* @__PURE__ */ React.createElement("span", { className: "poll2-opt-text" }, meu ? "\u2713 " : "", o.text), mostrar && /* @__PURE__ */ React.createElement("span", { className: "poll2-pct" }, o.pct || 0, "%")));
  })), /* @__PURE__ */ React.createElement("div", { className: "poll2-meta" }, /* @__PURE__ */ React.createElement("span", null, poll.totalVotes || 0, " voto", poll.totalVotes === 1 ? "" : "s", poll.allowMultiple ? " \xB7 escolha m\xFAltipla" : ""), /* @__PURE__ */ React.createElement("span", null, fechada ? "Sondagem terminada" : poll.expiresAt ? `Termina ${new Date(poll.expiresAt).toLocaleDateString("pt-PT")}` : "Vota para ver o resultado")), !logado && /* @__PURE__ */ React.createElement("p", { className: "nx-sub" }, /* @__PURE__ */ React.createElement(link_default, { href: "/entrar" }, "Entre"), " para votar."), erro && /* @__PURE__ */ React.createElement("p", { className: "nx-erro", role: "alert" }, erro));
}

// components/social/ConteudoPost.jsx
function ConteudoPost({ c, semImagens }) {
  const { quick, body, tags } = parseAnuncio(textoDe(c));
  const fundo = c?.backgroundId && semImagens ? fundoPorId(c.backgroundId) : null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, quick.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, margin: "4px 0" } }, quick.map((t) => /* @__PURE__ */ React.createElement("span", { key: t, className: "hashtag-chip", style: { fontSize: 11, padding: "3px 8px" } }, t))), fundo ? /* @__PURE__ */ React.createElement("div", { className: "post-bg-card", style: { background: fundo.css, minHeight: 160, display: "flex", alignItems: "center", justifyContent: "center", padding: "28px 22px", textAlign: "center", borderRadius: 12 } }, /* @__PURE__ */ React.createElement("p", { style: { color: "#fff", fontWeight: 700, fontSize: "clamp(18px,5vw,26px)", lineHeight: 1.35, whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0, textShadow: "0 1px 3px rgba(0,0,0,.25)" } }, body)) : body ? /* @__PURE__ */ React.createElement("p", { style: { whiteSpace: "pre-line", overflowWrap: "anywhere", margin: "4px 0" } }, body) : null, tags.length > 0 && /* @__PURE__ */ React.createElement("p", { className: "u-caption", style: { margin: "2px 0" } }, tags.map((t) => "#" + t).join(" ")), c?.poll && /* @__PURE__ */ React.createElement(Sondagem, { poll: c.poll }));
}
export {
  ConteudoPost as default
};

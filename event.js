// 이벤트 목록·상세. 데이터는 onestoregames/event 저장소 Pages. 본문은 정화 후에만 innerHTML.
(function () {
  "use strict";
  var DATA = "https://onestoregames.github.io/event/posts/";
  var V = window.EventView, sanitize = window.EventSanitize.makeSanitizer(window.DOMPurify);
  var h = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var LANG_ATTR = { ko: "ko", en: "en", zh: "zh-Hans", ja: "ja" };
  var LANG_NAME = { ko: "한국어", en: "English", "zh-Hans": "中文", ja: "日本語" };
  var T = {
    loading: { ko: "불러오는 중…", en: "Loading…", zh: "加载中…", ja: "読み込み中…" },
    failed: { ko: "불러오지 못했습니다.", en: "Couldn't load posts.", zh: "无法加载。", ja: "読み込めませんでした。" },
    retry: { ko: "다시 시도", en: "Retry", zh: "重试", ja: "再試行" },
    empty: { ko: "글이 없습니다.", en: "No posts yet.", zh: "暂无帖子。", ja: "投稿はありません。" },
    notfound: { ko: "글을 찾을 수 없습니다.", en: "Post not found.", zh: "找不到该帖子。", ja: "投稿が見つかりません。" },
    ongoing: { ko: "진행중", en: "Ongoing", zh: "进行中", ja: "開催中" },
    upcoming: { ko: "예정", en: "Upcoming", zh: "即将开始", ja: "予定" },
    ended: { ko: "종료", en: "Ended", zh: "已结束", ja: "終了" },
    pinned: { ko: "고정", en: "Pinned", zh: "置顶", ja: "固定" },
    period: { ko: "기간", en: "Period", zh: "期间", ja: "期間" },
  };
  function lang() { return h.getAttribute("data-lang") || "en"; }
  function t(k) { return T[k][lang()] || T[k].en; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function day(iso) { return String(iso || "").slice(0, 10).replace(/-/g, "."); }
  function periodText(e) { return e.start || e.end ? day(e.start) + " ~ " + day(e.end) : ""; }

  async function getJson(url) {
    var r = await fetch(url, { cache: "no-cache", credentials: "omit" });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  function stateMsg(text, retry) {
    var s = $("ev-state");
    s.textContent = text || "";
    if (retry) { var b = el("button", "btn", t("retry")); b.addEventListener("click", retry); s.appendChild(document.createTextNode(" ")); s.appendChild(b); }
  }

  // ---------- 목록 ----------
  var all = [], shown = 10, loaded = false, st = { tab: "ongoing", lang: "cur", tag: null };
  function renderList() {
    var today = V.todayKst(Date.now()), L = st.lang === "all" ? "all" : LANG_ATTR[lang()];
    $("ev-lang-cur").textContent = LANG_NAME[LANG_ATTR[lang()]];
    $("ev-total").textContent = String(all.length);
    var tags = $("ev-tags");
    tags.textContent = "";
    V.tagsOf(all).forEach(function (tg) {
      var b = el("button", "ev-chip", "#" + tg);
      b.setAttribute("aria-pressed", String(st.tag === tg));
      b.addEventListener("click", function () { st.tag = st.tag === tg ? null : tg; shown = 10; renderList(); });
      tags.appendChild(b);
    });
    var list = V.view(all, { tab: st.tab, lang: L, tag: st.tag, today: today }), ol = $("ev-list");
    ol.textContent = "";
    list.slice(0, shown).forEach(function (e) {
      var li = el("li", "ev-item"), a = el("a", "ev-link"), head = el("div", "ev-head");
      a.href = "event-post.html?id=" + e.id + "&lang=" + lang();
      if (e.pinned) head.appendChild(el("span", "ev-badge pin", t("pinned")));
      var p = V.phase(e, today);
      if (p) head.appendChild(el("span", "ev-badge " + p, t(p)));
      head.appendChild(el("h2", "ev-title", e.title));
      a.appendChild(head);
      a.appendChild(el("p", "ev-meta", (e.author || "ONE store") + " · " + day(e.publishedAt) + (periodText(e) ? " · " + t("period") + " " + periodText(e) : "")));
      a.appendChild(el("p", "ev-excerpt", e.excerpt));
      if (e.tags.length) a.appendChild(el("p", "ev-chips-inline", e.tags.map(function (x) { return "#" + x; }).join(" ")));
      li.appendChild(a);
      ol.appendChild(li);
    });
    stateMsg(list.length ? "" : t("empty"));
    $("ev-more").hidden = list.length <= shown;
    document.querySelectorAll("#ev-tabs [data-tab]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === st.tab)); });
  }

  async function loadList() {
    stateMsg(t("loading"));
    try { all = V.safeIndex(await getJson(DATA + "index.json")); loaded = true; renderList(); }
    catch (e) { $("ev-list").textContent = ""; stateMsg(t("failed"), loadList); }
  }

  // ---------- 상세 ----------
  async function loadPost() {
    var id = new URLSearchParams(location.search).get("id");
    if (!V.validId(id)) { stateMsg(t("notfound")); return; }
    stateMsg(t("loading"));
    var p;
    try { p = await getJson(DATA + id + ".json"); } catch (e) { stateMsg(t("failed"), loadPost); return; }
    var e = p && V.safeIndex([p])[0];
    if (!e) { stateMsg(t("notfound")); return; }
    $("ev-title").textContent = e.title;
    document.title = e.title + " · ONEstore";
    $("ev-meta").textContent = (e.author || "ONE store") + " · " + day(e.publishedAt);
    $("ev-period").textContent = periodText(e) ? t("period") + " " + periodText(e) : "";
    var chips = $("ev-chips");
    chips.textContent = "";
    e.tags.forEach(function (x) { chips.appendChild(el("span", "ev-chip", "#" + x)); });
    $("ev-body").innerHTML = sanitize(typeof p.html === "string" ? p.html : "");
    // lang 속성을 붙이면 style.css 의 언어 숨김 규칙이 화면 언어와 다른 글 본문을 가린다 → data-post-lang
    if (e.lang) $("ev-body").setAttribute("data-post-lang", e.lang);
    $("ev-post").hidden = false;
    stateMsg("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.classList.contains("ev-detail")) { loadPost(); return; }
    document.querySelectorAll("#ev-tabs [data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { st.tab = b.getAttribute("data-tab"); shown = 10; renderList(); });
    });
    $("ev-lang").addEventListener("change", function (ev) { st.lang = ev.target.value; shown = 10; renderList(); });
    $("ev-more").addEventListener("click", function () { shown += 10; renderList(); });
    new MutationObserver(function () { if (loaded) renderList(); }).observe(h, { attributes: true, attributeFilter: ["data-lang"] });
    loadList();
  });
})();

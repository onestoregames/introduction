// 공개 이벤트 목록의 순수 함수(브라우저 window.EventView, node 테스트).
(function (root) {
  "use strict";
  var DEFAULT_TAGS = ["페이백", "쿠폰", "프로모션", "공지"];
  var ID_RE = /^\d{8}-[a-z0-9]{6}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function todayKst(ms) { return new Date(ms + 9 * 3600000).toISOString().slice(0, 10); }
  function validId(id) { return ID_RE.test(String(id || "")); }
  function str(v) { return typeof v === "string" ? v : ""; }

  // 네트워크에서 온 목록은 신뢰하지 않는다: 형식이 맞는 항목만, 필드는 문자열·배열로 고정
  function safeIndex(list) {
    return (Array.isArray(list) ? list : []).filter(function (e) { return e && validId(e.id); }).map(function (e) {
      return { id: e.id, lang: str(e.lang), title: str(e.title), excerpt: str(e.excerpt), author: str(e.author),
        tags: Array.isArray(e.tags) ? e.tags.filter(function (t) { return typeof t === "string"; }) : [],
        start: DATE_RE.test(str(e.start)) ? e.start : "", end: DATE_RE.test(str(e.end)) ? e.end : "",
        pinned: e.pinned === true, publishedAt: str(e.publishedAt) };
    });
  }

  function phase(e, today) {
    if (!e.start && !e.end) return null;
    if (e.start && today < e.start) return "upcoming";
    if (e.end && today > e.end) return "ended";
    return "ongoing";
  }

  // 순서(2026-12-14) = 고정 글 먼저 → 이벤트 시작일 최신순(시작일 없으면 공개일) → 같으면 늦게 쓴(공개된) 글이 위.
  // 작성 페이지 목록(model.js displayOrder)과 같은 규칙. publishedAt 은 모두 +09:00 이라 문자열 비교로 충분하다.
  function sortKey(e) { return e.start || e.publishedAt.slice(0, 10); }
  function view(index, o) {
    return index.filter(function (e) {
      if (o.lang !== "all" && e.lang !== o.lang) return false;
      if (o.tag && e.tags.indexOf(o.tag) < 0) return false;
      var p = phase(e, o.today);
      if (o.tab === "ongoing") return p === "ongoing";
      if (o.tab === "ended") return p === "ended";
      return true;
    }).sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      var ka = sortKey(a), kb = sortKey(b);
      if (ka !== kb) return ka < kb ? 1 : -1;
      return a.publishedAt === b.publishedAt ? 0 : a.publishedAt < b.publishedAt ? 1 : -1;
    });
  }

  function tagsOf(index) {
    var out = DEFAULT_TAGS.slice();
    index.forEach(function (e) { e.tags.forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); }); });
    return out;
  }

  var api = { todayKst: todayKst, validId: validId, safeIndex: safeIndex, phase: phase, view: view, tagsOf: tagsOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EventView = api;
})(typeof window !== "undefined" ? window : globalThis);

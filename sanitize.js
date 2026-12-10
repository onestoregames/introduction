// 이벤트 본문 정화 규칙. 작성 페이지(edit)와 공개 화면(introduction)이 같은 파일을 쓴다.
// 원본: 35_event-notice/shared/sanitize.js — 복사본(edit/js, introduction src)은 직접 고치지 않는다(build/sync_shared.py).
(function (root) {
  "use strict";
  var TAGS = ["p", "br", "b", "strong", "i", "em", "u", "h2", "h3", "ul", "ol", "li", "blockquote", "a", "img", "span"];
  var COLORS = ["c-brand", "c-black", "c-gray", "c-red", "c-orange", "c-green", "c-blue", "c-pink"];
  var SIZES = ["fs-s", "fs-m", "fs-l", "fs-xl"];
  var IMG_RE = /^https:\/\/onestoregames\.github\.io\/event\/img\/\d{8}-[a-z0-9]{6}\/\d{1,3}\.(jpg|webp)$/;
  var HREF_RE = /^(https?:\/\/[^\s/]|mailto:[^\s])/i;

  // "c-red c-blue fs-l evil" → "c-blue fs-l" (종류별 마지막 1개)
  function cleanClass(value) {
    var color = null, size = null;
    String(value || "").split(/\s+/).forEach(function (c) {
      if (COLORS.indexOf(c) >= 0) color = c;
      else if (SIZES.indexOf(c) >= 0) size = c;
    });
    return [color, size].filter(Boolean).join(" ");
  }

  function makeSanitizer(DOMPurifyFactory) {
    var purify = DOMPurifyFactory(root); // 훅이 다른 DOMPurify 사용처에 새지 않게 인스턴스를 따로 만든다
    purify.addHook("afterSanitizeAttributes", function (node) {
      var tag = node.nodeName.toLowerCase();
      if (tag === "a") {
        if (!HREF_RE.test(node.getAttribute("href") || "")) node.removeAttribute("href");
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      } else {
        node.removeAttribute("href");
        node.removeAttribute("target");
        node.removeAttribute("rel");
      }
      if (tag === "img") {
        if (!IMG_RE.test(node.getAttribute("src") || "")) node.removeAttribute("src");
      } else {
        node.removeAttribute("src");
        node.removeAttribute("alt");
      }
      if (tag === "span") {
        var c = cleanClass(node.getAttribute("class"));
        if (c) node.setAttribute("class", c); else node.removeAttribute("class");
      } else {
        node.removeAttribute("class");
      }
    });
    var CONFIG = {
      ALLOWED_TAGS: TAGS,
      ALLOWED_ATTR: ["href", "src", "alt", "class", "target", "rel"],
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
      ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
      KEEP_CONTENT: true,
      RETURN_DOM_FRAGMENT: true,
    };
    return function sanitize(html) {
      var frag = purify.sanitize(String(html == null ? "" : html), CONFIG);
      Array.prototype.forEach.call(frag.querySelectorAll("img:not([src])"), function (n) { n.remove(); });
      // 문서 밖(DOMPurify 의 DOMParser 문서)에서 직렬화 — 정화된 img 가 페이지 문서로 옮겨지는 순간 브라우저가 src 를 요청한다
      var box = frag.ownerDocument.createElement("div");
      box.appendChild(frag);
      return box.innerHTML;
    };
  }

  var api = { makeSanitizer: makeSanitizer, cleanClass: cleanClass, COLORS: COLORS, SIZES: SIZES, IMG_RE: IMG_RE, HREF_RE: HREF_RE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EventSanitize = api;
})(typeof window !== "undefined" ? window : globalThis);

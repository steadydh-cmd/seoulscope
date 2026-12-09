/* 서울스코프 · 업종별 랜딩 시안 공통 스크립트
   - 시안 안내(네이버·카카오·전화 버튼) 모달
   - 폼 유효성 검사와 접수 확인 패널
   실제 서버 전송은 없습니다. 제작 시 업체 예약 시스템(네이버 예약·카카오 채널·구글 폼)으로 연결합니다. */
(function () {
  "use strict";

  var phoneOK = /^0\d{1,2}-?\d{3,4}-?\d{4}$/;

  function fieldOf(el) {
    return el.closest(".field");
  }

  function setBad(el, on, msg) {
    var f = fieldOf(el);
    if (!f) return;
    f.classList.toggle("is-bad", !!on);
    var err = f.querySelector(".err");
    if (err && msg) err.textContent = msg;
  }

  // ── 시안 안내 모달 ──────────────────────────────────────
  var dialog = document.getElementById("demo-dialog");
  document.querySelectorAll("[data-demo]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (!dialog) return;
      var t = dialog.querySelector("[data-demo-title]");
      var b = dialog.querySelector("[data-demo-body]");
      if (t) t.textContent = btn.getAttribute("data-demo-title") || "안내";
      if (b) b.textContent = btn.getAttribute("data-demo-body") || "";
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
  });
  if (dialog) {
    dialog.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () { dialog.close ? dialog.close() : dialog.removeAttribute("open"); });
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  // ── 폼 ─────────────────────────────────────────────────
  document.querySelectorAll("form[data-demo-form]").forEach(function (form) {
    var confirmBox = form.parentElement.querySelector(".confirm");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;

      form.querySelectorAll(".field").forEach(function (f) { f.classList.remove("is-bad"); });
      var gerr = form.querySelector("[data-group-err]");
      if (gerr) gerr.textContent = "";
      var aerr = form.querySelector("[data-agree-err]");
      if (aerr) aerr.textContent = "";

      // 선택 묶음 (라디오·체크박스)
      form.querySelectorAll("[data-required-group]").forEach(function (group) {
        var any = group.querySelector("input:checked");
        var multi = !!group.querySelector("input[type=checkbox]");
        var gname = group.getAttribute("data-required-group");
        if (!any) {
          var ge = form.querySelector('[data-group-err="' + gname + '"]') || form.querySelector("[data-group-err]");
          if (ge) ge.textContent = multi ? "한 가지 이상 선택해 주세요." : "하나를 선택해 주세요.";
          if (!bad) bad = group.querySelector("input");
        }
      });

      form.querySelectorAll("[required]").forEach(function (el) {
        if (el.type === "radio") return;
        if (el.type === "checkbox" && el.closest("[data-required-group]")) return;
        var v = (el.value || "").trim();
        if (el.type === "checkbox") {
          if (!el.checked) {
            var ae = form.querySelector("[data-agree-err]");
            if (ae) ae.textContent = "동의해 주셔야 신청이 접수됩니다.";
            if (!bad) bad = el;
          }
          return;
        }
        if (!v) {
          setBad(el, true, "필수 항목입니다.");
          if (!bad) bad = el;
        } else if (el.type === "tel" && !phoneOK.test(v.replace(/\s/g, ""))) {
          setBad(el, true, "연락처를 010-0000-0000 형식으로 적어 주세요.");
          if (!bad) bad = el;
        } else {
          setBad(el, false);
        }
      });

      if (bad) {
        bad.focus({ preventScroll: false });
        return;
      }

      // 접수 내용 요약
      if (confirmBox) {
        var rows = confirmBox.querySelector("[data-rows]");
        rows.innerHTML = "";
        var groups = {};
        form.querySelectorAll("input, select, textarea").forEach(function (el) {
          if (!el.name || el.name === "agree" || el.type === "checkbox" || el.type === "hidden") return;
          var label = el.getAttribute("data-label") || el.name;
          var val = el.value;
          if (el.tagName === "SELECT") val = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : val;
          if (val && val.trim()) groups[label] = val.trim();
        });
        var checks = [];
        form.querySelectorAll("input[type=checkbox]:checked").forEach(function (el) {
          if (el.name === "agree") return;
          checks.push(el.type === "checkbox" ? el.value : (el.getAttribute("data-label") || el.value));
        });
        if (checks.length) groups["선택 항목"] = checks.join(", ");

        Object.keys(groups).forEach(function (k) {
          var d = document.createElement("div");
          var dt = document.createElement("dt");
          dt.textContent = k;
          var dd = document.createElement("dd");
          dd.textContent = groups[k];
          d.appendChild(dt);
          d.appendChild(dd);
          rows.appendChild(d);
        });

        form.hidden = true;
        confirmBox.classList.add("is-open");
        confirmBox.setAttribute("tabindex", "-1");
        confirmBox.focus({ preventScroll: true });
        confirmBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      el.addEventListener("input", function () { if (fieldOf(el)) setBad(el, false); });
      el.addEventListener("change", function () { if (fieldOf(el)) setBad(el, false); });
    });

    var again = form.parentElement.querySelector("[data-again]");
    if (again) {
      again.addEventListener("click", function () {
        form.reset();
        form.hidden = false;
        var box = form.parentElement.querySelector(".confirm");
        if (box) box.classList.remove("is-open");
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  });

  // ── 지난 날짜는 선택하지 못하게 ─────────────────────────
  var dateInputs = document.querySelectorAll('input[type="date"][data-min-today]');
  if (dateInputs.length) {
    var t = new Date();
    var iso = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInputs.forEach(function (el) { el.min = iso; });
  }
})();

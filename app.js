/* Family Memory Pack — page behavior.
   The demo runs locally in the browser. The order form only opens a mailto: link. */
(function () {
  "use strict";

  var MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

  /* ---------------- Before / after slider ---------------- */
  var compare = document.getElementById("compare");
  var range = document.getElementById("compare-range");
  var beforeLayer = document.getElementById("layer-before");
  var afterLayer = document.getElementById("layer-after");
  var watermark = afterLayer.querySelector(".watermark");
  var uploadInput = document.getElementById("upload");
  var resetBtn = document.getElementById("reset-sample");
  var statusEl = document.getElementById("upload-status");
  var tagAfter = document.getElementById("tag-after");
  var currentObjectUrl = null;

  function setPos(value) {
    compare.style.setProperty("--pos", value + "%");
  }
  range.addEventListener("input", function () { setPos(range.value); });
  setPos(range.value);

  // Real sample pair: same framing on both sides (see .sample-photo in styles.css)
  var SAMPLE_BEFORE_SRC = "assets/sample-before.jpg";
  var SAMPLE_AFTER_SRC = "assets/sample-after.webp";
  var SAMPLE_RATIO = 1280 / 830;

  function samplePhoto(src, alt) {
    var img = new Image();
    img.className = "sample-photo";
    img.decoding = "async";
    img.src = src;
    img.alt = alt;
    return img;
  }

  function clearLayer(layer) {
    Array.prototype.slice.call(layer.children).forEach(function (child) {
      if (child !== watermark) layer.removeChild(child);
    });
  }

  function showSample() {
    clearLayer(beforeLayer);
    clearLayer(afterLayer);
    beforeLayer.classList.add("is-sample");
    compare.style.setProperty("--ratio", String(SAMPLE_RATIO));

    beforeLayer.appendChild(samplePhoto(SAMPLE_BEFORE_SRC,
      "Sample: a faded black-and-white family photo from 1916"));

    var after = samplePhoto(SAMPLE_AFTER_SRC,
      "The same 1916 family photo after AI restoration and colorization (the AI-restored, colorized version, with a preview watermark)");
    afterLayer.insertBefore(after, watermark);

    if (currentObjectUrl) { URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = null; }
    resetBtn.hidden = true;
    tagAfter.textContent = "After";
    setStatus("Showing the sample portrait.");
  }

  function setStatus(msg, isError) {
    statusEl.textContent = msg;
    statusEl.classList.toggle("is-error", !!isError);
  }

  function showUpload(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      setStatus("That file isn’t an image. Please choose a JPG, PNG, or similar photo file.", true);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setStatus("That image is larger than 25 MB. Please choose a smaller file for this demo.", true);
      return;
    }

    var url = URL.createObjectURL(file);
    var probe = new Image();
    probe.onload = function () {
      if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = url;

      clearLayer(beforeLayer);
      clearLayer(afterLayer);
      beforeLayer.classList.remove("is-sample");

      var ratio = probe.naturalWidth / probe.naturalHeight;
      ratio = Math.min(Math.max(ratio, 0.6), 2.2); // keep extreme shapes usable
      compare.style.setProperty("--ratio", String(ratio));

      var before = new Image();
      before.className = "user-photo";
      before.src = url;
      before.alt = "Your photo, as uploaded";
      beforeLayer.appendChild(before);

      var after = new Image();
      after.className = "user-photo";
      after.src = url;
      after.alt = "";
      after.setAttribute("aria-hidden", "true");
      afterLayer.insertBefore(after, watermark);

      resetBtn.hidden = false;
      tagAfter.textContent = "Simulated preview";
      setStatus("Showing your photo: “" + file.name + "”. It stays on this device. " +
        "Black-and-white photos will gain clarity here but not color — real colorization happens in the full restoration.");
    };
    probe.onerror = function () {
      URL.revokeObjectURL(url);
      setStatus("Sorry, this browser couldn’t open that image. Try a JPG or PNG.", true);
    };
    probe.src = url;
  }

  uploadInput.addEventListener("change", function () {
    showUpload(uploadInput.files && uploadInput.files[0]);
    uploadInput.value = ""; // allow choosing the same file again
  });
  resetBtn.addEventListener("click", showSample);

  showSample();

  /* ---------------- Smooth scroll for hero CTA (respects reduced motion) ---------------- */
  document.querySelectorAll("[data-scroll]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      var target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  /* ---------------- Order form: opens the visitor's email app (mailto). Nothing is stored or sent by this page. ---------------- */
  var CONTACT = "interrage123@gmail.com";
  var form = document.getElementById("order-form");
  var errorEl = document.getElementById("form-error");
  var confirmation = document.getElementById("confirmation");
  var newOrderBtn = document.getElementById("new-order");

  function validate() {
    var problems = [];
    var name = form.elements.name, email = form.elements.email, rights = form.elements.rights;
    [name, email, rights].forEach(function (f) { f.removeAttribute("aria-invalid"); });
    if (!name.value.trim()) { problems.push("your name"); name.setAttribute("aria-invalid", "true"); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      problems.push("a valid email address"); email.setAttribute("aria-invalid", "true");
    }
    if (!rights.checked) {
      problems.push("a tick on the photo rights statement"); rights.setAttribute("aria-invalid", "true");
    }
    return problems;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var problems = validate();
    if (problems.length) {
      errorEl.textContent = "Please add " + problems.join(", ") + ".";
      errorEl.hidden = false;
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }
    errorEl.hidden = true;

    var body = "Name: " + form.elements.name.value.trim() + "\n" +
      "Reply to me at: " + form.elements.email.value.trim() + "\n" +
      "Number of photos: " + form.elements.count.value + "\n" +
      "Style: " + form.elements.style.value + "\n" +
      "Notes: " + (form.elements.notes.value.trim() || "-") + "\n\n" +
      "I have the right to submit the photo(s) I will send. (Photos attached to this email.)";
    var href = "mailto:" + CONTACT +
      "?subject=" + encodeURIComponent("Family Memory Pack \u2014 free preview request") +
      "&body=" + encodeURIComponent(body);

    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
    confirmation.scrollIntoView({ block: "start" });
    window.location.href = href;
  });

  newOrderBtn.addEventListener("click", function () {
    confirmation.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
  /* ---------------- Copy email fallback ---------------- */
  (function () {
    var btn = document.getElementById("copy-email");
    var status = document.getElementById("copy-status");
    if (!btn || !status) return;
    var timer = null;
    btn.addEventListener("click", function () {
      var done = function () {
        status.textContent = "Copied";
        clearTimeout(timer);
        timer = setTimeout(function () { status.textContent = ""; }, 2000);
      };
      // If the clipboard API is unavailable or fails, the address stays visible as text.
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("interrage123@gmail.com").then(done, function () {});
      }
    });
  })();
})();

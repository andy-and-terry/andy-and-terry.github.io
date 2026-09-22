/* Small helpers shared by video-ops.js and art-ops.js for driving a real tool page inside a hidden iframe. */
var BulkCommon = (function () {
  function waitFor(check, timeoutMs, intervalMs) {
    return new Promise(function (resolve, reject) {
      var start = Date.now();
      (function poll() {
        var v;
        try {
          v = check();
        } catch (e) {
          v = undefined;
        }
        if (v) return resolve(v);
        if (Date.now() - start > timeoutMs) return reject(new Error("Timed out waiting."));
        setTimeout(poll, intervalMs || 150);
      })();
    });
  }

  function waitForLoad(iframe, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          reject(new Error("Tool page took too long to load."));
        }
      }, timeoutMs);
      iframe.addEventListener("load", function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve();
      });
    });
  }

  /** Resolves after `n` real animation frames have ticked on the iframe's own timeline. */
  function waitFrames(win, n) {
    return new Promise(function (resolve) {
      var count = 0;
      function step() {
        count++;
        if (count >= n) resolve();
        else win.requestAnimationFrame(step);
      }
      win.requestAnimationFrame(step);
    });
  }

  function createHiddenIframe(src) {
    var iframe = document.createElement("iframe");
    iframe.className = "worker-frame";
    document.body.appendChild(iframe);
    iframe.src = src;
    return iframe;
  }

  /** Resolves once `#id` in `doc` is no longer `display: none` (or immediately if it doesn't exist). */
  function waitForVisible(doc, id, timeoutMs) {
    var el = doc.getElementById(id);
    if (!el) return Promise.resolve();
    return waitFor(
      function () {
        return el.style.display !== "none" ? true : null;
      },
      timeoutMs || 20000,
      100
    );
  }

  /**
   * Injects `file` into the iframe's #file-input as if the user had chosen it.
   * A File constructed in the parent realm fails DataTransferItemList's type-brand
   * check inside the iframe's realm, so the bytes are rebuilt into a File made with
   * the iframe's own File constructor first.
   */
  function setFileInput(iframeWin, iframeDoc, file) {
    return file.arrayBuffer().then(function (buf) {
      var iframeFile = new iframeWin.File([buf], file.name, {
        type: file.type,
        lastModified: file.lastModified,
      });
      var input = iframeDoc.getElementById("file-input");
      var dt = new iframeWin.DataTransfer();
      dt.items.add(iframeFile);
      input.files = dt.files;
      input.dispatchEvent(new iframeWin.Event("change", { bubbles: true }));
    });
  }

  /**
   * Copies each field's value/checked state from the bulk settings panel into the iframe doc.
   * An entry is either an id used on both sides, or a [bulkPanelId, targetPageId] pair for
   * cases where two ops on the same bulk page target pages that happen to reuse an id
   * (e.g. two tools both calling their format picker "format-select").
   */
  function applyFieldOptions(iframeDoc, fieldIds) {
    (fieldIds || []).forEach(function (entry) {
      var srcId = Array.isArray(entry) ? entry[0] : entry;
      var dstId = Array.isArray(entry) ? entry[1] : entry;
      var src = document.getElementById(srcId);
      var dst = iframeDoc.getElementById(dstId);
      if (!src || !dst) return;
      if (dst.type === "checkbox") dst.checked = src.checked;
      else dst.value = src.value;
    });
  }

  /** Trim-style ops need the source's loaded duration before their start/end range sliders can be set. */
  function applyTrimRange(iframeDoc, startSec, durationSec) {
    return waitFor(
      function () {
        var startRange = iframeDoc.getElementById("start-range");
        return startRange && parseFloat(startRange.max) > 0 ? startRange : null;
      },
      20000,
      100
    ).then(function (startRange) {
      var endRange = iframeDoc.getElementById("end-range");
      var clipDuration = parseFloat(startRange.max);
      var start = Math.max(0, Math.min(startSec, clipDuration));
      var end = Math.max(start, Math.min(start + durationSec, clipDuration));
      startRange.value = start;
      endRange.value = end;
    });
  }

  function waitForToolResult(iframeDoc, timeoutMs, onProgress) {
    var outputCard = iframeDoc.getElementById("output-card");
    var errorBanner = iframeDoc.getElementById("error-banner");
    var progressFill = iframeDoc.getElementById("progress-fill");
    var statusLine = iframeDoc.getElementById("status-line");
    return new Promise(function (resolve, reject) {
      var start = Date.now();
      var timer = setInterval(function () {
        if (onProgress) {
          var w = progressFill && progressFill.style.width;
          var frac = w ? parseFloat(w) / 100 : null;
          onProgress(frac, statusLine ? statusLine.textContent : "");
        }
        if (outputCard.classList.contains("visible")) {
          clearInterval(timer);
          resolve();
        } else if (errorBanner && errorBanner.textContent.trim()) {
          clearInterval(timer);
          var logOutput = iframeDoc.getElementById("log-output");
          var logTail = logOutput ? logOutput.textContent.trim().split("\n").slice(-6).join(" | ") : "";
          reject(new Error(errorBanner.textContent.trim() + (logTail ? " (" + logTail + ")" : "")));
        } else if (Date.now() - start > timeoutMs) {
          clearInterval(timer);
          reject(new Error("Timed out waiting for processing to finish."));
        }
      }, 200);
    });
  }

  /**
   * Runs one file through one operation's real tool page inside a hidden iframe.
   * Resolves with { blob, filename }. Shared by ops registries (audio-ops.js, image-ops.js,
   * pdf-ops.js, …) whose target pages follow the common file-input/process-btn/output-card/
   * download-link contract, so the driving logic only has to be written once.
   */
  function runFileTool(op, file, opts, onProgress) {
    var iframe = createHiddenIframe(op.page);

    function cleanup() {
      iframe.remove();
    }

    return waitForLoad(iframe, 20000)
      .then(function () {
        var iframeWin = iframe.contentWindow;
        var iframeDoc = iframe.contentDocument;
        return setFileInput(iframeWin, iframeDoc, file)
          .then(function () {
            // Some tool pages reset fields (e.g. width/height to the file's natural size)
            // once the file finishes loading, right before revealing #controls-card. Wait
            // for that so bulk's own option values aren't clobbered by the page's defaults.
            return waitForVisible(iframeDoc, "controls-card", 20000);
          })
          .then(function () {
            return op.special === "trim"
              ? applyTrimRange(iframeDoc, opts.trimStart, opts.trimDuration)
              : Promise.resolve();
          })
          .then(function () {
            applyFieldOptions(iframeDoc, op.fields);
            iframeDoc.getElementById("process-btn").click();
            return waitForToolResult(iframeDoc, 10 * 60 * 1000, onProgress).then(function () {
              var downloadLink = iframeDoc.getElementById("download-link");
              var href = downloadLink.href;
              var filename = downloadLink.download || "output";
              return iframeWin
                .fetch(href)
                .then(function (r) {
                  return r.blob();
                })
                .then(function (blob) {
                  return { blob: blob, filename: filename };
                });
            });
          });
      })
      .then(
        function (result) {
          cleanup();
          return result;
        },
        function (err) {
          cleanup();
          throw err;
        }
      );
  }

  return {
    waitFor: waitFor,
    waitForLoad: waitForLoad,
    waitFrames: waitFrames,
    waitForVisible: waitForVisible,
    createHiddenIframe: createHiddenIframe,
    runFileTool: runFileTool,
  };
})();

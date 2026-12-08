/*
 * Registry of bulk-friendly operations from the Audio Toolkit (tools/audio/).
 * Each entry points at the *actual* tool page — audio-bulk.js loads it into a
 * hidden iframe per file and drives its real UI (set the file, set a few
 * option fields, click "process", read the result) rather than reimplementing
 * any ffmpeg logic here. Most field ids below match the target page's own
 * element ids exactly; a [bulkPanelId, targetPageId] pair is used instead
 * where two ops in this same bulk page happen to target pages that reuse an
 * id (several audio tools call their format picker "format-select").
 */
var AUDIO_OPS = {
  "volume-normalize": {
    label: "Normalize",
    page: "../audio/volume-normalize.html",
    fields: ["target-range", ["normalize-format-select", "format-select"], ["normalize-bitrate-select", "bitrate-select"]],
  },
  "trim-convert": {
    label: "Trim (keep first N seconds)",
    page: "../audio/trim-convert.html",
    special: "trim",
    fields: [["trim-format-select", "format-select"], ["trim-bitrate-select", "bitrate-select"]],
  },
  "pitch-speed": {
    label: "Pitch / Speed",
    page: "../audio/pitch-speed.html",
    fields: ["speed-range", "pitch-range", ["pitchspeed-format-select", "format-select"], ["pitchspeed-bitrate-select", "bitrate-select"]],
  },
  "silence-remove": {
    label: "Silence Remove",
    page: "../audio/silence-remove.html",
    fields: ["threshold-range", "min-dur-range", "internal-check"],
  },
  "waveform-to-video": {
    label: "Waveform Video",
    page: "../audio/waveform-to-video.html",
    fields: ["resolution-select", "mode-select", "wave-color", "bg-color", "fps-select", "split-channels"],
  },
};

var AudioOpsRunner = { run: BulkCommon.runFileTool };

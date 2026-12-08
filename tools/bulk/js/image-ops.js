/*
 * Registry of bulk-friendly operations from the Image Toolkit (tools/image/).
 * Each entry points at the *actual* tool page — image-bulk.js loads it into a
 * hidden iframe per file and drives its real UI rather than reimplementing any
 * image processing here. Resize/Compress and Convert both call their format
 * picker "format-select" and their quality slider "quality-input" on their own
 * pages, so this bulk page namespaces those two fields per op with a
 * [bulkPanelId, targetPageId] pair to avoid duplicate ids in one document.
 */
var IMAGE_OPS = {
  "resize-compress": {
    label: "Resize / Compress",
    page: "../image/resize-compress.html",
    fields: [
      "width-input",
      "height-input",
      "lock-aspect",
      ["resize-format-select", "format-select"],
      ["resize-quality-input", "quality-input"],
    ],
  },
  convert: {
    label: "Convert",
    page: "../image/convert.html",
    fields: [["convert-format-select", "format-select"], ["convert-quality-input", "quality-input"]],
  },
  "background-remove": {
    label: "Background Remove",
    page: "../image/background-remove.html",
    fields: [],
  },
};

var ImageOpsRunner = { run: BulkCommon.runFileTool };

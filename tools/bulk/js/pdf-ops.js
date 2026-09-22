/*
 * Registry of bulk-friendly operations from the PDF Toolkit (tools/pdf/).
 * Each entry points at the *actual* tool page — pdf-bulk.js loads it into a
 * hidden iframe per file and drives its real UI rather than reimplementing
 * any PDF processing here. Tools that combine several PDFs into one output
 * (Merge) or that rely on interactive per-page thumbnails with no plain
 * form fields (Rotate/Reorder) don't fit the "one file in, one file out"
 * bulk model and are left out, same as the equivalent tools in the Video
 * and Audio toolkits.
 */
var PDF_OPS = {
  compress: {
    label: "Compress",
    page: "../pdf/compress.html",
    fields: ["dpi-input", "quality-input"],
  },
  protect: {
    label: "Add password",
    page: "../pdf/protect.html",
    fields: ["mode-select", "current-password", "new-password"],
  },
};

var PdfOpsRunner = { run: BulkCommon.runFileTool };

const fileInput = document.getElementById("pdfFiles");
const fileList = document.getElementById("fileList");
const status = document.getElementById("status");
const mergeBtn = document.getElementById("mergeBtn");
const downloadBtn = document.getElementById("downloadBtn");
let mergedPdfBlob = null;
let selectedFiles = [];

fileInput.addEventListener("change", () => {
  const newFiles = Array.from(fileInput.files);
  if (newFiles.length === 0) return;

  selectedFiles = selectedFiles.concat(newFiles);
  fileInput.value = "";
  renderFileList(selectedFiles);
  clearStatus();
});

mergeBtn.addEventListener("click", async () => {
  const files = selectedFiles;

  if (files.length === 0) {
    renderStatus("Selecciona al menos un PDF antes de unir.", "error");
    return;
  }

  if (files.length > 30) {
    renderStatus("Máximo 30 PDFs permitidos.", "error");
    return;
  }

  renderStatus("Procesando archivos, espera por favor...", "success");
  mergeBtn.disabled = true;

  try {
    const mergedPdf = await PDFLib.PDFDocument.create();

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const pdf = await PDFLib.PDFDocument.load(uint8Array, { ignoreEncryption: true });
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    const mergedPdfBytes = await mergedPdf.save();
    mergedPdfBlob = new Blob([mergedPdfBytes], { type: "application/pdf" });
    downloadBtn.disabled = false;
    renderStatus(`PDF unido correctamente (${files.length} archivo(s)).`, "success");
  } catch (error) {
    console.error(error);
    renderStatus(`Error al unir PDFs: ${error.message || error}`, "error");
  } finally {
    mergeBtn.disabled = false;
  }
});

downloadBtn.addEventListener("click", () => {
  if (!mergedPdfBlob) {
    renderStatus("No hay un PDF unido para descargar.", "error");
    return;
  }

  const url = URL.createObjectURL(mergedPdfBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "PDF_unido.pdf";
  anchor.click();
  URL.revokeObjectURL(url);
  renderStatus("Descarga iniciada.", "success");
});

function renderFileList(files) {
  if (files.length === 0) {
    fileList.innerHTML = '<p class="empty">No hay archivos seleccionados.</p>';
    return;
  }

  const items = Array.from(files).map((file, index) => {
    return `
      <div class="file-item" data-index="${index}">
        <div>
          <div class="file-name">PDF ${index + 1}: ${escapeHtml(file.name)}</div>
          <div class="file-size">${formatSize(file.size)}</div>
        </div>
        <button type="button" class="remove-file" data-index="${index}">Eliminar</button>
      </div>`;
  });

  fileList.innerHTML = items.join("");
}

function renderStatus(message, type) {
  status.textContent = message;
  status.className = `status ${type}`;
}

function clearStatus() {
  status.textContent = "";
  status.className = "status";
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} bytes`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

fileList.addEventListener("click", (event) => {
  const button = event.target.closest(".remove-file");
  if (!button) return;

  const index = Number(button.dataset.index);
  selectedFiles.splice(index, 1);
  renderFileList(selectedFiles);
  clearStatus();
});

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return String(text).replace(/[&<>"']/g, (char) => map[char]);
}

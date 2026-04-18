const fileInput = document.getElementById("pdfFiles");
const fileList = document.getElementById("fileList");
const status = document.getElementById("status");
const mergeBtn = document.getElementById("mergeBtn");
const downloadBtn = document.getElementById("downloadBtn");
let compressedPdfBlob = null;
let selectedFile = null;

fileInput.addEventListener("change", () => {
  const files = Array.from(fileInput.files);
  if (files.length === 0) return;

  const file = files[0];
  if (!file.type.includes('pdf')) {
    renderStatus("Por favor selecciona un archivo PDF válido.", "error");
    return;
  }

  selectedFile = file;
  fileInput.value = "";
  renderFileList([selectedFile]);
  clearStatus();
});

mergeBtn.addEventListener("click", async () => {
  if (!selectedFile) {
    renderStatus("Selecciona un PDF antes de comprimir.", "error");
    return;
  }

  renderStatus("Comprimiendo PDF (esto puede tardar)...", "success");
  mergeBtn.disabled = true;

  try {
    const arrayBuffer = await selectedFile.arrayBuffer();
    
    const { PDFDocument, PDFImage } = window.PDFLib;
    
    // Cargar PDF original
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    
    // Aplicar compresión agresiva de imágenes
    const images = pdfDoc.context.enumerateIndirectObjects();
    for (const obj of images) {
      try {
        if (obj instanceof PDFImage) {
          // Comprimir imagen
          obj.compress();
        }
      } catch (e) {
        // Ignorar errores en imágenes individuales
      }
    }
    
    // Crear nuevo PDF y copiar páginas
    const newPdf = await PDFDocument.create();
    const copiedPages = await newPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
    for (const copiedPage of copiedPages) {
      newPdf.addPage(copiedPage);
    }
    
    // Guardar con máxima compresión
    const compressedPdfBytes = await newPdf.save({ useObjectStreams: true });
    compressedPdfBlob = new Blob([compressedPdfBytes], { type: "application/pdf" });
    downloadBtn.disabled = false;
    
    const originalSize = selectedFile.size;
    const compressedSize = compressedPdfBytes.length;
    const compressionPercent = (((originalSize - compressedSize) / originalSize) * 100).toFixed(1);
    
    renderStatus(`✓ PDF comprimido correctamente (${pdfDoc.getPageCount()} página(s)). Reducción: ${compressionPercent}%`, "success");
  } catch (error) {
    console.error("Error general:", error);
    renderStatus(`Error al comprimir PDF: ${error.message || "Error desconocido"}`, "error");
  } finally {
    mergeBtn.disabled = false;
  }
});


downloadBtn.addEventListener("click", () => {
  if (!compressedPdfBlob) {
    renderStatus("No hay un PDF comprimido para descargar.", "error");
    return;
  }

  const url = URL.createObjectURL(compressedPdfBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "PDF_comprimido.pdf";
  anchor.click();
  URL.revokeObjectURL(url);
  renderStatus("✓ Descarga iniciada.", "success");
});

function renderFileList(files) {
  if (files.length === 0) {
    fileList.innerHTML = '<p class="empty">No hay archivo seleccionado.</p>';
    return;
  }

  const file = files[0];
  const item = `
    <div class="file-item">
      <div>
        <div class="file-name">${escapeHtml(file.name)}</div>
        <div class="file-size">${formatSize(file.size)}</div>
      </div>
      <button type="button" class="remove-file">Eliminar</button>
    </div>`;

  fileList.innerHTML = item;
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

  selectedFile = null;
  renderFileList([]);
  clearStatus();
  downloadBtn.disabled = true;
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

// Funcionalidad del overlay del caballo
document.addEventListener("DOMContentLoaded", () => {
  const caballoOverlay = document.getElementById("caballoOverlay");
  const cerrarCaballo = document.getElementById("cerrarCaballo");
  const unirPdfLink = document.querySelector(".unir-pdf-link");
  const galopeAudio = document.getElementById("galopeAudio");

  // Función para cerrar el overlay
  const cerrarOverlay = () => {
    caballoOverlay.style.display = "none";
    galopeAudio.pause();
  };

  // Cerrar overlay al hacer clic en el botón X
  cerrarCaballo.addEventListener("click", cerrarOverlay);

  // Cerrar overlay al hacer clic en la frase "HAZ CLICK AQUI PARA UNIR EL PDF"
  unirPdfLink.addEventListener("click", cerrarOverlay);

  // También permitir cerrar haciendo clic fuera de la imagen
  caballoOverlay.addEventListener("click", (event) => {
    if (event.target === caballoOverlay) {
      cerrarOverlay();
    }
  });

  // Iniciar reproducción del audio (algunos navegadores requieren interacción del usuario)
  // El audio ya tiene autoplay, pero por si acaso
  galopeAudio.play().catch(error => {
    console.log("Audio autoplay bloqueado por el navegador:", error);
  });
});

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

  const validFiles = newFiles.filter(file => {
    if (!file.type.includes('pdf')) {
      console.warn(`${file.name} no es un PDF válido`);
      return false;
    }
    return true;
  });

  if (validFiles.length === 0) {
    renderStatus("Por favor selecciona solo archivos PDF.", "error");
    return;
  }

  selectedFiles = selectedFiles.concat(validFiles);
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

  renderStatus("Procesando archivos (esto puede tardar)...", "success");
  mergeBtn.disabled = true;

  try {
    const { jsPDF } = window.jspdf;
    const mergedPdf = new jsPDF();
    let firstPage = true;
    let totalPages = 0;

    // Procesar cada PDF
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        
        // Cargar PDF con pdfjs
        const pdf = await pdfjsLib.getDocument({
          data: uint8Array,
          cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
          cMapPacked: true,
        }).promise;

        const numPages = pdf.numPages;
        console.log(`${file.name}: ${numPages} página(s)`);

        // Renderizar cada página
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          try {
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 1.5 });
            
            // Crear canvas
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            
            // Renderizar página
            await page.render({
              canvasContext: context,
              viewport: viewport
            }).promise;
            
            // Convertir canvas a imagen
            const imgData = canvas.toDataURL('image/jpeg', 0.9);
            const imgWidth = viewport.width / 4;
            const imgHeight = viewport.height / 4;
            
            // Agregar a PDF
            if (!firstPage) {
              mergedPdf.addPage([imgWidth, imgHeight]);
            }
            mergedPdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
            firstPage = false;
            totalPages++;
            
          } catch (pageError) {
            console.warn(`No se pudo procesar página ${pageNum} de ${file.name}:`, pageError);
          }
        }

      } catch (fileError) {
        console.error(`Error procesando ${file.name}:`, fileError);
        renderStatus(`⚠️ No se pudo procesar ${file.name}, continuando...`, "error");
        continue;
      }
    }

    if (totalPages === 0) {
      renderStatus("Error: No se pudieron procesar los PDFs. Verifica que sean válidos.", "error");
      mergeBtn.disabled = false;
      return;
    }

    // Guardar PDF
    mergedPdfBlob = new Blob([mergedPdf.output('arraybuffer')], { type: "application/pdf" });
    downloadBtn.disabled = false;
    renderStatus(`✓ PDF unido correctamente (${files.length} archivo(s), ${totalPages} página(s)).`, "success");
  } catch (error) {
    console.error("Error general:", error);
    renderStatus(`Error al unir PDFs: ${error.message || "Error desconocido"}`, "error");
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
  renderStatus("✓ Descarga iniciada.", "success");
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

  if (selectedFiles.length === 0) {
    downloadBtn.disabled = true;
  }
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

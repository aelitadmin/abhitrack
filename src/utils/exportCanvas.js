const PDF_PAGE_WIDTH = 595.28;
const PDF_PAGE_HEIGHT = 841.89;

const canvasToJpegBytes = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Could not encode the page image for PDF export."));
          return;
        }

        try {
          resolve(new Uint8Array(await blob.arrayBuffer()));
        } catch (error) {
          reject(error);
        }
      },
      "image/jpeg",
      0.94,
    );
  });

const saveCanvasAsPdf = async (canvas, filename) => {
  if (!canvas.width || !canvas.height) {
    throw new Error("The page image is empty.");
  }

  const maxSliceHeight = Math.floor(
    (canvas.width * PDF_PAGE_HEIGHT) / PDF_PAGE_WIDTH,
  );
  const pages = [];

  for (let y = 0; y < canvas.height; y += maxSliceHeight) {
    const height = Math.min(maxSliceHeight, canvas.height - y);
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = height;

    const context = pageCanvas.getContext("2d");
    if (!context) {
      throw new Error("Could not prepare a page for PDF export.");
    }

    context.drawImage(
      canvas,
      0,
      y,
      canvas.width,
      height,
      0,
      0,
      canvas.width,
      height,
    );
    pages.push({
      height,
      imageBytes: await canvasToJpegBytes(pageCanvas),
    });
  }

  const objectCount = 2 + pages.length * 3;
  const offsets = new Array(objectCount + 1).fill(0);
  const chunks = [];
  let byteLength = 0;
  const encoder = new TextEncoder();

  const addBytes = (bytes) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const addText = (text) => addBytes(encoder.encode(text));
  const addObject = (number, parts) => {
    offsets[number] = byteLength;
    addText(`${number} 0 obj\n`);
    parts.forEach((part) =>
      typeof part === "string" ? addText(part) : addBytes(part),
    );
    addText("\nendobj\n");
  };

  addText("%PDF-1.4\n");
  addObject(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);

  const pageObjectNumbers = pages.map((_, index) => 3 + index * 3);
  addObject(2, [
    `<< /Type /Pages /Kids [${pageObjectNumbers
      .map((number) => `${number} 0 R`)
      .join(" ")}] /Count ${pages.length} >>`,
  ]);

  pages.forEach(({ height, imageBytes }, index) => {
    const pageObject = pageObjectNumbers[index];
    const contentObject = pageObject + 1;
    const imageObject = pageObject + 2;
    const pageHeight = (PDF_PAGE_WIDTH * height) / canvas.width;

    addObject(pageObject, [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_WIDTH} ${pageHeight}] /Resources << /XObject << /Im0 ${imageObject} 0 R >> >> /Contents ${contentObject} 0 R >>`,
    ]);
    const content = `q\n${PDF_PAGE_WIDTH} 0 0 ${pageHeight} 0 0 cm\n/Im0 Do\nQ`;
    addObject(contentObject, [
      `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`,
    ]);
    addObject(imageObject, [
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`,
      imageBytes,
      "\nendstream",
    ]);
  });

  const crossReferenceOffset = byteLength;
  addText(`xref\n0 ${objectCount + 1}\n`);
  addText("0000000000 65535 f \n");
  for (let number = 1; number <= objectCount; number += 1) {
    addText(`${String(offsets[number]).padStart(10, "0")} 00000 n \n`);
  }
  addText(
    `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${crossReferenceOffset}\n%%EOF`,
  );

  const url = URL.createObjectURL(
    new Blob(chunks, { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const downloadCanvas = async (canvas, filename, format) => {
  if (format === "pdf") {
    await saveCanvasAsPdf(canvas, filename);
    return;
  }

  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
};

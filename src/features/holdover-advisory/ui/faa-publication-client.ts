let publicationPromise: Promise<ArrayBuffer> | null = null;

export async function loadFaaPublication(): Promise<ArrayBuffer> {
  if (!publicationPromise) {
    publicationPromise = fetch("/api/holdover/faa-publication").then(async (response) => {
      if (!response.ok) {
        publicationPromise = null;
        throw new Error("The FAA publication could not be loaded.");
      }
      return response.arrayBuffer();
    });
  }
  return publicationPromise;
}

export async function openFaaPublication() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const data = await loadFaaPublication();
  return pdfjs.getDocument({ data: data.slice(0) }).promise;
}

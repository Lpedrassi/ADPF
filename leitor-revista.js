// leitor-revista.js - leitor de revistas, página a página, sem download do arquivo inteiro.
// Dois modos: páginas em imagem (WebP, cada uma no Drive, carregadas uma a uma) e PDF (PDF.js, mais antigo).
// Nos dois casos o conteúdo é desenhado em canvas: o aluno não recebe um link do arquivo.

import { googleApiKey } from "./google-config.js";

const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174";
let pdfjsCarregado = null;

// Carrega a biblioteca PDF.js só quando precisa
function carregarPdfJs() {
  if (pdfjsCarregado) return pdfjsCarregado;
  pdfjsCarregado = new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }
    const script = document.createElement("script");
    script.src = `${PDFJS_CDN}/pdf.min.js`;
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN}/pdf.worker.min.js`;
      resolve(window.pdfjsLib);
    };
    script.onerror = () => {
      pdfjsCarregado = null;
      reject(new Error("Não foi possível carregar o leitor de PDF."));
    };
    document.head.appendChild(script);
  });
  return pdfjsCarregado;
}

// Capa da revista: primeira página do PDF como imagem pequena (data URL JPEG, ~240 px de largura).
export async function gerarCapaDoPdf(bytes, larguraMaxima = 240) {
  const lib = await carregarPdfJs();
  const pdf = await lib.getDocument({ data: bytes }).promise;
  const pagina = await pdf.getPage(1);
  const escala = larguraMaxima / pagina.getViewport({ scale: 1 }).width;
  const viewport = pagina.getViewport({ scale: escala });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await pagina.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.8);
}

// Páginas do PDF como imagens WebP (uma Blob por página), para enviar ao Drive
export async function gerarPaginasDoPdf(bytes, larguraMaxima = 1200) {
  const lib = await carregarPdfJs();
  const pdf = await lib.getDocument({ data: bytes }).promise;
  const blobs = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const escala = larguraMaxima / pagina.getViewport({ scale: 1 }).width;
    const viewport = pagina.getViewport({ scale: escala });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await pagina.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/webp", 0.82));
    if (!blob) throw new Error("Este navegador não conseguiu gerar a imagem da página.");
    blobs.push(blob);
    pagina.cleanup();
  }
  pdf.destroy();
  return blobs;
}

// Baixa os bytes do PDF da Google Drive (arquivo com acesso por link)
export async function baixarRevistaDoDrive(driveFileId) {
  if (!googleApiKey) throw new Error("O leitor de revistas ainda não está configurado.");
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media&key=${encodeURIComponent(googleApiKey)}`;
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error("Não foi possível abrir a revista agora.");
  return resposta.arrayBuffer();
}

// Baixa uma página em imagem da Drive (cada página é um arquivo)
async function baixarPaginaDoDrive(driveFileId) {
  if (!googleApiKey) throw new Error("O leitor de revistas ainda não está configurado.");
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media&key=${encodeURIComponent(googleApiKey)}`;
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error("Não foi possível abrir a página agora.");
  return createImageBitmap(await resposta.blob());
}

// Cria um leitor ligado aos elementos da tela.
// abrir(bytes) lê um PDF; abrirPaginas(ids) lê páginas em imagem (uma a uma, com cache).
export function criarLeitor({ area, canvas, status, paginaInfo, btnAnterior, btnProxima }) {
  let modo = null; // "pdf" ou "paginas"
  let pdf = null;
  let idsPaginas = [];
  let cachePaginas = new Map();
  let pagina = 1;
  let vez = 0; // evita desenhar uma página antiga depois de outra já pedida

  function total() {
    return modo === "paginas" ? idsPaginas.length : (pdf ? pdf.numPages : 0);
  }

  function ajustarCanvas(largura, altura) {
    const densidade = window.devicePixelRatio || 1;
    canvas.width = Math.floor(largura * densidade);
    canvas.height = Math.floor(altura * densidade);
    canvas.style.width = `${Math.floor(largura)}px`;
    canvas.style.height = `${Math.floor(altura)}px`;
    return densidade;
  }

  async function desenharPdf(numero) {
    const page = await pdf.getPage(numero);
    const densidade = window.devicePixelRatio || 1;
    const vistaBase = page.getViewport({ scale: 1 });
    const largura = Math.max(200, area.clientWidth - 16);
    const escala = largura / vistaBase.width;
    const vista = page.getViewport({ scale: escala * densidade });
    canvas.width = Math.floor(vista.width);
    canvas.height = Math.floor(vista.height);
    canvas.style.width = `${Math.floor(vista.width / densidade)}px`;
    canvas.style.height = `${Math.floor(vista.height / densidade)}px`;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: vista }).promise;
  }

  async function bitmapDaPagina(indice) {
    if (!cachePaginas.has(indice)) cachePaginas.set(indice, baixarPaginaDoDrive(idsPaginas[indice]));
    return cachePaginas.get(indice);
  }

  function desenharImagem(bitmap) {
    const largura = Math.max(200, area.clientWidth - 16);
    const altura = bitmap.height * (largura / bitmap.width);
    const densidade = ajustarCanvas(largura, altura);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return densidade;
  }

  async function mostrarPagina(numero) {
    const n = total();
    if (!n) return;
    pagina = Math.min(Math.max(1, numero), n);
    const minha = ++vez;
    status.textContent = modo === "paginas" ? "Carregando página..." : "";
    try {
      if (modo === "paginas") {
        const bitmap = await bitmapDaPagina(pagina - 1);
        if (minha !== vez) return;
        desenharImagem(bitmap);
        // Já deixa a próxima página pronta
        if (pagina < n) bitmapDaPagina(pagina).catch(() => {});
      } else {
        await desenharPdf(pagina);
        if (minha !== vez) return;
      }
      status.textContent = "";
      paginaInfo.textContent = `Página ${pagina} de ${n}`;
      btnAnterior.disabled = pagina <= 1;
      btnProxima.disabled = pagina >= n;
    } catch (err) {
      if (minha === vez) status.textContent = err.message || "Não foi possível mostrar a página.";
    }
  }

  // paginaInicial: página cadastrada para a lição (Gerenciar Lições); padrão, a primeira
  async function abrir(bytes, paginaInicial = 1) {
    limpar();
    status.textContent = "Carregando revista...";
    const lib = await carregarPdfJs();
    pdf = await lib.getDocument({ data: bytes }).promise;
    modo = "pdf";
    await mostrarPagina(paginaInicial);
  }

  async function abrirPaginas(ids, paginaInicial = 1) {
    limpar();
    idsPaginas = ids;
    modo = "paginas";
    await mostrarPagina(paginaInicial);
  }

  function limpar() {
    if (pdf) pdf.destroy();
    pdf = null;
    idsPaginas = [];
    cachePaginas.forEach((p) => p.then((b) => b.close()).catch(() => {}));
    cachePaginas = new Map();
    modo = null;
  }

  function fechar() {
    limpar();
    pagina = 1;
    vez++;
    canvas.width = 0;
    canvas.height = 0;
    status.textContent = "";
    paginaInfo.textContent = "";
  }

  btnAnterior.addEventListener("click", () => mostrarPagina(pagina - 1));
  btnProxima.addEventListener("click", () => mostrarPagina(pagina + 1));

  let redimensionando = null;
  window.addEventListener("resize", () => {
    clearTimeout(redimensionando);
    redimensionando = setTimeout(() => mostrarPagina(pagina), 200);
  });

  return { abrir, abrirPaginas, fechar };
}

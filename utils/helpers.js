// utils/helpers.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

// Variáveis globais de controle
let cancelRequested = false;
let activeBrowsers = [];
let showBrowser = false;
let silenciarLogTerminal = false;

function setShowBrowser(v) { showBrowser = !!v; }
function getShowBrowser() { return showBrowser; }

function setSilenciarLogTerminal(v) { silenciarLogTerminal = !!v; }
function getSilenciarLogTerminal() { return silenciarLogTerminal; }

function setCancelRequested(value) {
  cancelRequested = value;
}

function getCancelRequested() {
  return cancelRequested;
}

function checkCancel() {
  if (cancelRequested) {
    throw new Error('EXECUCAO_CANCELADA');
  }
}

function log(msg) {
  if (silenciarLogTerminal) return;
  console.log(`[SERVER] ${new Date().toISOString()} - ${msg}`);
}

function normalizarMatricula(v) {
  return String(v || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '').padStart(8, '0');
}

async function clicarNoFrame(page, selector, porTexto = false, timeout = 8000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeout) {
    const frames = page.frames();
    for (const frame of frames) {
      try {
        const elemento = porTexto ? frame.locator(`text="${selector}"`) : frame.locator(selector);
        if (await elemento.count() > 0) {
          await elemento.first().scrollIntoViewIfNeeded().catch(() => { });
          await page.waitForTimeout(300);
          await elemento.first().dispatchEvent('click');
          return true;
        }
      } catch (e) { }
    }
    await page.waitForTimeout(300);
  }
  return false;
}

async function abrirBrowser(PASTA_RAIZ) {
  const chromePath = path.join(PASTA_RAIZ, 'chrome-win', 'chrome.exe');
  const options = {
    headless: !showBrowser,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--window-size=1920,1080'
    ]
  };
  if (fs.existsSync(chromePath)) {
    options.executablePath = chromePath;
  } else {
    options.channel = 'chrome';
  }
  const browser = await chromium.launch(options);
  activeBrowsers.push(browser);
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    acceptDownloads: true
  });
  const page = await context.newPage();
  await page.setExtraHTTPHeaders({
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  return { browser, context, page };
}

async function fecharTodosBrowsers() {
  for (const b of activeBrowsers) {
    try { await b.close(); } catch (_) { }
  }
  activeBrowsers = [];
}

async function copiarPasta(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copiarPasta(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function garantirChromium(PASTA_RAIZ) {
  const chromePath = path.join(PASTA_RAIZ, 'chrome-win', 'chrome.exe');
  if (fs.existsSync(chromePath)) {
    console.log('[Chromium] Executável encontrado em chrome-win.');
    return true;
  }

  console.log('[Chromium] Executável não encontrado. Baixando Chromium via Playwright...');

  try {
    await execAsync('npx playwright install chromium', { cwd: PASTA_RAIZ });

    const home = process.env.USERPROFILE || process.env.HOME;
    const cacheDir = path.join(home, 'AppData', 'Local', 'ms-playwright');
    if (!fs.existsSync(cacheDir)) {
      throw new Error('Não foi possível localizar o cache do Playwright.');
    }

    const folders = fs.readdirSync(cacheDir).filter(f => f.startsWith('chromium-'));
    if (folders.length === 0) throw new Error('Pasta do Chromium não encontrada no cache.');
    const chromiumFolder = path.join(cacheDir, folders[0]);
    console.log(`[Chromium] Pasta encontrada: ${chromiumFolder}`);

    let chromeExePath = null;
    function procurarArquivo(dir, nomeArquivo) {
      const files = fs.readdirSync(dir, { withFileTypes: true });
      for (const file of files) {
        const fullPath = path.join(dir, file.name);
        if (file.isDirectory()) {
          const encontrado = procurarArquivo(fullPath, nomeArquivo);
          if (encontrado) return encontrado;
        } else if (file.name === nomeArquivo) {
          return fullPath;
        }
      }
      return null;
    }
    chromeExePath = procurarArquivo(chromiumFolder, 'chrome.exe');
    if (!chromeExePath) {
      throw new Error('Arquivo chrome.exe não encontrado dentro da pasta do Chromium.');
    }

    const srcChromeDir = path.dirname(chromeExePath);
    const destDir = path.join(PASTA_RAIZ, 'chrome-win');
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

    await copiarPasta(srcChromeDir, destDir);

    console.log('[Chromium] Copiado com sucesso para chrome-win/chrome.exe');
    return true;
  } catch (error) {
    console.error('[Chromium] Erro ao baixar/copiar:', error.message);
    throw new Error('Falha ao configurar o Chromium. Verifique sua conexão e tente novamente.');
  }
}

module.exports = {
  setCancelRequested,
  getCancelRequested,
  checkCancel,
  log,
  normalizarMatricula,
  clicarNoFrame,
  abrirBrowser,
  fecharTodosBrowsers,
  garantirChromium,
  setShowBrowser,
  getShowBrowser,
  setSilenciarLogTerminal,
  getSilenciarLogTerminal
};
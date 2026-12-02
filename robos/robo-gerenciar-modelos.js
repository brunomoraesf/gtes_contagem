const {
  checkCancel,
  log,
  clicarNoFrame,
  abrirBrowser
} = require('../utils/helpers');
const { loginSIGRH } = require('../utils/login');

const MODELOS_OBRIGATORIOS = [
  'sw_cadastro',
  'sw_inclui_averbacoes',
  'sw_exclui_averbacoes',
  'sw_afastamentos',
  'sw_reversao_aposentadoria',
  'sw_lotacoes',
  'sw_descricao_lotacoes_testes'
];

async function listarModelosDisponiveis(page) {
  for (const frame of page.frames()) {
    try {
      const tabela = await frame.$('#ctl00_ConteudoGrid_dgQuerys');
      if (!tabela) continue;

      const nomes = await frame.$$eval('#ctl00_ConteudoGrid_dgQuerys tr a', links =>
        links.map(a => (a.textContent || '').trim()).filter(Boolean)
      );

      if (nomes.length > 0) {
        return Array.from(new Set(nomes));
      }
    } catch (_) { }
  }
  return [];
}

async function executarGerenciamentoModelos(orgao, matricula, senha, onProgress) {
  let browserInstance = null;

  const setProg = (pct, msg) => {
    if (typeof onProgress === 'function') {
      onProgress(Math.min(100, Math.max(0, Math.round(pct))), msg);
    }
  };

  try {
    setProg(5, '🌐 Iniciando navegador...');
    const { browser, page } = await abrirBrowser(process.cwd());
    browserInstance = browser;

    checkCancel();
    await loginSIGRH(page, orgao, matricula, senha, onProgress);
    setProg(35, '🔐 Acessando SIGRH Web...');
    checkCancel();

    setProg(45, '📂 Abrindo o menu de consulta...');
    await clicarNoFrame(page, 'input[name="EXT"]');
    await page.waitForTimeout(2000);

    setProg(55, '📂 Abrindo Consulta → Consulta Modelos...');
    await clicarNoFrame(page, 'Consulta', true);
    await page.waitForTimeout(1000);
    await clicarNoFrame(page, 'Consulta Modelos', true);
    await page.waitForTimeout(2000);
    checkCancel();

    setProg(70, '🔎 Consultando todos os modelos do usuário...');
    let clicouConsultar = false;
    for (const frame of page.frames()) {
      const btnConsultar = await frame.$('#ctl00_ConteudoCamposConsultar_btnConsultar');
      if (btnConsultar) {
        await btnConsultar.click();
        clicouConsultar = true;
        break;
      }
    }
    if (!clicouConsultar) {
      throw new Error('Botão Consultar (#ctl00_ConteudoCamposConsultar_btnConsultar) não encontrado.');
    }

    await page.waitForLoadState('networkidle').catch(() => { });
    await page.waitForTimeout(2000);
    checkCancel();

    setProg(88, '📋 Conferindo modelos listados...');
    const encontrados = await listarModelosDisponiveis(page);
    const encontradosSet = new Set(encontrados.map(n => n.toLowerCase()));

    const presentes = MODELOS_OBRIGATORIOS.filter(m => encontradosSet.has(m.toLowerCase()));
    const ausentes = MODELOS_OBRIGATORIOS.filter(m => !encontradosSet.has(m.toLowerCase()));

    await browser.close();
    browserInstance = null;

if (ausentes.length === 0) {
      const msg = `Todos os ${MODELOS_OBRIGATORIOS.length} modelos obrigatórios já existem no SIGRH.`;
      setProg(100, `✅ ${msg}`);
      return {
        sucesso: true,
        todosExistem: true,
        presentes,
        ausentes: [],
        encontrados,
        mensagem: msg
      };
    }

    const msgAusentes = `Modelos ausentes (${ausentes.length}): ${ausentes.join(', ')}.`;
    log(`[GERENCIAR-MODELOS] ${msgAusentes}`);
    setProg(100, `⚠ ${msgAusentes}`);
    return {
      sucesso: true,
      todosExistem: false,
      presentes,
      ausentes,
      encontrados,
      mensagem: msgAusentes
    };
  } catch (error) {
    if (browserInstance) await browserInstance.close().catch(() => { });
    log(`[GERENCIAR-MODELOS] Erro: ${error.message}`);
    setProg(100, `❌ ${error.message}`);
    return {
      sucesso: false,
      todosExistem: false,
      presentes: [],
      ausentes: [],
      encontrados: [],
      mensagem: error.message
    };
  }
}

module.exports = {
  executarGerenciamentoModelos,
  MODELOS_OBRIGATORIOS
};
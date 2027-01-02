// server.js
const { gerarJSONMatricula } = require('./utils/buscador');
const express = require('express');
const path = require('path');
const fs = require('fs');
const {
  setCancelRequested, getCancelRequested,
  normalizarMatricula, fecharTodosBrowsers, garantirChromium,
  setShowBrowser, getShowBrowser, setSilenciarLogTerminal,
  setRobosAtivos, getRobosAtivos,
  setRetryInfinito, getRetryInfinito
} = require('./utils/helpers');

// IMPORTS DOS ROBÔS
const { executarRobo1 } = require('./robos/robo1-ficha');
const { executarRobo2 } = require('./robos/robo2-inc-averbacoes');
const { executarRobo3 } = require('./robos/robo3-exc-averbacoes');
const { executarRobo4 } = require('./robos/robo4-afastamentos');
const { executarRobo5 } = require('./robos/robo5-reversao-aposentadoria');
const { executarRobo6 } = require('./robos/robo6-lotacoes');
const { executarRobo7 } = require('./robos/robo7-lotacao-descricao');

const {
  ROBOS, lerJSON,
  podeExibirJSON, caminhoJSON
} = require('./utils/jsonFicha');
const {
  sleep, desenharBarra, concluirLinhaBarra,
  finalizarLinhaAtual, silenciarLogsTerminal, exibirInicializacao
} = require('./utils/terminal');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PASTA_RAIZ = process.cwd();
const PASTA_RELATORIOS = path.join(PASTA_RAIZ, 'relatorios');
const SUBPASTAS = {
  cadastro: path.join(PASTA_RELATORIOS, 'cadastro'),
  servidor: path.join(PASTA_RELATORIOS, 'servidor'),
  inclui_averbacoes: path.join(PASTA_RELATORIOS, 'inclui_averbacoes'),
  exclui_averbacoes: path.join(PASTA_RELATORIOS, 'exclui_averbacoes'),
  afastamentos: path.join(PASTA_RELATORIOS, 'afastamentos'),
  reversao_aposentadoria: path.join(PASTA_RELATORIOS, 'reversao_aposentadoria'),
  lotacoes: path.join(PASTA_RELATORIOS, 'lotacoes'),
  lotacoes_descricao: path.join(PASTA_RELATORIOS, 'lotacoes_descricao'),
  faltas: path.join(PASTA_RELATORIOS, 'faltas')
};

Object.values(SUBPASTAS).forEach(p => { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); });

app.use('/relatorios/cadastro', express.static(SUBPASTAS.cadastro));
app.use('/relatorios/inclui_averbacoes', express.static(SUBPASTAS.inclui_averbacoes));
app.use('/relatorios/exclui_averbacoes', express.static(SUBPASTAS.exclui_averbacoes));
app.use('/relatorios/afastamentos', express.static(SUBPASTAS.afastamentos));
app.use('/relatorios/reversao_aposentadoria', express.static(SUBPASTAS.reversao_aposentadoria));
app.use('/relatorios/lotacoes', express.static(SUBPASTAS.lotacoes));
app.use('/relatorios/lotacoes_descricao', express.static(SUBPASTAS.lotacoes_descricao));
app.use('/relatorios/faltas', express.static(SUBPASTAS.faltas));

app.get('/relatorios/servidor/:arquivo', (req, res, next) => {
  const m = /^servidor-(.+)\.json$/.exec(req.params.arquivo);
  if (!m) return next();
  if (!podeExibirJSON(SUBPASTAS.servidor, m[1])) {
    return res.status(403).json({ erro: 'JSON indisponível: nem todos os robôs concluíram.' });
  }
  res.sendFile(path.join(SUBPASTAS.servidor, req.params.arquivo));
});

function setCancel(v) { setCancelRequested(v); }

// F1: robo7 não entra em jsonFicha.ROBOS (não persiste em servidor-*.json).
// Aqui controlamos a lista de extração (Extrair Todos) que inclui o robo7.
const ROBOS_EXTRACAO = [...ROBOS, 'robo7'];

const EXECUTORES = {
  robo1: async (orgao, matricula, senha, onProgress) =>
    executarRobo1(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo2: async (orgao, matricula, senha, onProgress) =>
    executarRobo2(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo3: async (orgao, matricula, senha, onProgress) =>
    executarRobo3(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo4: async (orgao, matricula, senha, onProgress) =>
    executarRobo4(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo5: async (orgao, matricula, senha, onProgress) =>
    executarRobo5(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo6: async (orgao, matricula, senha, onProgress) =>
    executarRobo6(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS),
  robo7: async (orgao, matricula, senha, onProgress, ua) =>
    executarRobo7(orgao, matricula, senha, onProgress, PASTA_RELATORIOS, SUBPASTAS, ua),
};

async function executarUmRobo(robo, ctx, onProgress) {
  const { orgao, matricula, senha, ua } = ctx;
  const exec = EXECUTORES[robo];
  if (!exec) throw new Error(`Sem executor para ${robo}`);

  try {
    const r = (robo === 'robo7')
      ? await exec(orgao, matricula, senha, onProgress, ua)
      : await exec(orgao, matricula, senha, onProgress);
    return {
      robo,
      estado: r.estado || (r.sucesso ? 'ok' : 'erro'),
      mensagem: r.mensagem || r.erro || '',
      arquivo: r.arquivo,
      ok: r.ok,
      falhas: r.falhas
    };
  } catch (err) {
    return { robo, estado: 'erro', mensagem: err.message, arquivo: null };
  }
}

let executandoNoServidor = false;

app.post('/executar', async (req, res) => {
  if (executandoNoServidor) {
    return res.status(429).json({ erro: 'Já existe uma execução em andamento no servidor.' });
  }
  const { orgao, matricula, senha, robos } = req.body || {};
  if (!orgao || !matricula || !senha) {
    return res.status(400).json({ erro: 'Preencha todos os campos.' });
  }
  const lista = Array.isArray(robos) && robos.length
    ? robos.filter(r => ROBOS_EXTRACAO.includes(r))
    : ROBOS_EXTRACAO;
  if (!lista.length) return res.status(400).json({ erro: 'Nenhum robô selecionado.' });

  setCancel(false);
  await fecharTodosBrowsers();  // setShowBrowser(false) removido — respeita config

  executandoNoServidor = true;
  silenciarLogsTerminal(true);
  setSilenciarLogTerminal(true);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const enviar = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
  const ctx = { orgao, matricula, senha };
  const resultados = {};
  let ultimaMsgRobo = {};

  try {
    ROBOS_EXTRACAO.forEach(r => {
      enviar({
        tipo: 'progresso', robo: r, status: lista.includes(r) ? 'iniciando' : 'pendente',
        mensagem: lista.includes(r) ? '⏳ Na fila...' : '⏸ Não selecionado', progresso: 0
      });
    });

    for (const robo of ROBOS_EXTRACAO) {
      if (!lista.includes(robo)) continue;
      if (getCancelRequested()) throw new Error('EXECUCAO_CANCELADA');

      enviar({ tipo: 'progresso', robo, status: 'processando', mensagem: '▶ Executando...', progresso: 0 });

      const onProgress = (pct, msg, extra) => {
        ultimaMsgRobo[robo] = msg;
        const pctLimpo = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
        enviar({
          tipo: 'progresso', robo, status: (extra && extra.status) || 'processando',
          mensagem: msg, progresso: pctLimpo, ...(extra || {})
        });
        desenharBarra(pctLimpo, `[${robo}] ${msg}`);
      };

      const r = await executarUmRobo(robo, ctx, onProgress);
      resultados[robo] = r;

      const textoLimpo = String(ultimaMsgRobo[robo] || r.mensagem || '')
        .replace(/\.\s*$/, '')
        .replace(/⚠(?!\s)/g, '⚠ ');
      concluirLinhaBarra(100, `[${robo}] ${textoLimpo}`, { estado: r.estado });

      const statusSSE = r.estado === 'erro' ? 'erro' : 'concluido';
      const msgSSE = r.estado === 'ok' ? '✅ Sucesso' :
        r.estado === 'vazio' ? 'ℹ️ Sem registros' :
          `❌ ${r.mensagem}`;
      enviar({
        tipo: 'progresso', robo, status: statusSSE,
        mensagem: msgSSE,
        progresso: 100,
        dados: { estado: r.estado, mensagem: r.mensagem, arquivo: r.arquivo }
      });
    }

    // ✅ MODO PERSISTENTE: retry robôs que falharam até todos concluírem
    if (getRetryInfinito()) {
      let numeroTentativa = 0;
      while (true) {
        if (getCancelRequested()) throw new Error('EXECUCAO_CANCELADA');

        // Coletar pendentes: robos 1-6 com estado 'erro'; robo7 com falhas em UAs
        const pendentes = [];
        for (const robo of lista) {
          const r = resultados[robo];
          if (!r) continue;
          if (robo === 'robo7') {
            if (Array.isArray(r.falhas) && r.falhas.length > 0) {
              pendentes.push({ robo, uasFalhadas: r.falhas.map(f => f.ua) });
            }
          } else if (r.estado === 'erro') {
            pendentes.push({ robo });
          }
        }
        if (pendentes.length === 0) break;

        numeroTentativa++;
        enviar({
          tipo: 'progresso', robo: 'sistema', status: 'processando',
          mensagem: `🔁 Nova tentativa #${numeroTentativa} — pendentes: ${pendentes.map(p => p.robo).join(', ')}`,
          progresso: 0
        });

        // Pausa 5s (em chunks para permitir cancelamento)
        for (let i = 0; i < 5; i++) {
          if (getCancelRequested()) throw new Error('EXECUCAO_CANCELADA');
          await new Promise(r => setTimeout(r, 1000));
        }

        // Executar apenas pendentes
        for (const pendente of pendentes) {
          if (getCancelRequested()) throw new Error('EXECUCAO_CANCELADA');
          const robo = pendente.robo;

          if (robo === 'robo7' && pendente.uasFalhadas) {
            // Retry por UA falhada
            for (const ua of pendente.uasFalhadas) {
              if (getCancelRequested()) throw new Error('EXECUCAO_CANCELADA');
              enviar({
                tipo: 'progresso', robo, status: 'processando',
                mensagem: `🔁 [UA ${ua}] Nova tentativa...`, progresso: 0, ua
              });
              const ctxUa = { ...ctx, ua };
              const onProgressUa = (pct, msg, extra) => {
                const pctLimpo = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
                enviar({
                  tipo: 'progresso', robo, status: (extra && extra.status) || 'processando',
                  mensagem: msg, progresso: pctLimpo, ...(extra || {})
                });
                desenharBarra(pctLimpo, `[${robo}][UA ${ua}] ${msg}`);
              };
              const rUa = await executarUmRobo(robo, ctxUa, onProgressUa);
              if (rUa.estado === 'ok' && Array.isArray(rUa.ok) && rUa.ok.includes(ua)) {
                const idx = resultados[robo].falhas.findIndex(f => f.ua === ua);
                if (idx >= 0) resultados[robo].falhas.splice(idx, 1);
                if (!resultados[robo].ok.includes(ua)) resultados[robo].ok.push(ua);
              }
            }
            // Recalcular consolidado
            const totalOk = resultados[robo].ok.length;
            const totalFalhas = resultados[robo].falhas.length;
            resultados[robo].mensagem = totalFalhas === 0
              ? `${totalOk} UA(s) processada(s) com sucesso.`
              : `${totalOk} OK, ${totalFalhas} falha(s): ${resultados[robo].falhas.map(f => f.ua).join(', ')}`;
            resultados[robo].estado = totalFalhas === 0 ? 'ok' : (totalOk > 0 ? 'ok' : 'erro');

            // Emitir mensagem consolidada atualizada
            const msgConsol = totalFalhas === 0
              ? '[UA 001 a 014 e 099] ✅ Concluído'
              : '[UA 001 a 014 e 099] ⚠ Concluído com falhas';
            ultimaMsgRobo[robo] = msgConsol;
            enviar({
              tipo: 'progresso', robo, status: 'concluido',
              mensagem: msgConsol, progresso: 100
            });
            concluirLinhaBarra(100, `[${robo}] ${msgConsol}`, { estado: resultados[robo].estado });
          } else {
            enviar({
              tipo: 'progresso', robo, status: 'processando',
              mensagem: '🔁 Nova tentativa...', progresso: 0
            });
            const onProgressRetry = (pct, msg, extra) => {
              ultimaMsgRobo[robo] = msg;
              const pctLimpo = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
              enviar({
                tipo: 'progresso', robo, status: (extra && extra.status) || 'processando',
                mensagem: msg, progresso: pctLimpo, ...(extra || {})
              });
              desenharBarra(pctLimpo, `[${robo}] ${msg}`);
            };
            const rRetry = await executarUmRobo(robo, ctx, onProgressRetry);
            resultados[robo] = rRetry;

            const statusSSE = rRetry.estado === 'erro' ? 'erro' : 'concluido';
            const msgSSE = rRetry.estado === 'ok' ? '✅ Sucesso' :
              rRetry.estado === 'vazio' ? 'ℹ️ Sem registros' :
                `❌ ${rRetry.mensagem}`;
            enviar({
              tipo: 'progresso', robo, status: statusSSE,
              mensagem: msgSSE, progresso: 100,
              dados: { estado: rRetry.estado, mensagem: rRetry.mensagem, arquivo: rRetry.arquivo }
            });
            const textoLimpo2 = String(ultimaMsgRobo[robo] || rRetry.mensagem || '')
              .replace(/\.\s*$/, '').replace(/⚠(?!\s)/g, '⚠ ');
            concluirLinhaBarra(100, `[${robo}] ${textoLimpo2}`, { estado: rRetry.estado });
          }
        }
      }
    }

    enviar({
      tipo: 'final',
      mensagem: '✅ Extração concluída!',
      resultados: { porRobo: resultados }
    });
  } catch (err) {
    if (err.message === 'EXECUCAO_CANCELADA') {
      enviar({ tipo: 'final', mensagem: '⛔ Execução cancelada.', resultados: {} });
    } else {
      enviar({ tipo: 'erro', mensagem: err.message });
    }
  } finally {
    finalizarLinhaAtual();
    silenciarLogsTerminal(false);
    setSilenciarLogTerminal(false);
    process.stdout.write('\n📡 Aguardando requisições...\n\n');   // ← FIX 1
    setCancel(false);
    await fecharTodosBrowsers();
    executandoNoServidor = false;
    res.end();
  }
});

app.post('/executar-robo', async (req, res) => {
  if (executandoNoServidor) {
    return res.status(429).json({ erro: 'Já existe uma execução em andamento no servidor.' });
  }
  const { robo, orgao, matricula, senha, ua } = req.body || {};
  if (!robo || !ROBOS_EXTRACAO.includes(robo)) return res.status(400).json({ erro: 'Robô inválido.' });
  if (!orgao || !matricula || !senha) {
    return res.status(400).json({ erro: 'Preencha todos os campos.' });
  }

  setCancel(false);
  await fecharTodosBrowsers();  // setShowBrowser(false) removido — respeita config
  executandoNoServidor = true;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const enviar = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
  const ctx = { orgao, matricula, senha, ua };

  try {
    enviar({ tipo: 'progresso', robo, status: 'processando', mensagem: '▶ Executando...', progresso: 0 });
    const onProgress = (pct, msg, extra) => {
      enviar({
        tipo: 'progresso', robo, status: (extra && extra.status) || 'processando',
        mensagem: msg, progresso: pct, ...(extra || {})
      });
      desenharBarra(pct, `[${robo}] ${msg}`);
    };
    const r = await executarUmRobo(robo, ctx, onProgress);
    finalizarLinhaAtual();
    const statusSSE = r.estado === 'erro' ? 'erro' : 'concluido';
    const msgSSE = r.estado === 'ok' ? '✅ Sucesso' :
      r.estado === 'vazio' ? 'ℹ️ Sem dados (confirmado)' :
        `❌ ${r.mensagem}`;
    enviar({
      tipo: 'progresso', robo, status: statusSSE,
      mensagem: msgSSE,
      progresso: 100,
      dados: { estado: r.estado, mensagem: r.mensagem, arquivo: r.arquivo, ok: r.ok, falhas: r.falhas }
    });
    enviar({ tipo: 'final', sucesso: r.estado !== 'erro', resultados: { porRobo: { [robo]: r } } });
  } catch (err) {
    enviar({ tipo: 'erro', mensagem: err.message });
  } finally {
    process.stdout.write('\n📡 Aguardando requisições...\n\n');   // ← FIX 1
    setCancel(false);
    await fecharTodosBrowsers();
    executandoNoServidor = false;
    res.end();
  }
});

// Rota para salvar os dados da intervenção manual
app.post('/api/salvar-intervencao', (req, res) => {
  const { matricula, intervencoes, tipo, faltas_relatorio, faltas_manuais } = req.body;
  if (!matricula) {
    return res.status(400).json({ erro: 'Matrícula não informada.' });
  }
  if (tipo === 'falta') {
    if (faltas_relatorio === undefined && faltas_manuais === undefined) {
      return res.status(400).json({ erro: 'Dados de faltas não informados.' });
    }
  } else if (!intervencoes) {
    return res.status(400).json({ erro: 'Dados incompletos.' });
  }

  const alvo = normalizarMatricula(matricula);
  const caminho = caminhoJSON(SUBPASTAS.servidor, alvo);

  if (!fs.existsSync(caminho)) {
    return res.status(404).json({ erro: 'JSON base do servidor não encontrado.' });
  }

  try {
    const json = JSON.parse(fs.readFileSync(caminho, 'utf8'));

    if (tipo === 'ajuste_excepcional') {
      json.ajustes_excepcionais = intervencoes;
    } else if (tipo === 'licenca_medica') {
      json.licencas_medicas_manuais = intervencoes;
    } else if (tipo === 'falta_manual') {
      json.faltas_manuais = intervencoes;
    } else if (tipo === 'falta') {
      json.faltas_relatorio = faltas_relatorio || [];
      json.faltas_manuais = faltas_manuais || [];
    } else {
      json.intervencoes_manuais = intervencoes;
    }
    json.atualizado_em = new Date().toISOString();

    fs.writeFileSync(caminho, JSON.stringify(json, null, 2), 'utf8');
    res.json({ sucesso: true, mensagem: 'Intervenção salva com sucesso.' });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/salvar-calculos', (req, res) => {
  const { matricula, calculos } = req.body;
  if (!matricula || !calculos) return res.status(400).json({ erro: 'Dados incompletos.' });
  const alvo = normalizarMatricula(matricula);
  const caminho = caminhoJSON(SUBPASTAS.servidor, alvo);
  if (!fs.existsSync(caminho)) return res.status(404).json({ erro: 'JSON base não encontrado.' });
  try {
    const json = JSON.parse(fs.readFileSync(caminho, 'utf8'));
    json.calculos = calculos;
    json.atualizado_em = new Date().toISOString();
    fs.writeFileSync(caminho, JSON.stringify(json, null, 2), 'utf8');
    res.json({ sucesso: true });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/carregar', (req, res) => {
  const { matricula } = req.body || {};
  if (!matricula) return res.status(400).json({ erro: 'Matrícula não informada.' });
  const alvo = normalizarMatricula(matricula);
  const json = lerJSON(SUBPASTAS.servidor, alvo);

  if (!json || !json.cadastro || !json.cadastro.nome) {
    return res.json({ sucesso: false, inexistente: true, mensagem: 'Matrícula inexistente (sem relatório de cadastro).' });
  }

  const RELATORIOS = {
    robo1: { nome: 'Cadastro', chave: 'cadastro', obrigatorio: true },
    robo2: { nome: 'Inc. Averbações', chave: 'inc_averbacoes', obrigatorio: false, lista: true },
    robo3: { nome: 'Exc. Averbações', chave: 'exc_averbacoes', obrigatorio: false, lista: true },
    robo4: { nome: 'Afastamentos', chave: 'afastamentos', obrigatorio: false, lista: true },
    robo5: { nome: 'Rev. Aposentadoria', chave: 'reversao_aposentadoria', obrigatorio: false, lista: true },
    robo6: { nome: 'Lotações', chave: 'lotacoes', obrigatorio: false, lista: true }
  };

  const status = {};
  let todosOk = true;
  let temCampoFaltando = false;

  for (const [robo, meta] of Object.entries(RELATORIOS)) {
    const bloco = json[meta.chave];
    if (meta.obrigatorio) {
      const CAMPOS_CADASTRO = [
        'orgao', 'matricula', 'nome', 'sexo', 'cpf', 'data_nascimento', 'email',
        'carga_horaria_principal', 'carga_horaria_secundaria', 'status',
        'data_admissao', 'data_aposentadoria', 'data_desligamento', 'dt_ref',
        'cargo', 'lotacao_principal_descricao'
      ];
      const faltando = CAMPOS_CADASTRO.filter(c => !(c in (bloco || {})));
      if (faltando.length) temCampoFaltando = true;
    }

    const stRobo = json.status_robos?.[robo] || 'pendente';
    const existe = meta.lista ? Array.isArray(bloco) && bloco.length > 0 : !!bloco;

    if (meta.obrigatorio) {
      status[robo] = { estado: 'ok', mensagem: 'Sucesso' };
    } else if (stRobo === 'ok' && existe) {
      status[robo] = { estado: 'ok', mensagem: 'Sucesso' };
    } else if (stRobo === 'vazio') {
      status[robo] = { estado: 'ok', mensagem: 'Sucesso (sem dados)' };
    } else {
      status[robo] = { estado: 'inexistente', mensagem: 'Relatório inexistente' };
      todosOk = false;
    }
  }

  return res.json({
    sucesso: todosOk,
    temCampoFaltando,
    divergente: temCampoFaltando,
    mensagem: temCampoFaltando ? 'Há campos inexistentes no cadastro.' : (todosOk ? 'Todos os relatórios carregados.' : 'Alguns relatórios inexistentes.'),
    json,
    status,
    exibivel: json.completo === true
  });
});

// ===== CONFIGURAÇÕES DO SERVIDOR =====
app.get('/config', (req, res) => {
  res.json({
    showBrowser: getShowBrowser(),
    robos: getRobosAtivos(),
    retryInfinito: getRetryInfinito()
  });
});

app.post('/config', (req, res) => {
  const { showBrowser, robos, retryInfinito } = req.body || {};
  const alterou = {};

  if (showBrowser !== undefined) {
    if (typeof showBrowser !== 'boolean') {
      return res.status(400).json({ erro: 'showBrowser deve ser booleano.' });
    }
    setShowBrowser(showBrowser);
    alterou.showBrowser = showBrowser;
  }

  if (robos !== undefined) {
    if (!Array.isArray(robos)) {
      return res.status(400).json({ erro: 'robos deve ser array.' });
    }
    const filtrados = robos.filter(r => ROBOS_EXTRACAO.includes(r));
    setRobosAtivos(filtrados);
    alterou.robos = filtrados;
  }

    if (retryInfinito !== undefined) {
    if (typeof retryInfinito !== 'boolean') {
      return res.status(400).json({ erro: 'retryInfinito deve ser booleano.' });
    }
    setRetryInfinito(retryInfinito);
    alterou.retryInfinito = retryInfinito;
  }

  if (Object.keys(alterou).length === 0) {
    return res.status(400).json({ erro: 'Nada a atualizar (envie showBrowser e/ou robos).' });
  }

  res.json({ sucesso: true, ...alterou });
});

app.post('/cancelar', async (_req, res) => {
  setCancel(true);
  await fecharTodosBrowsers();
  res.json({ sucesso: true });
});

app.post('/api/contagem', async (req, res) => {
  const { matricula } = req.body || {};
  if (!matricula) return res.status(400).json({ erro: 'Matrícula não informada.' });

  try {
    const json = await gerarJSONMatricula(PASTA_RELATORIOS, matricula);
    if (!json.cadastro) {
      return res.json({ sucesso: false, inexistente: true, mensagem: 'Matrícula não encontrada nos relatórios.' });
    }
    res.json({ sucesso: true, json });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: err.message });
  }
});

function iniciarServidorHttp(porta) {
  return new Promise((resolve, reject) => {
    const server = app.listen(porta, () => resolve(server));
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        reject(new Error('PORTA_EM_USO'));
      } else {
        reject(err);
      }
    });
  });
}

(async function iniciar() {
  const PORT = 3060;

  try {
    console.log('🔍 Verificando Chromium...');
    for (let i = 0; i <= 100; i += 10) {
      desenharBarra(i, i === 100 ? '✔ Chromium verificado' : `Verificando... ${i}%`);
      await sleep(150);
    }
    finalizarLinhaAtual();
    await garantirChromium(PASTA_RAIZ);
    await iniciarServidorHttp(PORT);
    await exibirInicializacao(PORT);
    console.log('📡 Aguardando requisições...\n');
    if (process.platform === 'win32') {
      require('child_process').exec(`start http://localhost:${PORT}`);
    }
  } catch (err) {
    if (err.message === 'PORTA_EM_USO') {
      console.log(`\n\x1b[33m⚠ Já existe um servidor rodando na porta ${PORT}. Encerrando instância duplicada...\x1b[0m`);
      if (process.platform === 'win32') {
        require('child_process').exec(`start http://localhost:${PORT}`);
      }
      process.exit(0);
    }
    console.error('\x1b[31m❌ Erro ao iniciar:\x1b[0m', err.message);
    process.exit(1);
  }
})();
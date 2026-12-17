// utils/terminal.js
const readline = require('readline');

let linhaAtiva = false;
let silenciadorAtivo = false;
let originais = null;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function formatarBarra(percent) {
  const size = 11;
  const pct = Math.min(Math.max(Math.round(percent), 0), 100);
  const preenchido = Math.round((pct / 100) * size);
  const vazio = size - preenchido;
  return {
    pct,
    barra: '█'.repeat(preenchido) + '░'.repeat(vazio)
  };
}

function desenharBarra(percent, texto) {
  const { pct, barra } = formatarBarra(percent);
  const textoLimpo = String(texto || '').replace(/⚠(?!\s)/g, '⚠ ');
  readline.cursorTo(process.stdout, 0);
  readline.clearLine(process.stdout, 0);
  process.stdout.write(`\x1b[36m[${barra}] ⚙️ ${pct}% - ${textoLimpo}\x1b[0m`);
  linhaAtiva = true;
}

function concluirLinhaBarra(percent, texto, meta = {}) {
  const { pct, barra } = formatarBarra(percent);
  readline.cursorTo(process.stdout, 0);
  readline.clearLine(process.stdout, 0);

  const estado = meta.estado;
  const emoji =
    estado === 'ok' ? '✅ ' :
    estado === 'vazio' ? 'ℹ️ ' :
    estado === 'erro' ? '❌ ' : '';

  const corEstado =
    estado === 'ok' ? '\x1b[32m' :
    estado === 'vazio' ? '\x1b[33m' :
    estado === 'erro' ? '\x1b[31m' : '\x1b[36m';

  const textoLimpo = String(texto || '')
    .replace(/^(?:✅|ℹ️|❌|⚠)\s*/u, '')
    .replace(/⚠(?!\s)/g, '⚠ ');

  const sufixoEstado = estado ? ` ${corEstado}(${estado})\x1b[36m` : '';
  process.stdout.write(`\x1b[36m[${barra}] ${emoji}${pct}% - ${textoLimpo}${sufixoEstado}.\x1b[0m\n`);
  linhaAtiva = false;
}

function finalizarLinhaAtual() {
  if (linhaAtiva) {
    process.stdout.write('\n');
    linhaAtiva = false;
  }
}

function silenciarLogsTerminal(silenciar) {
  if (silenciar && !silenciadorAtivo) {
    originais = {
      log: console.log,
      info: console.info,
      warn: console.warn
    };
    const noop = () => {};
    console.log = noop;
    console.info = noop;
    console.warn = noop;
    silenciadorAtivo = true;
  } else if (!silenciar && silenciadorAtivo && originais) {
    console.log = originais.log;
    console.info = originais.info;
    console.warn = originais.warn;
    originais = null;
    silenciadorAtivo = false;
  }
}

async function exibirInicializacao(porta) {
  console.clear();
  console.log(`\x1b[34m======================================================\x1b[0m`);
  console.log(`\x1b[1m\x1b[36m           AUTOMAÇÃO TEMPO DE SERVIÇO\x1b[0m`);
  console.log(`\x1b[34m======================================================\x1b[0m`);
  console.log(`\x1b[32m  ✔ Servidor ativo em:\x1b[0m \x1b[1mhttp://localhost:${porta}\x1b[0m`);
  console.log(`\x1b[34m------------------------------------------------------\x1b[0m`);
  console.log(`  Desenvolvido por: \x1b[1mBruno Moraes\x1b[0m`);
  console.log(`  Link: \x1b[36mhttps://bmfolio.web.app/\x1b[0m`);
  console.log(`\x1b[34m======================================================\x1b[0m\n`);
}

module.exports = {
  sleep,
  desenharBarra,
  concluirLinhaBarra,
  finalizarLinhaAtual,
  silenciarLogsTerminal,
  exibirInicializacao
};
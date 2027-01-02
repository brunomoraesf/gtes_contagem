// 1205
// public/assets/scripts/contagem.js

// ===== ESTADO =====
let dadosFicha = null;
let calculosGlobais = null;
let configUnlocked = { inc: false, exc: false, afa: false, rev: false, lot: false, intervencao: false };
window.configUnlocked = configUnlocked;
let dragConfigData = null;

// ===== HELPERS =====
function v(x) { return (x === null || x === undefined || x === '') ? '-----' : x; }
function parseDataBR(s) { if (!s) return null; const str = String(s).trim(); if (str === '99999999' || str === '99/99/9999') return new Date(); let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str); if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])); m = /^(\d{2})(\d{2})(\d{4})$/.exec(str); if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])); return null; }
function diasInclusivos(dataIni, dataFim) { const a = parseDataBR(dataIni); const b = parseDataBR(dataFim); if (!a || !b) return null; const aZero = new Date(a.getFullYear(), a.getMonth(), a.getDate()); const bZero = new Date(b.getFullYear(), b.getMonth(), b.getDate()); const ms = bZero - aZero; if (ms < 0) return 0; return Math.round(ms / 86400000) + 1; }
function diasUniaoDatas(items, iniKey, fimKey, fallbackKey) { if (!items || items.length === 0) return 0; const intervalos = []; let extras = 0; items.forEach(item => { const ini = parseDataBR(item[iniKey]); const fim = parseDataBR(item[fimKey]); if (ini && fim) { intervalos.push({ inicio: ini, fim }); } else if (fallbackKey && item[fallbackKey]) { extras += parseInt(item[fallbackKey], 10) || 0; } }); let total = 0; if (intervalos.length > 0) { intervalos.sort((a, b) => a.inicio - b.inicio); const unidos = [intervalos[0]]; for (let i = 1; i < intervalos.length; i++) { const atual = intervalos[i]; const ultimo = unidos[unidos.length - 1]; if (atual.inicio <= ultimo.fim) { if (atual.fim > ultimo.fim) ultimo.fim = atual.fim; } else { unidos.push(atual); } } unidos.forEach(seg => { total += Math.round(Math.abs(seg.fim - seg.inicio) / 86400000) + 1; }); } return total + extras; }
function fmtDataBR(valor) { if (!valor) return '-----'; const s = String(valor).trim(); if (s === '99999999' || s === '99/99/9999') { const hoje = new Date(); return `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`; } if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s; if (/^\d{8}$/.test(s)) return `${s.slice(0, 2)}/${s.slice(2, 4)}/${s.slice(4, 8)}`; return s; }
function fmtMatricula(m) { const s = String(m || '').replace(/[^\dX]/gi, '').toUpperCase(); if (s.length === 8) return `${s.slice(0, 4)}.${s.slice(4, 7)}-${s.slice(7)}`; if (s.length === 7) return `${s.slice(0, 4)}.${s.slice(4, 7)}-X`; return s || '-----'; }
function fmtCPF(c) { const s = String(c || '').replace(/\D/g, '').padStart(11, '0'); if (s === '00000000000') return '-----'; return `${s.slice(0, 3)}.${s.slice(3, 6)}.${s.slice(6, 9)}-${s.slice(9)}`; }
function fmtSexo(s) { const v = String(s || '').trim().toUpperCase(); if (v === '1' || v === 'M' || /^MASC/.test(v)) return 'Masculino'; if (v === '2' || v === 'F' || /^FEM/.test(v)) return 'Feminino'; return v || '-----'; }
function fmtCH(d) { const n1 = parseInt(d.carga_horaria_principal) || 0; const n2 = parseInt(d.carga_horaria_secundaria) || 0; return (n1 + n2) > 0 ? `${n1 + n2}H` : '-----'; }
function fmtRef(dtRef) { if (!dtRef || String(dtRef).length !== 6) return dtRef || '-----'; const s = String(dtRef); return `${s.slice(4, 6)}/${s.slice(0, 4)}`; }

function mostrarModal(titulo, mensagem, callback) {
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalMensagem').innerHTML = mensagem;
    const btnCancelar = document.getElementById('modalBtnCancelar');
    if (btnCancelar) { btnCancelar.style.display = 'none'; btnCancelar.onclick = null; }
    const btnOk = document.getElementById('modalBtnFechar');
    btnOk.textContent = 'OK';
    document.getElementById('modalErro').classList.add('active');
    btnOk.onclick = function () { document.getElementById('modalErro').classList.remove('active'); if (callback) callback(); };
}

// ===== BUSCA DE DADOS =====
document.getElementById('btnBuscar').addEventListener('click', async function () {
    const matricula = document.getElementById('pesquisa').value.trim().toUpperCase();
    if (!matricula) return mostrarModal('Aviso', 'Informe a matrícula alvo.');

    const btn = this;
    const iconSpan = btn.querySelector('.btn-icon');
    const originalIcon = iconSpan ? iconSpan.textContent : '';

    // Troca apenas o ícone para não empurrar o layout
    if (iconSpan) iconSpan.textContent = '🔍';
    btn.disabled = true;

    document.getElementById('formDados').innerHTML = '<div class="placeholder">Lendo os arquivos TXT, aguarde...</div>';
    document.getElementById('btnVisualizarTopo').disabled = true;

    try {
        const resp = await fetch('/api/contagem', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ matricula })
        });
        const data = await resp.json();

        if (data.inexistente) {
            mostrarModal('Matrícula inexistente', data.mensagem);
            document.getElementById('formDados').innerHTML = '<div class="placeholder">Matrícula não encontrada nos relatórios.</div>';

            // ADICIONE AQUI:
            document.getElementById('btnIntervencaoManual').disabled = true;
            document.getElementById('btnVisualizarTopo').disabled = true;
            return;
        }
        if (data.erro) throw new Error(data.erro);

        dadosFicha = data.json;
        renderizarFicha();

        // Habilita o botão de visualizar no topo
        document.getElementById('btnIntervencaoManual').disabled = false;
        document.getElementById('btnVisualizarTopo').disabled = false;

    } catch (err) {
        mostrarModal('Erro', err.message);
        document.getElementById('formDados').innerHTML = '<div class="placeholder">Ocorreu um erro na busca.</div>';

        // ADICIONE AQUI:
        document.getElementById('btnIntervencaoManual').disabled = true;
        document.getElementById('btnVisualizarTopo').disabled = true;
    } finally {
        if (iconSpan) iconSpan.textContent = originalIcon;
        btn.disabled = false;
    }
});

document.getElementById('btnLimpar').addEventListener('click', function () {
    document.getElementById('btnIntervencaoManual').disabled = true;
    document.getElementById('btnVisualizarTopo').disabled = true;
    document.getElementById('pesquisa').value = '';
    dadosFicha = null;
    calculosGlobais = null;

    // Desabilita o botão de visualizar ao limpar
    document.getElementById('btnVisualizarTopo').disabled = true;

    renderizarFicha();
});

// ===== CÁLCULOS E TOTAIS =====
function atualizarLinhaTotal(elId, marcadas, total, textoDias, tooltip) {
    const el = document.getElementById(elId); if (!el) return;
    el.style.display = 'flex'; el.style.justifyContent = 'space-between';
    el.innerHTML = `<span>Marcadas: <strong>${marcadas}/${total}</strong></span><span>${textoDias}</span>`;
    if (tooltip) {
        el.title = tooltip;
        el.style.cursor = 'help';
    } else {
        el.removeAttribute('title');
        el.style.cursor = '';
    }
}

function recalcularTotaisInc() {
    if (!dadosFicha?.inc_averbacoes) return;
    const arr = dadosFicha.inc_averbacoes;
    const marcadosAverb = [];
    const marcadosMag = [];
    let totalAverb = 0, totalMag = 0;
    document.querySelectorAll('.linha-check-inc').forEach(ch => {
        const tipo = ch.dataset.tipo;
        if (tipo === 'averbado') totalAverb++; else totalMag++;
        if (!ch.checked) return;
        const l = arr[Number(ch.dataset.idx)];
        if (tipo === 'averbado') marcadosAverb.push(l);
        else marcadosMag.push(l);
    });
    const somaAverb = diasUniaoDatas(marcadosAverb, 'data_inicio', 'data_fim', null);
    const somaMag = diasUniaoDatas(marcadosMag, 'data_inicio', 'data_fim', null);

    const somaSimplesAverb = marcadosAverb.reduce((acc, l) => acc + (diasInclusivos(l.data_inicio, l.data_fim) || 0), 0);
    const diffAverb = somaSimplesAverb - somaAverb;
    const tooltipAverb = diffAverb > 0 ? `Cálculo: ${somaSimplesAverb} dias - ${diffAverb} dias = ${somaAverb} dias | (Total - Concomitante = Líquido)` : '';

    const somaSimplesMag = marcadosMag.reduce((acc, l) => acc + (diasInclusivos(l.data_inicio, l.data_fim) || 0), 0);
    const diffMag = somaSimplesMag - somaMag;
    const tooltipMag = diffMag > 0 ? `Cálculo: ${somaSimplesMag} dias - ${diffMag} dias = ${somaMag} dias | (Total - Concomitante = Líquido)` : '';

    atualizarLinhaTotal('total-inc-averbado', marcadosAverb.length, totalAverb, `Total Averbado: <strong>${somaAverb}</strong> dias`, tooltipAverb);
    atualizarLinhaTotal('total-inc-magisterio', marcadosMag.length, totalMag, `Total Magistério: <strong>${somaMag}</strong> dias`, tooltipMag);
}

function recalcularTotais() {
    if (!dadosFicha) return;
    const grupos = [
        { id: 'exc', arr: dadosFicha.exc_averbacoes, calc: l => diasInclusivos(l.data_inicio_exclusao, l.data_fim_exclusao) },
        { id: 'afa', arr: dadosFicha.afastamentos, calc: l => Number(l.dias_afastamento) || diasInclusivos(l.data_referencia, l.data_fim_afastamento) },
        { id: 'rev', arr: dadosFicha.reversao_aposentadoria, calc: l => Number(l.dias_aposentado) || diasInclusivos(l.data_inicio_aposentadoria, l.data_termino_aposentadoria) },
        { id: 'lot', arr: dadosFicha.lotacoes, calc: l => diasInclusivos(l.inicio_escala, l.fim_escala) }
    ];
    const checkboxes = {};
    document.querySelectorAll('.linha-check').forEach(ch => { checkboxes[`${ch.dataset.grupo}-${ch.dataset.idx}`] = ch.checked; });
    document.querySelectorAll('.linha-check-inc').forEach(ch => { checkboxes[`inc-${ch.dataset.idx}-${ch.dataset.tipo}`] = ch.checked; });

    grupos.forEach(g => {
        if (!g.arr) return;
        const checks = document.querySelectorAll(`.linha-check[data-grupo="${g.id}"]`);
        const marcados = [];
        checks.forEach(ch => { if (ch.checked) marcados.push(g.arr[Number(ch.dataset.idx)]); });
        let soma = 0;
        let somaSimples = 0;
        if (g.id === 'exc') {
            soma = diasUniaoDatas(marcados, 'data_inicio_exclusao', 'data_fim_exclusao', 'quantidade_dias_excluidos');
            marcados.forEach(l => somaSimples += parseInt(l.quantidade_dias_excluidos, 10) || diasInclusivos(l.data_inicio_exclusao, l.data_fim_exclusao) || 0);
        } else if (g.id === 'afa') {
            soma = diasUniaoDatas(marcados, 'data_referencia', 'data_fim_afastamento', 'dias_afastamento');
            marcados.forEach(l => somaSimples += parseInt(l.dias_afastamento, 10) || diasInclusivos(l.data_referencia, l.data_fim_afastamento) || 0);
        } else if (g.id === 'rev') {
            soma = diasUniaoDatas(marcados, 'data_inicio_aposentadoria', 'data_termino_aposentadoria', 'dias_aposentado');
            marcados.forEach(l => somaSimples += parseInt(l.dias_aposentado, 10) || diasInclusivos(l.data_inicio_aposentadoria, l.data_termino_aposentadoria) || 0);
        } else if (g.id === 'lot') {
            soma = diasUniaoDatas(marcados, 'inicio_escala', 'fim_escala', null);
            marcados.forEach(l => somaSimples += diasInclusivos(l.inicio_escala, l.fim_escala) || 0);
        }
        const diff = somaSimples - soma;
        const tooltip = diff > 0 ? `Cálculo: ${somaSimples} dias - ${diff} dias = ${soma} dias | (Total - Concomitante = Líquido)` : '';
        atualizarLinhaTotal(`total-${g.id}`, marcados.length, checks.length, `Total: <strong>${soma}</strong> dias`, tooltip);
    });
    recalcularTotaisInc();

    if (window.Calculadora) {
        calculosGlobais = window.Calculadora.calcularTempos(dadosFicha, checkboxes);
        window.calculosGlobais = calculosGlobais;
        atualizarCardElegibilidade(calculosGlobais);
    }
}

function atualizarCardElegibilidade(result) {
    const el = document.getElementById('cardElegibilidade'); if (!el) return;
    const regra = result.regra;
    if (!regra) { el.innerHTML = '<p>Não foi possível determinar a regra.</p>'; return; }
    const elegivel = regra.elegivel;
    const cor = elegivel ? '#16a34a' : '#dc2626';
    const bg = elegivel ? '#f0fdf4' : '#fef2f2';
    const borda = elegivel ? '#bbf7d0' : '#fecaca';
    const htmlRequisitos = regra.detalhes.map(d => `
        <div style="display:flex; justify-content:space-between; border-bottom:1px solid #e2e8f0; padding:4px 0; font-size:0.85rem;">
            <span>${d.req}</span>
            <span style="font-weight:600; color:${d.ok ? '#16a34a' : '#dc2626'}">${d.ok ? '✅' : '❌'} ${d.atual}</span>
        </div>
    `).join('');

    el.innerHTML = `
        <div style="background: ${bg}; border: 1.5px solid ${borda}; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; gap: 15px;">
                <h3 style="margin: 0; color: ${cor}; font-size: 1.1rem; white-space: nowrap;">${elegivel ? '🎯 Elegível' : '⚠️ Em análise'} — ${regra.nome}</h3>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 270px; gap: 20px;">
                <div>
                    <p style="margin: 4px 0; font-size: 0.95rem;"><strong>Idade:</strong> ${result.idade} anos</p>
                    <p style="margin: 4px 0; font-size: 0.95rem;"><strong>Tempo de Contribuição:</strong> ${result.tempoContribuicaoDias} dias (${result.tempoContribuicaoAMD.texto})</p>
                    ${result.tempoMagisterioDias > 0 ? `
                    <p style="margin: 4px 0; font-size: 0.95rem;">
                        <strong>Tempo Especial (Magistério):</strong> 
                        ${result.tempoMagisterioDias.toLocaleString('pt-BR')} dias (${result.tempoMagisterioAMD.texto})
                    </p>
                    ` : ''}
                    ${montarLinhasRodape(result)}
                    <p style="margin: 4px 0; font-size: 0.95rem; color: #2563eb;"><strong>Previsão de Elegibilidade:</strong> ${result.dataElegibilidade || '---'}</p>
                </div>
                <div style="background: #fff; border-radius: 8px; padding: 10px; border: 1px solid #e2e8f0; align-self: start;">
                    <div style="font-weight: bold; margin-bottom: 6px; font-size: 0.85rem; text-transform: uppercase; color: #64748b;">Requisitos</div>
                    ${htmlRequisitos}
                </div>
            </div>
            <div style="margin-top: 12px; font-size: 0.75rem; color: #64748b; text-align: justify;"><strong>Fundamentação:</strong> ${regra.fundamentacao}</div>
        </div>
    `;
}

// Linhas do rodapé: só aparecem quando têm valor e se numeram sozinhas
function montarLinhasRodape(result) {
    const fmt = n => n.toLocaleString('pt-BR');
    const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
    const linhas = [];
    const add = (dias, texto, dica) => { if (dias > 0) linhas.push({ texto: `${texto}: ${fmt(dias)} dias`, dica }); };

    if (result.tempoMagisterioDias > 0) {
        add(result.diasLotacoesMag, 'Lotações contabilizadas pelo SIGRHWeb');
        add(result.diasGapMag, 'Lotações não contabilizadas pelo SIGRHWeb',
            result.diasIntervencaoNaoEspecial > 0
                ? `Cálculo: ${fmt(result.diasGapOriginal)} dias - ${fmt(result.diasIntervencaoNaoEspecial)} dias = ${fmt(result.diasGapMag)} dias | (Lacuna - Não Especial = Especial)`
                : 'Total de dias entre a admissão e a primeira lotação registrada.');
        add(result.diasLicMag, 'Licenças médicas (Art. 134)');
    }
    add(result.diasFaltasDeduzidos, 'Faltas deduzidas', 'Dias de faltas deduzidos do tempo de contribuição e do tempo especial (magistério).');
    if (result.tempoMagisterioDias > 0) {
        add(result.diasAverbMag, 'Averbações de magistério');
        add(result.diasAfaMag, 'Afastamentos');
        add(result.diasExcMag, 'Exclusão de Averbações');
        add(result.diasRevMag, 'Reversão de Aposentadoria');
        const data = d => d.toLocaleDateString('pt-BR');
        add(result.diasSobreposicao, 'Sobreposição (contado uma só vez) ⓘ',
            result.sobreposicoes.map(s => `${s.chave}: ${data(s.inicio)} a ${data(s.fim)} (${fmt(s.dias)} dias)`).join('&#10;'));
    }

    const ajuste = (saldo, destino) => add(Math.abs(saldo || 0),
        `Ajustes Excepcionais, ${saldo > 0 ? 'inclusão' : 'subtração'} ${destino}`,
        'Saldo dos lançamentos manuais da guia Ajustes Excepcionais.');
    ajuste(result.saldoAjusteContrib, 'na contribuição');
    ajuste(result.saldoAjusteMag, 'no especial');

    return linhas.map((l, i) => `
        <p style="margin: 0 0 4px 0; font-size: 0.85rem;${l.dica ? ' cursor: help;' : ''}"${l.dica ? ` title="${l.dica}"` : ''}>
            ${sup(i + 1)}${l.texto}
        </p>`).join('');
}

async function gerarDocumento() {
    if (!dadosFicha || !calculosGlobais) return;
    if (dadosFicha.lotacoes) {
        const hoje = new Date();
        const hojeFmt = `${String(hoje.getDate()).padStart(2, '0')}${String(hoje.getMonth() + 1).padStart(2, '0')}${hoje.getFullYear()}`;
        dadosFicha.lotacoes.forEach(l => { if (l.fim_escala === '99999999' || l.fim_escala === '99/99/9999') l.fim_escala = hojeFmt; });
    }
    try {
        await fetch('/salvar-calculos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matricula: dadosFicha.matricula, calculos: calculosGlobais }) });
        window.open(`/visualizador-aposentadoria.html?matricula=${dadosFicha.matricula}`, '_blank');
    } catch (err) { mostrarModal('Erro', 'Não foi possível salvar os cálculos no servidor.'); }
}
function abrirVisualizador() { if (!dadosFicha) return mostrarModal('Aviso', 'Carregue os dados primeiro.'); gerarDocumento(); }

document.addEventListener('change', (e) => {
    if (e.target.classList.contains('linha-check') || e.target.classList.contains('linha-check-inc')) {
        if (!e.target.disabled) { const tr = e.target.closest('tr'); if (tr) tr.classList.add('linha-editada'); }
        recalcularTotais();
    }
});

function renderizarFicha() {
    const container = document.getElementById('formDados');
    if (!dadosFicha) {
        container.innerHTML = `<div class="placeholder">Digite uma matrícula para carregar a ficha de contagem.</div>`;
        return;
    }

    const d = dadosFicha.cadastro || {};
    const inc = dadosFicha.inc_averbacoes || [];
    const exc = dadosFicha.exc_averbacoes || [];
    const afa = dadosFicha.afastamentos || [];
    const rev = dadosFicha.reversao_aposentadoria || [];
    const lot = dadosFicha.lotacoes || [];

    const isProfessor = /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(d.cargo || '') || (Array.isArray(lot) && lot.some(l => /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(l.cargo || '')));
    const matDisplay = fmtMatricula(d.matricula || dadosFicha.matricula);
    const refDisplay = fmtRef(d.dt_ref);

    function normalizeStr(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim(); }
    function fmtUA(ua) { const codigo = String(ua || '').trim().padStart(3, '0'); const entry = (window.UNIDADES_ADMINISTRATIVAS || {})[codigo]; return entry ? `${codigo} - ${entry.sigla}` : (ua ? String(ua) : '-----'); }
    function getUADescricao(ua) { const codigo = String(ua || '').trim().padStart(3, '0'); const entry = (window.UNIDADES_ADMINISTRATIVAS || {})[codigo]; return entry ? entry.nome : ''; }
    function lotacaoEhMagisterio(desc, ua) {
        const descNorm = normalizeStr(desc); const cfg = window.LOTACOES_KEYWORDS || { EXCLUSAO: [], INCLUSAO: [], UAS_DESMARCADAS: [] };
        if ((cfg.EXCLUSAO || []).some(k => descNorm.includes(normalizeStr(k)))) return false;
        if ((cfg.INCLUSAO || []).some(k => descNorm.includes(normalizeStr(k)))) return true;
        const uaStr = String(ua || '').trim().padStart(3, '0');
        if ((cfg.UAS_DESMARCADAS || []).map(u => String(u).padStart(3, '0')).includes(uaStr)) return false;
        return false;
    }

    const renderTabela = (dados, colunas, opts = {}) => {
        const { vaziaMsg = 'Nenhum registro encontrado.', grupoId = '', camposData = null, duploCheck = false } = opts;
        if (!dados || dados.length === 0) return `<div class="tabela-vazia">${vaziaMsg}</div>`;
        const colunasDeslizantes = colunas.slice(0, -1); const colunaTotal = colunas[colunas.length - 1];
        let html = '<div class="tabela-scroll"><table class="tabela-relatorio"><thead><tr>';
        if (duploCheck) { html += '<th class="col-fixa-esq-1">☑</th><th class="col-fixa-esq-2" title="Magistério">🎓</th>'; } else { html += '<th class="col-fixa-esq-1">☑</th>'; }
        colunasDeslizantes.forEach(c => { html += `<th ${c.width ? `style="width: ${c.width}"` : ''}>${c.label}</th>`; });
        html += `<th class="col-fixa-dir" ${colunaTotal.width ? `style="width: ${colunaTotal.width}"` : ''}>${colunaTotal.label}</th></tr></thead><tbody>`;

        dados.forEach((linha, idx) => {
            const originalIdx = linha.__idxOriginal !== undefined ? linha.__idxOriginal : idx;
            let isConcomitante = false;
            if (camposData && camposData.ini && camposData.fim) {
                const d1Ini = parseDataBR(linha[camposData.ini]);
                const d1Fim = parseDataBR(linha[camposData.fim]);
                if (d1Ini && d1Fim) {
                    dados.forEach((outro, idxOutro) => {
                        if (idx !== idxOutro) {
                            const d2Ini = parseDataBR(outro[camposData.ini]);
                            const d2Fim = parseDataBR(outro[camposData.fim]);
                            if (d2Ini && d2Fim && d1Ini <= d2Fim && d1Fim >= d2Ini) {
                                isConcomitante = true;
                            }
                        }
                    });
                }
            }
            if (isConcomitante) {
                html += '<tr class="linha-concomitante" title="Período concomitante detectado">';
            } else {
                html += '<tr>';
            }
            if (duploCheck) {
                const unlocked = configUnlocked.inc ? '' : 'disabled';
                html += `<td class="col-fixa-esq-1"><input type="checkbox" class="linha-check-inc" data-tipo="averbado" data-idx="${originalIdx}" data-initial="1" checked ${unlocked}></td>`;
                const codNum = parseInt(String(linha.codigo_averbacao || '').trim(), 10);
                const isMagCode = [1, 2, 5, 10, 17, 20, 27, 52, 55, 104, 106].includes(codNum);
                let magChecked = (isProfessor && isMagCode) ? 'checked' : '';
                html += `<td class="col-fixa-esq-2"><input type="checkbox" class="linha-check-inc" data-tipo="magisterio" data-idx="${originalIdx}" data-initial="${magChecked ? '1' : '0'}" ${magChecked} ${unlocked}></td>`;
            } else {
                let chkAttr = 'checked'; let chkInitial = '1';
                if (grupoId === 'lot') { const isValida = lotacaoEhMagisterio(linha.lotacao, linha.unidade_administrativa); chkAttr = isValida ? 'checked' : ''; chkInitial = isValida ? '1' : '0'; }
                const unlocked = configUnlocked[grupoId] ? '' : 'disabled';
                html += `<td class="col-fixa-esq-1"><input type="checkbox" class="linha-check" data-grupo="${grupoId}" data-idx="${originalIdx}" data-initial="${chkInitial}" ${chkAttr} ${unlocked}></td>`;
            }

            colunasDeslizantes.forEach(c => {
                let val = linha[c.key];
                if (c.key === 'matricula') val = fmtMatricula(val);
                else if (c.key === 'cod_sub_historico') val = `${String(val || '').trim().padStart(3, '0')} - ${window.DICIONARIO_AFASTAMENTOS ? (window.DICIONARIO_AFASTAMENTOS[String(val || '').trim().padStart(3, '0')] || 'AFASTAMENTO') : 'AFASTAMENTO'}`;
                else if (c.key === '__dias') val = c.keyDias && linha[c.keyDias] ? linha[c.keyDias] : (camposData ? (diasInclusivos(linha[camposData.ini], linha[camposData.fim]) ?? '-----') : '-----');
                else if (c.key === 'unidade_administrativa') val = fmtUA(val);
                else if (c.isDate) val = fmtDataBR(val);
                else if (val === null || val === undefined || val === '') val = '-----';

                if (c.tooltipKey || c.copyPrefixKey) {
                    const codigo = String(linha[c.tooltipKey] || linha[c.copyPrefixKey] || '').trim();
                    const texto = String(val); const titleAttr = (codigo && codigo !== texto) ? ` title="${codigo.replace(/"/g, '&quot;')}"` : '';
                    const payload = (codigo && codigo !== texto) ? `${codigo} - ${texto}` : texto;
                    html += `<td class="celula-copiavel"${titleAttr} data-copy="${payload.replace(/"/g, '&quot;').replace(/'/g, '&#39;')}" onclick="copiarCelula(this)">${texto}</td>`;
                } else if (typeof c.tooltipFn === 'function') {
                    const tooltip = c.tooltipFn(linha); const texto = String(val); const titleAttr = (tooltip && tooltip !== texto) ? ` title="${tooltip.replace(/"/g, '&quot;')}"` : '';
                    html += `<td${titleAttr}>${texto}</td>`;
                } else { html += `<td>${val}</td>`; }
            });

            let valTotal = linha[colunaTotal.key];
            if (colunaTotal.key === '__dias') valTotal = colunaTotal.keyDias && linha[colunaTotal.keyDias] ? linha[colunaTotal.keyDias] : (camposData ? (diasInclusivos(linha[camposData.ini], linha[camposData.fim]) ?? '-----') : '-----');
            else if (colunaTotal.isDate) valTotal = fmtDataBR(valTotal);
            else if (valTotal === null || valTotal === undefined || valTotal === '') valTotal = '-----';
            html += `<td class="col-fixa-dir">${valTotal}</td></tr>`;
        });
        html += '</tbody></table></div>'; return html;
    };

    const sortArr = (arr, key) => [...arr].map((l, i) => ({ ...l, __idxOriginal: i })).sort((a, b) => {
        const d1 = parseDataBR(a[key]) || new Date(0);
        const d2 = parseDataBR(b[key]) || new Date(0);
        return d1 - d2;
    });

    const colunasInc = [{ key: 'matricula', label: 'Matrícula', width: '100px' }, { key: 'data_inicio', label: 'Data Início', isDate: true }, { key: 'data_fim', label: 'Data Fim', isDate: true }, { key: 'codigo_averbacao', label: 'Cód.' }, { key: 'denominacao', label: 'Denominação' }, { key: 'orgao_averbacao', label: 'Órgão' }, { key: 'cidade_origem', label: 'Cidade' }, { key: 'uf_origem', label: 'UF' }, { key: 'numero_processo', label: 'Processo' }, { key: 'numero_dodf', label: 'DODF' }, { key: 'data_publicacao_dodf', label: 'Pub. DODF', isDate: true }, { key: 'pagina_dodf', label: 'Pág. DODF' }, { key: '__dias', label: 'Total Dias', width: '90px' }];
    const colunasExc = [{ key: 'matricula', label: 'Matrícula', width: '100px' }, { key: 'quantidade_dias_excluidos', label: 'Dias Excluídos' }, { key: 'data_inicio_averbacao', label: 'Início Averbação', isDate: true }, { key: 'data_inicio_exclusao', label: 'Início Exclusão', isDate: true }, { key: 'data_fim_exclusao', label: 'Fim Exclusão', isDate: true }, { key: '__dias', label: 'Total Dias', width: '90px' }];
    const colunasAfa = [{ key: 'matricula', label: 'Matrícula', width: '100px' }, { key: 'cod_sub_historico', label: 'Cód. Sub-Histórico' }, { key: 'data_referencia', label: 'Data Referência', isDate: true }, { key: 'data_fim_afastamento', label: 'Fim Afastamento', isDate: true }, { key: 'dias_afastamento', label: 'Dias Afastado' }, { key: '__dias', label: 'Total Dias', width: '90px', keyDias: 'dias_afastamento' }];
    const colunasRev = [{ key: 'matricula', label: 'Matrícula', width: '100px' }, { key: 'data_inicio_aposentadoria', label: 'Início Aposentadoria', isDate: true }, { key: 'data_termino_aposentadoria', label: 'Término Aposentadoria', isDate: true }, { key: 'data_revisao_aposentadoria', label: 'Revisão Aposentadoria', isDate: true }, { key: 'dias_aposentado', label: 'Dias Aposentado' }, { key: '__dias', label: 'Total Dias', width: '90px', keyDias: 'dias_aposentado' }];
    const colunasLot = [{ key: 'matricula', label: 'Matrícula', width: '100px' }, { key: 'cargo', label: 'Cargo', width: '150px' }, { key: 'unidade_administrativa', label: 'COD U.A.', width: '110px', tooltipFn: (linha) => getUADescricao(linha.unidade_administrativa) }, { key: 'lotacao', label: 'Lotação', width: '320px', tooltipKey: 'lotacao_codigo', copyPrefixKey: 'lotacao_codigo' }, { key: 'inicio_escala', label: 'Início Escala', isDate: true, width: '90px' }, { key: 'fim_escala', label: 'Fim Escala', isDate: true, width: '90px' }, { key: '__dias', label: 'Total Dias', width: '90px' }];

    const soma = (arr, calc) => (arr || []).reduce((a, l) => a + (calc(l) || 0), 0);
    const estilo = 'display:flex; justify-content:space-between;';

    container.innerHTML = `
        <div id="cardElegibilidade" style="margin-bottom: 20px;"></div>
        <div class="ficha-header"><h2>📋 Ficha Cadastral</h2><span class="ficha-mat">Referência: <strong>${refDisplay}</strong></span></div>
        <div class="ficha-secao"><h3>Dados Pessoais</h3>
            <div class="ficha-grid" style="grid-template-columns: 5fr 1fr;">
                <div class="ficha-campo"><span class="label">Nome Completo</span><span class="valor">${v(d.nome)}</span></div>
                <div class="ficha-campo"><span class="label">Matrícula</span><span class="valor">${matDisplay}</span></div>
            </div>
            <div class="ficha-grid-4" style="grid-template-columns: 1fr 1fr 1fr 3fr;">
                <div class="ficha-campo"><span class="label">CPF</span><span class="valor">${fmtCPF(d.cpf)}</span></div>
                <div class="ficha-campo"><span class="label">Nascimento</span><span class="valor">${fmtDataBR(d.data_nascimento)}</span></div>
                <div class="ficha-campo"><span class="label">Sexo</span><span class="valor">${fmtSexo(d.sexo)}</span></div>
                <div class="ficha-campo"><span class="label">E-mail</span><span class="valor">${v((d.email || '').toLowerCase())}</span></div>
            </div>
        </div>
        <div class="ficha-secao"><h3>Dados Funcionais</h3>
            <div class="ficha-grid-4" style="grid-template-columns: 3fr 1fr 1fr 1fr;">
                <div class="ficha-campo"><span class="label">Cargo</span><span class="valor">${v(d.cargo)}</span></div>
                <div class="ficha-campo"><span class="label">Data de Admissão</span><span class="valor">${fmtDataBR(d.data_admissao)}</span></div>
                <div class="ficha-campo"><span class="label">Carga Horária</span><span class="valor">${fmtCH(d)}</span></div>
                <div class="ficha-campo"><span class="label">Status</span><span class="valor">${v(d.status)}</span></div>
            </div>
        </div>
        <div class="ficha-secao"><h3>Inclusão de Averbações</h3>
            ${renderTabela(sortArr(inc, 'data_inicio'), colunasInc, { grupoId: 'inc', camposData: { ini: 'data_inicio', fim: 'data_fim' }, duploCheck: true })}
            <div class="grupo-total" id="total-inc-averbado" style="${estilo}"></div>
            <div class="grupo-total" id="total-inc-magisterio" style="${estilo}"></div>
        </div>
        <div class="ficha-secao"><h3>Exclusão de Averbações</h3>
            ${renderTabela(sortArr(exc, 'data_inicio_exclusao'), colunasExc, { grupoId: 'exc', camposData: { ini: 'data_inicio_exclusao', fim: 'data_fim_exclusao' } })}
            <div class="grupo-total" id="total-exc" style="${estilo}"></div>
        </div>
        <div class="ficha-secao"><h3>Afastamentos</h3>
            ${renderTabela(sortArr(afa, 'data_referencia'), colunasAfa, { grupoId: 'afa', camposData: { ini: 'data_referencia', fim: 'data_fim_afastamento' } })}
            <div class="grupo-total" id="total-afa" style="${estilo}"></div>
        </div>
        <div class="ficha-secao"><h3>Reversão de Aposentadoria</h3>
            ${renderTabela(sortArr(rev, 'data_inicio_aposentadoria'), colunasRev, { grupoId: 'rev', camposData: { ini: 'data_inicio_aposentadoria', fim: 'data_termino_aposentadoria' } })}
            <div class="grupo-total" id="total-rev" style="${estilo}"></div>
        </div>
        ${isProfessor ? `
        <div class="ficha-secao"><h3>Lotações</h3>
            ${renderTabela(sortArr(lot, 'inicio_escala'), colunasLot, { grupoId: 'lot', camposData: { ini: 'inicio_escala', fim: 'fim_escala' } })}
            <div class="grupo-total" id="total-lot" style="${estilo}"></div>
        </div>` : ''}
        <div class="ficha-acoes">
            <button type="button" class="btn-acao btn-documento" onclick="abrirVisualizador()">Visualizar Demonstrativo</button>
        </div>
    `;
    setTimeout(() => recalcularTotais(), 0);
}

// Configurações
function abrirModalConfig() { renderizarConfig(); document.getElementById('modalConfigOverlay').classList.add('active'); document.body.classList.add('modal-open'); }
function fecharModalConfig() { document.getElementById('modalConfigOverlay').classList.remove('active'); document.body.classList.remove('modal-open'); dragConfigData = null; }
function mostrarToast(msg, durMs) {
    let el = document.getElementById('toastGlobal');
    if (!el) {
        el = document.createElement('div');
        el.id = 'toastGlobal';
        el.className = 'toast';
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('toast--visivel');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('toast--visivel'), durMs || 2600);
}

function renderizarConfig() {
    const content = document.getElementById('modalConfigContent'); if (!content) return;
    const grupos = [
        { key: 'inc', label: 'Averbações' },
        { key: 'exc', label: 'Exclusões' },
        { key: 'afa', label: 'Afastamentos' },
        { key: 'rev', label: 'Reversões' },
        { key: 'lot', label: 'Lotações' },
        { key: 'intervencao', label: 'Intervenção Manual' }
    ];
    let mascoteAtivo = false;
    try { mascoteAtivo = localStorage.getItem('ampulheta_mascote') === 'true'; } catch (e) { }

    content.innerHTML = `
        <div class="cfg-section">
            <div class="cfg-section-title">🔓 Edição de Checkboxes</div>
            <div class="cfg-grid">${grupos.map(g => `<label class="cfg-toggle"><input type="checkbox" data-config-grupo="${g.key}" ${configUnlocked[g.key] ? 'checked' : ''}><span>${g.label}</span></label>`).join('')}</div>
            <div class="cfg-hint">Marque a caixa para liberar a edição manual. As linhas alteradas ficam destacadas em laranja.</div>
        </div>
        <hr class="cfg-divider">
        <div class="cfg-section">
            <div class="cfg-section-title">⏳ Ampulheta</div>
            <label class="cfg-toggle">
                <input type="checkbox" id="cfgMascoteAmpulheta" ${mascoteAtivo ? 'checked' : ''}>
                <span>Exibir mascote na ampulheta</span>
            </label>
            <div class="cfg-hint">Mascote animado que aparece na ampulheta de processamento.</div>
        </div>
        <hr class="cfg-divider">
        <div class="cfg-section">
            <div class="cfg-section-title">↺ Restaurar</div>
            <button class="cfg-btn" id="btnResetarConfig">Restaurar configuração padrão</button>
        </div>
    `;
    content.querySelectorAll('input[data-config-grupo]').forEach(ch => {
        ch.addEventListener('change', (e) => {
            const g = e.target.dataset.configGrupo; configUnlocked[g] = e.target.checked;
            const unlocked = configUnlocked[g];
            let selector;
            if (g === 'inc') selector = '.linha-check-inc';
            else if (g === 'intervencao') selector = '.check-intervencao, .check-licenca, .check-falta-relatorio, .check-falta-manual, .check-ajuste';
            else selector = `.linha-check[data-grupo="${g}"]`;
            document.querySelectorAll(selector).forEach(el => { el.disabled = !unlocked; });
        });
    });
    document.getElementById('cfgMascoteAmpulheta').addEventListener('change', (e) => {
        try { localStorage.setItem('ampulheta_mascote', e.target.checked ? 'true' : 'false'); } catch (_) { }
        mostrarToast('Será aplicado na próxima vez que a ampulheta aparecer.');
    });
    document.getElementById('btnResetarConfig').addEventListener('click', () => {
        try { localStorage.setItem('ampulheta_mascote', 'false'); } catch (_) { }
        Object.keys(configUnlocked).forEach(k => configUnlocked[k] = false);
        document.querySelectorAll('.linha-check, .linha-check-inc, .check-intervencao, .check-licenca, .check-falta-relatorio, .check-falta-manual, .check-ajuste').forEach(ch => ch.disabled = true);
        renderizarConfig();
    });
}
function iniciarDragConfig(e) {
    if (e.target.closest('.window-controls') || e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
    dragConfigData = { startX: e.clientX, startY: e.clientY, box: document.getElementById('modalConfigBox') };
    document.addEventListener('mousemove', moverDragConfig); document.addEventListener('mouseup', pararDragConfig); e.preventDefault();
}
function moverDragConfig(e) { if (!dragConfigData) return; dragConfigData.box.style.transform = `translate(${e.clientX - dragConfigData.startX}px, ${e.clientY - dragConfigData.startY}px)`; }
function pararDragConfig() { dragConfigData = null; document.removeEventListener('mousemove', moverDragConfig); document.removeEventListener('mouseup', pararDragConfig); }

document.querySelector('.ano-atual').textContent = new Date().getFullYear();

// Converte a matrícula para maiúscula enquanto digita (ex.: x -> X)
document.addEventListener('input', e => {
    if (e.target.id !== 'pesquisa') return;
    const { selectionStart, selectionEnd } = e.target;
    e.target.value = e.target.value.toUpperCase();
    e.target.setSelectionRange(selectionStart, selectionEnd);
});
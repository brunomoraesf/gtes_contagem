// public/assets/scripts/intervencao-manual.js

let dadosIntervencao = [];
let dadosLicenca = [];
let dirtyIntervencao = false;
let dirtyLicenca = false;
let dadosFaltaRelatorio = [];
let dadosFaltaManual = [];
let dadosFaltaRelatorioOriginal = [];
let dadosFaltaManualOriginal = [];
let dirtyFalta = false;

// ===== FUNÇÃO AUXILIAR DE MODAL (SUBSTITUI O ALERT) =====
function mostrarAviso(titulo, mensagem, callbackOk, callbackCancelar) {
    const modal = document.getElementById('modalErro');
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalMensagem').innerHTML = mensagem;

    const btnCancelar = document.getElementById('modalBtnCancelar');
    const btnOk = document.getElementById('modalBtnFechar');

    btnCancelar.onclick = null;
    btnOk.onclick = null;

    if (callbackCancelar) {
        btnCancelar.style.display = 'inline-flex';
        btnCancelar.onclick = () => {
            modal.classList.remove('active');
            if (callbackCancelar) callbackCancelar();
        };
    } else {
        btnCancelar.style.display = 'none';
    }

    btnOk.onclick = () => {
        modal.classList.remove('active');
        if (callbackOk) callbackOk();
    };

    modal.classList.add('active');
}

// ===== CONTROLE DE AJUDA =====

function abrirModalAjuda() {
    document.getElementById('modalAjuda').classList.add('active');
}

function fecharModalAjuda() {
    document.getElementById('modalAjuda').classList.remove('active');
}

function abrirModalAjudaLicenca() {
    document.getElementById('modalAjudaLicenca').classList.add('active');
}

function fecharModalAjudaLicenca() {
    document.getElementById('modalAjudaLicenca').classList.remove('active');
}

// ===== CARREGAR DADOS DO JSON =====
function carregarDadosDoJSON() {
    if (typeof dadosFicha !== 'undefined' && dadosFicha) {
        dadosIntervencao = Array.isArray(dadosFicha.intervencoes_manuais) ? [...dadosFicha.intervencoes_manuais] : [];
        dadosLicenca = Array.isArray(dadosFicha.licencas_medicas_manuais) ? [...dadosFicha.licencas_medicas_manuais] : [];
        dadosFaltaRelatorio = Array.isArray(dadosFicha.faltas_relatorio) ? [...dadosFicha.faltas_relatorio] : [];
        dadosFaltaManual = Array.isArray(dadosFicha.faltas_manuais) ? [...dadosFicha.faltas_manuais] : [];
    } else {
        dadosIntervencao = [];
        dadosLicenca = [];
        dadosFaltaRelatorio = [];
        dadosFaltaManual = [];
    }
}

// ===== BOLINHA DE ALERTA NO BOTÃO "INTERVENÇÃO MANUAL" =====
function setBadgeAba(el, temDados, tooltip) {
    if (!el) return;
    let badge = el.querySelector('.badge-aba');
    if (!temDados) {
        if (badge) badge.remove();
        return;
    }
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'badge-aba';
        badge.textContent = '!';
        el.appendChild(badge);
    }
    badge.title = tooltip;
}

function atualizarBolinhaIntervencao() {
    const badge = document.getElementById('badgeIntervencao');
    const f = (typeof dadosFicha !== 'undefined' && dadosFicha) ? dadosFicha : {};

    const tooltip = 'Existem dados carregados.';

    const temLotacao = Array.isArray(f.intervencoes_manuais) && f.intervencoes_manuais.length > 0;
    const temLicenca = Array.isArray(f.licencas_medicas_manuais) && f.licencas_medicas_manuais.length > 0;
    const temFaltaRel = Array.isArray(f.faltas_relatorio) && f.faltas_relatorio.length > 0;
    const temFaltaMan = Array.isArray(f.faltas_manuais) && f.faltas_manuais.length > 0;
    const temFalta = temFaltaRel || temFaltaMan;
    const temAlgum = temLotacao || temLicenca || temFalta;

    if (badge) {
        badge.style.display = temAlgum ? 'flex' : 'none';
        badge.title = tooltip;
    }

    setBadgeAba(document.querySelector('[data-aba="lotacao"]'), temLotacao, tooltip);
    setBadgeAba(document.querySelector('[data-aba="licenca"]'), temLicenca, tooltip);
    setBadgeAba(document.querySelector('[data-aba="falta"]'), temFalta, tooltip);

    setBadgeAba(document.querySelector('.subaba-btn[data-subaba="relatorio"]'), temFaltaRel, tooltip);
    setBadgeAba(document.querySelector('.subaba-btn[data-subaba="manual"]'), temFaltaMan, tooltip);
}

// Observa mudanças no botão "Intervenção Manual" (disabled) para atualizar a bolinha
(function observarBotaoIntervencao() {
    const btn = document.getElementById('btnIntervencaoManual');
    if (!btn) return;
    const observer = new MutationObserver(() => {
        atualizarBolinhaIntervencao();
    });
    observer.observe(btn, { attributes: true, attributeFilter: ['disabled'] });
    atualizarBolinhaIntervencao();
})();

// ===== VERIFICA CARREIRA (PROFESSOR vs ASSISTÊNCIA) =====
function isProfessorCarreira() {
    try {
        if (typeof dadosFicha !== 'undefined' && dadosFicha) {
            const cargo = (dadosFicha.cadastro && dadosFicha.cadastro.cargo) || '';
            if (/PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(cargo)) return true;
            const lots = dadosFicha.lotacoes || [];
            if (lots.some(l => /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(l.cargo || ''))) return true;
        }
    } catch (e) { }
    if (window.calculosGlobais && window.calculosGlobais.tempoMagisterioDias > 0) return true;
    return false;
}

// ===== CONTROLE DE ABAS =====
function trocarAba(aba) {
    const abaLot = document.getElementById('aba-lotacao');
    const abaLic = document.getElementById('aba-licenca');
    const abaFalta = document.getElementById('aba-falta');
    const tabLot = document.querySelector('[data-aba="lotacao"]');
    const tabLic = document.querySelector('[data-aba="licenca"]');
    const tabFalta = document.querySelector('[data-aba="falta"]');
    const isProf = isProfessorCarreira();

    if (abaLot) abaLot.style.display = 'none';
    if (abaLic) abaLic.style.display = 'none';
    if (abaFalta) abaFalta.style.display = 'none';
    if (tabLot) tabLot.classList.remove('active');
    if (tabLic) tabLic.classList.remove('active');
    if (tabFalta) tabFalta.classList.remove('active');

    if (aba === 'licenca') {
        abaLic.style.display = 'flex';
        tabLic.classList.add('active');
        const avisoLic = document.getElementById('aviso-carreira-licenca');
        const btnInserirLic = document.getElementById('btnInserirLicenca');
        if (!isProf) {
            if (avisoLic) avisoLic.style.display = 'block';
            if (btnInserirLic) btnInserirLic.disabled = true;
        } else {
            if (avisoLic) avisoLic.style.display = 'none';
            if (btnInserirLic) btnInserirLic.disabled = false;
        }
        atualizarTabelaLicenca();
    } else if (aba === 'falta') {
        abaFalta.style.display = 'flex';
        tabFalta.classList.add('active');
        atualizarTabelaFalta();
    } else {
        abaLot.style.display = 'flex';
        tabLot.classList.add('active');
        const avisoLot = document.getElementById('aviso-carreira-lotacao');
        const btnInserirLot = document.querySelector('button[onclick="abrirModalInserirTexto()"]');
        const tbody = document.getElementById('tbody-intervencao');
        if (!isProf) {
            if (avisoLot) avisoLot.style.display = 'block';
            if (btnInserirLot) {
                btnInserirLot.disabled = true;
                btnInserirLot.title = 'Disponível apenas para carreira de magistério.';
            }
            if (dadosIntervencao.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>';
                document.getElementById('total-geral-intervencao').textContent = '0 dias';
                document.getElementById('tempo-especial').textContent = '0';
                document.getElementById('tempo-nao-especial').textContent = '0';
                document.getElementById('btnAplicarIntervencao').disabled = true;
            } else {
                atualizarTabelaIntervencao();
            }
        } else {
            if (avisoLot) avisoLot.style.display = 'none';
            const diasGap = (window.calculosGlobais && window.calculosGlobais.diasGapMag) ? window.calculosGlobais.diasGapMag : 0;
            if (dadosIntervencao.length > 0) {
                if (btnInserirLot) {
                    btnInserirLot.disabled = diasGap <= 0;
                    btnInserirLot.title = diasGap <= 0 ? 'Este servidor não possui Lotações não contabilizadas para intervir.' : '';
                }
                atualizarTabelaIntervencao();
            } else if (diasGap <= 0) {
                if (btnInserirLot) {
                    btnInserirLot.disabled = true;
                    btnInserirLot.title = 'Este servidor não possui Lotações não contabilizadas para intervir.';
                }
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #dc2626; font-weight: 600;">Não há períodos não contabilizados (Gap) para este servidor.</td></tr>';
                document.getElementById('total-geral-intervencao').textContent = '0 dias';
                document.getElementById('tempo-especial').textContent = '0';
                document.getElementById('tempo-nao-especial').textContent = '0';
                document.getElementById('btnAplicarIntervencao').disabled = true;
            } else {
                if (btnInserirLot) {
                    btnInserirLot.disabled = false;
                    btnInserirLot.title = '';
                }
                atualizarTabelaIntervencao();
            }
        }
    }
}

// ===== CONTROLE DE MODAIS =====

function abrirModalIntervencao() {
    document.getElementById('modalIntervencao').classList.add('active');
    document.body.classList.add('modal-open');
    carregarDadosDoJSON();
    dirtyIntervencao = false;
    dirtyLicenca = false;
    dirtyFalta = false;
    dadosFaltaRelatorioOriginal = JSON.parse(JSON.stringify(dadosFaltaRelatorio));
    dadosFaltaManualOriginal = JSON.parse(JSON.stringify(dadosFaltaManual));
    atualizarBolinhaIntervencao();
    trocarAba('lotacao');
}

function cancelarIntervencao() {
    const temDados = dadosIntervencao.length > 0 || dadosLicenca.length > 0 || dirtyFalta;
    if (temDados) {
        mostrarAviso(
            'Cancelar Intervenção',
            'Deseja realmente cancelar? Os dados não aplicados serão perdidos.',
            () => {
                dadosIntervencao = [];
                dadosLicenca = [];
                dadosFaltaRelatorio = JSON.parse(JSON.stringify(dadosFaltaRelatorioOriginal));
                dadosFaltaManual = JSON.parse(JSON.stringify(dadosFaltaManualOriginal));
                dirtyFalta = false;
                atualizarTabelaIntervencao();
                atualizarTabelaLicenca();
                atualizarTabelaFalta();
                document.getElementById('modalIntervencao').classList.remove('active');
                document.body.classList.remove('modal-open');
            }
        );
    } else {
        document.getElementById('modalIntervencao').classList.remove('active');
        document.body.classList.remove('modal-open');
    }
}

// ===== MODAL DE INSERIR TEXTO (LOTAÇÃO) =====

function abrirModalInserirTexto() {
    document.getElementById('texto-intervencao').value = '';
    document.getElementById('modalInserirTexto').classList.add('active');
    document.body.classList.add('modal-open');
}

function fecharModalInserirTexto() {
    document.getElementById('modalInserirTexto').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) {
        document.body.classList.remove('modal-open');
    }
}

function cancelarInserirTexto() {
    fecharModalInserirTexto();
}

function limparTextoIntervencao() {
    document.getElementById('texto-intervencao').value = '';
    document.getElementById('texto-intervencao').focus();
}

function limparIntervencao() {
    if (dadosIntervencao.length === 0) {
        mostrarAviso('Aviso', 'Não há dados na tabela para limpar.');
        return;
    }
    mostrarAviso(
        'Limpar Tabela',
        'Deseja realmente limpar todos os dados inseridos na tabela?',
        () => {
            dadosIntervencao = [];
            atualizarTabelaIntervencao();
        }
    );
}

// ===== MODAL DE INSERIR TEXTO (LICENÇA MÉDICA) =====

function abrirModalInserirLicenca() {
    if (!isProfessorCarreira()) {
        mostrarAviso('Atenção', 'Licenças médicas só podem ser inseridas para carreira de magistério.');
        return;
    }
    document.getElementById('texto-licenca').value = '';
    document.getElementById('modalInserirLicenca').classList.add('active');
    document.body.classList.add('modal-open');
}

function fecharModalInserirLicenca() {
    document.getElementById('modalInserirLicenca').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) {
        document.body.classList.remove('modal-open');
    }
}

function cancelarInserirLicenca() {
    fecharModalInserirLicenca();
}

function limparTextaLicenca() {
    document.getElementById('texto-licenca').value = '';
    document.getElementById('texto-licenca').focus();
}

function limparLicenca() {
    if (dadosLicenca.length === 0) {
        mostrarAviso('Aviso', 'Não há dados na tabela para limpar.');
        return;
    }
    mostrarAviso(
        'Limpar Tabela',
        'Deseja realmente limpar todos os dados inseridos na tabela?',
        () => {
            dadosLicenca = [];
            atualizarTabelaLicenca();
        }
    );
}

function cancelarLicenca() {
    if (dadosLicenca.length > 0) {
        mostrarAviso(
            'Cancelar Licenças',
            'Deseja realmente cancelar? Os dados não aplicados serão perdidos.',
            () => {
                dadosLicenca = [];
                atualizarTabelaLicenca();
                document.getElementById('modalIntervencao').classList.remove('active');
                document.body.classList.remove('modal-open');
            }
        );
    } else {
        document.getElementById('modalIntervencao').classList.remove('active');
        document.body.classList.remove('modal-open');
    }
}

// ===== INTERCEPTOR DE COLAGEM (MANTÉM A FORMATAÇÃO DE TABELA) =====
function attachPasteHandler(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.addEventListener('paste', function (e) {
        const html = e.clipboardData.getData('text/html');
        if (!html) return;
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const table = doc.querySelector('table');
            if (table) {
                e.preventDefault();
                let textResult = '';
                const rows = table.querySelectorAll('tr');
                rows.forEach(row => {
                    const cells = row.querySelectorAll('td, th');
                    const rowData = [];
                    cells.forEach(cell => rowData.push(cell.innerText.trim()));
                    if (rowData.join('').trim() !== '') {
                        textResult += rowData.join('\t') + '\n';
                    }
                });
                const textarea = this;
                const startPos = textarea.selectionStart;
                const endPos = textarea.selectionEnd;
                textarea.value = textarea.value.substring(0, startPos) + textResult + textarea.value.substring(endPos);
            }
        } catch (err) {
            console.error('Erro ao processar colagem de tabela:', err);
        }
    });
}

attachPasteHandler('texto-intervencao');
attachPasteHandler('texto-licenca');

// ===== AUXILIAR: VERIFICA PALAVRAS DE PERÍODO EM ABERTO =====
function isPeriodoAberto(texto) {
    const regexAberto = /presente|momento|atualidade|hoje|curso|atualmente|vigente|data atual|atividade|atual/i;
    return regexAberto.test(texto);
}

// ===== PARSER DE TEXTO (REUTILIZÁVEL) =====
function parseTexto(texto, tipo) {
    let linhas = texto.split('\n').map(l => l.trim()).filter(l => l !== '');
    let novosDados = [];

    const regexDatas = /(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{2,4})/g;
    const checkEspecial = (tipo === 'licenca') ? ehLicencaEspecial : ehMagisterio;

    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i];
        const datasStr = linha.match(regexDatas);

        if (datasStr && datasStr.length > 0) {
            let dataIni = null;
            let dataFim = null;
            let nextLineUsed = false;

            dataIni = datasStr[0];

            if (datasStr.length >= 2) {
                dataFim = datasStr[datasStr.length - 1];
            } else {
                if (isPeriodoAberto(linha)) {
                    const hoje = new Date();
                    dataFim = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
                } else {
                    const proxLinha = linhas[i + 1] || '';
                    const proxDatas = proxLinha.match(regexDatas);
                    if (proxDatas && proxDatas.length > 0) {
                        dataFim = proxDatas[0];
                        nextLineUsed = true;
                    } else if (isPeriodoAberto(proxLinha)) {
                        const hoje = new Date();
                        dataFim = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
                        nextLineUsed = true;
                    }
                }
            }

            if (dataIni && dataFim) {
                const d1 = parseData(dataIni);
                const d2 = parseData(dataFim);
                let isErro = false;
                let dias = 0;

                if (d1 && d2) {
                    if (d1 > d2) {
                        isErro = true;
                    } else {
                        dias = calcularDias(dataIni, dataFim);
                    }
                }

                let exercicio = '';
                if (linha.includes('\t')) {
                    const cols = linha.split('\t');
                    const idxData = cols.findIndex(c => c.match(regexDatas));
                    if (idxData > 0) {
                        exercicio = cols[idxData - 1].trim();
                    }
                }
                if (!exercicio) {
                    const idxPrimeiraData = linha.indexOf(datasStr[0]);
                    if (idxPrimeiraData > 0) {
                        exercicio = linha.substring(0, idxPrimeiraData).trim();
                        exercicio = exercicio.replace(/\s+a$/i, '').replace(/\s+até$/i, '').replace(/\s+-$/i, '').trim();
                    }
                }
                if (!exercicio && i > 0) {
                    exercicio = linhas[i - 1].trim();
                }
                if (!exercicio) exercicio = 'Exercício Desconhecido';

                const isEspecial = checkEspecial(exercicio);

                novosDados.push({
                    exercicio, dataIni, dataFim, isEspecial, dias, isErro
                });

                if (nextLineUsed) {
                    i++;
                }
            }
        }
    }
    return novosDados;
}

// ===== CLASSIFICADORES =====

function ehMagisterio(exercicio) {
    const descNorm = String(exercicio || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
    const cfg = window.LOTACOES_KEYWORDS || { EXCLUSAO: [], INCLUSAO: [] };
    if ((cfg.EXCLUSAO || []).some(k => descNorm.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()))) return false;
    if ((cfg.INCLUSAO || []).some(k => descNorm.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()))) return true;
    return false;
}

function ehLicencaEspecial(exercicio) {
    const descNorm = String(exercicio || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
    const regex = /\b(?:ART\.?\s*|ARTIGO\s*(?:N\.?\s*)?|AT\.?\s*|A\.?\s*)134\b/i;
    return regex.test(descNorm);
}

// ===== PROCESSAR TEXTO (LOTAÇÃO) =====

function processarTextoIntervencao() {
    const texto = document.getElementById('texto-intervencao').value;
    if (!texto.trim()) {
        mostrarAviso('Aviso', 'O campo de texto está vazio. Cole os dados antes de prosseguir.');
        return;
    }

    const novosDados = parseTexto(texto, 'lotacao');
    if (novosDados.length === 0) {
        mostrarAviso('Erro de Formatação', 'Não foi possível identificar os períodos. Verifique as datas e tente novamente.');
        return;
    }

    dadosIntervencao = [...novosDados];
    dadosIntervencao.sort((a, b) => parseData(a.dataIni) - parseData(b.dataIni));
    dirtyIntervencao = true;

    fecharModalInserirTexto();
    atualizarTabelaIntervencao();
}

// ===== PROCESSAR TEXTO (LICENÇA MÉDICA) =====

function processarTextaLicenca() {
    const texto = document.getElementById('texto-licenca').value;
    if (!texto.trim()) {
        mostrarAviso('Aviso', 'O campo de texto está vazio. Cole os dados antes de prosseguir.');
        return;
    }

    const novosDados = parseTexto(texto, 'licenca');
    if (novosDados.length === 0) {
        mostrarAviso('Erro de Formatação', 'Não foi possível identificar os períodos. Verifique as datas e tente novamente.');
        return;
    }

    dadosLicenca = [...novosDados];
    dadosLicenca.sort((a, b) => parseData(a.dataIni) - parseData(b.dataIni));
    dirtyLicenca = true;

    fecharModalInserirLicenca();
    atualizarTabelaLicenca();
}

// ===== DATAS =====

function parseData(s) {
    if (!s) return new Date(0);
    if (isPeriodoAberto(s)) return new Date();
    const p = s.split(/[\/\-\.]/);
    if (p.length === 3) {
        let ano = parseInt(p[2], 10);
        if (p[2].length === 2) ano = ano > 50 ? ano + 1900 : ano + 2000;
        return new Date(ano, parseInt(p[1], 10) - 1, parseInt(p[0], 10));
    }
    return new Date(0);
}

function formatarDataVisual(s) {
    if (!s) return '';
    if (isPeriodoAberto(s)) {
        const hoje = new Date();
        return `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
    }
    const p = s.split(/[\/\-\.]/);
    if (p.length === 3) {
        let ano = p[2];
        if (ano.length === 2) ano = parseInt(ano, 10) > 50 ? `19${ano}` : `20${ano}`;
        return `${p[0]}/${p[1]}/${ano}`;
    }
    return s;
}

function calcularDias(ini, fim) {
    const d1 = parseData(ini);
    const d2 = parseData(fim);
    if (isNaN(d1) || isNaN(d2)) return 0;
    const t1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
    const t2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
    const diff = Math.abs(t2 - t1);
    return Math.round(diff / (1000 * 60 * 60 * 24)) + 1;
}

function calcularDiasUnificados(listaOriginal) {
    if (!listaOriginal || listaOriginal.length === 0) return 0;
    const intervalos = listaOriginal.map(l => {
        const d1 = parseData(l.dataIni);
        const d2 = parseData(l.dataFim);
        return {
            inicio: Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate()),
            fim: Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate())
        };
    }).sort((a, b) => a.inicio - b.inicio);

    const unidos = [intervalos[0]];
    for (let i = 1; i < intervalos.length; i++) {
        const atual = intervalos[i];
        const ultimo = unidos[unidos.length - 1];
        if (atual.inicio <= ultimo.fim) ultimo.fim = Math.max(ultimo.fim, atual.fim);
        else unidos.push(atual);
    }

    let total = 0;
    for (const int of unidos) {
        const diff = Math.abs(int.fim - int.inicio);
        total += Math.round(diff / (1000 * 60 * 60 * 24)) + 1;
    }
    return total;
}

// ===== RENDERIZAÇÃO DA TABELA (LOTAÇÃO) =====

function atualizarTabelaIntervencao() {
    const tbody = document.getElementById('tbody-intervencao');
    const btnAplicar = document.getElementById('btnAplicarIntervencao');

    if (dadosIntervencao.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>';
        document.getElementById('total-geral-intervencao').textContent = '0 dias';
        document.getElementById('tempo-especial').textContent = '0';
        document.getElementById('tempo-nao-especial').textContent = '0';
        btnAplicar.disabled = true;
        return;
    }

    tbody.innerHTML = '';

    dadosIntervencao.forEach((item, index) => {
        const tr = document.createElement('tr');
        let isConcomitante = false;

        if (item.isErro) {
            tr.style.backgroundColor = '#fce4e4';
            tr.style.color = '#c0392b';
            tr.title = 'Erro: A data de fim é menor que a data de início. Corrija o texto.';
            tr.style.cursor = 'help';
        } else {
            dadosIntervencao.forEach((outro, idxOutro) => {
                if (index !== idxOutro && !outro.isErro) {
                    const d1Ini = parseData(item.dataIni).getTime();
                    const d1Fim = parseData(item.dataFim).getTime();
                    const d2Ini = parseData(outro.dataIni).getTime();
                    const d2Fim = parseData(outro.dataFim).getTime();
                    if (d1Ini <= d2Fim && d1Fim >= d2Ini) isConcomitante = true;
                }
            });
            if (isConcomitante) tr.title = 'Período concomitante detectado';
            tr.style.cursor = 'help';
        }

        const disabledAttr = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';
        const checkedAttr = item.isEspecial ? 'checked' : '';
        const classeExercicio = (!item.isErro && isConcomitante) ? 'texto-concomitante' : '';

        tr.innerHTML = `
            <td style="text-align:center;">
                <input type="checkbox" class="check-intervencao" data-idx="${index}" ${checkedAttr} ${disabledAttr}>
            </td>
            <td class="${classeExercicio}">${item.exercicio}</td>
            <td>${formatarDataVisual(item.dataIni)}</td>
            <td>${formatarDataVisual(item.dataFim)}</td>
            <td style="text-align:right;">${item.isErro ? '<strong>Erro</strong>' : item.dias + ' dias'}</td>
        `;
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.check-intervencao').forEach(chk => {
        chk.addEventListener('change', (e) => {
            const idx = parseInt(e.target.dataset.idx);
            dadosIntervencao[idx].isEspecial = e.target.checked;
            dirtyIntervencao = true;
            const tr = e.target.closest('tr');
            if (tr && !dadosIntervencao[idx].isErro) tr.style.background = '#ffe699';
            recalcularTotaisIntervencao();
            btnAplicar.disabled = !dirtyIntervencao || dadosIntervencao.length === 0;
        });
    });

    recalcularTotaisIntervencao();
    btnAplicar.disabled = !dirtyIntervencao || dadosIntervencao.length === 0;
}

function recalcularTotaisIntervencao() {
    const validos = dadosIntervencao.filter(i => !i.isErro);
    const especiais = validos.filter(i => i.isEspecial);

    const diasEspeciais = calcularDiasUnificados(especiais);
    const totalGeral = calcularDiasUnificados(validos);
    const diasNaoEspeciais = Math.max(0, totalGeral - diasEspeciais);

    document.getElementById('tempo-especial').textContent = diasEspeciais.toLocaleString('pt-BR');
    document.getElementById('tempo-nao-especial').textContent = diasNaoEspeciais.toLocaleString('pt-BR');
    document.getElementById('total-geral-intervencao').textContent = `${totalGeral} dias`;
}

// ===== RENDERIZAÇÃO DA TABELA (LICENÇA MÉDICA) =====

function atualizarTabelaLicenca() {
    const tbody = document.getElementById('tbody-licenca');
    const btnAplicar = document.getElementById('btnAplicarLicenca');

    if (dadosLicenca.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>';
        document.getElementById('tempo-licenca').textContent = '0';
        document.getElementById('total-geral-licenca').textContent = '0 dias';
        btnAplicar.disabled = true;
        return;
    }

    tbody.innerHTML = '';

    dadosLicenca.forEach((item, index) => {
        const tr = document.createElement('tr');
        let isConcomitante = false;

        if (item.isErro) {
            tr.style.backgroundColor = '#fce4e4';
            tr.style.color = '#c0392b';
            tr.title = 'Erro: A data de fim é menor que a data de início. Corrija o texto.';
            tr.style.cursor = 'help';
        } else {
            dadosLicenca.forEach((outro, idxOutro) => {
                if (index !== idxOutro && !outro.isErro) {
                    const d1Ini = parseData(item.dataIni).getTime();
                    const d1Fim = parseData(item.dataFim).getTime();
                    const d2Ini = parseData(outro.dataIni).getTime();
                    const d2Fim = parseData(outro.dataFim).getTime();
                    if (d1Ini <= d2Fim && d1Fim >= d2Ini) isConcomitante = true;
                }
            });
            if (isConcomitante) tr.title = 'Período concomitante detectado';
            tr.style.cursor = 'help';
        }

        const disabledAttr = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';
        const checkedAttr = item.isEspecial ? 'checked' : '';
        // Destaque verde para Art. 134
        const classeExercicio = item.isEspecial ? 'destaque-licenca' : '';

        tr.innerHTML = `
            <td style="text-align:center;">
                <input type="checkbox" class="check-licenca" data-idx="${index}" ${checkedAttr} ${disabledAttr}>
            </td>
            <td class="${classeExercicio}">${item.exercicio}</td>
            <td>${formatarDataVisual(item.dataIni)}</td>
            <td>${formatarDataVisual(item.dataFim)}</td>
            <td style="text-align:right;">${item.isErro ? '<strong>Erro</strong>' : item.dias + ' dias'}</td>
        `;
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.check-licenca').forEach(chk => {
        chk.addEventListener('change', (e) => {
            const idx = parseInt(e.target.dataset.idx);
            dadosLicenca[idx].isEspecial = e.target.checked;
            dirtyLicenca = true;
            const tr = e.target.closest('tr');
            if (tr && !dadosLicenca[idx].isErro) tr.style.background = '#ffe699';
            recalcularTotaisLicenca();
            btnAplicar.disabled = !dirtyLicenca || dadosLicenca.length === 0;
        });
    });

    recalcularTotaisLicenca();
    btnAplicar.disabled = !dirtyLicenca || dadosLicenca.length === 0;
}

function recalcularTotaisLicenca() {
    const validos = dadosLicenca.filter(i => !i.isErro);
    const especiais = validos.filter(i => i.isEspecial);

    document.getElementById('tempo-licenca').textContent = calcularDiasUnificados(especiais).toLocaleString('pt-BR');
    document.getElementById('total-geral-licenca').textContent = `${calcularDiasUnificados(validos)} dias`;
}

// ===== INTEGRAÇÃO COM O BACKEND =====

function aplicarIntervencao() {
    if (dadosIntervencao.some(i => i.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas com datas inválidas (fundo vermelho). Corrija o texto colado antes de aplicar.');
        return;
    }
    if (dadosIntervencao.length === 0) return;

    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }

    const btn = document.getElementById('btnAplicarIntervencao');
    const originalText = btn.textContent;
    btn.textContent = 'Salvando...';
    btn.disabled = true;

    fetch('/api/salvar-intervencao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula, intervencoes: dadosIntervencao })
    })
        .then(async resp => {
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        })
        .then(data => {
            document.getElementById('modalIntervencao').classList.remove('active');
            document.body.classList.remove('modal-open');
            mostrarAviso('Sucesso', 'Intervenção salva com sucesso! A ficha será recalculada.', () => {
                dadosIntervencao = [];
                dirtyIntervencao = false;
                document.getElementById('btnBuscar').click();
            });
        })
        .catch(err => {
            mostrarAviso('Erro ao Salvar', err.message);
        })
        .finally(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        });
}

function aplicarLicenca() {
    if (dadosLicenca.some(i => i.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas com datas inválidas (fundo vermelho). Corrija o texto colado antes de aplicar.');
        return;
    }
    if (dadosLicenca.length === 0) return;

    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }

    const btn = document.getElementById('btnAplicarLicenca');
    const originalText = btn.textContent;
    btn.textContent = 'Salvando...';
    btn.disabled = true;

    fetch('/api/salvar-intervencao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula, intervencoes: dadosLicenca, tipo: 'licenca_medica' })
    })
        .then(async resp => {
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        })
        .then(data => {
            document.getElementById('modalIntervencao').classList.remove('active');
            document.body.classList.remove('modal-open');
            mostrarAviso('Sucesso', 'Licenças médicas salvas com sucesso! A ficha será recalculada.', () => {
                dadosLicenca = [];
                dirtyLicenca = false;
                document.getElementById('btnBuscar').click();
            });
        })
        .catch(err => {
            mostrarAviso('Erro ao Salvar', err.message);
        })
        .finally(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        });
}

// ===== FALTAS =====

function abrirModalAjudaFalta() {
    document.getElementById('modalAjudaFalta').classList.add('active');
}
function fecharModalAjudaFalta() {
    document.getElementById('modalAjudaFalta').classList.remove('active');
}

function abrirModalInserirFalta() {
    document.getElementById('texto-falta').value = '';
    document.getElementById('modalInserirFalta').classList.add('active');
    document.body.classList.add('modal-open');
}
function fecharModalInserirFalta() {
    document.getElementById('modalInserirFalta').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) {
        document.body.classList.remove('modal-open');
    }
}
function cancelarInserirFalta() { fecharModalInserirFalta(); }
function limparTextoFalta() {
    document.getElementById('texto-falta').value = '';
    document.getElementById('texto-falta').focus();
}

function trocarSubAbaFalta(sub) {
    const mapa = {
        relatorio: document.getElementById('subaba-falta-relatorio'),
        manual: document.getElementById('subaba-falta-manual'),
        consolidado: document.getElementById('subaba-falta-consolidado')
    };
    const btns = document.querySelectorAll('.subaba-btn[data-subaba]');
    Object.values(mapa).forEach(el => { if (el) el.style.display = 'none'; });
    btns.forEach(b => b.classList.remove('active'));
    if (mapa[sub]) mapa[sub].style.display = 'block';
    const btnAtivo = document.querySelector(`.subaba-btn[data-subaba="${sub}"]`);
    if (btnAtivo) btnAtivo.classList.add('active');
}

function ordenarFaltas(lista) {
    function parseRef(ref) {
        if (!ref) return { ano: 9999, mes: 99 };
        const m = /(\d{1,2})[\/\-.](\d{2,4})/.exec(ref);
        if (m) {
            let ano = parseInt(m[2], 10);
            if (m[2].length === 2) ano += ano < 50 ? 2000 : 1900;
            return { ano, mes: parseInt(m[1], 10) };
        }
        const m2 = /^(\d{2})(\d{4})$/.exec(ref);
        if (m2) return { ano: parseInt(m2[2], 10), mes: parseInt(m2[1], 10) };
        return { ano: 9999, mes: 99 };
    }
    return [...lista].sort((a, b) => {
        const ra = parseRef(a.referencia);
        const rb = parseRef(b.referencia);
        if (ra.ano !== rb.ano) return ra.ano - rb.ano;
        return ra.mes - rb.mes;
    });
}

function parseFaltaLine(linha) {
    let texto = linha.trim();
    if (!texto) return null;

    let qty = null;
    let ref = '-----';
    let versao = '-----';
    let desc = '-----';

    // 1) Quantidade
    const mQty = texto.match(/(\d+)\s*faltas?\b/i);
    if (mQty) {
        qty = parseInt(mQty[1], 10);
        texto = texto.replace(mQty[0], ' ').trim();
    } else {
        const mTrail = texto.match(/(?:^|\s)(\d+)\s*$/);
        if (mTrail) {
            qty = parseInt(mTrail[1], 10);
            texto = texto.replace(/(?:^|\s)\d+\s*$/, '').trim();
        }
    }
    if (qty === null) {
        return { descricao: '-----', versao: '-----', referencia: '-----', faltas: 0, isErro: true, textoOriginal: linha };
    }

    // 2) Referência (MM/AAAA, M/AAAA, MM-AAAA, MM.AAAA, M/AA, MM/AA, MMAAAA)
    let mRef = texto.match(/\b(\d{1,2})[\/\-.](\d{2,4})\b/);
    if (mRef) {
        let mes = mRef[1].padStart(2, '0');
        let ano = mRef[2];
        if (ano.length === 2) {
            const n = parseInt(ano, 10);
            ano = String(n < 50 ? 2000 + n : 1900 + n);
        }
        ref = `${mes}/${ano}`;
        texto = texto.replace(mRef[0], ' ').trim();
    } else {
        const mRefNoSep = texto.match(/\b(\d{2})(\d{4})\b/);
        if (mRefNoSep) {
            ref = `${mRefNoSep[1]}/${mRefNoSep[2]}`;
            texto = texto.replace(mRefNoSep[0], ' ').trim();
        }
    }

    // 3) Versão (número curto ao final)
    texto = texto.trim();
    const mVer = texto.match(/(?:^|\s)(\d{1,3})\s*$/);
    if (mVer) {
        versao = mVer[1];
        texto = texto.replace(/(?:^|\s)\d{1,3}\s*$/, '').trim();
    }

    // 4) Descrição
    if (texto) desc = texto;

    return { descricao: desc, versao: versao, referencia: ref, faltas: qty, isErro: false, textoOriginal: linha };
}

function processarTextoFalta() {
    const texto = document.getElementById('texto-falta').value;
    if (!texto.trim()) {
        mostrarAviso('Aviso', 'O campo de texto está vazio. Cole os dados antes de prosseguir.');
        return;
    }

    const linhas = texto.split('\n').map(l => l.trim()).filter(l => l !== '');
    const novos = [];
    linhas.forEach(linha => {
        if (!/\d/.test(linha)) return; // ignora cabeçalhos sem números
        const p = parseFaltaLine(linha);
        if (p) novos.push(p);
    });

    if (novos.length === 0) {
        mostrarAviso('Erro de Formatação', 'Não foi possível identificar as faltas. Verifique o formato e tente novamente.');
        return;
    }

    dadosFaltaManual = novos.map(item => ({ ...item, selected: item.selected !== false }));
    // Remove entradas com 0 faltas (não fazem sentido e não devem ir ao JSON)
    dadosFaltaManual = dadosFaltaManual.filter(i => i.isErro || (parseInt(i.faltas, 10) || 0) > 0);
    dirtyFalta = true;

    fecharModalInserirFalta();
    trocarSubAbaFalta('manual');
    atualizarTabelaFalta();
}

function atualizarTabelaFalta() {
    const tbodyRel = document.getElementById('tbody-falta-relatorio');
    const tbodyMan = document.getElementById('tbody-falta-manual');
    const tbodyCons = document.getElementById('tbody-falta-consolidado');
    const btnAplicar = document.getElementById('btnAplicarFalta');
    if (!tbodyRel || !tbodyMan || !tbodyCons || !btnAplicar) return;

    // Filtra faltas 0 (defensivo — não devem aparecer nem ser salvas)
    dadosFaltaRelatorio = dadosFaltaRelatorio.filter(i => (parseInt(i.faltas, 10) || 0) > 0);
    dadosFaltaManual = dadosFaltaManual.filter(i => i.isErro || (parseInt(i.faltas, 10) || 0) > 0);

    // Ordena
    dadosFaltaRelatorio = ordenarFaltas(dadosFaltaRelatorio);
    dadosFaltaManual = ordenarFaltas(dadosFaltaManual);

    // ===== RELATÓRIO =====
    let totalRel = 0;
    if (dadosFaltaRelatorio.length === 0) {
        tbodyRel.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px; color: #64748b;">Não há dados.</td></tr>';
    } else {
        tbodyRel.innerHTML = '';
        dadosFaltaRelatorio.forEach((item, index) => {
            const tr = document.createElement('tr');
            const checked = item.selected !== false ? 'checked' : '';
            const disabled = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';
            tr.innerHTML = `
                <td style="text-align: center;">
                    <input type="checkbox" class="check-falta-relatorio" data-idx="${index}" ${checked} ${disabled}>
                </td>
                <td>${item.descricao || 'Tab. Relatório'}</td>
                <td>${item.referencia || '-----'}</td>
                <td style="text-align: right;">${item.faltas} dias</td>
            `;
            tbodyRel.appendChild(tr);
            if (item.selected !== false) totalRel += parseInt(item.faltas, 10) || 0;
        });
        tbodyRel.querySelectorAll('.check-falta-relatorio').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.idx);
                dadosFaltaRelatorio[idx].selected = e.target.checked;
                dirtyFalta = true;
                const tr = e.target.closest('tr');
                if (tr) tr.style.background = '#ffe699';
                atualizarTabelaFalta();
            });
        });
    }
    document.getElementById('total-falta-relatorio').textContent = `${totalRel} dias`;

    // ===== MANUAL =====
    let totalMan = 0;
    if (dadosFaltaManual.length === 0) {
        tbodyMan.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px; color: #64748b;">Não foram incluídos dados.</td></tr>';
    } else {
        tbodyMan.innerHTML = '';
        dadosFaltaManual.forEach((item, index) => {
            const tr = document.createElement('tr');
            if (item.isErro) {
                tr.style.backgroundColor = '#fce4e4';
                tr.style.color = '#c0392b';
                tr.title = 'Não foi possível interpretar esta linha. Padrão esperado: "descrição versão MM/AAAA quantidade_de_faltas" (ex.: CADPES45 1 01/2001 3 faltas).';
                tr.style.cursor = 'help';
                tr.innerHTML = `
                    <td style="text-align: center;">—</td>
                    <td>${item.textoOriginal || '?'}</td>
                    <td>-----</td>
                    <td style="text-align: right;"><strong>Erro</strong></td>
                `;
            } else {
                const checked = item.selected !== false ? 'checked' : '';
                const disabled = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';
                tr.innerHTML = `
                    <td style="text-align: center;">
                        <input type="checkbox" class="check-falta-manual" data-idx="${index}" ${checked} ${disabled}>
                    </td>
                    <td>${item.descricao || '-----'}</td>
                    <td>${item.referencia || '-----'}</td>
                    <td style="text-align: right;">${item.faltas} dias</td>
                `;
                totalMan += (item.selected !== false) ? (parseInt(item.faltas, 10) || 0) : 0;
            }
            tbodyMan.appendChild(tr);
        });
        tbodyMan.querySelectorAll('.check-falta-manual').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.idx);
                dadosFaltaManual[idx].selected = e.target.checked;
                dirtyFalta = true;
                const tr = e.target.closest('tr');
                if (tr) tr.style.background = '#ffe699';
                atualizarTabelaFalta();
            });
        });
    }
    document.getElementById('total-falta-manual').textContent = `${totalMan} dias`;

    // ===== CONSOLIDADO (somente marcados, somente leitura) =====
    const relMarcados = dadosFaltaRelatorio.filter(i => i.selected !== false);
    const manMarcados = dadosFaltaManual.filter(i => !i.isErro && i.selected !== false);
    const consolidado = ordenarFaltas([...relMarcados, ...manMarcados]);
    let totalCons = 0;
    if (consolidado.length === 0) {
        tbodyCons.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 20px; color: #64748b;">Nenhuma falta marcada.</td></tr>';
    } else {
        tbodyCons.innerHTML = '';
        consolidado.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.descricao || '-----'}</td>
                <td>${item.referencia || '-----'}</td>
                <td style="text-align: right;">${item.faltas} dias</td>
            `;
            tbodyCons.appendChild(tr);
            totalCons += parseInt(item.faltas, 10) || 0;
        });
    }
    document.getElementById('total-falta-consolidado').textContent = `${totalCons} dias`;

    // ===== TOTAIS GERAIS =====
    const somaTotal = totalRel + totalMan;
    document.getElementById('total-falta').textContent = somaTotal.toLocaleString('pt-BR');
    document.getElementById('total-falta-rel').textContent = totalRel.toLocaleString('pt-BR');
    document.getElementById('total-falta-man').textContent = totalMan.toLocaleString('pt-BR');
    document.getElementById('total-falta-geral').textContent = somaTotal.toLocaleString('pt-BR');

    btnAplicar.disabled = !dirtyFalta;
}

function limparFalta() {
    if (dadosFaltaManual.length === 0) {
        mostrarAviso('Aviso', 'Não há dados manuais para limpar.');
        return;
    }
    mostrarAviso(
        'Limpar Manual',
        'Deseja realmente limpar todos os dados manuais?',
        () => {
            dadosFaltaManual = [];
            dirtyFalta = true;
            atualizarTabelaFalta();
        }
    );
}

function cancelarFalta() {
    if (dirtyFalta) {
        mostrarAviso(
            'Cancelar Faltas',
            'Deseja realmente cancelar? Os dados não aplicados serão perdidos.',
            () => {
                dadosFaltaManual = [];
                dirtyFalta = false;
                atualizarTabelaFalta();
                document.getElementById('modalIntervencao').classList.remove('active');
                document.body.classList.remove('modal-open');
            }
        );
    } else {
        document.getElementById('modalIntervencao').classList.remove('active');
        document.body.classList.remove('modal-open');
    }
}

function aplicarFalta() {
    if (!dirtyFalta) return;
    if (dadosFaltaManual.some(i => i.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas com erros (fundo vermelho). Corrija o texto colado antes de aplicar.');
        return;
    }

    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }

    const btn = document.getElementById('btnAplicarFalta');
    const originalText = btn.textContent;
    btn.textContent = 'Salvando...';
    btn.disabled = true;

    const savedRel = [...dadosFaltaRelatorio];
    const savedMan = [...dadosFaltaManual];

    fetch('/api/salvar-intervencao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            matricula,
            tipo: 'falta',
            faltas_relatorio: savedRel,
            faltas_manuais: savedMan
        })
    })
        .then(async resp => {
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        })
        .then(data => {
            if (typeof dadosFicha !== 'undefined' && dadosFicha) {
                dadosFicha.faltas_relatorio = savedRel;
                dadosFicha.faltas_manuais = savedMan;
            }
            atualizarBolinhaIntervencao();
            document.getElementById('modalIntervencao').classList.remove('active');
            document.body.classList.remove('modal-open');
            mostrarAviso('Sucesso', 'Faltas salvas com sucesso!', () => {
                dadosFaltaManual = [];
                dirtyFalta = false;
                document.getElementById('btnBuscar').click();
            });
        })
        .catch(err => {
            mostrarAviso('Erro ao Salvar', err.message);
        })
        .finally(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        });
}

// Handler de colagem para o textarea de faltas
attachPasteHandler('texto-falta');
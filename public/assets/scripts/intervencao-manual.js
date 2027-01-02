// public/assets/scripts/intervencao-manual.js

// ===== ESTADO =====
let dadosIntervencao = [];
let dadosIntervencaoReferencia = [];
let estadoIntervencao = 'limpo'; // 'limpo' | 'editado' | 'aplicado'
let estadoPreEdicaoIntervencao = 'limpo';

let dadosLicenca = [];
let dadosLicencaReferencia = [];
let estadoLicenca = 'limpo';
let estadoPreEdicaoLicenca = 'limpo';

let dadosFaltaRelatorio = [];
let dadosFaltaRelatorioReferencia = [];
let dadosFaltaManual = [];
let dadosFaltaManualReferencia = [];
let estadoFalta = 'limpo';
let estadoPreEdicaoFalta = 'limpo';

let dadosAjuste = [];
let dadosAjusteReferencia = [];
let estadoAjuste = 'limpo';
let estadoPreEdicaoAjuste = 'limpo';

// ===== FUNÇÃO AUXILIAR DE MODAL =====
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
        btnCancelar.textContent = 'Voltar';
        btnCancelar.onclick = () => {
            modal.classList.remove('active');
            if (callbackCancelar) callbackCancelar();
        };
    } else {
        btnCancelar.style.display = 'none';
    }

    btnOk.textContent = 'OK';
    btnOk.onclick = () => {
        modal.classList.remove('active');
        if (callbackOk) callbackOk();
    };

    modal.classList.add('active');
}

// ===== ESTADO DAS ABAS =====
function marcarEditado(aba) {
    if (aba === 'ajuste' && estadoAjuste !== 'editado') {
        estadoPreEdicaoAjuste = estadoAjuste;
        estadoAjuste = 'editado';
    }
    if (aba === 'lotacao') {
        if (estadoIntervencao !== 'editado') {
            estadoPreEdicaoIntervencao = estadoIntervencao;
            estadoIntervencao = 'editado';
        }
    } else if (aba === 'licenca') {
        if (estadoLicenca !== 'editado') {
            estadoPreEdicaoLicenca = estadoLicenca;
            estadoLicenca = 'editado';
        }
    } else if (aba === 'falta') {
        if (estadoFalta !== 'editado') {
            estadoPreEdicaoFalta = estadoFalta;
            estadoFalta = 'editado';
        }
    }
    atualizarCorAba(aba);
    atualizarBotoesAplicarCancelar(aba);
}

function atualizarCorAba(aba) {
    const tab = document.querySelector(`[data-aba="${aba}"]`);
    if (!tab) return;
    tab.classList.remove('estado-editado', 'estado-aplicado');
    let estado = aba === 'ajuste' ? estadoAjuste : aba === 'lotacao' ? estadoIntervencao : (aba === 'licenca' ? estadoLicenca : estadoFalta);
    if (estado === 'editado') tab.classList.add('estado-editado');
    else if (estado === 'aplicado') tab.classList.add('estado-aplicado');
}

function atualizarBotoesAplicarCancelar(aba) {
    let idAplicar, idCancelar, estado;
    if (aba === 'lotacao') { idAplicar = 'btnAplicarIntervencao'; idCancelar = 'btnCancelarLotacao'; estado = estadoIntervencao; }
    else if (aba === 'licenca') { idAplicar = 'btnAplicarLicenca'; idCancelar = 'btnCancelarLicenca'; estado = estadoLicenca; }
    else if (aba === 'falta') { idAplicar = 'btnAplicarFalta'; idCancelar = 'btnCancelarFalta'; estado = estadoFalta; }
    else if (aba === 'ajuste') { idAplicar = 'btnAplicarAjuste'; idCancelar = 'btnCancelarAjuste'; estado = estadoAjuste; }
    else return;
    const btnAplicar = document.getElementById(idAplicar);
    const btnCancelar = document.getElementById(idCancelar);
    const habilitado = (estado === 'editado');
    if (btnAplicar) btnAplicar.disabled = !habilitado;
    if (btnCancelar) btnCancelar.disabled = !habilitado;
}

// ===== CONTROLE DE AJUDA =====
function abrirModalAjuda() { document.getElementById('modalAjuda').classList.add('active'); }
function fecharModalAjuda() { document.getElementById('modalAjuda').classList.remove('active'); }
function abrirModalAjudaLicenca() { document.getElementById('modalAjudaLicenca').classList.add('active'); }
function fecharModalAjudaLicenca() { document.getElementById('modalAjudaLicenca').classList.remove('active'); }
function abrirModalAjudaFalta() { document.getElementById('modalAjudaFalta').classList.add('active'); }
function fecharModalAjudaFalta() { document.getElementById('modalAjudaFalta').classList.remove('active'); }
function abrirModalAjudaAjuste() { document.getElementById('modalAjudaAjuste').classList.add('active'); }
function fecharModalAjudaAjuste() { document.getElementById('modalAjudaAjuste').classList.remove('active'); }

// ===== CARREGAR DADOS DO JSON =====
function carregarDadosDoJSON() {
    if (typeof dadosFicha !== 'undefined' && dadosFicha) {
        dadosIntervencao = Array.isArray(dadosFicha.intervencoes_manuais)
            ? JSON.parse(JSON.stringify(dadosFicha.intervencoes_manuais)) : [];
        dadosIntervencaoReferencia = JSON.parse(JSON.stringify(dadosIntervencao));

        dadosLicenca = Array.isArray(dadosFicha.licencas_medicas_manuais)
            ? JSON.parse(JSON.stringify(dadosFicha.licencas_medicas_manuais)) : [];
        dadosLicencaReferencia = JSON.parse(JSON.stringify(dadosLicenca));

        dadosFaltaRelatorio = Array.isArray(dadosFicha.faltas_relatorio)
            ? JSON.parse(JSON.stringify(dadosFicha.faltas_relatorio)) : [];
        dadosFaltaRelatorioReferencia = JSON.parse(JSON.stringify(dadosFaltaRelatorio));

        dadosFaltaManual = Array.isArray(dadosFicha.faltas_manuais)
            ? JSON.parse(JSON.stringify(dadosFicha.faltas_manuais)) : [];
        dadosFaltaManualReferencia = JSON.parse(JSON.stringify(dadosFaltaManual));

        dadosAjuste = Array.isArray(dadosFicha.ajustes_excepcionais)
            ? JSON.parse(JSON.stringify(dadosFicha.ajustes_excepcionais)) : [];
        dadosAjusteReferencia = JSON.parse(JSON.stringify(dadosAjuste));
    } else {
        dadosAjuste = []; dadosAjusteReferencia = [];
        dadosIntervencao = []; dadosIntervencaoReferencia = [];
        dadosLicenca = []; dadosLicencaReferencia = [];
        dadosFaltaRelatorio = []; dadosFaltaRelatorioReferencia = [];
        dadosFaltaManual = []; dadosFaltaManualReferencia = [];
    }
}

// ===== BOLINHA DE ALERTA =====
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
    const temAjuste = Array.isArray(f.ajustes_excepcionais) && f.ajustes_excepcionais.length > 0;
    const temAlgum = temLotacao || temLicenca || temFalta || temAjuste;
    setBadgeAba(document.querySelector('[data-aba="ajuste"]'), temAjuste, tooltip);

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

(function observarBotaoIntervencao() {
    const btn = document.getElementById('btnIntervencaoManual');
    if (!btn) return;
    const observer = new MutationObserver(() => { atualizarBolinhaIntervencao(); });
    observer.observe(btn, { attributes: true, attributeFilter: ['disabled'] });
    atualizarBolinhaIntervencao();
})();

// ===== CARREIRA =====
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
    const abaAju = document.getElementById('aba-ajuste');
    const tabAju = document.querySelector('[data-aba="ajuste"]');
    if (abaAju) abaAju.style.display = 'none';
    if (tabAju) tabAju.classList.remove('active');

    if (abaLot) abaLot.style.display = 'none';
    if (abaLic) abaLic.style.display = 'none';
    if (abaFalta) abaFalta.style.display = 'none';
    if (tabLot) tabLot.classList.remove('active');
    if (tabLic) tabLic.classList.remove('active');
    if (tabFalta) tabFalta.classList.remove('active');

    if (aba === 'ajuste') {
        abaAju.style.display = 'flex';
        tabAju.classList.add('active');
        atualizarTabelaAjuste();
    } else if (aba === 'licenca') {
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
            }
            atualizarBotoesAplicarCancelar('lotacao');
        } else {
            if (avisoLot) avisoLot.style.display = 'none';
            const diasGap = (window.calculosGlobais && window.calculosGlobais.diasGapMag) ? window.calculosGlobais.diasGapMag : 0;
            if (btnInserirLot) {
                btnInserirLot.disabled = diasGap <= 0;
                btnInserirLot.title = diasGap <= 0 ? 'Este servidor não possui Lotações não contabilizadas para intervir.' : '';
            }
            atualizarTabelaIntervencao();
        }
    }
}

// ===== CONTROLE DE MODAIS =====
function abrirModalIntervencao() {
    document.getElementById('modalIntervencao').classList.add('active');
    document.body.classList.add('modal-open');
    carregarDadosDoJSON();
    estadoIntervencao = 'limpo';
    estadoLicenca = 'limpo';
    estadoFalta = 'limpo';
    estadoPreEdicaoIntervencao = 'limpo';
    estadoPreEdicaoLicenca = 'limpo';
    estadoPreEdicaoFalta = 'limpo';
    estadoAjuste = 'limpo';
    estadoPreEdicaoAjuste = 'limpo';
    atualizarCorAba('ajuste');
    atualizarCorAba('lotacao');
    atualizarCorAba('licenca');
    atualizarCorAba('falta');
    atualizarBolinhaIntervencao();
    trocarAba('lotacao');
}

function fecharModalIntervencao() {
    const temEditado = estadoIntervencao === 'editado'
        || estadoLicenca === 'editado'
        || estadoFalta === 'editado'
        || estadoAjuste === 'editado';
    if (temEditado) {
        mostrarAviso(
            'Fechar',
            'Deseja realmente cancelar? Os dados não aplicados serão perdidos.',
            () => {
                document.getElementById('modalIntervencao').classList.remove('active');
                document.body.classList.remove('modal-open');
            }
        );
    } else {
        document.getElementById('modalIntervencao').classList.remove('active');
        document.body.classList.remove('modal-open');
    }
}

// ===== CANCELAR POR ABA (reverte ao estado de referência) =====
function cancelarLotacao() {
    if (estadoIntervencao !== 'editado') return;
    mostrarAviso(
        'Cancelar',
        'Deseja realmente cancelar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosIntervencao = JSON.parse(JSON.stringify(dadosIntervencaoReferencia));
            estadoIntervencao = estadoPreEdicaoIntervencao;
            atualizarTabelaIntervencao();
            atualizarCorAba('lotacao');
            atualizarBotoesAplicarCancelar('lotacao');
        }
    );
}

function cancelarLicenca() {
    if (estadoLicenca !== 'editado') return;
    mostrarAviso(
        'Cancelar',
        'Deseja realmente cancelar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosLicenca = JSON.parse(JSON.stringify(dadosLicencaReferencia));
            estadoLicenca = estadoPreEdicaoLicenca;
            atualizarTabelaLicenca();
            atualizarCorAba('licenca');
            atualizarBotoesAplicarCancelar('licenca');
        }
    );
}

function cancelarFalta() {
    if (estadoFalta !== 'editado') return;
    mostrarAviso(
        'Cancelar',
        'Deseja realmente cancelar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosFaltaRelatorio = JSON.parse(JSON.stringify(dadosFaltaRelatorioReferencia));
            dadosFaltaManual = JSON.parse(JSON.stringify(dadosFaltaManualReferencia));
            estadoFalta = estadoPreEdicaoFalta;
            atualizarTabelaFalta();
            atualizarCorAba('falta');
            atualizarBotoesAplicarCancelar('falta');
        }
    );
}

// ===== MODAIS DE INSERIR TEXTO =====
function abrirModalInserirTexto() {
    if (dadosIntervencao.length > 0) {
        mostrarAviso(
            'Inserir Novos Dados',
            'Deseja realmente inserir novos dados? Todos os dados atuais serão perdidos.',
            () => {
                document.getElementById('texto-intervencao').value = '';
                document.getElementById('modalInserirTexto').classList.add('active');
                document.body.classList.add('modal-open');
            }
        );
        return;
    }
    document.getElementById('texto-intervencao').value = '';
    document.getElementById('modalInserirTexto').classList.add('active');
    document.body.classList.add('modal-open');
}
function fecharModalInserirTexto() {
    document.getElementById('modalInserirTexto').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) document.body.classList.remove('modal-open');
}
function cancelarInserirTexto() { fecharModalInserirTexto(); }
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
        'Limpar',
        'Deseja realmente limpar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosIntervencao = [];
            marcarEditado('lotacao');
            atualizarTabelaIntervencao();
        }
    );
}

function abrirModalInserirLicenca() {
    if (!isProfessorCarreira()) {
        mostrarAviso('Atenção', 'Licenças médicas só podem ser inseridas para carreira de magistério.');
        return;
    }
    if (dadosLicenca.length > 0) {
        mostrarAviso(
            'Inserir Novos Dados',
            'Deseja realmente inserir novos dados? Todos os dados atuais serão perdidos.',
            () => {
                document.getElementById('texto-licenca').value = '';
                document.getElementById('modalInserirLicenca').classList.add('active');
                document.body.classList.add('modal-open');
            }
        );
        return;
    }
    document.getElementById('texto-licenca').value = '';
    document.getElementById('modalInserirLicenca').classList.add('active');
    document.body.classList.add('modal-open');
}
function fecharModalInserirLicenca() {
    document.getElementById('modalInserirLicenca').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) document.body.classList.remove('modal-open');
}
function cancelarInserirLicenca() { fecharModalInserirLicenca(); }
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
        'Limpar',
        'Deseja realmente limpar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosLicenca = [];
            marcarEditado('licenca');
            atualizarTabelaLicenca();
        }
    );
}

function abrirModalInserirFalta() {
    if (dadosFaltaManual.length > 0) {
        mostrarAviso(
            'Inserir Novos Dados',
            'Deseja realmente inserir novos dados? Todos os dados atuais serão perdidos.',
            () => {
                document.getElementById('texto-falta').value = '';
                document.getElementById('modalInserirFalta').classList.add('active');
                document.body.classList.add('modal-open');
            }
        );
        return;
    }
    document.getElementById('texto-falta').value = '';
    document.getElementById('modalInserirFalta').classList.add('active');
    document.body.classList.add('modal-open');
}
function fecharModalInserirFalta() {
    document.getElementById('modalInserirFalta').classList.remove('active');
    if (!document.getElementById('modalIntervencao').classList.contains('active')) document.body.classList.remove('modal-open');
}
function cancelarInserirFalta() { fecharModalInserirFalta(); }
function limparTextoFalta() {
    document.getElementById('texto-falta').value = '';
    document.getElementById('texto-falta').focus();
}

function limparFalta() {
    if (dadosFaltaManual.length === 0) {
        mostrarAviso('Aviso', 'Não há dados manuais para limpar.');
        return;
    }
    mostrarAviso(
        'Limpar',
        'Deseja realmente limpar? Todos os dados inseridos serão perdidos.',
        () => {
            dadosFaltaManual = [];
            marcarEditado('falta');
            atualizarTabelaFalta();
        }
    );
}

// ===== INTERCEPTOR DE COLAGEM =====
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
                    if (rowData.join('').trim() !== '') textResult += rowData.join('\t') + '\n';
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
attachPasteHandler('texto-falta');

// ===== AUXILIAR DE PERÍODO =====
function isPeriodoAberto(texto) {
    const regexAberto = /presente|momento|atualidade|hoje|curso|atualmente|vigente|data atual|atividade|atual/i;
    return regexAberto.test(texto);
}

// ===== PARSER DE TEXTO =====
function parseTexto(texto, tipo) {
    let linhas = texto.split('\n').map(l => l.trim()).filter(l => l !== '');
    let novosDados = [];
    const regexDatas = /(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{2,4})/g;
    const checkEspecial = (tipo === 'licenca') ? ehLicencaEspecial : ehMagisterio;

    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i];
        const datasStr = linha.match(regexDatas);
        if (datasStr && datasStr.length > 0) {
            let dataIni = null, dataFim = null, nextLineUsed = false;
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
                const d1 = parseData(dataIni), d2 = parseData(dataFim);
                let isErro = false, dias = 0;
                if (d1 && d2) {
                    if (d1 > d2) isErro = true; else dias = calcularDias(dataIni, dataFim);
                }
                let exercicio = '';
                if (linha.includes('\t')) {
                    const cols = linha.split('\t');
                    const idxData = cols.findIndex(c => c.match(regexDatas));
                    if (idxData > 0) exercicio = cols[idxData - 1].trim();
                }
                if (!exercicio) {
                    const idxPrimeiraData = linha.indexOf(datasStr[0]);
                    if (idxPrimeiraData > 0) {
                        exercicio = linha.substring(0, idxPrimeiraData).trim();
                        exercicio = exercicio.replace(/\s+a$/i, '').replace(/\s+até$/i, '').replace(/\s+-$/i, '').trim();
                    }
                }
                if (!exercicio && i > 0) exercicio = linhas[i - 1].trim();
                if (!exercicio) exercicio = 'Exercício Desconhecido';
                const isEspecial = checkEspecial(exercicio);
                novosDados.push({ exercicio, dataIni, dataFim, isEspecial, dias, isErro });
                if (nextLineUsed) i++;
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

// ===== PROCESSAR TEXTO =====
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
    marcarEditado('lotacao');
    fecharModalInserirTexto();
    atualizarTabelaIntervencao();
}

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
    marcarEditado('licenca');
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
    const d1 = parseData(ini), d2 = parseData(fim);
    if (isNaN(d1) || isNaN(d2)) return 0;
    const t1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
    const t2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
    return Math.round(Math.abs(t2 - t1) / (1000 * 60 * 60 * 24)) + 1;
}
function calcularDiasUnificados(listaOriginal) {
    if (!listaOriginal || listaOriginal.length === 0) return 0;
    const intervalos = listaOriginal.map(l => {
        const d1 = parseData(l.dataIni), d2 = parseData(l.dataFim);
        return { inicio: Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate()), fim: Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate()) };
    }).sort((a, b) => a.inicio - b.inicio);
    const unidos = [intervalos[0]];
    for (let i = 1; i < intervalos.length; i++) {
        const atual = intervalos[i];
        const ultimo = unidos[unidos.length - 1];
        if (atual.inicio <= ultimo.fim) ultimo.fim = Math.max(ultimo.fim, atual.fim);
        else unidos.push(atual);
    }
    let total = 0;
    for (const int of unidos) total += Math.round(Math.abs(int.fim - int.inicio) / (1000 * 60 * 60 * 24)) + 1;
    return total;
}

// ===== TABELA LOTAÇÃO =====
function atualizarTabelaIntervencao() {
    const tbody = document.getElementById('tbody-intervencao');
    const btnAplicar = document.getElementById('btnAplicarIntervencao');
    const btnCancelar = document.getElementById('btnCancelarLotacao');

    if (dadosIntervencao.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>';
        document.getElementById('total-geral-intervencao').textContent = '0 dias';
        document.getElementById('tempo-especial').textContent = '0';
        document.getElementById('tempo-nao-especial').textContent = '0';
        if (btnAplicar) btnAplicar.disabled = (estadoIntervencao !== 'editado');
        if (btnCancelar) btnCancelar.disabled = (estadoIntervencao !== 'editado');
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
                    const d1Ini = parseData(item.dataIni).getTime(), d1Fim = parseData(item.dataFim).getTime();
                    const d2Ini = parseData(outro.dataIni).getTime(), d2Fim = parseData(outro.dataFim).getTime();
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
            marcarEditado('lotacao');
            const tr = e.target.closest('tr');
            if (tr && !dadosIntervencao[idx].isErro) tr.style.background = '#ffe699';
            recalcularTotaisIntervencao();
        });
    });

    recalcularTotaisIntervencao();
    if (btnAplicar) btnAplicar.disabled = (estadoIntervencao !== 'editado');
    if (btnCancelar) btnCancelar.disabled = (estadoIntervencao !== 'editado');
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

// ===== TABELA LICENÇA =====
function atualizarTabelaLicenca() {
    const tbody = document.getElementById('tbody-licenca');
    const btnAplicar = document.getElementById('btnAplicarLicenca');
    const btnCancelar = document.getElementById('btnCancelarLicenca');

    if (dadosLicenca.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>';
        document.getElementById('tempo-licenca').textContent = '0';
        document.getElementById('total-geral-licenca').textContent = '0 dias';
        if (btnAplicar) btnAplicar.disabled = (estadoLicenca !== 'editado');
        if (btnCancelar) btnCancelar.disabled = (estadoLicenca !== 'editado');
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
                    const d1Ini = parseData(item.dataIni).getTime(), d1Fim = parseData(item.dataFim).getTime();
                    const d2Ini = parseData(outro.dataIni).getTime(), d2Fim = parseData(outro.dataFim).getTime();
                    if (d1Ini <= d2Fim && d1Fim >= d2Ini) isConcomitante = true;
                }
            });
            if (isConcomitante) tr.title = 'Período concomitante detectado';
            tr.style.cursor = 'help';
        }
        const disabledAttr = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';
        const checkedAttr = item.isEspecial ? 'checked' : '';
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
            marcarEditado('licenca');
            const tr = e.target.closest('tr');
            if (tr && !dadosLicenca[idx].isErro) tr.style.background = '#ffe699';
            recalcularTotaisLicenca();
        });
    });

    recalcularTotaisLicenca();
    if (btnAplicar) btnAplicar.disabled = (estadoLicenca !== 'editado');
    if (btnCancelar) btnCancelar.disabled = (estadoLicenca !== 'editado');
}

function recalcularTotaisLicenca() {
    const validos = dadosLicenca.filter(i => !i.isErro);
    const especiais = validos.filter(i => i.isEspecial);
    document.getElementById('tempo-licenca').textContent = calcularDiasUnificados(especiais).toLocaleString('pt-BR');
    document.getElementById('total-geral-licenca').textContent = `${calcularDiasUnificados(validos)} dias`;
}

// ===== FALTAS =====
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
    let qty = null, ref = '-----', versao = '-----', desc = '-----';
    const mQty = texto.match(/(\d+)\s*faltas?\b/i);
    if (mQty) { qty = parseInt(mQty[1], 10); texto = texto.replace(mQty[0], ' ').trim(); }
    else {
        const mTrail = texto.match(/(?:^|\s)(\d+)\s*$/);
        if (mTrail) { qty = parseInt(mTrail[1], 10); texto = texto.replace(/(?:^|\s)\d+\s*$/, '').trim(); }
    }
    if (qty === null) return { descricao: '-----', versao: '-----', referencia: '-----', faltas: 0, isErro: true, textoOriginal: linha };

    let mRef = texto.match(/\b(\d{1,2})[\/\-.](\d{2,4})\b/);
    if (mRef) {
        let mes = mRef[1].padStart(2, '0'), ano = mRef[2];
        if (ano.length === 2) { const n = parseInt(ano, 10); ano = String(n < 50 ? 2000 + n : 1900 + n); }
        ref = `${mes}/${ano}`;
        texto = texto.replace(mRef[0], ' ').trim();
    } else {
        const mRefNoSep = texto.match(/\b(\d{2})(\d{4})\b/);
        if (mRefNoSep) { ref = `${mRefNoSep[1]}/${mRefNoSep[2]}`; texto = texto.replace(mRefNoSep[0], ' ').trim(); }
    }
    texto = texto.trim();
    const mVer = texto.match(/(?:^|\s)(\d{1,3})\s*$/);
    if (mVer) { versao = mVer[1]; texto = texto.replace(/(?:^|\s)\d{1,3}\s*$/, '').trim(); }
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
        if (!/\d/.test(linha)) return;
        const p = parseFaltaLine(linha);
        if (p) novos.push(p);
    });
    if (novos.length === 0) {
        mostrarAviso('Erro de Formatação', 'Não foi possível identificar as faltas. Verifique o formato e tente novamente.');
        return;
    }
    dadosFaltaManual = novos.map(item => ({ ...item, selected: item.selected !== false }));
    dadosFaltaManual = dadosFaltaManual.filter(i => i.isErro || (parseInt(i.faltas, 10) || 0) > 0);
    marcarEditado('falta');
    fecharModalInserirFalta();
    trocarSubAbaFalta('manual');
    atualizarTabelaFalta();
}

function atualizarTabelaFalta() {
    const tbodyRel = document.getElementById('tbody-falta-relatorio');
    const tbodyMan = document.getElementById('tbody-falta-manual');
    const tbodyCons = document.getElementById('tbody-falta-consolidado');
    const btnAplicar = document.getElementById('btnAplicarFalta');
    const btnCancelar = document.getElementById('btnCancelarFalta');
    if (!tbodyRel || !tbodyMan || !tbodyCons || !btnAplicar) return;

    dadosFaltaRelatorio = dadosFaltaRelatorio.filter(i => (parseInt(i.faltas, 10) || 0) > 0);
    dadosFaltaManual = dadosFaltaManual.filter(i => i.isErro || (parseInt(i.faltas, 10) || 0) > 0);

    dadosFaltaRelatorio = ordenarFaltas(dadosFaltaRelatorio);
    dadosFaltaManual = ordenarFaltas(dadosFaltaManual);

    // RELATÓRIO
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
                marcarEditado('falta');
                const tr = e.target.closest('tr');
                if (tr) tr.style.background = '#ffe699';
                atualizarTabelaFalta();
            });
        });
    }
    document.getElementById('total-falta-relatorio').textContent = `${totalRel} dias`;

    // MANUAL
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
                marcarEditado('falta');
                const tr = e.target.closest('tr');
                if (tr) tr.style.background = '#ffe699';
                atualizarTabelaFalta();
            });
        });
    }
    document.getElementById('total-falta-manual').textContent = `${totalMan} dias`;

    // CONSOLIDADO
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

    // TOTAIS
    const somaTotal = totalRel + totalMan;
    document.getElementById('total-falta').textContent = somaTotal.toLocaleString('pt-BR');
    document.getElementById('total-falta-rel').textContent = totalRel.toLocaleString('pt-BR');
    document.getElementById('total-falta-man').textContent = totalMan.toLocaleString('pt-BR');
    document.getElementById('total-falta-geral').textContent = somaTotal.toLocaleString('pt-BR');

    if (btnAplicar) btnAplicar.disabled = (estadoFalta !== 'editado');
    if (btnCancelar) btnCancelar.disabled = (estadoFalta !== 'editado');
}

// ===== APLICAR (COM AMPULHETA) =====

async function aplicarIntervencao() {
    if (estadoIntervencao !== 'editado') return;
    if (dadosIntervencao.some(i => i.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas com datas inválidas (fundo vermelho). Corrija o texto colado antes de aplicar.');
        return;
    }
    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }

    const btn = document.getElementById('btnAplicarIntervencao');
    btn.disabled = true;

    try {
        await comAmpulheta(async () => {
            const resp = await fetch('/api/salvar-intervencao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ matricula, intervencoes: dadosIntervencao })
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        }, 3000);

        dadosFicha.intervencoes_manuais = JSON.parse(JSON.stringify(dadosIntervencao));
        dadosIntervencaoReferencia = JSON.parse(JSON.stringify(dadosIntervencao));
        estadoIntervencao = 'aplicado';
        estadoPreEdicaoIntervencao = 'aplicado';

        atualizarCorAba('lotacao');
        atualizarTabelaIntervencao();
        atualizarBolinhaIntervencao();

        if (typeof recalcularTotais === 'function') recalcularTotais();
    } catch (err) {
        mostrarAviso('Erro ao Salvar', err.message);
    } finally {
        btn.disabled = (estadoIntervencao !== 'editado');
    }
}

async function aplicarLicenca() {
    if (estadoLicenca !== 'editado') return;
    if (dadosLicenca.some(i => i.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas com datas inválidas (fundo vermelho). Corrija o texto colado antes de aplicar.');
        return;
    }
    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }

    const btn = document.getElementById('btnAplicarLicenca');
    btn.disabled = true;

    try {
        await comAmpulheta(async () => {
            const resp = await fetch('/api/salvar-intervencao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ matricula, intervencoes: dadosLicenca, tipo: 'licenca_medica' })
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        }, 3000);

        dadosFicha.licencas_medicas_manuais = JSON.parse(JSON.stringify(dadosLicenca));
        dadosLicencaReferencia = JSON.parse(JSON.stringify(dadosLicenca));
        estadoLicenca = 'aplicado';
        estadoPreEdicaoLicenca = 'aplicado';

        atualizarCorAba('licenca');
        atualizarTabelaLicenca();
        atualizarBolinhaIntervencao();

        if (typeof recalcularTotais === 'function') recalcularTotais();
    } catch (err) {
        mostrarAviso('Erro ao Salvar', err.message);
    } finally {
        btn.disabled = (estadoLicenca !== 'editado');
    }
}

async function aplicarFalta() {
    if (estadoFalta !== 'editado') return;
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
    btn.disabled = true;

    try {
        await comAmpulheta(async () => {
            const resp = await fetch('/api/salvar-intervencao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    matricula,
                    tipo: 'falta',
                    faltas_relatorio: dadosFaltaRelatorio,
                    faltas_manuais: dadosFaltaManual
                })
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        }, 3000);

        dadosFicha.faltas_relatorio = JSON.parse(JSON.stringify(dadosFaltaRelatorio));
        dadosFicha.faltas_manuais = JSON.parse(JSON.stringify(dadosFaltaManual));
        dadosFaltaRelatorioReferencia = JSON.parse(JSON.stringify(dadosFaltaRelatorio));
        dadosFaltaManualReferencia = JSON.parse(JSON.stringify(dadosFaltaManual));
        estadoFalta = 'aplicado';
        estadoPreEdicaoFalta = 'aplicado';

        atualizarCorAba('falta');
        atualizarTabelaFalta();
        atualizarBolinhaIntervencao();

        if (typeof recalcularTotais === 'function') recalcularTotais();
    } catch (err) {
        mostrarAviso('Erro ao Salvar', err.message);
    } finally {
        btn.disabled = (estadoFalta !== 'editado');
    }
}

// ===== AJUSTES EXCEPCIONAIS =====
attachPasteHandler('texto-ajuste');

function abrirModalInserirAjuste() {
    const abrir = () => {
        document.getElementById('texto-ajuste').value = '';
        document.getElementById('modalInserirAjuste').classList.add('active');
    };
    if (dadosAjuste.length === 0) return abrir();
    mostrarAviso('Inserir Novos Dados', 'Deseja realmente inserir novos dados? Todos os dados atuais serão perdidos.', abrir);
}

function fecharModalInserirAjuste() {
    document.getElementById('modalInserirAjuste').classList.remove('active');
}

// Linha: descrição  N dias  incluir|subtrair  contribuição|especial|ambos
function lerLinhaAjuste(linha) {
    const simples = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const m = linha.trim().match(/^(.+?)[\s;]+(\d+)\s*dias?[\s;]+(\S+)[\s;]+(\S+)$/i);
    const operacao = m && { incluir: 'incluir', inclusao: 'incluir', subtrair: 'subtrair', subtracao: 'subtrair' }[simples(m[3])];
    const afeta = m && simples(m[4]);
    const semMagisterio = !isProfessorCarreira();
    const valido = operacao && ['contribuicao', 'especial', 'ambos'].includes(afeta) && parseInt(m[2], 10) > 0;
    if (!valido) return { descricao: linha.trim(), isErro: true, selected: false };
    if (afeta === 'especial' && semMagisterio) {
        return { descricao: linha.trim(), isErro: true, selected: false, motivo: 'Tempo especial é só para carreira de magistério.' };
    }
    return { descricao: m[1].trim(), dias: parseInt(m[2], 10), operacao, afeta, selected: true };
}

function processarTextoAjuste() {
    const linhas = document.getElementById('texto-ajuste').value.split('\n')
        .filter(l => l.trim() && !/^\s*descri\S*\s+dias\s+opera/i.test(l));
    if (linhas.length === 0) {
        mostrarAviso('Aviso', 'O campo de texto está vazio. Informe os lançamentos antes de prosseguir.');
        return;
    }
    dadosAjuste = linhas.map(lerLinhaAjuste);
    marcarEditado('ajuste');
    fecharModalInserirAjuste();
    atualizarTabelaAjuste();
}

function atualizarTabelaAjuste() {
    const tbody = document.getElementById('tbody-ajuste');
    if (!tbody) return;
    const escapar = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const nomes = { incluir: 'Incluir', subtrair: 'Subtrair', contribuicao: 'Contribuição', especial: 'Especial', ambos: 'Ambos' };
    const disabled = (window.configUnlocked && window.configUnlocked.intervencao) ? '' : 'disabled';

    tbody.innerHTML = dadosAjuste.length === 0
        ? '<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">Nenhum dado inserido.</td></tr>'
        : dadosAjuste.map((a, i) => a.isErro
            ? `<tr style="background:#fce4e4; color:#c0392b;" title="${a.motivo || 'Linha não reconhecida.'}"><td style="text-align:center;">—</td><td colspan="4">${escapar(a.descricao)} <strong>(Erro)</strong></td></tr>`
            : `<tr${a.afeta === 'ambos' && !isProfessorCarreira() ? ' title="Conta só na contribuição (não é carreira de magistério)."' : ''}><td style="text-align:center;"><input type="checkbox" class="check-ajuste" data-idx="${i}" ${a.selected !== false ? 'checked' : ''} ${disabled}></td>
                <td>${escapar(a.descricao)}</td><td style="text-align:right;">${a.dias} dias</td>
                <td>${nomes[a.operacao]}</td><td>${nomes[a.afeta]}</td></tr>`).join('');

    tbody.querySelectorAll('.check-ajuste').forEach(chk => chk.addEventListener('change', e => {
        dadosAjuste[e.target.dataset.idx].selected = e.target.checked;
        marcarEditado('ajuste');
        atualizarTabelaAjuste();
    }));

    const saldo = destino => dadosAjuste.reduce((t, a) =>
        (a.isErro || a.selected === false || (a.afeta !== destino && a.afeta !== 'ambos'))
            ? t : t + (a.operacao === 'subtrair' ? -a.dias : a.dias), 0);
    const texto = n => n === 0 ? 'sem saldo' : `${n > 0 ? 'inclusão' : 'subtração'} de ${Math.abs(n)} dias`;
    document.getElementById('saldo-ajuste-contrib').textContent = texto(saldo('contribuicao'));
    document.getElementById('saldo-ajuste-especial').textContent = texto(isProfessorCarreira() ? saldo('especial') : 0);

    atualizarBotoesAplicarCancelar('ajuste');
}

function limparAjuste() {
    if (dadosAjuste.length === 0) {
        mostrarAviso('Aviso', 'Não há dados na tabela para limpar.');
        return;
    }
    mostrarAviso('Limpar', 'Deseja realmente limpar? Todos os dados inseridos serão perdidos.', () => {
        dadosAjuste = [];
        marcarEditado('ajuste');
        atualizarTabelaAjuste();
    });
}

function cancelarAjuste() {
    if (estadoAjuste !== 'editado') return;
    mostrarAviso('Cancelar', 'Deseja realmente cancelar? Os dados não aplicados serão perdidos.', () => {
        dadosAjuste = JSON.parse(JSON.stringify(dadosAjusteReferencia));
        estadoAjuste = estadoPreEdicaoAjuste;
        atualizarTabelaAjuste();
        atualizarCorAba('ajuste');
    });
}

async function aplicarAjuste() {
    if (estadoAjuste !== 'editado') return;
    if (dadosAjuste.some(a => a.isErro)) {
        mostrarAviso('Erro na Tabela', 'Existem linhas não reconhecidas (fundo vermelho). Corrija o texto antes de aplicar.');
        return;
    }
    const matricula = document.getElementById('pesquisa').value.trim();
    if (!matricula) {
        mostrarAviso('Erro', 'Não foi possível identificar a matrícula atual.');
        return;
    }
    const btn = document.getElementById('btnAplicarAjuste');
    btn.disabled = true;
    try {
        await comAmpulheta(async () => {
            const resp = await fetch('/api/salvar-intervencao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ matricula, intervencoes: dadosAjuste, tipo: 'ajuste_excepcional' })
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.erro || 'Erro ao salvar no servidor.');
            return data;
        }, 3000);

        dadosFicha.ajustes_excepcionais = JSON.parse(JSON.stringify(dadosAjuste));
        dadosAjusteReferencia = JSON.parse(JSON.stringify(dadosAjuste));
        estadoAjuste = 'aplicado';
        estadoPreEdicaoAjuste = 'aplicado';
        atualizarCorAba('ajuste');
        atualizarTabelaAjuste();
        atualizarBolinhaIntervencao();
        if (typeof recalcularTotais === 'function') recalcularTotais();
    } catch (err) {
        mostrarAviso('Erro ao Salvar', err.message);
    } finally {
        btn.disabled = (estadoAjuste !== 'editado');
    }
}

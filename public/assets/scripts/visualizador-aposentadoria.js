const urlParams = new URLSearchParams(window.location.search);
const matricula = urlParams.get('matricula');

if (!matricula) {
    document.getElementById('doc').innerHTML = '<h2>Matrícula não informada.</h2>';
} else {
    fetch(`/relatorios/servidor/servidor-${matricula}.json`)
        .then(r => r.json())
        .then(dados => renderizar(dados))
        .catch(e => document.getElementById('doc').innerHTML = '<h2>Erro ao carregar JSON do servidor.</h2>');
}

function formatarData(dataStr) {
    if (!dataStr) return '--/--/----';
    const s = String(dataStr).trim();
    if (s === '99999999' || s === '99/99/9999') {
        const hoje = new Date();
        return `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
    }
    if (s.length === 8) return `${s.slice(0, 2)}/${s.slice(2, 4)}/${s.slice(4, 8)}`;
    return s;
}

function parseDataOrdenacao(s) {
    if (!s) return new Date(0);
    const str = String(s).trim();
    if (str === '99999999' || str === '99/99/9999') return new Date();
    let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    m = /^(\d{2})(\d{2})(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return new Date(0);
}

function diasInclusivosLocal(ini, fim) {
    if (!ini || !fim) return 0;
    const p = (s) => {
        let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
        if (m) return new Date(m[3], m[2] - 1, m[1]);
        m = /^(\d{2})(\d{2})(\d{4})$/.exec(s);
        if (m) return new Date(m[3], m[2] - 1, m[1]);
        return null;
    };
    const d1 = p(ini), d2 = p(fim);
    if (!d1 || !d2) return 0;
    const aZero = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
    const bZero = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
    const ms = bZero - aZero;
    if (ms < 0) return 0;
    return Math.round(ms / 86400000) + 1;
}

function renderizar(dados) {
    const d = dados.cadastro || {};
    const c = dados.calculos || {};
    const regra = c.regra || {};

    const isProfessor = /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(d.cargo || '')
        || (Array.isArray(dados.lotacoes) && dados.lotacoes.some(l => /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(l.cargo || '')));

    const nome = d.nome || 'XXXXXXXXXXXXXXXXXXXXXXX';
    const mat = d.matricula || 'XXXXXXX';
    const cpf = d.cpf ? String(d.cpf).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : '-----';
    const nasc = formatarData(d.data_nascimento);
    const adm = formatarData(d.data_admissao);

    const rawSexo = String(d.sexo || '').trim().toUpperCase();
    const sexo = (rawSexo === '2' || rawSexo === 'F' || rawSexo.includes('FEM')) ? 'Feminino' : 'Masculino';

    const status = d.status || 'XXXXXXXXXXXX';
    const cargo = d.cargo || 'XXXXXXXXXXXX';
    const ch = (parseInt(d.carga_horaria_principal) || 0) + (parseInt(d.carga_horaria_secundaria) || 0);

    const hoje = new Date();
    const dataEmissao = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;

    // ===== CARD DE ELEGIBILIDADE =====
    let cardElegibilidadeHtml = '';
    if (regra && regra.nome) {
        const elegivel = regra.elegivel;
        const cor = elegivel ? '#16a34a' : '#dc2626';
        const bg = elegivel ? '#f0fdf4' : '#fef2f2';
        const borda = elegivel ? '#bbf7d0' : '#fecaca';

        const htmlRequisitos = regra.detalhes.map(req => `
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid #e2e8f0; padding:4px 0; font-size:12px;">
                <span>${req.req}</span>
                <span style="font-weight:600; color:${req.ok ? '#16a34a' : '#dc2626'}">${req.ok ? '✅' : '❌'} ${req.atual}</span>
            </div>
        `).join('');

        cardElegibilidadeHtml = `
            <div class="card-elegibilidade" style="background: ${bg}; border: 1.5px solid ${borda}; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; gap: 10px;">
                    <h3 style="margin: 0; color: ${cor}; font-size: 15px; white-space: nowrap;">
                        ${elegivel ? '🎯' : '⚠️'} Contagem preliminar — ${regra.nome}
                    </h3>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 280px; gap: 15px;">
                    <div>
                        <p style="margin: 0 0 6px 0; font-size: 13px; display: flex; flex-direction: column;">
                            <strong>Idade:</strong>
                            <span>${c.idade || 0} anos</span>
                        </p>
                        <p style="margin: 0 0 6px 0; font-size: 13px; display: flex; flex-direction: column;">
                            <strong>Tempo de Contribuição:</strong>
                            <span>${c.tempoContribuicaoDias || 0} dias (${c.tempoContribuicaoAMD?.texto || '0 anos'})</span>
                        </p>
                        ${(c.tempoMagisterioDias && c.tempoMagisterioDias > 0) ? `
                        <p style="margin: 0 0 6px 0; font-size: 13px; display: flex; flex-direction: column;">
                            <strong>Tempo Especial (Magistério):</strong>
                            <span>${c.tempoMagisterioDias.toLocaleString('pt-BR')} dias (${c.tempoMagisterioAMD?.texto || '0 anos'})</span>
                        </p>
                        ` : ''}
                        <p style="margin: 0 0 6px 0; font-size: 13px; color: #2563eb; display: flex; flex-direction: column;">
                            <strong>Previsão de Elegibilidade:</strong>
                            <span>${c.dataElegibilidade || '---'}</span>
                        </p>
                    </div>
                    <div style="background: #fff; border-radius: 6px; padding: 8px 10px; border: 1px solid #e2e8f0; align-self: start;">
                        <div style="font-weight: bold; margin-bottom: 4px; font-size: 11px; text-transform: uppercase; color: #64748b;">Requisitos</div>
                        ${htmlRequisitos}
                    </div>
                </div>
                <div style="margin-top: 8px; font-size: 11px; color: #64748b; text-align: justify;"><strong>Fundamentação:</strong> ${regra.fundamentacao}</div>
            </div>
        `;
    }

    // ===== TEXTO DE LEGISLAÇÃO =====
    let textoLegislacaoHtml = '';
    if (regra && regra.nome) {
        const elegivelTexto = regra.elegivel ? 'faz' : 'fará';
        textoLegislacaoHtml = `
            <div class="secao-legislacao">
                <p>De acordo com a contagem de tempo de serviço efetuada por esta Gerência, informa-se que o(a) servidor(a) <strong>${elegivelTexto}</strong> jus ao abono de permanência ou aposentadoria nos termos do (${regra.fundamentacao}), <strong>a contar de ${c.dataElegibilidade || '---'}</strong>.</p>
            </div>
        `;
    }

    // ===== SEÇÃO 1: INCLUSÃO DE TEMPO =====
    let averbacoesHtml = '';
    if (dados.inc_averbacoes && dados.inc_averbacoes.length > 0) {
        const incOrd = [...dados.inc_averbacoes].sort((a, b) => parseDataOrdenacao(a.data_inicio) - parseDataOrdenacao(b.data_inicio));
        incOrd.forEach((l) => {
            averbacoesHtml += `<div class="lista-item"><strong>${diasInclusivosLocal(l.data_inicio, l.data_fim) || 0} dias</strong>, ${formatarData(l.data_inicio)} a ${formatarData(l.data_fim)}, ${l.denominacao || 'FUNÇÃO'}, ${l.orgao_averbacao || 'EFEITOS'}.</div>`;
        });
    } else averbacoesHtml = '<p>Nenhuma averbação registrada.</p>';


    // ===== SEÇÃO 2: EXCLUSÃO DE TEMPO =====
    let deduzidosHtml = '';
    const deduzidosLista = [];
    if (dados.exc_averbacoes) {
        dados.exc_averbacoes.forEach((l) => {
            const temDatasExclusao = l.data_inicio_exclusao || l.data_fim_exclusao;
            const diasExc = parseInt(l.quantidade_dias_excluidos, 10) || 0;
            const refInicio = l.data_inicio_exclusao || l.data_inicio_averbacao;
            let htmlItem = '';
            if (temDatasExclusao) {
                htmlItem = `<div class="lista-item">${formatarData(l.data_inicio_exclusao)} a ${formatarData(l.data_fim_exclusao)} — EXCLUSÃO DE AVERBAÇÃO${diasExc ? ` (${diasExc} dias)` : ''}</div>`;
            } else if (diasExc > 0) {
                htmlItem = `<div class="lista-item"><strong>${diasExc} dias</strong> — EXCLUSÃO DE AVERBAÇÃO${refInicio ? ` (ref. averbação ${formatarData(refInicio)})` : ''}</div>`;
            } else {
                htmlItem = `<div class="lista-item">${formatarData(l.data_inicio_exclusao)} a ${formatarData(l.data_fim_exclusao)} — EXCLUSÃO DE AVERBAÇÃO</div>`;
            }
            deduzidosLista.push({ data: refInicio || l.data_inicio_exclusao || '', html: htmlItem });
        });
    }
    if (dados.afastamentos) {
        dados.afastamentos.forEach((l) => {
            const cod = String(l.cod_sub_historico || '').trim().padStart(3, '0');
            const desc = window.DICIONARIO_AFASTAMENTOS[cod] || 'AFASTAMENTO';
            const diasAfa = parseInt(l.dias_afastamento, 10) || diasInclusivosLocal(l.data_referencia, l.data_fim_afastamento) || 0;
            deduzidosLista.push({
                data: l.data_referencia || '',
                html: `<div class="lista-item"><strong>${diasAfa} dias</strong>, ${formatarData(l.data_referencia)} a ${formatarData(l.data_fim_afastamento)} — ${cod} - ${desc}</div>`
            });
        });
    }
    if (dados.reversao_aposentadoria) {
        dados.reversao_aposentadoria.forEach((l) => {
            const diasRev = parseInt(l.dias_aposentado, 10) || diasInclusivosLocal(l.data_inicio_aposentadoria, l.data_termino_aposentadoria) || 0;
            deduzidosLista.push({
                data: l.data_inicio_aposentadoria || '',
                html: `<div class="lista-item"><strong>${diasRev} dias</strong>, ${formatarData(l.data_inicio_aposentadoria)} a ${formatarData(l.data_termino_aposentadoria)} — REVERSÃO DE APOSENTADORIA</div>`
            });
        });
    }
    if (deduzidosLista.length > 0) {
        deduzidosLista.sort((a, b) => parseDataOrdenacao(a.data) - parseDataOrdenacao(b.data));
        deduzidosHtml = deduzidosLista.map(x => x.html).join('');
    } else {
        deduzidosHtml = '<p>Nenhum período deduzido.</p>';
    }

    // ===== RENDERIZAÇÃO FINAL DO DOCUMENTO =====
    document.getElementById('doc').innerHTML = `
        <div class="header">
            <div class="header-title">
                <h1>DEMONSTRATIVO DE TEMPO DE CONTRIBUIÇÃO</h1>
                <p>Gerência de Tempo de Serviço • GTES</p>
            </div>
            <div class="header-badge">
                Emitido em ${dataEmissao}
            </div>
        </div>

        <div class="dados-servidor">
            <div class="dados-linha linha-1">
                <div class="dado-celula">
                    <span class="dado-label">Nome do Servidor</span>
                    <span class="dado-valor">${nome}</span>
                </div>
                <div class="dado-celula">
                    <span class="dado-label">Matrícula</span>
                    <span class="dado-valor">${mat}</span>
                </div>
            </div>
            
            <div class="dados-linha linha-2">
                <div class="dado-celula">
                    <span class="dado-label">Data de Nascimento</span>
                    <span class="dado-valor">${nasc}</span>
                </div>
                <div class="dado-celula">
                    <span class="dado-label">Sexo</span>
                    <span class="dado-valor">${sexo}</span>
                </div>
                <div class="dado-celula">
                    <span class="dado-label">Carga Horária</span>
                    <span class="dado-valor">${ch}h</span>
                </div>
                <div class="dado-celula">
                    <span class="dado-label">Status</span>
                    <span class="dado-valor">${status}</span>
                </div>
            </div>

            <div class="dados-linha linha-3">
                <div class="dado-celula">
                    <span class="dado-label">Data de Admissão</span>
                    <span class="dado-valor">${adm}</span>
                </div>
                <div class="dado-celula">
                    <span class="dado-label">Cargo</span>
                    <span class="dado-valor">${cargo}</span>
                </div>
            </div>
        </div>

        ${cardElegibilidadeHtml}

        ${textoLegislacaoHtml}

        <div class="secao-bloco">
            <h3 class="secao-titulo">Inclusão de Tempo</h3>
            <p><strong>Foram utilizados os seguintes períodos referente à averbação de:</strong></p>
            ${averbacoesHtml}
        </div>

        <div class="secao-bloco">
            <h3 class="secao-titulo">Exclusão de Tempo</h3>
            <p><strong>Foram deduzidos os seguintes períodos da contagem de tempo referentes a:</strong></p>
            ${deduzidosHtml}
        </div>
        
        <div class="texto-disclaimer">
            <p>Esta conta gen é uma simulação gerada preliminarmente para análise do tempo de serviço.</p>
            ${isProfessor ? `<p>Esclarece-se que a aposentadoria especial de professor, prevista pelo art. 40, § 5º da CRFB/88, assevera que serão consideradas como efetivo magistério as funções exercidas por professores no desempenho de atividades educativas, quando exercidas em estabelecimento de educação básica, formada pela educação infantil, ensino fundamental e médio, em seus diversos níveis e modalidades, incluídas as exercidas por professores readaptados.</p>` : ''}
            <p>Todos os procedimentos e o fluxo para o trâmite de processo de aposentadoria e de abono de permanência estão descritos no Memorando Circular 33/2025 – SEE/SUGEP (177592617) – Processo nº 00080-00197098/2025-87.</p>
        </div>
    `;
}
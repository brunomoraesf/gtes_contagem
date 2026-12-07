/**
 * ============================================================================
 * ARQUIVO: calculadora.js
 * LOCALIZAÇÃO: public/assets/scripts/calculadora.js
 * ============================================================================
 * Cérebro matemático do sistema de aposentadoria do SIGRH/DF.
 * ============================================================================
 */

function parseDate(s) {
    if (!s) return null;
    const str = String(s).trim();
    if (str === '99999999' || str === '99/99/9999') return new Date();

    let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

    m = /^(\d{2})(\d{2})(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

    return null;
}

function diffDias(d1, d2) {
    if (!d1 || !d2) return 0;
    const a = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
    const b = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
    return Math.round((b - a) / 86400000) + 1;
}

function unirIntervalos(intervalos) {
    if (!intervalos.length) return [];
    intervalos.sort((a, b) => a.inicio - b.inicio);
    const res = [intervalos[0]];
    for (let i = 1; i < intervalos.length; i++) {
        const atual = intervalos[i];
        const ultimo = res[res.length - 1];
        if (atual.inicio <= ultimo.fim) {
            ultimo.fim = new Date(Math.max(ultimo.fim, atual.fim));
        } else {
            res.push(atual);
        }
    }
    return res;
}

function somarIntervalos(intervalos) {
    let total = 0;
    const unidos = unirIntervalos(intervalos);
    for (const int of unidos) {
        total += diffDias(int.inicio, int.fim);
    }
    return total;
}

function intersectarIntervalos(listaA, listaB) {
    if (!listaA.length || !listaB.length) return [];
    const intersecoes = [];
    for (const a of listaA) {
        for (const b of listaB) {
            const ini = new Date(Math.max(a.inicio, b.inicio));
            const fim = new Date(Math.min(a.fim, b.fim));
            if (ini <= fim) {
                intersecoes.push({ inicio: ini, fim });
            }
        }
    }
    return intersecoes;
}

function diasParaAMD(dias) {
    if (dias <= 0) return { anos: 0, meses: 0, dias: 0, texto: '0 anos, 0 meses e 0 dias' };
    const base = new Date(2000, 0, 1);
    const fim = new Date(base);
    fim.setDate(fim.getDate() + dias);

    let anos = fim.getFullYear() - base.getFullYear();
    let meses = fim.getMonth() - base.getMonth();
    let d = fim.getDate() - base.getDate();

    if (d < 0) {
        meses--;
        const ultimoDiaMesAnterior = new Date(fim.getFullYear(), fim.getMonth(), 0).getDate();
        d += ultimoDiaMesAnterior;
    }
    if (meses < 0) {
        anos--;
        meses += 12;
    }
    return { anos, meses, dias: d, texto: `${anos} anos, ${meses} meses e ${d} dias` };
}

function calcularIdade(dataNasc, ref) {
    if (!dataNasc || !ref) return 0;
    let idade = ref.getFullYear() - dataNasc.getFullYear();
    const m = ref.getMonth() - dataNasc.getMonth();
    if (m < 0 || (m === 0 && ref.getDate() < dataNasc.getDate())) idade--;
    return idade;
}

function calcularTempos(dadosFicha, checkboxes) {
    const hoje = new Date();
    const dataNasc = parseDate(dadosFicha.cadastro?.data_nascimento);
    const dataAdm = parseDate(dadosFicha.cadastro?.data_admissao);
    const idade = calcularIdade(dataNasc, hoje);

    const isProfessor = /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(dadosFicha.cadastro?.cargo || '') ||
        (Array.isArray(dadosFicha.lotacoes) && dadosFicha.lotacoes.some(l => /PROFESSOR|MAGIST|MAGISTERIO|DOCENTE|PROF\./i.test(l.cargo || '')));

    const rawSexo = String(dadosFicha.cadastro?.sexo || '').trim().toUpperCase();
    const sexo = (rawSexo === '2' || rawSexo === 'F' || rawSexo.includes('FEM')) ? 'F' : 'M';

    const incs = dadosFicha.inc_averbacoes || [];
    const lots = dadosFicha.lotacoes || [];

    // =========================================================================
    // NOVO: LÓGICA DA PARTE 3/3 (EMENDA DE TEMPO PÚBLICO PARA PROFESSORES)
    // =========================================================================
    const CODIGOS_PUBLICOS = [20, 27, 106, 1, 2, 5, 104, 52, 55, 3, 4, 6, 7, 8, 12, 13, 18, 19, 21, 22, 23, 30, 54, 56, 58, 203, 105, 107, 997];
    let averbacoesPublicas = [];
    
    if (isProfessor && dataAdm) {
        incs.forEach((l, i) => {
            if (checkboxes[`inc-${i}-averbado`]) {
                const codNum = parseInt(String(l.codigo_averbacao || '').trim(), 10);
                if (CODIGOS_PUBLICOS.includes(codNum)) {
                    const ini = parseDate(l.data_inicio);
                    const fim = parseDate(l.data_fim);
                    if (ini && fim) averbacoesPublicas.push({ inicio: ini, fim });
                }
            }
        });
    }

    let dataAdmissaoEfetiva = dataAdm;
    if (isProfessor && averbacoesPublicas.length > 0 && dataAdm) {
        let mudou = true;
        // Loop para "puxar" a data de admissão para trás enquanto houver averbações contínuas
        while (mudou) {
            mudou = false;
            for (const p of averbacoesPublicas) {
                // Verifica se a averbação termina no mesmo dia ou até 1 dia antes da admissão efetiva atual
                const gap = Math.round((dataAdmissaoEfetiva - p.fim) / (1000 * 60 * 60 * 24));
                if (gap >= 0 && gap <= 1) {
                    if (p.inicio < dataAdmissaoEfetiva) {
                        dataAdmissaoEfetiva = p.inicio; // A admissão efetiva passa a ser o início dessa averbação
                        mudou = true;
                    }
                }
            }
        }
    }
    // =========================================================================

    // 1. TEMPO DE SERVIÇO PÚBLICO (agora usa dataAdmissaoEfetiva)
    let tempoServPubDias = 0;
    if (dataAdmissaoEfetiva) tempoServPubDias = diffDias(dataAdmissaoEfetiva, hoje);

    // 2. AVERBAÇÕES INCLUSAS
    const intervalosInc = [];
    const intervalosIncMag = [];

    incs.forEach((l, i) => {
        const checkAverb = checkboxes[`inc-${i}-averbado`];
        const checkMag = checkboxes[`inc-${i}-magisterio`];
        if (checkAverb || checkMag) {
            const ini = parseDate(l.data_inicio);
            const fim = parseDate(l.data_fim);
            if (ini && fim) {
                intervalosInc.push({ inicio: ini, fim });
                if (checkMag) intervalosIncMag.push({ inicio: ini, fim });
            }
        }
    });

    // Adiciona as averbações públicas contínuas ao Magistério
    if (isProfessor) {
        averbacoesPublicas.forEach(p => intervalosIncMag.push(p));
    }

    // 3. LOTAÇÕES DE MAGISTÉRIO
    const intervalosLotMag = [];
    lots.forEach((l, i) => {
        if (checkboxes[`lot-${i}`]) {
            const ini = parseDate(l.inicio_escala);
            const fim = parseDate(l.fim_escala);
            if (ini && fim) intervalosLotMag.push({ inicio: ini, fim });
        }
    });

    // 3.1 Cálculo do Gap para professores (Admissão Efetiva até a 1ª Lotação)
    let diasGapMag = 0;
    const intervalosGapMag = [];

    if (isProfessor && dataAdmissaoEfetiva && lots.length > 0) {
        let primeiraLotacaoInicio = null;
        lots.forEach(l => {
            const ini = parseDate(l.inicio_escala);
            if (ini && (!primeiraLotacaoInicio || ini < primeiraLotacaoInicio)) {
                primeiraLotacaoInicio = ini;
            }
        });

        if (primeiraLotacaoInicio && dataAdmissaoEfetiva < primeiraLotacaoInicio) {
            const fimGap = new Date(primeiraLotacaoInicio);
            fimGap.setDate(fimGap.getDate() - 1);

            if (dataAdmissaoEfetiva <= fimGap) {
                intervalosGapMag.push({ inicio: dataAdmissaoEfetiva, fim: fimGap });
                diasGapMag = diffDias(dataAdmissaoEfetiva, fimGap);
            }
        }
    }

    // 4. EXCLUSÕES
    const intervalosExc = [];
    let diasExcSemDatas = 0;                          // NOVO
    (dadosFicha.exc_averbacoes || []).forEach((l, i) => {
        if (checkboxes[`exc-${i}`]) {
            const ini = parseDate(l.data_inicio_exclusao);
            const fim = parseDate(l.data_fim_exclusao);
            if (ini && fim) {
                intervalosExc.push({ inicio: ini, fim });
            } else {
                // Fallback: SIGRH não manda as datas, mas manda a quantidade de dias
                const dias = parseInt(l.quantidade_dias_excluidos, 10) || 0;
                if (dias > 0) diasExcSemDatas += dias;
            }
        }
    });

    // 5. AFASTAMENTOS
    const intervalosAfa = [];
    (dadosFicha.afastamentos || []).forEach((l, i) => {
        if (checkboxes[`afa-${i}`]) {
            const ini = parseDate(l.data_referencia);
            const fim = parseDate(l.data_fim_afastamento);
            if (ini && fim) intervalosAfa.push({ inicio: ini, fim });
        }
    });

    // 5.1 REVERSÃO DE APOSENTADORIA
    const intervalosRev = [];
    (dadosFicha.reversao_aposentadoria || []).forEach((l, i) => {
        if (checkboxes[`rev-${i}`]) {
            const ini = parseDate(l.data_inicio_aposentadoria);
            const fim = parseDate(l.data_termino_aposentadoria);
            if (ini && fim) intervalosRev.push({ inicio: ini, fim });
        }
    });

    // 5.2 CÁLCULO DO TEMPO ESPECIAL (MAGISTÉRIO COM DEDUÇÃO DE EXCLUSÕES)
    // adicionado os intervalosGapMag na unificação
    const intervalosMagUnificados = unirIntervalos([...intervalosIncMag, ...intervalosLotMag, ...intervalosGapMag]);
    const totalMagBruto = somarIntervalos(intervalosMagUnificados);

    // Deduções aplicáveis ao magistério: exclusões + afastamentos + reversões (unificadas)
    // (unir primeiro para não deduzir duas vezes caso haja sobreposição)
    const intervalosDeducaoMag = unirIntervalos([...intervalosExc, ...intervalosAfa, ...intervalosRev]);
    const intersecoesMag = intersectarIntervalos(intervalosMagUnificados, intervalosDeducaoMag);
    const totalMagExc = somarIntervalos(intersecoesMag);

    // Exclusões sem datas que incidem sobre averbações marcadas como magistério
    let diasExcSemDatasMag = 0;
    if (diasExcSemDatas > 0) {
        const averbMagSet = new Set();
        incs.forEach((inc, i) => {
            if (checkboxes[`inc-${i}-magisterio`]) averbMagSet.add(inc.data_inicio);
        });
        (dadosFicha.exc_averbacoes || []).forEach((l, i) => {
            if (checkboxes[`exc-${i}`]) {
                const ini = parseDate(l.data_inicio_exclusao);
                const fim = parseDate(l.data_fim_exclusao);
                if (!(ini && fim) && averbMagSet.has(l.data_inicio_averbacao)) {
                    diasExcSemDatasMag += parseInt(l.quantidade_dias_excluidos, 10) || 0;
                }
            }
        });
    }

    let tempoMagisterioDias = totalMagBruto - totalMagExc - diasExcSemDatasMag;
    if (tempoMagisterioDias < 0) tempoMagisterioDias = 0;

    // 6. CÁLCULO DO TEMPO DE CONTRIBUIÇÃO TOTAL
    let temposContrib = [];
    if (dataAdmissaoEfetiva) temposContrib.push({ inicio: dataAdmissaoEfetiva, fim: hoje });
    temposContrib = temposContrib.concat(intervalosInc);

    const totalPositivo = somarIntervalos(temposContrib);

    const intervalosDesconto = unirIntervalos([...intervalosExc, ...intervalosAfa, ...intervalosRev]);
    const totalDesconto = somarIntervalos(intervalosDesconto);

    const intersecoes = intersectarIntervalos(intervalosDesconto, intervalosInc);
    const totalIntersecao = somarIntervalos(intersecoes);

    let tempoContribuicaoDias = totalPositivo - totalDesconto + totalIntersecao - diasExcSemDatas;
    if (tempoContribuicaoDias < 0) tempoContribuicaoDias = 0;

    // 7. TEMPO DE CARREIRA E CARGO
    const tempoCargoDias = tempoServPubDias;
    const tempoCarreiraDias = tempoServPubDias;

    // 8. ENQUADRAMENTO NA FUNDAMENTAÇÃO LEGAL
    let candidatas = [];
        const anoAdm = dataAdmissaoEfetiva ? dataAdmissaoEfetiva.getFullYear() : 9999;

    // --- ADICIONADO: Variáveis necessárias para o cálculo futuro ---
    const hojeZero = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const nascZero = dataNasc ? new Date(dataNasc.getFullYear(), dataNasc.getMonth(), dataNasc.getDate()) : null;

    // Função auxiliar que verifica se a pessoa é elegível em uma data futura/passada
    const isElegivelEm = (dataRef, regraId) => {
        const diasPassados = diffDias(hojeZero, dataRef) - 1;
        const tcFuturo = tempoContribuicaoDias + diasPassados;
        const spFuturo = tempoServPubDias + diasPassados;
        const carreiraFutura = tempoCarreiraDias + diasPassados;
        const cargoFuturo = tempoCargoDias + diasPassados;

        // Verifica se a regra exige tempo de magistério
        const isMag = regraId.includes('mag') || regraId === 'magisterio';
        const magFuturo = tempoMagisterioDias + (isMag ? diasPassados : 0);
        const idadeFutura = nascZero ? calcularIdade(nascZero, dataRef) : 0;

        let okIdade = true, okContrib = true, okSP = true, okCarreira = true, okCargo = true, okMag = true, okPontos = true;

        if (regraId === 'art3') {
            const pontosFuturos = idadeFutura + Math.floor(tcFuturo / 365);
            okPontos = pontosFuturos >= (sexo === 'F' ? 85 : 95);
            okContrib = tcFuturo >= (sexo === 'F' ? 30 : 35) * 365;
            okSP = spFuturo >= 25 * 365;
            okCarreira = carreiraFutura >= 15 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'art3_mag') {
            const pontosFuturos = idadeFutura + Math.floor(magFuturo / 365);
            okPontos = pontosFuturos >= (sexo === 'F' ? 75 : 85);
            const minContribMag = sexo === 'F' ? 25 : 30;
            const anosContrib = Math.floor(magFuturo / 365);
            const reducaoIdade = Math.max(0, anosContrib - minContribMag);
            const idadeMinima = (sexo === 'F' ? 50 : 55) - reducaoIdade;
            okIdade = idadeFutura >= idadeMinima;
            okContrib = magFuturo >= minContribMag * 365;
            okSP = spFuturo >= 25 * 365;
            okCarreira = carreiraFutura >= 15 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'art6') {
            const minContrib = sexo === 'F' ? 30 : 35;
            const minIdadeBase = sexo === 'F' ? 55 : 60;
            const anosContrib = Math.floor(tcFuturo / 365);
            const anosExcedentes = Math.max(0, anosContrib - minContrib);
            const reducaoIdade = Math.min(anosExcedentes, 5);
            okIdade = idadeFutura >= (minIdadeBase - reducaoIdade);
            okContrib = tcFuturo >= minContrib * 365;
            okSP = spFuturo >= 20 * 365;
            okCarreira = carreiraFutura >= 10 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'art6_mag') {
            const minContribMag = sexo === 'F' ? 25 : 30;
            const minIdadeMag = sexo === 'F' ? 50 : 55;
            const anosContrib = Math.floor(magFuturo / 365);
            const reducaoIdade = Math.min(Math.max(0, anosContrib - minContribMag), 5);
            okIdade = idadeFutura >= (minIdadeMag - reducaoIdade);
            okContrib = magFuturo >= minContribMag * 365;
            okSP = spFuturo >= 20 * 365;
            okCarreira = carreiraFutura >= 10 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'geral') {
            okIdade = idadeFutura >= (sexo === 'F' ? 55 : 60);
            okContrib = tcFuturo >= (sexo === 'F' ? 30 : 35) * 365;
            okSP = spFuturo >= 10 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'geral_idade') {
            okIdade = idadeFutura >= (sexo === 'F' ? 60 : 65);
            okSP = spFuturo >= 10 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        } else if (regraId === 'magisterio') {
            okIdade = idadeFutura >= (sexo === 'F' ? 50 : 55);
            okMag = magFuturo >= (sexo === 'F' ? 25 : 30) * 365;
            okSP = spFuturo >= 10 * 365;
            okCargo = cargoFuturo >= 5 * 365;
        }
        return okIdade && okContrib && okSP && okCarreira && okCargo && okMag && okPontos;
    };

    // Função auxiliar para calcular a data de elegibilidade de uma regra específica
    const calcularDataElegibilidade = (regra) => {
        if (!dataNasc) return '';
        const MAX_DIAS = 365 * 50;
        const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
        const fmtBR = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

        if (regra.elegivel) {
            const passadoMax = addDays(hojeZero, -MAX_DIAS);
            if (isElegivelEm(passadoMax, regra.id)) return fmtBR(passadoMax);
            let lo = -MAX_DIAS, hi = 0;
            while (lo < hi - 1) {
                const mid = Math.floor((lo + hi) / 2);
                if (isElegivelEm(addDays(hojeZero, mid), regra.id)) hi = mid; else lo = mid;
            }
            return fmtBR(addDays(hojeZero, hi));
        } else {
            const futuroMax = addDays(hojeZero, MAX_DIAS);
            if (!isElegivelEm(futuroMax, regra.id)) return 'Não calculada';
            let lo = 0, hi = MAX_DIAS;
            while (lo < hi - 1) {
                const mid = Math.floor((lo + hi) / 2);
                if (isElegivelEm(addDays(hojeZero, mid), regra.id)) hi = mid; else lo = mid;
            }
            return fmtBR(addDays(hojeZero, hi));
        }
    };

    // --- AVALIAÇÃO DAS REGRAS POR DATA DE ADMISSÃO ---
    if (anoAdm <= 1998) {
        // 1. Regra Normal (Art. 3º EC 47/05)
        const pontosAssist = idade + Math.floor(tempoContribuicaoDias / 365);
        const regraArt3 = {
            id: 'art3',
            nome: 'Art. 3º EC 47/05 (Transição - Pontos)',
            fundamentacao: 'Art.3º, incisos I, II e III, e § único da EC 47/05.',
            detalhes: [
                { req: `Pontos (${sexo === 'F' ? 85 : 95})`, atual: pontosAssist, ok: pontosAssist >= (sexo === 'F' ? 85 : 95) },
                { req: `Contribuição (${sexo === 'F' ? 30 : 35} anos)`, atual: Math.floor(tempoContribuicaoDias / 365), ok: tempoContribuicaoDias >= (sexo === 'F' ? 30 : 35) * 365 },
                { req: 'Serviço Público (25 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 25 * 365 },
                { req: 'Carreira (15 anos)', atual: Math.floor(tempoCarreiraDias / 365), ok: tempoCarreiraDias >= 15 * 365 },
                { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
            ]
        };
        regraArt3.elegivel = regraArt3.detalhes.every(d => d.ok);
        candidatas.push({ ...regraArt3, dataElegibilidade: calcularDataElegibilidade(regraArt3) });

        // 2. Regra Especial Magistério (Art. 3º III c/c 40 §5º)
        if (tempoMagisterioDias > 0) {
            const pontosMag = idade + Math.floor(tempoMagisterioDias / 365);
            const minContribMag = sexo === 'F' ? 25 : 30;
            const anosMag = Math.floor(tempoMagisterioDias / 365);
            const reducaoIdade = Math.max(0, anosMag - minContribMag);
            const idadeMinimaMag = (sexo === 'F' ? 50 : 55) - reducaoIdade;

            const regraArt3Mag = {
                id: 'art3_mag',
                nome: 'Art. 3º, III, EC 47/05 c/c Art. 40, § 5º, CF (Magistério)',
                fundamentacao: 'Art. 3º, III, da EC 47/2005, combinado com o art. 40, § 5º, da CF.',
                detalhes: [
                    { req: `Pontos (${sexo === 'F' ? 75 : 85})`, atual: pontosMag, ok: pontosMag >= (sexo === 'F' ? 75 : 85) },
                    { req: `Contribuição Magistério (${minContribMag} anos)`, atual: anosMag, ok: anosMag >= minContribMag },
                    { req: `Idade (mín. ${idadeMinimaMag} anos)`, atual: idade, ok: idade >= idadeMinimaMag },
                    { req: 'Serviço Público (25 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 25 * 365 },
                    { req: 'Carreira (15 anos)', atual: Math.floor(tempoCarreiraDias / 365), ok: tempoCarreiraDias >= 15 * 365 },
                    { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
                ]
            };
            regraArt3Mag.elegivel = regraArt3Mag.detalhes.every(d => d.ok);
            candidatas.push({ ...regraArt3Mag, dataElegibilidade: calcularDataElegibilidade(regraArt3Mag) });
        }

    } else if (anoAdm <= 2003) {
        // 3. Regra Normal (Art. 6º EC 41/03)
        const minContrib = sexo === 'F' ? 30 : 35;
        const minIdadeBase = sexo === 'F' ? 55 : 60;
        const anosContribuicao = Math.floor(tempoContribuicaoDias / 365);
        const anosExcedentes = Math.max(0, anosContribuicao - minContrib);
        const reducaoIdade = Math.min(anosExcedentes, 5);
        const idadeMinimaReduzida = minIdadeBase - reducaoIdade;

        const regraArt6 = {
            id: 'art6',
            nome: 'Art. 6º EC 41/03 (Transição)',
            fundamentacao: 'Artigo 6º da EC Nº 41/2003, combinado com o art. 2º da EC Nº 47/2005.',
            detalhes: [
                { req: `Idade (${minIdadeBase} anos, reduzida p/ ${idadeMinimaReduzida})`, atual: idade, ok: idade >= idadeMinimaReduzida },
                { req: `Contribuição (${minContrib} anos)`, atual: anosContribuicao, ok: tempoContribuicaoDias >= minContrib * 365 },
                { req: 'Serviço Público (20 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 20 * 365 },
                { req: 'Carreira (10 anos)', atual: Math.floor(tempoCarreiraDias / 365), ok: tempoCarreiraDias >= 10 * 365 },
                { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
            ]
        };
        regraArt6.elegivel = regraArt6.detalhes.every(d => d.ok);
        candidatas.push({ ...regraArt6, dataElegibilidade: calcularDataElegibilidade(regraArt6) });

        // 4. Regra Magistério (Art. 6º c/c 40 §5º)
        if (tempoMagisterioDias >= (sexo === 'F' ? 25 : 30) * 365) {
            const minIdadeMag = sexo === 'F' ? 50 : 55;
            const idadeMinimaMagReduzida = minIdadeMag - reducaoIdade;
            const regraArt6Mag = {
                id: 'art6_mag',
                nome: 'Art. 6º EC 41/03 (Especial Magistério)',
                fundamentacao: 'Art. 6º EC 41/2003, art. 2º EC 47/2005 e art. 40, § 5º, CRFB.',
                detalhes: [
                    { req: `Idade (${minIdadeMag} anos, reduzida p/ ${idadeMinimaMagReduzida})`, atual: idade, ok: idade >= idadeMinimaMagReduzida },
                    { req: `Magistério (${sexo === 'F' ? 25 : 30} anos)`, atual: Math.floor(tempoMagisterioDias / 365), ok: tempoMagisterioDias >= (sexo === 'F' ? 25 : 30) * 365 },
                    { req: 'Serviço Público (20 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 20 * 365 },
                    { req: 'Carreira (10 anos)', atual: Math.floor(tempoCarreiraDias / 365), ok: tempoCarreiraDias >= 10 * 365 },
                    { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
                ]
            };
            regraArt6Mag.elegivel = regraArt6Mag.detalhes.every(d => d.ok);
            candidatas.push({ ...regraArt6Mag, dataElegibilidade: calcularDataElegibilidade(regraArt6Mag) });
        }

    } else {
        // 5. Regra Geral
        const minIdade = sexo === 'F' ? 55 : 60;
        const minContrib = sexo === 'F' ? 30 : 35;
        const idadeIdadePura = sexo === 'F' ? 60 : 65;

        const regraGeral = {
            id: 'geral',
            nome: 'Regra Geral (Tempo de Contribuição e Idade)',
            fundamentacao: 'Art. 40, §1º, III, "a", §§ 3º, 8º e 17 CRFB (EC 41/2003), e arts. 46 e 51 LC 769/2008.',
            detalhes: [
                { req: `Idade (${minIdade})`, atual: idade, ok: idade >= minIdade },
                { req: `Contribuição (${minContrib} anos)`, atual: Math.floor(tempoContribuicaoDias / 365), ok: tempoContribuicaoDias >= minContrib * 365 },
                { req: 'Serviço Público (10 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 10 * 365 },
                { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
            ]
        };
        regraGeral.elegivel = regraGeral.detalhes.every(d => d.ok);
        candidatas.push({ ...regraGeral, dataElegibilidade: calcularDataElegibilidade(regraGeral) });

        // 6. Regra Geral por Idade
        const temServPubl = tempoServPubDias >= 10 * 365;
        const temCargo = tempoCargoDias >= 5 * 365;
        if (idade >= idadeIdadePura && temServPubl && temCargo) {
            const regraGeralIdade = {
                id: 'geral_idade',
                nome: 'Regra Geral por Idade',
                fundamentacao: 'Art. 40, §1º, III, "b", §§ 3º, 8º e 17 CRFB (EC 41/2003), e arts. 46 e 51 LC 769/2008.',
                detalhes: [
                    { req: `Idade (${idadeIdadePura})`, atual: idade, ok: idade >= idadeIdadePura },
                    { req: 'Serviço Público (10 anos)', atual: Math.floor(tempoServPubDias / 365), ok: temServPubl },
                    { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: temCargo }
                ]
            };
            regraGeralIdade.elegivel = regraGeralIdade.detalhes.every(d => d.ok);
            candidatas.push({ ...regraGeralIdade, dataElegibilidade: calcularDataElegibilidade(regraGeralIdade) });
        }

        // 7. Regra Especial de Magistério (Permanente)
        if (tempoMagisterioDias >= (sexo === 'F' ? 25 : 30) * 365 && idade >= (sexo === 'F' ? 50 : 55)) {
            const regraMag = {
                id: 'magisterio',
                nome: 'Especial de Magistério',
                fundamentacao: 'Art. 40, §1º, III, "a", e §§ 3º, 5º, 8º e 17 CRFB, e arts. 46 e 51 LC 769/2008.',
                detalhes: [
                    { req: `Idade (${sexo === 'F' ? 50 : 55})`, atual: idade, ok: true },
                    { req: `Magistério (${sexo === 'F' ? 25 : 30} anos)`, atual: Math.floor(tempoMagisterioDias / 365), ok: true },
                    { req: 'Serviço Público (10 anos)', atual: Math.floor(tempoServPubDias / 365), ok: tempoServPubDias >= 10 * 365 },
                    { req: 'Cargo (5 anos)', atual: Math.floor(tempoCargoDias / 365), ok: tempoCargoDias >= 5 * 365 }
                ]
            };
            regraMag.elegivel = regraMag.detalhes.every(d => d.ok);
            candidatas.push({ ...regraMag, dataElegibilidade: calcularDataElegibilidade(regraMag) });
        }
    }

    // --- ESCOLHA DA REGRA MAIS VANTAJOSA (DATA MAIS ANTIGA) ---
    let regraFinal = null;
    if (candidatas.length > 0) {
        const validas = candidatas.filter(c => c.dataElegibilidade !== 'Não calculada');

        if (validas.length > 0) {
            validas.sort((a, b) => {
                const [da, ma, aa] = a.dataElegibilidade.split('/').map(Number);
                const [db, mb, ab] = b.dataElegibilidade.split('/').map(Number);
                return new Date(aa, ma - 1, da) - new Date(ab, mb - 1, db);
            });
            regraFinal = validas[0];
        } else {
            regraFinal = candidatas[0]; // Se nenhuma for calculável, pega a primeira
        }
    }

    // 10. RETORNO DE TUDO PRONTO PARA A TELA
    return {
        idade,
        sexo,
        tempoContribuicaoDias,
        dataElegibilidade: regraFinal ? regraFinal.dataElegibilidade : '',
        tempoContribuicaoAMD: diasParaAMD(tempoContribuicaoDias),
        tempoServPubDias,
        tempoServPubAMD: diasParaAMD(tempoServPubDias),
        tempoMagisterioDias,
        tempoMagisterioAMD: diasParaAMD(tempoMagisterioDias),
        diasGapMag,
        tempoCarreiraDias,
        tempoCargoDias,
        regra: regraFinal
    };
}

window.Calculadora = { calcularTempos, diasParaAMD };
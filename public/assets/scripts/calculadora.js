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

    // Tenta DD/MM/AAAA
    let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

    // Tenta DD/MM/AA
    m = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(str);
    if (m) {
        let ano = Number(m[3]);
        ano = ano > 50 ? ano + 1900 : ano + 2000;
        return new Date(ano, Number(m[2]) - 1, Number(m[1]));
    }

    // Tenta DDMMAAAA
    m = /^(\d{2})(\d{2})(\d{4})$/.exec(str);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

    // Tenta DDMMAA
    m = /^(\d{2})(\d{2})(\d{2})$/.exec(str);
    if (m) {
        let ano = Number(m[3]);
        ano = ano > 50 ? ano + 1900 : ano + 2000;
        return new Date(ano, Number(m[2]) - 1, Number(m[1]));
    }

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

// ===== FUNÇÕES DE REQUISITOS (FONTE ÚNICA DE VERDADE) =====
// Cada função recebe { sexo, idade, contribDias, spDias, carreiraDias, cargoDias, magDias }
// e devolve a lista de requisitos { req, atual, ok } para uma data de referência.
// Usadas TANTO na avaliação da tela QUANTO em isElegivelEm (previsão).

function requisitosArt3({ sexo, idade, contribDias, spDias, carreiraDias, cargoDias }) {
    const minPts = sexo === 'F' ? 85 : 95;
    const minContrib = sexo === 'F' ? 30 : 35;
    const pontos = idade + Math.floor(contribDias / 365);
    return [
        { req: `Pontos (${minPts})`, atual: pontos, ok: pontos >= minPts },
        { req: `Contribuição (${minContrib} anos)`, atual: Math.floor(contribDias / 365), ok: contribDias >= minContrib * 365 },
        { req: 'Serviço Público (25 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 25 * 365 },
        { req: 'Carreira (15 anos)', atual: Math.floor(carreiraDias / 365), ok: carreiraDias >= 15 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosArt3Mag({ sexo, idade, magDias, spDias, carreiraDias, cargoDias }) {
    const minContribMag = sexo === 'F' ? 25 : 30;
    const anosMag = Math.floor(magDias / 365);
    const reducaoIdade = Math.max(0, anosMag - minContribMag);
    const idadeMinimaMag = (sexo === 'F' ? 50 : 55) - reducaoIdade;
    const minPts = sexo === 'F' ? 75 : 85;
    const pontosMag = idade + anosMag;
    return [
        { req: `Pontos (${minPts})`, atual: pontosMag, ok: pontosMag >= minPts },
        { req: `Contribuição Magistério (${minContribMag} anos)`, atual: anosMag, ok: anosMag >= minContribMag },
        { req: `Idade (mín. ${idadeMinimaMag} anos)`, atual: idade, ok: idade >= idadeMinimaMag },
        { req: 'Serviço Público (25 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 25 * 365 },
        { req: 'Carreira (15 anos)', atual: Math.floor(carreiraDias / 365), ok: carreiraDias >= 15 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosArt6({ sexo, idade, contribDias, spDias, carreiraDias, cargoDias }) {
    const minIdade = sexo === 'F' ? 55 : 60;
    const minContrib = sexo === 'F' ? 30 : 35;
    return [
        { req: `Idade (${minIdade} anos)`, atual: idade, ok: idade >= minIdade },
        { req: `Contribuição (${minContrib} anos)`, atual: Math.floor(contribDias / 365), ok: contribDias >= minContrib * 365 },
        { req: 'Serviço Público (20 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 20 * 365 },
        { req: 'Carreira (10 anos)', atual: Math.floor(carreiraDias / 365), ok: carreiraDias >= 10 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosArt6Mag({ sexo, idade, magDias, spDias, carreiraDias, cargoDias }) {
    const minIdade = sexo === 'F' ? 50 : 55;
    const minMag = sexo === 'F' ? 25 : 30;
    return [
        { req: `Idade (${minIdade} anos)`, atual: idade, ok: idade >= minIdade },
        { req: `Magistério (${minMag} anos)`, atual: Math.floor(magDias / 365), ok: magDias >= minMag * 365 },
        { req: 'Serviço Público (20 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 20 * 365 },
        { req: 'Carreira (10 anos)', atual: Math.floor(carreiraDias / 365), ok: carreiraDias >= 10 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosGeral({ sexo, idade, contribDias, spDias, cargoDias }) {
    const minIdade = sexo === 'F' ? 55 : 60;
    const minContrib = sexo === 'F' ? 30 : 35;
    return [
        { req: `Idade (${minIdade})`, atual: idade, ok: idade >= minIdade },
        { req: `Contribuição (${minContrib} anos)`, atual: Math.floor(contribDias / 365), ok: contribDias >= minContrib * 365 },
        { req: 'Serviço Público (10 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 10 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosGeralIdade({ sexo, idade, spDias, cargoDias }) {
    const minIdade = sexo === 'F' ? 60 : 65;
    return [
        { req: `Idade (${minIdade})`, atual: idade, ok: idade >= minIdade },
        { req: 'Serviço Público (10 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 10 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
}

function requisitosMagisterio({ sexo, idade, magDias, spDias, cargoDias }) {
    const minIdade = sexo === 'F' ? 50 : 55;
    const minMag = sexo === 'F' ? 25 : 30;
    return [
        { req: `Idade (${minIdade})`, atual: idade, ok: idade >= minIdade },
        { req: `Magistério (${minMag} anos)`, atual: Math.floor(magDias / 365), ok: magDias >= minMag * 365 },
        { req: 'Serviço Público (10 anos)', atual: Math.floor(spDias / 365), ok: spDias >= 10 * 365 },
        { req: 'Cargo (5 anos)', atual: Math.floor(cargoDias / 365), ok: cargoDias >= 5 * 365 }
    ];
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

    // Puxa a admissão para trás enquanto houver averbações contínuas na lista informada
    const recuarAdmissao = (periodos) => {
        let admissao = dataAdm;
        let mudou = !!(isProfessor && dataAdm);
        while (mudou) {
            mudou = false;
            for (const p of periodos) {
                // Averbação que termina no mesmo dia ou 1 dia antes da admissão atual
                const gap = Math.round((admissao - p.fim) / (1000 * 60 * 60 * 24));
                if (gap >= 0 && gap <= 1 && p.inicio < admissao) {
                    admissao = p.inicio;
                    mudou = true;
                }
            }
        }
        return admissao;
    };

    // Serviço público / contribuição: todas as averbações públicas
    const dataAdmissaoEfetiva = recuarAdmissao(averbacoesPublicas);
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

    // 3. LOTAÇÕES DE MAGISTÉRIO
    const intervalosLotMag = [];
    lots.forEach((l, i) => {
        if (checkboxes[`lot-${i}`]) {
            const ini = parseDate(l.inicio_escala);
            const fim = parseDate(l.fim_escala);
            if (ini && fim) intervalosLotMag.push({ inicio: ini, fim });
        }
    });

    // 3.1 Cálculo do Gap para professores (Admissão até a 1ª Lotação)
    let diasGapMag = 0;
    let diasGapOriginal = 0; // <--- ADICIONE ESTA
    let diasIntervencaoNaoEspecial = 0; // <--- ADICIONE ESTA
    const intervalosGapMag = [];

    if (isProfessor && dataAdm && lots.length > 0) {
        let primeiraLotacaoInicio = null;
        lots.forEach(l => {
            const ini = parseDate(l.inicio_escala);
            if (ini && (!primeiraLotacaoInicio || ini < primeiraLotacaoInicio)) {
                primeiraLotacaoInicio = ini;
            }
        });

        if (primeiraLotacaoInicio && dataAdm < primeiraLotacaoInicio) {
            const fimGap = new Date(primeiraLotacaoInicio);
            fimGap.setDate(fimGap.getDate() - 1);

            if (dataAdm <= fimGap) {
                intervalosGapMag.push({ inicio: dataAdm, fim: fimGap });
                diasGapMag = diffDias(dataAdm, fimGap);
                diasGapOriginal = diasGapMag
                // INÍCIO DA REGRA DE INTERVENÇÃO MANUAL (DEDUÇÃO NO GAP)
                if (dadosFicha.intervencoes_manuais && dadosFicha.intervencoes_manuais.length > 0) {
                    const naoEspeciais = dadosFicha.intervencoes_manuais.filter(i => !i.isEspecial);
                    const especiais = dadosFicha.intervencoes_manuais.filter(i => i.isEspecial);

                    // Monta intervalos dos especiais (zonas de exclusão)
                    const intervalosEsp = [];
                    especiais.forEach(item => {
                        const ini = parseDate(item.dataIni);
                        const fim = parseDate(item.dataFim);
                        if (ini && fim) intervalosEsp.push({ inicio: ini, fim });
                    });

                    // Para cada não especial, remove a sobreposição com os especiais
                    const naoEspEfetivos = [];
                    naoEspeciais.forEach(item => {
                        const ini = parseDate(item.dataIni);
                        const fim = parseDate(item.dataFim);
                        if (!ini || !fim) return;

                        let restantes = [{ inicio: ini, fim }];
                        intervalosEsp.forEach(esp => {
                            const novos = [];
                            restantes.forEach(seg => {
                                if (seg.fim < esp.inicio || seg.inicio > esp.fim) {
                                    novos.push(seg);
                                    return;
                                }
                                if (seg.inicio < esp.inicio) {
                                    const fimAntes = new Date(esp.inicio);
                                    fimAntes.setDate(fimAntes.getDate() - 1);
                                    novos.push({ inicio: seg.inicio, fim: fimAntes });
                                }
                                if (seg.fim > esp.fim) {
                                    const iniDepois = new Date(esp.fim);
                                    iniDepois.setDate(iniDepois.getDate() + 1);
                                    novos.push({ inicio: iniDepois, fim: seg.fim });
                                }
                            });
                            restantes = novos;
                        });
                        restantes.forEach(seg => naoEspEfetivos.push(seg));
                    });

                    // Unir os não especiais efetivos (evita dupla contagem)
                    const naoEspUnidos = unirIntervalos(naoEspEfetivos);

                    // Intersectar com o gap e somar
                    let diasDeduzidos = 0;
                    naoEspUnidos.forEach(seg => {
                        const iniSobreposto = new Date(Math.max(dataAdm.getTime(), seg.inicio.getTime()));
                        const fimSobreposto = new Date(Math.min(fimGap.getTime(), seg.fim.getTime()));
                        if (iniSobreposto <= fimSobreposto) {
                            diasDeduzidos += diffDias(iniSobreposto, fimSobreposto);
                        }
                    });

                    if (diasDeduzidos > 0) {
                        diasIntervencaoNaoEspecial = diasDeduzidos;

                        // Recalcula o gap removendo as deduções (pode dividir em múltiplos segmentos)
                        let gapRestante = [{ inicio: dataAdm, fim: fimGap }];
                        naoEspUnidos.forEach(ded => {
                            const novos = [];
                            gapRestante.forEach(seg => {
                                const iniDed = new Date(Math.max(seg.inicio.getTime(), ded.inicio.getTime()));
                                const fimDed = new Date(Math.min(seg.fim.getTime(), ded.fim.getTime()));
                                if (iniDed > fimDed) {
                                    novos.push(seg);
                                    return;
                                }
                                if (seg.inicio < iniDed) {
                                    const fimAntes = new Date(iniDed);
                                    fimAntes.setDate(fimAntes.getDate() - 1);
                                    novos.push({ inicio: seg.inicio, fim: fimAntes });
                                }
                                if (seg.fim > fimDed) {
                                    const iniDepois = new Date(fimDed);
                                    iniDepois.setDate(iniDepois.getDate() + 1);
                                    novos.push({ inicio: iniDepois, fim: seg.fim });
                                }
                            });
                            gapRestante = novos;
                        });

                        intervalosGapMag.length = 0;
                        gapRestante.forEach(seg => intervalosGapMag.push(seg));
                        diasGapMag = 0;
                        gapRestante.forEach(seg => {
                            diasGapMag += diffDias(seg.inicio, seg.fim);
                        });
                    }
                }
                // FIM DA REGRA DE INTERVENÇÃO MANUAL
            }
        }
    }

    // 3.2 LICENÇAS MÉDICAS (Art. 134) - dedução no tempo de magistério
    const intervalosLicencasMedicas = [];
    if (isProfessor && dadosFicha.licencas_medicas_manuais && dadosFicha.licencas_medicas_manuais.length > 0) {
        dadosFicha.licencas_medicas_manuais.forEach(item => {
            if (item.isEspecial) {
                const ini = parseDate(item.dataIni);
                const fim = parseDate(item.dataFim);
                if (ini && fim) intervalosLicencasMedicas.push({ inicio: ini, fim });
            }
        });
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
    // Cópias das fontes ANTES de unir (unirIntervalos altera os objetos originais)
    const fontes = [
        ['Averbações de magistério', intervalosIncMag],
        ['Lotações não contabilizadas', intervalosGapMag],
        ['Lotações contabilizadas', intervalosLotMag]
    ].map(([nome, lista]) => {
        const periodos = unirIntervalos(lista.map(p => ({ ...p })));
        return { nome, periodos, dias: somarIntervalos(periodos.map(p => ({ ...p }))) };
    });
    const intervalosMagUnificados = unirIntervalos([...intervalosIncMag, ...intervalosLotMag, ...intervalosGapMag]);
    const totalMagBruto = somarIntervalos(intervalosMagUnificados);

    // Detalhamento dos descontos para o rodapé (não altera o tempo especial)
    const copiar = lista => lista.map(p => ({ ...p }));
    const descontos = [
        ['Licenças médicas', intervalosLicencasMedicas],
        ['Afastamentos', intervalosAfa],
        ['Exclusão de Averbações', intervalosExc],
        ['Reversão de Aposentadoria', intervalosRev]
    ].map(([nome, lista]) => {
        const periodos = intersectarIntervalos(intervalosMagUnificados, unirIntervalos(copiar(lista)));
        return { nome, periodos, dias: somarIntervalos(copiar(periodos)) };
    });

    // Sobreposição: percorre os dias e agrupa os que aparecem em 2 ou mais itens
    const sobreposicoes = [];
    [fontes, descontos].forEach(grupo => {
        intervalosMagUnificados.forEach(mag => {
            for (let d = new Date(mag.inicio); d <= mag.fim; d.setDate(d.getDate() + 1)) {
                const nomes = grupo.filter(x => x.periodos.some(p => d >= p.inicio && d <= p.fim)).map(x => x.nome);
                if (nomes.length < 2) continue;
                const chave = nomes.join(' × ');
                const ultimo = sobreposicoes[sobreposicoes.length - 1];
                if (ultimo && ultimo.chave === chave && diffDias(ultimo.fim, d) === 2) {
                    ultimo.fim = new Date(d);
                } else {
                    sobreposicoes.push({ chave, inicio: new Date(d), fim: new Date(d), vezes: nomes.length - 1 });
                }
            }
        });
    });
    sobreposicoes.forEach(s => { s.dias = diffDias(s.inicio, s.fim) * s.vezes; });

    // Deduções aplicáveis ao magistério: exclusões + afastamentos + reversões (unificadas)
    // (unir primeiro para não deduzir duas vezes caso haja sobreposição)
    // Deduções aplicáveis ao magistério SEM licenças médicas (base para o cálculo da dedução efetiva)
    const intervalosDeducaoMagSemLic = unirIntervalos([...intervalosExc, ...intervalosAfa, ...intervalosRev]);
    const intersecoesSemLic = intersectarIntervalos(intervalosMagUnificados, intervalosDeducaoMagSemLic);
    const totalMagExcSemLic = somarIntervalos(intersecoesSemLic);

    // Deduções aplicáveis ao magistério COM licenças médicas (Art. 134)
    const intervalosDeducaoMag = unirIntervalos([...intervalosExc, ...intervalosAfa, ...intervalosRev, ...intervalosLicencasMedicas]);
    const intersecoesMag = intersectarIntervalos(intervalosMagUnificados, intervalosDeducaoMag);
    const totalMagExc = somarIntervalos(intersecoesMag);

    // Dedução efetiva causada pelas licenças médicas (evita dupla contagem com exclusões/afastamentos)
    const diasLicencasDeduzidos = Math.max(0, totalMagExc - totalMagExcSemLic);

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

    // 5.3 FALTAS - dedução no tempo de magistério e no tempo de contribuição
    let diasFaltasDeduzidos = 0;
    {
        const todasFaltas = [
            ...(dadosFicha.faltas_relatorio || []),
            ...(dadosFicha.faltas_manuais || [])
        ];
        diasFaltasDeduzidos = todasFaltas.reduce((acc, item) => {
            if (item.isErro) return acc;
            if (item.selected === false) return acc;
            return acc + (parseInt(item.faltas, 10) || 0);
        }, 0);
        if (diasFaltasDeduzidos > 0) {
            tempoMagisterioDias = Math.max(0, tempoMagisterioDias - diasFaltasDeduzidos);
        }
    }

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

    // 6.1 FALTAS - dedução no tempo de contribuição
    if (diasFaltasDeduzidos > 0) {
        tempoContribuicaoDias = Math.max(0, tempoContribuicaoDias - diasFaltasDeduzidos);
    }

    // 6.2 AJUSTES EXCEPCIONAIS - saldo lançado manualmente (não altera serviço público, carreira e cargo)
    const saldoAjuste = destino => (dadosFicha.ajustes_excepcionais || []).reduce((total, a) => {
        if (a.isErro || a.selected === false) return total;
        if (a.afeta !== destino && a.afeta !== 'ambos') return total;
        const dias = parseInt(a.dias, 10) || 0;
        return total + (a.operacao === 'subtrair' ? -dias : dias);
    }, 0);
    const saldoAjusteContrib = saldoAjuste('contribuicao');
    const saldoAjusteMag = isProfessor ? saldoAjuste('especial') : 0;
    tempoContribuicaoDias = Math.max(0, tempoContribuicaoDias + saldoAjusteContrib);
    tempoMagisterioDias = Math.max(0, tempoMagisterioDias + saldoAjusteMag);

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
    // Função auxiliar que verifica se a pessoa é elegível em uma data futura/passada
    const isElegivelEm = (dataRef, regraId) => {
        const diasPassados = diffDias(hojeZero, dataRef) - 1;
        const tcFuturo = tempoContribuicaoDias + diasPassados;
        const spFuturo = tempoServPubDias + diasPassados;
        const carreiraFutura = tempoCarreiraDias + diasPassados;
        const cargoFuturo = tempoCargoDias + diasPassados;
        const isMag = regraId.includes('mag') || regraId === 'magisterio';
        const magFuturo = tempoMagisterioDias + (isMag ? diasPassados : 0);
        const idadeFutura = nascZero ? calcularIdade(nascZero, dataRef) : 0;

        const base = {
            sexo,
            idade: idadeFutura,
            contribDias: tcFuturo,
            spDias: spFuturo,
            carreiraDias: carreiraFutura,
            cargoDias: cargoFuturo,
            magDias: magFuturo
        };

        let reqs;
        if (regraId === 'art3') reqs = requisitosArt3(base);
        else if (regraId === 'art3_mag') reqs = requisitosArt3Mag(base);
        else if (regraId === 'art6') reqs = requisitosArt6(base);
        else if (regraId === 'art6_mag') reqs = requisitosArt6Mag(base);
        else if (regraId === 'geral') reqs = requisitosGeral(base);
        else if (regraId === 'geral_idade') reqs = requisitosGeralIdade(base);
        else if (regraId === 'magisterio') reqs = requisitosMagisterio(base);
        else reqs = [];

        return reqs.every(d => d.ok);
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
    const baseHoje = {
        sexo,
        idade,
        contribDias: tempoContribuicaoDias,
        spDias: tempoServPubDias,
        carreiraDias: tempoCarreiraDias,
        cargoDias: tempoCargoDias,
        magDias: tempoMagisterioDias
    };

    if (anoAdm <= 1998) {
        // 1. Regra Normal (Art. 3º EC 47/05)
        const regraArt3 = {
            id: 'art3',
            nome: 'Art. 3º EC 47/05 (Transição - Pontos)',
            fundamentacao: 'Art.3º, incisos I, II e III, e § único da EC 47/05.',
            detalhes: requisitosArt3(baseHoje)
        };
        regraArt3.elegivel = regraArt3.detalhes.every(d => d.ok);
        candidatas.push({ ...regraArt3, dataElegibilidade: calcularDataElegibilidade(regraArt3) });

        // 2. Regra Especial Magistério (Art. 3º III c/c 40 §5º)
        if (tempoMagisterioDias > 0) {
            const regraArt3Mag = {
                id: 'art3_mag',
                nome: 'Art. 3º, III, EC 47/05 c/c Art. 40, § 5º, CF (Magistério)',
                fundamentacao: 'Art. 3º, III, da EC 47/2005, combinado com o art. 40, § 5º, da CF.',
                detalhes: requisitosArt3Mag(baseHoje)
            };
            regraArt3Mag.elegivel = regraArt3Mag.detalhes.every(d => d.ok);
            candidatas.push({ ...regraArt3Mag, dataElegibilidade: calcularDataElegibilidade(regraArt3Mag) });
        }

    } else if (anoAdm <= 2003) {
        // 3. Regra Normal (Art. 6º EC 41/03)
        const regraArt6 = {
            id: 'art6',
            nome: 'Art. 6º EC 41/03 (Transição)',
            fundamentacao: 'Artigo 6º da EC Nº 41/2003, combinado com o art. 2º da EC Nº 47/2005.',
            detalhes: requisitosArt6(baseHoje)
        };
        regraArt6.elegivel = regraArt6.detalhes.every(d => d.ok);
        candidatas.push({ ...regraArt6, dataElegibilidade: calcularDataElegibilidade(regraArt6) });

        // 4. Regra Magistério (Art. 6º c/c 40 §5º)
        if (tempoMagisterioDias >= (sexo === 'F' ? 25 : 30) * 365) {
            const regraArt6Mag = {
                id: 'art6_mag',
                nome: 'Art. 6º EC 41/03 (Especial Magistério)',
                fundamentacao: 'Art. 6º EC 41/2003, art. 2º EC 47/2005 e art. 40, § 5º, CRFB.',
                detalhes: requisitosArt6Mag(baseHoje)
            };
            regraArt6Mag.elegivel = regraArt6Mag.detalhes.every(d => d.ok);
            candidatas.push({ ...regraArt6Mag, dataElegibilidade: calcularDataElegibilidade(regraArt6Mag) });
        }

    } else {
        // 5. Regra Geral
        const regraGeral = {
            id: 'geral',
            nome: 'Regra Geral (Tempo de Contribuição e Idade)',
            fundamentacao: 'Art. 40, §1º, III, "a", §§ 3º, 8º e 17 CRFB (EC 41/2003), e arts. 46 e 51 LC 769/2008.',
            detalhes: requisitosGeral(baseHoje)
        };
        regraGeral.elegivel = regraGeral.detalhes.every(d => d.ok);
        candidatas.push({ ...regraGeral, dataElegibilidade: calcularDataElegibilidade(regraGeral) });

        // 6. Regra Geral por Idade
        const idadeIdadePura = sexo === 'F' ? 60 : 65;
        const temServPubl = tempoServPubDias >= 10 * 365;
        const temCargo = tempoCargoDias >= 5 * 365;
        if (idade >= idadeIdadePura && temServPubl && temCargo) {
            const regraGeralIdade = {
                id: 'geral_idade',
                nome: 'Regra Geral por Idade',
                fundamentacao: 'Art. 40, §1º, III, "b", §§ 3º, 8º e 17 CRFB (EC 41/2003), e arts. 46 e 51 LC 769/2008.',
                detalhes: requisitosGeralIdade(baseHoje)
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
                detalhes: requisitosMagisterio(baseHoje)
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
        diasAverbMag: fontes[0].dias,
        diasLotacoesMag: fontes[2].dias,
        diasLicMag: descontos[0].dias,
        diasAfaMag: descontos[1].dias,
        diasExcMag: descontos[2].dias + diasExcSemDatasMag,
        diasRevMag: descontos[3].dias,
        sobreposicoes,
        diasSobreposicao: sobreposicoes.reduce((total, s) => total + s.dias, 0),
        diasGapOriginal,
        diasIntervencaoNaoEspecial,
        diasLicencasDeduzidos,
        diasFaltasDeduzidos,
        saldoAjusteContrib,
        saldoAjusteMag,
        tempoCarreiraDias,
        tempoCargoDias,
        regra: regraFinal
    };
}

window.Calculadora = { calcularTempos, diasParaAMD };
// utils/buscador.js
const fs = require('fs');
const readline = require('readline');
const path = require('path');
const { parseFichaTXT } = require('./ficha');
const { parseIncAverbacoes, parseExcAverbacoes, parseAfastamentos, parseRevAposentadoria, parseLotacoes } = require('./parsersRobos');

function normMat(m) {
    return String(m || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '').padStart(8, '0');
}

async function lerLinhas(filePath, matriculaAlvo, indexMatricula) {
    if (!fs.existsSync(filePath)) return { header: null, linhas: [] };
    const linhas = [];
    const rl = readline.createInterface({ input: fs.createReadStream(filePath), crlfDelay: Infinity });
    let header = null;

    for await (const line of rl) {
        if (!header) { header = line; continue; }
        const cols = line.split('|');
        if (cols[indexMatricula] && normMat(cols[indexMatricula]) === matriculaAlvo) {
            linhas.push(line);
        }
    }
    return { header, linhas };
}

async function gerarJSONMatricula(pastaRelatorios, matricula) {
    const alvo = normMat(matricula);

    const buscarArquivo = async (nomeArquivo, subpasta, indexMatricula) => {
        const caminhos = [
            path.join(pastaRelatorios, nomeArquivo),
            path.join(pastaRelatorios, subpasta, nomeArquivo)
        ];
        for (const p of caminhos) {
            if (fs.existsSync(p)) return await lerLinhas(p, alvo, indexMatricula);
        }
        return { header: null, linhas: [] };
    };

    const cad = await buscarArquivo('zbd_cadastro.txt', 'cadastro', 1);
    let cadastro = null;
    if (cad.linhas.length > 0 && cad.header) {
        cadastro = parseFichaTXT(cad.header + '\n' + cad.linhas[0]);
    }

    const inc = await buscarArquivo('zbd_inclui_averbacoes.txt', 'inclui_averbacoes', 0);
    let inc_averbacoes = [];
    if (inc.linhas.length > 0 && inc.header) {
        inc_averbacoes = parseIncAverbacoes(inc.header + '\n' + inc.linhas.join('\n'));
    }

    const exc = await buscarArquivo('zbd_exclui_averbacoes.txt', 'exclui_averbacoes', 0);
    let exc_averbacoes = [];
    if (exc.linhas.length > 0 && exc.header) {
        exc_averbacoes = parseExcAverbacoes(exc.header + '\n' + exc.linhas.join('\n'));
    }

    const afa = await buscarArquivo('zbd_afastamentos.txt', 'afastamentos', 0);
    let afastamentos = [];
    if (afa.linhas.length > 0 && afa.header) {
        afastamentos = parseAfastamentos(afa.header + '\n' + afa.linhas.join('\n'));
    }

    const rev = await buscarArquivo('zbd_reversao_aposentadoria.txt', 'reversao_aposentadoria', 0);
    let reversao_aposentadoria = [];
    if (rev.linhas.length > 0 && rev.header) {
        reversao_aposentadoria = parseRevAposentadoria(rev.header + '\n' + rev.linhas.join('\n'));
    }

    const lot = await buscarArquivo('zbd_lotacoes.txt', 'lotacoes', 0);
    let lotacoes = [];
    if (lot.linhas.length > 0 && lot.header) {
        lotacoes = parseLotacoes(lot.header + '\n' + lot.linhas.join('\n'));

        const mapaDesc = {};
        const uas = ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '011', '012', '013', '014', '099'];

        for (const ua of uas) {
            const p = path.join(pastaRelatorios, 'lotacoes_descricao', `zbd_lotacao_descricao_${ua}.txt`);
            if (!fs.existsSync(p)) continue;
            const rl = readline.createInterface({ input: fs.createReadStream(p), crlfDelay: Infinity });
            let h = null;
            for await (const line of rl) {
                if (!h) { h = line; continue; }
                const cols = line.split('|');
                const cod = String(cols[2] || '').trim();
                const den = String(cols[3] || '').trim();
                if (cod && den) mapaDesc[cod] = den;
            }
        }

        lotacoes = lotacoes.map(l => {
            const c = String(l.lotacao || '').trim();
            const den = mapaDesc[c] || mapaDesc[c.replace(/^0+/, '')] || '';
            return { ...l, lotacao_codigo: c, lotacao: den || c };
        });
    }

    // Ler zbd_faltas.txt
    const faltasFile = await buscarArquivo('zbd_faltas.txt', 'faltas', 3);
    let faltas_relatorio = [];
    if (faltasFile.linhas.length > 0 && faltasFile.header) {
        faltas_relatorio = faltasFile.linhas.map(line => {
            const cols = line.split('|').map(c => c.trim());
            const mes = parseInt(cols[0], 10) || 0;
            const ano = parseInt(cols[1], 10) || 0;
            const versao = cols[2] || '';
            const faltasQtd = parseInt(cols[4], 10) || 0;
            const refStr = `${String(mes).padStart(2, '0')}/${ano}`;
            return {
                descricao: 'Tab. Relatório',
                versao: versao,
                referencia: refStr,
                faltas: faltasQtd,
                selected: true
            };
        }).filter(item => item.faltas > 0); // Filtra faltas 0 (não faz sentido salvar)
    }

    const agora = new Date().toISOString();
    const jsonFinal = {
        matricula: alvo,
        criado_em: agora,
        atualizado_em: agora,
        status_robos: {
            robo1: cadastro ? 'ok' : 'vazio',
            robo2: inc_averbacoes.length ? 'ok' : 'vazio',
            robo3: exc_averbacoes.length ? 'ok' : 'vazio',
            robo4: afastamentos.length ? 'ok' : 'vazio',
            robo5: reversao_aposentadoria.length ? 'ok' : 'vazio',
            robo6: lotacoes.length ? 'ok' : 'vazio'
        },
        completo: true,
        mensagens: {},
        cadastro,
        inc_averbacoes,
        exc_averbacoes,
        afastamentos,
        reversao_aposentadoria,
        lotacoes,
        faltas_relatorio
    };

    if (cadastro) {
        const pastaServidor = path.join(pastaRelatorios, 'servidor');
        if (!fs.existsSync(pastaServidor)) fs.mkdirSync(pastaServidor, { recursive: true });

        const caminhoJSON = path.join(pastaServidor, `servidor-${alvo}.json`);

        // --- INÍCIO DA CORREÇÃO: PRESERVAR INTERVENÇÕES MANUAIS ---
        if (fs.existsSync(caminhoJSON)) {
            try {
                const jsonAntigo = JSON.parse(fs.readFileSync(caminhoJSON, 'utf8'));
                if (jsonAntigo.intervencoes_manuais) {
                    jsonFinal.intervencoes_manuais = jsonAntigo.intervencoes_manuais;
                }
                if (jsonAntigo.licencas_medicas_manuais) {
                    jsonFinal.licencas_medicas_manuais = jsonAntigo.licencas_medicas_manuais;
                }
                if (jsonAntigo.ajustes_excepcionais) {
                    jsonFinal.ajustes_excepcionais = jsonAntigo.ajustes_excepcionais;
                }
                if (jsonAntigo.faltas_manuais) {
                    jsonFinal.faltas_manuais = jsonAntigo.faltas_manuais;
                }
                // Merge do faltas_relatorio: preserva o 'selected' dos itens já existentes
                if (jsonAntigo.faltas_relatorio && jsonFinal.faltas_relatorio) {
                    const mapa = new Map();
                    jsonAntigo.faltas_relatorio.forEach(item => {
                        const chave = `${item.versao}|${item.referencia}|${item.faltas}`;
                        mapa.set(chave, item.selected !== false);
                    });
                    jsonFinal.faltas_relatorio = jsonFinal.faltas_relatorio.map(item => {
                        const chave = `${item.versao}|${item.referencia}|${item.faltas}`;
                        return {
                            ...item,
                            selected: mapa.has(chave) ? mapa.get(chave) : true
                        };
                    });
                }
            } catch (e) {
                console.error('Erro ao ler JSON antigo:', e.message);
            }
        }
        // --- FIM DA CORREÇÃO ---

        fs.writeFileSync(caminhoJSON, JSON.stringify(jsonFinal, null, 2), 'utf8');
    }

    return jsonFinal;
}

module.exports = { gerarJSONMatricula };
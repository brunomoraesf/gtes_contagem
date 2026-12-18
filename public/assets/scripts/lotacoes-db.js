// public/assets/scripts/lotacoes-db.js

/**
 * ============================================================================
 * REGRAS DE CLASSIFICAÇÃO DE LOTAÇÃO COMO MAGISTÉRIO
 * ============================================================================
 * Aplicadas em ordem por lotacaoEhMagisterio() (em index.js):
 *
 *   1. Contém keyword EXCLUSAO  → DESMARCA  (mais específica, vence tudo)
 *   2. Contém keyword INCLUSAO  → MARCA     (vence UA bloqueada, inclui FUNDAP/099)
 *   3. UA na lista bloqueada    → DESMARCA  (fallback documentado: 099 = sede)
 *   4. Nenhuma das anteriores   → DESMARCA  (fail-safe conservador)
 *
 * Comparação ignora acentos e maiúsculas.
 * Para adicionar/remover palavras, edite os arrays abaixo. Nada mais precisa mudar.
 * ============================================================================
 */

window.LOTACOES_KEYWORDS = {

    // UAs que NUNCA são magistério (sede administrativa).
    // Inclusão na descrição vence esta regra (ex.: FUNDAP com UA 099).
    UAS_DESMARCADAS: [
        '095',   // FUNAB 
        '098',   // SEE - Secretaria Extraordinaria para Educacao Integral
        '099'    // SEE - Sede
    ],

    // Palavras que INDICAM NÃO ser magistério — sempre vencem.
    EXCLUSAO: [
        // Gestão (qualquer unidade de gestão, pedagógica ou não)
        'GERENCIA', 'GER.DE', 'GER DE', 'GER.REG', 'GER REG',
        'DIRETORIA', 'COORDENACAO', 'COOR.DE', 'COOR DE',
        'NUCLEO DE ', 'NUCLEO REGIONAL', 'NUCLEO ADMINISTRATIVO', 'DEPARTAMENTO',
        'DP/', 'DP CONV', 'DP.CONV', 'DP.DEE', 'DP/DEF',

        // Jurídico / financeiro
        'CONTRATOS', 'PRESTACAO DE CONTAS',
        'FORMALIZACAO DE', 'ELABORACAO DE',

        // Escolas especiais administrativas
        'ESCOLA DE GOVERNO',

        // Licenças / afastamentos / cedências
        'AFASTAD', 'LICENCIAD', 'LIC.P/', 'LIC P/',
        'LIC ACOMP', 'LIC ACOM', 'A DISPOSICAO',

        // Genérico
        'TESTE', 'RH', 'RECURSOS HUMANOS', 'CADASTRO FUNCIONAL',
        'SECAO DE EXPEDIENTE', 'NUCLEO DE EXPEDIENTE',
        'ASSESSORIA', 'GABINETE', 'SUBSECRETARIA', 'SECRETARIA EXECUTIVA'
    ],

    // Palavras que INDICAM ser magistério — vencem o default e a UA bloqueada.
    INCLUSAO: [
        // Convênios, parcerias e socioeducativo
        'CAJE', 'FUNAP', 'FUNDAP', 'CASEB', 'CESAS', 'NIEC', 'PROEM',
        'CONVENIO', 'CONV.', 'CONV ', 'CV.',
        'SOCIOEDUCATIV', 'INTERNACAO PROVISORIA', 'SAIDA SISTEMATICA',
        'PROJ.ESP', 'PROJ.ESC', 'UNIDADE DE INTERNACAO',

        // Siglas e prefixos emendados com pontos (sem espaço)
        'E.C.', 'E.BRANCO',
        'C.E.F', 'C.ENS', 'C.ED.', 'C.EDUC', 'C.AT.JUV',
        'CENT.', 'CENTR.', 'CENTRO.',
        'CEF', 'CED', 'CEE', 'CEM', 'CEP', 'CIL', 'CIEF', 'CIEE',
        'CEAN', 'CEINF', 'UEB', 'GISNO', 'ELEFANTE BRANCO',
        'CAIC', 'APAE', 'APAED', 'PESTALOZZI', 'SESI', 'SESC', 'SENAI', 'CNEC',
        'UNB', 'EIT', 'COMAR', 'PMDF', 'GUARDA MIRIM', 'ESCOTEIROS',
        'OB.S.G.E.R', 'COM.BATISTA',
        'COL.AGR', 'AGR.S.', 'AGROV.', 'CERAM.', 'FRIGOR.',
        'SOC.CRISTA', 'SOC.PESTALOZZI', 'FUND.FRATERN', 'ASSOC.BENEFICENTE',
        'GR.OLIVEIRAS', 'QUEBR.DOS', 'AGUILHADA-S.SEB',

        // Escolas e Colégios (variações e abreviações)
        'ESCOLA', 'ESC.', 'ESC ', 'E.C ', 
        'COLEGIO', 'COL.', 'COL ',
        'POLIVALENTE', 'CIVICO-MILITAR', 'CIVICO MILITAR',

        // Centros de Ensino / Educação (variações com erros de digitação do banco)
        'CENTRO DE ENSINO', 'CENTRO EDUCACIONAL', 'CENTRO DE EDUCACAO',
        'CENT ENS', 'CENTR ENS', 'CENT EDUC', 'CENT ED', 'CENTRO EDUC.',
        'C. ENS', 'C. EDUC', 'C. ED.', 'C.E. FUND',

        // Educação Infantil e Creches
        'JARDIM DE INFANCIA', 'JARDIM INFANTIL', 'JD.',
        'EDUCACAO INFANTIL', 'ED.INFANTIL', 'EDUC.INF',
        'CRECHE', 'MATERNAL', 'PRIMEIRA INFANCIA', 'PRMEIRA INFANCIA',

        // Modalidades e Específicos
        'ENSINO FUNDAMENTAL', 'ENS.FUND', 'FUNDAMENTAL', 'FUNDAMETNAL', 'FUDAMENTAL',
        'ENSINO MEDIO', 'ENS.MEDIO', '1GRAU', '1GR.', '1G.',
        'SUPLETIVO', 'SUPLET.', 'JOVENS E ADULTOS', 'JOVENS/ADULTOS', 'JOVENS/ADUL',
        'ENSINO ESPECIAL', 'ENS.ESPECIAL', 'ESP/OFIC', 'OFICINAS PEDAGOGICAS',
        'INTERESCOLAR', 'INTERESC.', 'LINGUAS',
        'EDUCACAO PROFISSIONAL', 'ENSINO TECNICO', 'AGRICOLA', 'AGR.',
        'ESCOLA PARQUE', 'ESCOLA DA NATUREZA', 'ESCOLA DE MUSICA',
        'ESCOLA DE ARTES', 'ESCOLA NORMAL', 'ESCOLA BILINGUE', 'LIBRAS',
        'TELECURSO', 'EQUOTERAPIA',

        // Instituições, Obras Sociais e Filantrópicas conveniadas
        'INSTITUTO', 'INST.', 'FUNDACAO',
        'CONGREGACAO', 'CONGREGA', 'OBRAS SOCIAIS',
        'ACAO SOCIAL', 'ASSISTENCIA SOCIAL',
        'FRATERNIDADE', 'FRATERN.',
        'LAR ', 'CASA ABRIGO', 'ABRIGO ', 'CANDANGO', 'ISMAEL',
        'PEQUENO POLEGAR', 'MENINO JESUS', 'MENINOS/MENINAS',
        'CRUZ VERMELHA', 'SALESIANO', 'DOM ORIONE', 'DOM BOSCO',
        'MADRE PAULINA', 'IRMAS OBLATAS', 'PADRE ', 'MAESTRO LEVINO',
        'ZILDA ARNS', 'CAMEGE', 'ALBERT SABIN', 'FREDERICO OZANAM',
        'MURIALDO', 'MURIVALDO', 'CORA CORALINA', 'MONTEIRO LOBATO',
        'ERICO VERISSIMO', 'RUI BARBOSA', 'SANTOS DUMONT',
        'MEDALHA MILAGROSA', 'DESAFIO JOVEM', 'FENACOES',

        // Espaços pedagógicos e culturais
        'BIBLIOTECA', 'GINASIO POLIESPORTIVO', 'TEATRO', 'AUDITORIO'
    ]
};

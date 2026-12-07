// calendario-cultos.js - Gerador do calendário de cultos da Congregação (função pura, sem Firebase).
//
// Regras de negócio: Obsidian e ADPF-Doc, nota 1.3 (cultos) e 1.5 (termos).
// Ordem de aplicação (detalhada na 1.3, seção "Lógica da geração"):
// pré-congresso do Campo > Santa Ceia > Consagração > Missões > Família > rodízio,
// com compensação de congresso geral no mês seguinte.
//
// Entrada: intervalo [de, ate] (ISO "AAAA-MM-DD") e a lista de compromissos já
// existentes (Congregação e Campo, este último com escopo "setor"). Saída: propostas novas (ainda não salvas) e
// os dias ignorados, com o motivo. Quem chama decide se salva.

export const DEPARTAMENTOS_CICLO = [
  { nome: "Crianças", titulo: "Culto das Crianças", categoria: "Infantil" },
  { nome: "Adolescentes", titulo: "Culto dos Adolescentes", categoria: "Adolescentes" },
  { nome: "Jovens", titulo: "Culto dos Jovens", categoria: "Jovens" },
  { nome: "Irmãs", titulo: "Culto das Irmãs", categoria: "Feminino" },
  { nome: "Varões", titulo: "Culto dos Varões", categoria: "Varões" }
];

// Cada regra pode ser ligada/desligada pela tela "Regras de cultos" (checkboxes).
export const REGRAS_APLICADAS_PADRAO = {
  setor: true,            // Copiar eventos do Setor para a Congregação
  setorSantaCeia: true,   // subitem: Santa Ceia do Setor (também define a data da Santa Ceia)
  setorCongresso: true,   // subitem: Congresso Geral do Setor (bloqueia o dia do departamento e gera compensação)
  setorPreCongresso: true,// subitem: Pré-congresso do Setor Pq Florianópolis (prioridade e bloqueio do mês)
  consagracao: true,      // Incluir Consagração (2º sábado, 08h)
  familia: true,          // Incluir Culto da Família (último domingo)
  santaCeia: true,        // regra fixa: Santa Ceia no 3º sábado (sem checkbox)
  missoes: true,          // regra fixa: Missões no 3º domingo (sem checkbox)
  rodizio: true           // regra fixa: rodízio nos demais domingos (sem checkbox)
};

// Horários e local padrão. Salvos em agenda_meta/regras_cultos.
export const REGRAS_CULTOS_PADRAO = {
  cultoDominicalHora: "18h",   // culto da congregação (rodízio, Missões, Família, Setor sem horário)
  santaCeiaHora: "18h",
  santaCeiaLocal: "Na sede",
  consagracaoHora: "08h",
  regrasAplicadas: { ...REGRAS_APLICADAS_PADRAO }
};

function diasNoMes(ano, mes) {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

function partes(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return { ano: a, mes: m, dia: d, mesKey: iso.slice(0, 7) };
}

function diaSemana(iso) {
  const { ano, mes, dia } = partes(iso);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay(); // 0 = domingo, 6 = sábado
}

/** 1 a 5: qual ocorrência do dia da semana no mês (1º sábado, 2º sábado...). */
function ordinalNoMes(iso) {
  return Math.floor((partes(iso).dia - 1) / 7) + 1;
}

function ehUltimoDomingo(iso) {
  const { ano, mes, dia } = partes(iso);
  return diaSemana(iso) === 0 && dia + 7 > diasNoMes(ano, mes);
}

function somarDias(iso, n) {
  const { ano, mes, dia } = partes(iso);
  const d = new Date(Date.UTC(ano, mes - 1, dia + n));
  return d.toISOString().slice(0, 10);
}

/** Procura o departamento pelo nome, pela categoria ou pelo título do compromisso. */
function departamentoDe(texto) {
  if (!texto) return null;
  const t = String(texto).toLowerCase();
  return DEPARTAMENTOS_CICLO.find(
    (d) => t === d.nome.toLowerCase() || t === d.categoria.toLowerCase() || t.includes(d.nome.toLowerCase())
  ) || null;
}

function ehSantaCeia(ev) { return /santa ceia/i.test(ev.titulo || ""); }
function ehPreCongresso(ev) { return /pr[ée]-?congresso/i.test(ev.titulo || ""); }
function ehCongressoGeral(ev) { return !ehPreCongresso(ev) && /congresso/i.test(ev.titulo || ""); }

/**
 * @param {object} opts
 * @param {string} opts.de - primeiro dia (ISO)
 * @param {string} opts.ate - último dia (ISO), inclusive
 * @param {Array} [opts.existentes] - compromissos já cadastrados: {escopo, dataInicio, titulo, categoria, tipo, hora, observacao}
 * @returns {{propostas: Array, ignorados: Array}}
 */
export function gerarCalendarioCultos({ de, ate, existentes = [], regras = {} }) {
  const cfg = { ...REGRAS_CULTOS_PADRAO, ...regras };
  const ativa = { ...REGRAS_APLICADAS_PADRAO, ...(regras.regrasAplicadas || {}) };
  const propostas = [];
  const ignorados = [];
  const congregacao = existentes.filter((e) => e.escopo !== "setor");
  // Só entram os tipos marcados: Santa Ceia, Congresso Geral e Pré-congresso (subitens do Setor).
  const usarSetor = (e) => {
    if (ehSantaCeia(e)) return ativa.setorSantaCeia;
    if (ehPreCongresso(e)) return ativa.setorPreCongresso;
    if (ehCongressoGeral(e)) return ativa.setorCongresso;
    return false;
  };
  const setor = ativa.setor ? existentes.filter((e) => e.escopo === "setor" && usarSetor(e)) : [];

  const existeNaCongregacao = (data, titulo) =>
    congregacao.some((e) => e.dataInicio === data && (!titulo || e.titulo === titulo));
  const existeCultoNaCongregacao = (data) =>
    congregacao.some((e) => e.dataInicio === data && e.tipo !== "evento");

  // --- Dados do Setor (mandante) ---
  const santaCeiaSetor = new Set();     // datas
  const mesesComSantaCeiaSetor = new Set();
  const preCongressoPorData = {};       // data -> departamento (ou null)
  const congressoBloqueio = {};         // data -> departamento bloqueado
  const congressoNoMes = {};            // "AAAA-MM" -> Set de departamentos (preferência de evitar)
  const preCongressoNoMes = {};         // "AAAA-MM" -> Set de departamentos (bloqueio do mês)

  setor.forEach((ev) => {
    if (ev.dataInicio < de || ev.dataInicio > ate) return;
    const mk = ev.dataInicio.slice(0, 7);
    if (ehSantaCeia(ev)) {
      santaCeiaSetor.add(ev.dataInicio);
      mesesComSantaCeiaSetor.add(mk);
    } else if (ehPreCongresso(ev)) {
      const dep = departamentoDe(ev.categoria) || departamentoDe(ev.titulo);
      preCongressoPorData[ev.dataInicio] = dep ? dep.nome : null;
      if (dep) {
        (preCongressoNoMes[mk] = preCongressoNoMes[mk] || new Set()).add(dep.nome);
      }
    } else if (ehCongressoGeral(ev)) {
      const dep = departamentoDe(ev.categoria) || departamentoDe(ev.titulo);
      if (dep) {
        congressoBloqueio[ev.dataInicio] = dep.nome;
        (congressoNoMes[mk] = congressoNoMes[mk] || new Set()).add(dep.nome);
      }
    }
  });

  // Compromissos do Setor que valem na Congregação com a mesma data e horário
  // (Santa Ceia, Batismo, Pré-congresso). Congresso Geral fica só no Setor.
  setor.forEach((ev) => {
    if (ev.dataInicio < de || ev.dataInicio > ate) return;
    if (ehCongressoGeral(ev)) return;
    if (existeNaCongregacao(ev.dataInicio, ev.titulo)) {
      ignorados.push({ dataInicio: ev.dataInicio, motivo: `"${ev.titulo}" já está na Congregação` });
      return;
    }
    propostas.push({
      escopo: "congregacao",
      tipo: ehPreCongresso(ev) ? "evento" : "culto",
      categoria: ev.categoria || null,
      dataInicio: ev.dataInicio,
      dataFim: ev.dataInicio,
      hora: ev.hora || cfg.cultoDominicalHora, // sem horário no Setor, usa 18h até alguém editar
      titulo: ev.titulo,
      observacao: ev.observacao || "Vem da Agenda do Campo",
      origem: "setor"
    });
  });

  // --- Ponto de partida do rodízio: último culto departamental antes de "de" ---
  let ptr = 0; // Crianças, se não houver histórico
  const cultosDepAnteriores = congregacao
    .filter((e) => e.dataInicio < de)
    .map((e) => ({ e, dep: DEPARTAMENTOS_CICLO.findIndex((d) => d.titulo === e.titulo) }))
    .filter((x) => x.dep >= 0)
    .sort((a, b) => a.e.dataInicio.localeCompare(b.e.dataInicio));
  if (cultosDepAnteriores.length) {
    ptr = (cultosDepAnteriores[cultosDepAnteriores.length - 1].dep + 1) % DEPARTAMENTOS_CICLO.length;
  }

  // --- Dia a dia ---
  const mesesComSantaCeiaAplicada = new Set();
  const devidos = []; // [{dep, mes}] departamentos que perderam culto por congresso
  for (let d = de; d <= ate; d = somarDias(d, 1)) {
    const dow = diaSemana(d);
    const ord = ordinalNoMes(d);
    const mk = d.slice(0, 7);
    const ehSabado = dow === 6;
    const ehDomingo = dow === 0;
    if (!ehSabado && !ehDomingo) continue;

    // Pré-congresso da Congregação tem prioridade sobre todos os cultos da Congregação
    // (Santa Ceia, Consagração, Missões, Família e rodízio). Os do Setor ficam (já entraram acima).
    if (Object.prototype.hasOwnProperty.call(preCongressoPorData, d)) {
      ignorados.push({ dataInicio: d, motivo: "Pré-congresso tem prioridade: sem culto de regra neste dia" });
      continue;
    }

    // 1) Santa Ceia fixa no 3º sábado (só se o Setor não marcou outra no mês)
    if (ehSabado) {
      const setorTemSantaCeiaNoMes = mesesComSantaCeiaSetor.has(mk);
      const ehSantaCeiaDaRegra = ord === 3 && !setorTemSantaCeiaNoMes;
      if (ehSantaCeiaDaRegra && ativa.santaCeia && !existeNaCongregacao(d, "Santa Ceia") && !santaCeiaSetor.has(d)) {
        propostas.push({
          escopo: "congregacao", tipo: "culto", categoria: null, dataInicio: d, dataFim: d,
          hora: cfg.santaCeiaHora, titulo: "Santa Ceia", observacao: cfg.santaCeiaLocal, origem: "regra"
        });
        mesesComSantaCeiaAplicada.add(mk);
      }
      // 2) Consagração no 2º sábado, às 08h (não no dia da Santa Ceia)
      const temSantaCeiaNoDia = santaCeiaSetor.has(d) || (ord === 3 && !setorTemSantaCeiaNoMes);
      if (ord === 2 && ativa.consagracao && !temSantaCeiaNoDia && !existeNaCongregacao(d, "Consagração")) {
        propostas.push({
          escopo: "congregacao", tipo: "culto", categoria: null, dataInicio: d, dataFim: d,
          hora: cfg.consagracaoHora, titulo: "Consagração", observacao: null, origem: "regra"
        });
      }
      continue;
    }

    // Domingo
    // 3) Missões fixa no 3º domingo
    if (ord === 3 && ativa.missoes) {
      if (!existeNaCongregacao(d, "Culto de Missões")) {
        propostas.push({
          escopo: "congregacao", tipo: "culto", categoria: null, dataInicio: d, dataFim: d,
          hora: cfg.cultoDominicalHora, titulo: "Culto de Missões", observacao: null, origem: "regra"
        });
      } else {
        ignorados.push({ dataInicio: d, motivo: "Culto de Missões já cadastrado" });
      }
      continue;
    }
    // 4) Família no último domingo
    if (ehUltimoDomingo(d) && ativa.familia) {
      if (!existeNaCongregacao(d, "Culto da Família")) {
        propostas.push({
          escopo: "congregacao", tipo: "culto", categoria: null, dataInicio: d, dataFim: d,
          hora: cfg.cultoDominicalHora, titulo: "Culto da Família", observacao: null, origem: "regra"
        });
      } else {
        ignorados.push({ dataInicio: d, motivo: "Culto da Família já cadastrado" });
      }
      continue;
    }

    // 5) Domingo com pré-congresso: nenhum culto departamental
    if (Object.prototype.hasOwnProperty.call(preCongressoPorData, d)) {
      ignorados.push({ dataInicio: d, motivo: "Pré-congresso no Campo: sem culto departamental neste dia" });
      continue;
    }

    if (!ativa.rodizio) {
      ignorados.push({ dataInicio: d, motivo: "Rodízio desligado nas regras" });
      continue;
    }

    // 6) Rodízio: se já existe culto departamental cadastrado neste domingo, só avança o ponteiro
    const jaTemDep = congregacao.find((e) => e.dataInicio === d && DEPARTAMENTOS_CICLO.some((x) => x.titulo === e.titulo));
    if (jaTemDep) {
      const idx = DEPARTAMENTOS_CICLO.findIndex((x) => x.titulo === jaTemDep.titulo);
      ptr = (idx + 1) % DEPARTAMENTOS_CICLO.length;
      ignorados.push({ dataInicio: d, motivo: `${jaTemDep.titulo} já cadastrado` });
      continue;
    }
    if (existeCultoNaCongregacao(d)) {
      ignorados.push({ dataInicio: d, motivo: "Já existe culto cadastrado neste domingo" });
      continue;
    }

    const bloqueadoNoDia = congressoBloqueio[d];
    const bloqueadoNoMes = preCongressoNoMes[mk] || new Set();
    // Congresso geral (na sede) só bloqueia o mesmo dia; não tira o culto do mês.
    const evitarNoMes = new Set();
    // Compensação: departamento que perdeu o culto por congresso no mês anterior
    // entra no 1º domingo livre deste mês. Não avança o rodízio dos outros.
    const idxDevido = devidos.findIndex((x) =>
      x.mes < mk &&
      x.dep.nome !== bloqueadoNoDia &&
      !bloqueadoNoMes.has(x.dep.nome)
    );
    if (idxDevido >= 0) {
      const [devido] = devidos.splice(idxDevido, 1);
      propostas.push({
        escopo: "congregacao", tipo: "culto", categoria: devido.dep.categoria, dataInicio: d, dataFim: d,
        hora: cfg.cultoDominicalHora, titulo: devido.dep.titulo, observacao: null, origem: "compensacao"
      });
      continue;
    }

    const escolhido = escolherDepartamento(ptr, { bloqueadoNoDia, bloqueadoNoMes, evitarNoMes });
    ptr = escolhido.proximoPtr;
    // Quem perdeu o domingo por congresso geral (mesmo dia) fica devendo um culto para o mês seguinte.
    // Pré-congresso não gera dívida: ele é o próprio culto do departamento naquele mês.
    for (const dep of escolhido.consumidos) {
      const ligadoAoCongresso = dep.nome === bloqueadoNoDia;
      const jaDevido = devidos.some((x) => x.dep.nome === dep.nome && x.mes === mk);
      if (ligadoAoCongresso && !bloqueadoNoMes.has(dep.nome) && !jaDevido) devidos.push({ dep, mes: mk });
    }
    if (escolhido.dep) {
      propostas.push({
        escopo: "congregacao", tipo: "culto", categoria: escolhido.dep.categoria, dataInicio: d, dataFim: d,
        hora: cfg.cultoDominicalHora, titulo: escolhido.dep.titulo, observacao: null, origem: "rodizio"
      });
    } else {
      ignorados.push({ dataInicio: d, motivo: "Nenhum departamento disponível neste domingo" });
    }
  }

  propostas.sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
  return { propostas, ignorados };
}

/**
 * Sugestão para o campo De: o primeiro domingo depois da última programação da Congregação
 * (ou hoje, se não houver nada programado à frente).
 */
export function proximoDomingoLivre({ hoje, existentes = [] }) {
  const futuros = existentes
    .filter((e) => e.escopo !== "setor" && e.dataInicio && e.dataInicio >= hoje)
    .map((e) => e.dataInicio)
    .sort();
  let d = futuros.length ? somarDias(futuros[futuros.length - 1], 1) : hoje;
  while (diaSemana(d) !== 0) d = somarDias(d, 1);
  return d;
}

/**
 * Diz o que já existe na Congregação a partir de `de`, antes de gerar.
 * Cultos = compromissos da Congregação que não são "evento" (mesma regra do gerador).
 * - cultosNoPeriodo: cultos existentes entre de e ate (são os que seriam sobrescritos)
 * - ultimoCulto: data do último culto cadastrado a partir de `de`
 * - vaziaA: primeiro dia depois do último culto (a partir daí a agenda está vazia)
 */
export function analisarPeriodo({ de, ate, existentes = [] }) {
  const cultos = existentes.filter((e) => e.escopo !== "setor" && e.tipo !== "evento" && e.dataInicio);
  const cultosNoPeriodo = cultos.filter((e) => e.dataInicio >= de && e.dataInicio <= ate);
  const futuros = cultos.filter((e) => e.dataInicio >= de).map((e) => e.dataInicio).sort();
  const ultimoCulto = futuros.length ? futuros[futuros.length - 1] : null;
  return {
    cultosNoPeriodo,
    ultimoCulto,
    vaziaA: ultimoCulto ? somarDias(ultimoCulto, 1) : de
  };
}

/**
 * Escolhe o próximo departamento do ciclo a partir de `ptr`.
 * Bloqueio do dia (congresso) e do mês (pré-congresso) são obrigatórios.
 * Evitar no mês é preferência: só vale se houver outra opção.
 * Quando um departamento é pulado, o ciclo continua depois dele.
 */
function escolherDepartamento(ptr, { bloqueadoNoDia, bloqueadoNoMes, evitarNoMes }) {
  const n = DEPARTAMENTOS_CICLO.length;
  const ordem = [];
  for (let i = 0; i < n; i++) ordem.push(DEPARTAMENTOS_CICLO[(ptr + i) % n]);

  const obrigatorioOk = (dep) => dep.nome !== bloqueadoNoDia && !bloqueadoNoMes.has(dep.nome);
  const preferidos = ordem.filter((dep) => obrigatorioOk(dep) && !evitarNoMes.has(dep.nome));
  const permitidos = ordem.filter(obrigatorioOk);
  const escolhido = preferidos[0] || permitidos[0] || null;

  // Avança o ponteiro até depois do escolhido; os pulados saem da fila deste ciclo
  // (quem ficou sem culto por congresso é guardado em "devidos", em quem chama).
  let proximoPtr;
  let consumidos;
  if (escolhido) {
    const idxEscolhido = DEPARTAMENTOS_CICLO.indexOf(escolhido);
    proximoPtr = (idxEscolhido + 1) % n;
    consumidos = ordem.slice(0, ordem.indexOf(escolhido));
  } else {
    proximoPtr = (ptr + 1) % n;
    consumidos = [];
  }
  return { dep: escolhido, proximoPtr, consumidos };
}

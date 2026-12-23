/* Hub de Diárias — painel do administrador */
'use strict';

const Adm = { aba: 'viagens', ini: null, fim: null, sit: '', q: '' };
const SITUACAO = { match: ['Dupla pelo Hub', 't-ok'], dupla: ['Já tinha dupla', 't-blue'], procurando: ['Procurando', 't-gold'], sem: ['Sem dupla', 't-gray'], cancelada: ['Cancelada', 't-bad'] };
const sitDe = (v) => (v.status === 'procurando' && v.entrada < hojeISO() ? 'sem' : v.status === 'match' && v.tipo === 'combinada' ? 'dupla' : v.status);
const tagSit = (v) => `<span class="tag ${SITUACAO[sitDe(v)][1]}">${SITUACAO[sitDe(v)][0]}</span>`;
const num = (n, c = 0) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: c });

async function telaAdmin(alvo) {
  Adm.ini ||= somaDias(hojeISO(), -90); Adm.fim ||= somaDias(hojeISO(), 120);
  alvo.innerHTML = `<h1 style="font-size:24px;color:var(--navy)">Painel do Hub</h1><div class="abas">${[['viagens', 'Viagens'], ['pessoas', 'Pessoas'], ['config', 'Configurar']].map(([k, n]) => `<button class="aba ${Adm.aba === k ? 'on' : ''}" data-aba="${k}">${n}</button>`).join('')}</div><div id="adm"></div>`;
  $$('[data-aba]', alvo).forEach((b) => { b.onclick = () => { Adm.aba = b.dataset.aba; rotear(); }; });
  await ({ viagens: admViagens, pessoas: admPessoas, config: admConfig })[Adm.aba]($('#adm'));
}

function barras(lista, campo) {
  const n = {}; lista.forEach((v) => { const k = campo(v); n[k] = (n[k] || 0) + 1; });
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return top.length ? top.map(([k, q]) => `<div class="barra-h"><span title="${esc(k)}">${esc(k)}</span><div><i style="width:${(100 * q) / top[0][1]}%"></i></div><b>${q}</b></div>`).join('') : '<p class="muted">Nenhuma viagem no período.</p>';
}

async function admViagens(el) {
  const [todas, cfg] = await Promise.all([rpc('dv_painel', { p_ini: Adm.ini, p_fim: Adm.fim }), rpc('dv_ler_config')]);
  const validas = todas.filter((v) => v.status !== 'cancelada'); const economizadas = validas.reduce((s, v) => s + v.noites_divididas, 0) / 2;
  const conta = (s) => validas.filter((v) => sitDe(v) === s).length;
  el.innerHTML = `<div class="filtros"><div class="campo"><label for="f-ini">Entrada de</label><input class="input" type="date" id="f-ini" value="${Adm.ini}"></div><div class="campo"><label for="f-fim">até</label><input class="input" type="date" id="f-fim" value="${Adm.fim}"></div>
      <div class="campo"><label for="f-sit">Situação</label><select class="input" id="f-sit"><option value="">Todas</option>${Object.entries(SITUACAO).map(([k, [n]]) => `<option value="${k}" ${Adm.sit === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="campo" style="flex-grow:2"><label for="f-q">Buscar pessoa, cidade, hotel ou gerência</label><input class="input" id="f-q" value="${esc(Adm.q)}"></div><button class="btn" id="excel">${ic('file-spreadsheet')} Baixar Excel</button></div>
    <div class="kpis"><div class="kpi"><b>${num(validas.length)}</b><span>${validas.length === 1 ? 'viagem registrada' : 'viagens registradas'}</span></div><div class="kpi"><b>${num(Math.round(conta('match') / 2))}</b><span>${Math.round(conta('match') / 2) === 1 ? 'dupla formada' : 'duplas formadas'} pelo Hub</span></div><div class="kpi"><b>${num(conta('procurando'))}</b><span>${conta('procurando') === 1 ? 'viagem' : 'viagens'} procurando dupla</span></div>
      <div class="kpi dest"><b>${num(economizadas, 1)}</b><span>diárias de quarto economizadas</span></div>${cfg.economia_diaria ? `<div class="kpi dest"><b>R$ ${num(economizadas * cfg.economia_diaria)}</b><span>economia estimada</span></div>` : ''}</div>
    <div class="g2"><div class="card"><h3>Cidades com mais viagens</h3>${barras(validas, (v) => `${v.cidade}/${v.uf}`)}</div><div class="card"><h3>Viagens por gerência</h3>${barras(validas, (v) => v.gerencia)}</div></div><div id="tab"></div>`;
  const filtradas = () => { const q = norm(Adm.q); return todas.filter((v) => (!Adm.sit || sitDe(v) === Adm.sit) && (!q || norm([v.nome, v.cidade, v.hotel, v.gerencia, v.dupla].join(' ')).includes(q))); };
  const tabela = () => { const l = filtradas(); $('#tab').innerHTML = l.length ? `<div class="tw"><table><thead><tr><th>Pessoa</th><th>Gerência</th><th>Destino</th><th>Entrada</th><th>Saída</th><th>Noites</th><th>Hotel</th><th>Situação</th><th>Dupla</th></tr></thead><tbody>${l.map((v) => `<tr><td>${esc(v.nome)}</td><td>${esc(v.gerencia)}</td><td>${esc(v.cidade)}/${esc(v.uf)}</td><td>${dataBR(v.entrada)}</td><td>${dataBR(v.saida)}</td><td>${v.noites}</td><td>${v.hotel ? esc(v.hotel) + (v.hotel_reservado ? '' : ' <span class="muted">(pretende)</span>') : '—'}</td><td>${tagSit(v)}</td><td>${esc(v.dupla || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="vazio">Nenhuma viagem com esses filtros.</div>'; };
  tabela();
  const datas = () => { const a = $('#f-ini').value; const b = $('#f-fim').value; if (a && b && a <= b) { Adm.ini = a; Adm.fim = b; rotear(); } };
  $('#f-ini').onchange = datas; $('#f-fim').onchange = datas; $('#f-sit').onchange = (e) => { Adm.sit = e.target.value; tabela(); }; $('#f-q').oninput = (e) => { Adm.q = e.target.value; tabela(); };
  $('#excel').onclick = (e) => comBotao(e.currentTarget, async () => {
    if (!window.XLSX) await new Promise((ok, falha) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => falha(new Error('Não consegui carregar o Excel. Confira a internet.')); document.head.appendChild(s); });
    const dia = (d) => new Date(d + 'T12:00:00');
    const linhas = filtradas().map((v) => ({ Pessoa: v.nome, 'E-mail': v.email, Sexo: v.sexo === 'M' ? 'Homem' : 'Mulher', Telefone: fone(v.telefone), Gerência: v.gerencia, Base: v.base, Cidade: v.cidade, UF: v.uf, Entrada: dia(v.entrada), Saída: dia(v.saida), Noites: v.noites, Hotel: v.hotel || '', 'Já reservou': v.hotel ? (v.hotel_reservado ? 'Sim' : 'Não') : '', Situação: SITUACAO[sitDe(v)][0], Dupla: v.dupla || '', 'Noites divididas': v.noites_divididas }));
    if (!linhas.length) throw new Error('Nenhuma viagem com esses filtros.');
    const ws = XLSX.utils.json_to_sheet(linhas, { dateNF: 'dd/mm/yyyy' }); ws['!cols'] = [28, 34, 9, 16, 26, 20, 22, 5, 11, 11, 8, 26, 11, 16, 28, 15].map((wch) => ({ wch })); ws['!autofilter'] = { ref: ws['!ref'] };
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Diárias'); XLSX.writeFile(wb, `diarias_${Adm.ini}_a_${Adm.fim}.xlsx`);
  });
}

async function admPessoas(el) {
  const l = await rpc('dv_listar_pessoas'); const esperando = l.filter((p) => p.status === 'aguardando'); const demais = l.filter((p) => p.status !== 'aguardando');
  el.innerHTML = `${esperando.length ? `<div class="card" style="margin-bottom:14px"><h3>Aguardando liberação (${esperando.length})</h3>${esperando.map((p) => `<div class="parecida" style="margin-bottom:8px"><div><b>${esc(p.nome)}</b>${esc(p.email)} · ${esc(p.gerencia)}, ${esc(p.base)}</div><div class="contatos"><button class="btn btn-mini" data-dec="recusar" data-e="${esc(p.email)}">Recusar</button><button class="btn btn-mini btn-verde" data-dec="liberar" data-e="${esc(p.email)}">Liberar</button></div></div>`).join('')}</div>` : ''}
    <div class="tw"><table><thead><tr><th>Nome</th><th>Sexo</th><th>Telefone</th><th>Gerência</th><th>Base</th><th>Viagens</th><th>Situação</th><th></th></tr></thead><tbody>${demais.map((p) => `<tr><td><b>${esc(p.nome)}</b><br><span class="small muted">${esc(p.email)}</span></td><td>${p.sexo === 'M' ? 'Homem' : 'Mulher'}</td><td>${esc(fone(p.telefone))}</td><td>${esc(p.gerencia)}</td><td>${esc(p.base)}</td><td>${p.viagens}</td><td>${p.status === 'bloqueado' ? '<span class="tag t-bad">Bloqueado</span>' : p.admin ? '<span class="tag t-gold">Administrador</span>' : '<span class="tag t-ok">Ativo</span>'}</td><td><button class="btn btn-mini" data-ed="${esc(p.email)}">Editar</button></td></tr>`).join('')}</tbody></table></div>`;
  $$('[data-dec]', el).forEach((b) => { b.onclick = () => comBotao(b, async () => { await acesso({ acao: b.dataset.dec, email: b.dataset.e }); toast(b.dataset.dec === 'liberar' ? 'Cadastro liberado.' : 'Cadastro recusado.'); await rotear(); }); });
  $$('[data-ed]', el).forEach((b) => { b.onclick = () => editarPessoa(l.find((p) => p.email === b.dataset.ed)); });
}
function editarPessoa(p) {
  const op = (nome, val, txt, on) => `<label class="opcao"><input type="radio" name="${nome}" value="${val}" ${on ? 'checked' : ''}><span>${txt}</span></label>`;
  const m = abrirModal({ titulo: p.nome, corpo: `<fieldset class="campo"><legend>Sexo</legend><div class="opcoes">${op('sexo', 'M', 'Homem', p.sexo === 'M')}${op('sexo', 'F', 'Mulher', p.sexo === 'F')}</div><span class="ajuda">Ao mudar o sexo, as duplas das próximas viagens são desfeitas e o Hub procura de novo.</span></fieldset>
    <fieldset class="campo"><legend>Acesso</legend><div class="opcoes">${op('ac', 'ativo', 'Usuário', p.status === 'ativo' && !p.admin)}${op('ac', 'admin', 'Administrador', p.status === 'ativo' && p.admin)}${op('ac', 'bloqueado', 'Bloqueado', p.status === 'bloqueado')}</div></fieldset>
    ${p.status === 'ativo' ? '<button type="button" class="link-btn" id="p-senha">Gerar senha provisória</button><div id="p-nova"></div>' : ''}`, rodape: '<button type="button" class="btn" data-fechar>Voltar</button><button class="btn btn-primario">Salvar</button>' });
  if ($('#p-senha')) $('#p-senha').onclick = (e) => comBotao(e.currentTarget, async () => { const r = await acesso({ acao: 'nova_senha', email: p.email }); $('#p-nova').innerHTML = `<div class="ok-box" style="margin-top:8px">Senha provisória: <b>${esc(r.senha)}</b> <button type="button" class="link-btn">Copiar</button><br>A pessoa cria a dela ao entrar.</div>`; $('#p-nova button').onclick = () => copiar(r.senha); }, m.erro);
  m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { const a = m.ac.value; await rpc('dv_salvar_pessoa', { p: { email: p.email, sexo: m.sexo.value, status: a === 'bloqueado' ? a : 'ativo', admin: a === 'admin' } }); m.fechar(); await rotear(); toast('Pessoa atualizada.'); }, m.erro); };
}

async function admConfig(el) {
  const c = await rpc('dv_ler_config');
  el.innerHTML = `<div class="g2"><form class="card" id="c-teams"><h3>Avisos no Teams <span class="tag ${c.teams_ligado ? 't-ok' : 't-gold'}">${c.teams_ligado ? 'Ligado' : 'Desligado'}</span></h3><div data-erro></div>
      ${App.eu.admin_central ? `<div class="campo"><label for="t-url">URL do fluxo do Power Automate</label><input class="input" id="t-url" value="${esc(c.teams_url)}" placeholder="https://…" autocomplete="off"><span class="ajuda">Não compartilhe: por esse endereço passam os códigos de cadastro e de senha.</span></div><button class="btn btn-primario">Salvar</button>` : '<p class="ajuda" style="margin-bottom:12px">Só o administrador da Central troca o endereço do fluxo.</p>'}
      <button type="button" class="btn" id="t-teste" ${c.teams_ligado ? '' : 'disabled'}>${ic('send')} Mandar teste para mim</button></form>
    <form class="card" id="c-eco"><h3>Economia estimada</h3><div data-erro></div><div class="campo"><label for="t-eco">Quanto a empresa economiza por diária de quarto que deixa de pagar (R$)</label><input class="input" type="number" min="0" step="0.01" id="t-eco" value="${c.economia_diaria ?? ''}"><span class="ajuda">Deixe vazio para não mostrar valor em reais no painel.</span></div><button class="btn btn-primario">Salvar</button></form></div>
    <div class="card"><h3>Últimos avisos</h3>${c.avisos.length ? `<div class="tw"><table><thead><tr><th>Quando</th><th>Para</th><th>Assunto</th><th>Situação</th></tr></thead><tbody>${c.avisos.map((a) => `<tr><td>${new Date(a.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(a.para)}</td><td>${esc(a.assunto)}</td><td>${a.pedido_id ? '<span class="tag t-ok">Enviado ao fluxo</span>' : `<span class="tag t-bad" title="${esc(a.erro)}">Não saiu</span> <span class="small muted">${esc(a.erro)}</span>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nenhum aviso ainda.</p>'}</div>`;
  const salvar = (f, p) => { f().onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { await rpc('dv_salvar_config', { p: p() }); await rotear(); toast('Salvo.'); }, (m) => { $('[data-erro]', f()).innerHTML = `<div class="erro-box" role="alert">${esc(m)}</div>`; }); }; };
  salvar(() => $('#c-teams'), () => ({ teams_url: $('#t-url').value })); salvar(() => $('#c-eco'), () => ({ economia_diaria: $('#t-eco').value === '' ? null : Number($('#t-eco').value) }));
  $('#t-teste').onclick = (e) => comBotao(e.currentTarget, async () => { await rpc('dv_testar_teams'); await rotear(); toast('Teste enviado. Confira o seu Teams.'); });
}

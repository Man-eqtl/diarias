/* Hub de Diárias — registrar viagem e minhas viagens */
'use strict';

const CIDADES = Object.entries(MUNICIPIOS_UF).flatMap(([uf, t]) => t.split(';').map((x) => { const [nome, cod] = x.split('|'); return { nome, uf, cod: Number(cod), chave: norm(nome) }; }));
function buscarCidades(q) {
  const t = norm(q); if (t.length < 2) return [];
  const exata = CIDADES.filter((c) => c.chave.startsWith(t) || norm(`${c.nome} ${c.uf}`).startsWith(t));
  const resto = exata.length < 8 ? CIDADES.filter((c) => c.chave.includes(' ' + t) && !exata.includes(c)) : [];
  // nome igual ao digitado vem primeiro (São Luís antes de São Luis do Piauí); depois, o Piauí
  return [...exata.filter((c) => c.chave === t), ...exata.filter((c) => c.chave !== t), ...resto].slice(0, 8);
}

function ligarCidade(inp, caixa) {
  let itens = []; let i = -1; inp.cidade = null;
  const fechar = () => { caixa.innerHTML = ''; caixa.classList.add('hidden'); inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
  const escolher = (c) => { inp.cidade = c; inp.value = `${c.nome}/${c.uf}`; fechar(); inp.aoMudar?.(); };
  const pintar = () => { $$('div', caixa).forEach((d, k) => d.setAttribute('aria-selected', k === i)); if (i >= 0) { inp.setAttribute('aria-activedescendant', 'cid-' + i); $('#cid-' + i)?.scrollIntoView({ block: 'nearest' }); } };
  inp.oninput = () => {
    if (inp.cidade) { inp.cidade = null; inp.aoMudar?.(); } itens = buscarCidades(inp.value); i = itens.length ? 0 : -1;
    if (!itens.length) return fechar();
    caixa.innerHTML = itens.map((c, k) => `<div role="option" id="cid-${k}" data-k="${k}">${esc(c.nome)}<span>${c.uf}</span></div>`).join('');
    caixa.classList.remove('hidden'); inp.setAttribute('aria-expanded', 'true'); pintar();
  };
  inp.onkeydown = (e) => {
    if (caixa.classList.contains('hidden')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length; pintar(); }
    else if (e.key === 'Enter') { e.preventDefault(); escolher(itens[i]); } else if (e.key === 'Escape') fechar();
  };
  caixa.onpointerdown = (e) => { const d = e.target.closest('[data-k]'); if (d) { e.preventDefault(); escolher(itens[d.dataset.k]); } };
  inp.onblur = () => { if (!inp.cidade && itens.length && norm(inp.value)) { const unica = itens.filter((c) => c.chave === norm(inp.value)); if (unica.length === 1) escolher(unica[0]); } fechar(); };
}

// convite: quem registrou chama o colega; o colega confirma aqui e a viagem entra no nome dele
const LINK_HUB = location.origin + location.pathname;
function chamarColega(v) {
  const t = `Oi, ${primeiro(v.dupla_nome)}! Registrei no Hub de Diárias que vamos dividir o quarto em ${v.cidade}/${v.uf}, de ${diaMes(v.entrada)} a ${diaMes(v.saida)}. Entra lá e confirma: ${LINK_HUB}`;
  return `<div class="contatos"><a class="btn" target="_blank" rel="noopener" href="https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(v.dupla_email)}&message=${encodeURIComponent(t)}">${ic('brand-teams')} Lembrar no Teams</a>
    <a class="btn btn-verde" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">${ic('brand-whatsapp')} WhatsApp</a></div>`;
}
const conviteHTML = (c) => `<article class="convite-dupla detalhe" data-conv="${c.id}"><div class="mini">${arteSVG(c, '40 150 220 204')}</div><div class="cd-txt"><h2>${esc(primeiro(c.nome))} quer confirmar a dupla com você</h2>
    <p><b>${esc(c.cidade)}/${esc(c.uf)}</b>, ${periodo(c.entrada, c.saida)}${c.hotel ? ` · ${esc(c.hotel)}` : ''}</p><p class="muted">${esc(c.nome)}, ${esc(c.gerencia)}, ${esc(c.base)}. Ao confirmar, a viagem já entra no seu nome.</p></div>
    <div class="cd-bt"><button class="btn btn-primario" data-r="sim">Confirmar dupla</button><button class="btn" data-r="nao">Recusar</button></div></article>`;
function ligarConvites(lista) {
  $$('[data-conv]').forEach((el) => { const c = lista.find((x) => x.id === Number(el.dataset.conv));
    $('[data-r=sim]', el).onclick = (e) => comBotao(e.currentTarget, async () => { const v = await rpc('dv_responder_convite', { p_viagem: c.id, p_aceita: true }); App.sel = v.id; Cena.abrir(v); await esperar(1100); if ($('.cena')) Cena.match(v); });
    $('[data-r=nao]', el).onclick = () => {
      const m = abrirModal({ titulo: 'Recusar convite?', corpo: `<p style="margin-bottom:12px">${esc(primeiro(c.nome))} fica sem dupla em ${esc(c.cidade)}/${esc(c.uf)}, recebe um aviso e volta para a procura.</p>`, rodape: '<button type="button" class="btn" data-fechar>Voltar</button><button class="btn btn-perigo">Recusar convite</button>' });
      m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { await rpc('dv_responder_convite', { p_viagem: c.id, p_aceita: false }); m.fechar(); await rotear(); toast('Convite recusado.'); }, m.erro); };
    }; });
}

// tudo sobre a viagem escolhida no carrossel
function detalhe(v) {
  const m = v.match; const comecou = v.entrada < hojeISO();
  let dupla;
  if (m) dupla = `<div class="colega"><div class="ini">${esc(iniciais(m.nome))}</div><div><b>${esc(m.nome)}</b><span class="muted">${esc(m.gerencia)}, ${esc(m.base)}</span></div></div>
      <dl class="ficha">${m.entrada !== v.entrada || m.saida !== v.saida ? `<dt>Fica de</dt><dd>${diaMes(m.entrada)} a ${diaMes(m.saida)}, ${plural(m.noites, 'noite', 'noites')} com você</dd>` : ''}<dt>Hotel ${App.eu.sexo === 'F' ? 'dela' : 'dele'}</dt><dd>${textoHotel(m)}</dd></dl>${linksContato(m, v)}`;
  else if (v.convite) dupla = `<div class="colega"><div class="ini">${esc(iniciais(v.dupla_nome))}</div><div><b>${esc(v.dupla_nome)}</b><span class="muted">Falta confirmar o convite</span></div></div><p class="ajuda" style="margin:12px 0">O convite aparece quando ${esc(primeiro(v.dupla_nome))} entra no Hub com o e-mail ${esc(v.dupla_email)}.</p>${chamarColega(v)}`;
  else if (v.status === 'dupla') dupla = `<div class="colega"><div class="ini">${esc(iniciais(v.dupla_nome))}</div><div><b>${esc(v.dupla_nome)}</b><span class="muted">Já era sua dupla</span></div></div>`;
  else if (comecou) dupla = '<p class="muted">A viagem começou sem dupla.</p>';
  else dupla = v.parecidas.length ? `<p class="rot">Colegas em datas parecidas</p>${listaParecidas(v)}` : '<p class="muted">Avisamos você quando alguém marcar as mesmas datas.</p>';
  const tag = m ? `<span class="tag t-ok">${ic('users')} Dupla confirmada</span>` : v.convite ? `<span class="tag t-gold">${ic('hourglass')} Aguardando a dupla</span>` : v.status === 'dupla' ? `<span class="tag t-blue">${ic('users')} Já tem dupla</span>` : comecou ? '<span class="tag t-gray">Sem dupla</span>' : `<span class="tag t-gold">${ic('search')} Procurando dupla</span>`;
  return `${tag}<h3>${esc(v.cidade)}/${esc(v.uf)}</h3><p class="quando">${dataBR(v.entrada)} a ${dataBR(v.saida)}</p>
    <div class="hotel">${ic('building')}<span>${v.hotel ? `${esc(v.hotel)} <span class="muted">(${v.hotel_reservado ? 'já reservado' : 'pretendo ficar'})</span>` : 'Hotel ainda não informado'}</span><button class="link-btn" data-ac="hotel">${v.hotel ? 'Alterar' : 'Informar'}</button></div>
    <div class="bloco-dupla">${dupla}</div>
    <div class="acoes">${v.agendas?.length ? `<button class="btn btn-mini btn-ouro" data-ac="agendas">${ic('calendar-search')} Ver datas possíveis (${v.agendas.length})</button>` : ''}<button class="btn btn-mini" data-ac="${v.status === 'procurando' ? 'tenho' : 'trocar'}">${v.status === 'procurando' ? 'Já achei dupla' : 'Mudar dupla'}</button><button class="btn btn-mini btn-perigo" data-ac="cancelar">Cancelar viagem</button></div>`;
}

function ligarCarrossel(lista) {
  const palco = $('#palco'); const itens = $$('.item', palco); let i = Math.max(0, lista.findIndex((v) => v.id === App.sel)); let x0 = null; let arrastou = false;
  const ir = (n, foco) => {
    i = Math.min(lista.length - 1, Math.max(0, n)); const v = lista[i]; App.sel = v.id;
    itens.forEach((el, k) => { const d = k - i; el.style.setProperty('--d', d); el.style.setProperty('--m', Math.abs(d)); el.classList.toggle('longe', Math.abs(d) > 2); el.classList.toggle('on', !d); el.setAttribute('aria-current', !d); el.tabIndex = d ? -1 : 0; });
    $$('#pontos i').forEach((p, k) => p.classList.toggle('on', k === i));
    if ($('#c-ant')) { $('#c-ant').disabled = !i; $('#c-prox').disabled = i === lista.length - 1; }
    const box = $('#detalhe'); box.innerHTML = detalhe(v); box.classList.remove('troca'); void box.offsetWidth; box.classList.add('troca');
    ligarParecidas(box, v); $$('[data-ac]', box).forEach((b) => { b.onclick = () => acaoViagem(b.dataset.ac, v); });
    if (foco) itens[i].focus({ preventScroll: true });
  };
  itens.forEach((el, k) => { el.onclick = () => { if (!arrastou && k !== i) ir(k); }; });
  palco.onkeydown = (e) => { if (e.key === 'ArrowRight') ir(i + 1, true); if (e.key === 'ArrowLeft') ir(i - 1, true); };
  palco.onpointerdown = (e) => { x0 = e.clientX; arrastou = false; };
  palco.onpointerup = (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { arrastou = true; ir(i + (dx < 0 ? 1 : -1)); } };
  palco.onpointercancel = () => { x0 = null; };
  if ($('#c-ant')) { $('#c-ant').onclick = () => ir(i - 1); $('#c-prox').onclick = () => ir(i + 1); }
  ir(i);
}

async function telaViagens(alvo) {
  const [minhas, convites] = await Promise.all([rpc('dv_minhas'), rpc('dv_convites').catch((e) => { console.error(e); return []; })]);
  App.viagens = minhas;
  const hoje = hojeISO(); const atuais = App.viagens.filter((v) => v.saida >= hoje); const antigas = App.viagens.filter((v) => v.saida < hoje).reverse();
  const novo = atuais.find((v) => v.match && !v.visto); if (novo) App.sel = novo.id;
  alvo.innerHTML = `${convites.map(conviteHTML).join('')}<section class="registro"><div class="reg-form"><h1>Para onde você vai, ${esc(primeiro(App.eu.nome))}?</h1><p>Registre toda viagem com diária, mesmo quando já tiver com quem dividir o quarto.</p>
    <div class="modo" role="group" aria-label="Situação da dupla"><button type="button" data-modo="procurar" aria-pressed="true">${ic('search')} Procurar dupla</button><button type="button" data-modo="tenho" aria-pressed="false">${ic('users')} Já tenho dupla</button></div>
    <form class="barra" id="reg" novalidate><div class="campo cid"><label for="cidade">Cidade de destino</label><input class="input" id="cidade" role="combobox" aria-expanded="false" aria-controls="l-cid" aria-autocomplete="list" autocomplete="off" placeholder="Digite e escolha na lista"><div class="lista-cid hidden" id="l-cid" role="listbox"></div></div>
      <div class="campo"><label for="entrada">Entrada</label><input class="input" type="date" id="entrada" min="${hoje}"></div><div class="campo"><label for="saida">Saída</label><input class="input" type="date" id="saida" min="${somaDias(hoje, 1)}"></div>
      <div class="extra hidden"><div class="campo"><label for="dn">Nome da dupla</label><input class="input" id="dn" maxlength="120" autocomplete="off"></div><div class="campo"><label for="de">E-mail da dupla</label><input class="input" type="email" id="de" autocomplete="off" placeholder="nome@${esc(CONFIG.DOMINIO_EMAIL)}"></div><div class="campo"><label for="dh">Hotel (opcional)</label><input class="input" id="dh" maxlength="120" autocomplete="off"></div><p class="ajuda">Só um de vocês registra. Com o e-mail, seu colega recebe o convite e, ao confirmar, a viagem entra no nome dele também. Sem e-mail, fica só o nome registrado.</p></div>
      <button class="btn btn-primario btn-grande" id="reg-ok">Buscar dupla</button></form><div id="reg-erro"></div></div><div class="previa" id="previa" aria-hidden="true"></div></section>
    <div class="tit"><h2>Minhas viagens</h2></div>${atuais.length ? `<section class="minhas"><div class="carrossel"><div class="palco" id="palco" role="group" aria-label="Minhas viagens">${atuais.map((v) => `<div class="item" role="button" aria-label="${esc(v.cidade)}, ${diaMes(v.entrada)} a ${diaMes(v.saida)}">${bilhete(v)}</div>`).join('')}</div>
      ${atuais.length > 1 ? `<div class="nav-c"><button class="seta-c" id="c-ant" aria-label="Viagem anterior">${ic('arrow-left')}</button><span id="pontos">${atuais.map(() => '<i></i>').join('')}</span><button class="seta-c" id="c-prox" aria-label="Próxima viagem">${ic('arrow-right')}</button></div>` : ''}</div><div class="detalhe" id="detalhe" aria-live="polite"></div></section>` : '<div class="vazio">Você ainda não tem viagem marcada. Preencha o bilhete acima para registrar a próxima.</div>'}
    ${antigas.length ? `<div class="tit"><h2>Viagens anteriores</h2></div><div class="antigas">${antigas.map((v) => `<div class="antiga"><div class="mini">${arteSVG(v, '40 150 220 204')}</div><div><b>${esc(v.cidade)}/${esc(v.uf)}</b><span>${periodo(v.entrada, v.saida)}</span><span>${v.match || v.dupla_nome ? `Com ${esc(v.match?.nome || v.dupla_nome)}` : 'Sem dupla'}${v.hotel ? ` · ${esc(v.hotel)}` : ''}</span></div></div>`).join('')}</div>` : ''}`;
  ligarConvites(convites);
  if (atuais.length) ligarCarrossel(atuais);
  // o bilhete ao lado se preenche junto com o formulário
  const previa = () => { const c = $('#cidade').cidade; const e = $('#entrada').value; const s = $('#saida').value; $('#previa').innerHTML = bilhete({ cidade: c?.nome || 'Seu destino', uf: c?.uf || '', cidade_cod: c?.cod, entrada: s > e ? e : '', saida: s > e ? s : '', dupla_nome: modo === 'tenho' ? $('#dn').value.trim() : '' }); };

  let modo = 'procurar'; const erro = (m) => { $('#reg-erro').innerHTML = m ? `<div class="erro-box" role="alert">${esc(m)}</div>` : ''; };
  ligarCidade($('#cidade'), $('#l-cid')); $('#cidade').aoMudar = previa; $('#dn').oninput = previa; previa();
  $$('[data-modo]').forEach((b) => { b.onclick = () => { modo = b.dataset.modo; $$('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.extra').classList.toggle('hidden', modo !== 'tenho'); $('#reg-ok').textContent = modo === 'tenho' ? 'Registrar viagem' : 'Buscar dupla'; $('.modo').dataset.on = modo; $('#entrada').min = modo === 'tenho' ? somaDias(hoje, -60) : hoje; erro(''); previa(); }; });
  $('#entrada').onchange = (e) => { const s = $('#saida'); if (!e.target.value) return previa(); s.min = somaDias(e.target.value, 1); if (s.value && s.value <= e.target.value) s.value = ''; previa(); };
  $('#saida').onchange = previa;
  $('#reg').onsubmit = (e) => {
    e.preventDefault(); erro('');
    const c = $('#cidade').cidade; const entrada = $('#entrada').value; const saida = $('#saida').value; const tem = modo === 'tenho';
    if (!c) { $('#cidade').focus(); return erro('Escolha a cidade na lista que aparece ao digitar.'); }
    if (!entrada || !saida) { $(entrada ? '#saida' : '#entrada').focus(); return erro('Informe a data de entrada e a de saída.'); }
    if (saida <= entrada) return erro('A saída precisa ser depois da entrada.');
    if (!tem && entrada < hoje) return erro('A entrada já passou. Para procurar dupla, use uma data a partir de hoje.');
    if (tem && !$('#dn').value.trim()) { $('#dn').focus(); return erro('Informe o nome de quem divide o quarto com você.'); }
    if ($('#de').value && !$('#de').checkValidity()) { $('#de').focus(); return erro('Confira o e-mail da dupla.'); }
    const p = { cidade_cod: c.cod, cidade: c.nome, uf: c.uf, entrada, saida, ja_tem_dupla: tem, ...(tem ? { dupla_nome: $('#dn').value, dupla_email: $('#de').value, hotel: $('#dh').value } : {}) };
    comBotao($('#reg-ok'), async () => {
      if (tem) { const v = await rpc('dv_registrar', { p }); App.sel = v.id; if (v.match) { Cena.abrir(v); await esperar(60); return Cena.match(v); } await rotear(); return toast(v.convite ? `Viagem registrada. Falta ${primeiro(v.dupla_nome)} confirmar.` : 'Viagem registrada com a sua dupla.'); }
      Cena.abrir({ cidade: c.nome, uf: c.uf, cidade_cod: c.cod, entrada, saida });
      try { const [v] = await Promise.all([rpc('dv_registrar', { p }), esperar(matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2600)]); App.sel = v.id; if (v.match) Cena.match(v); else await Cena.semMatch(v); } catch (x) { Cena.fechar(); throw x; }
    }, erro);
  };
  // quem registrou primeiro vê o match na próxima vez que abrir o Hub
  if (novo && !$('.cena')) { await rpc('dv_visto', { p_viagem: novo.id }); novo.visto = true; Cena.abrir(novo); await esperar(1200); if ($('.cena')) Cena.match(novo); }
}

const camposDupla = () => `<div class="campo"><label for="mn">Nome da dupla</label><input class="input" id="mn" name="nome" maxlength="120" autocomplete="off"></div><div class="campo"><label for="me">E-mail da dupla, para enviar o convite</label><input class="input" id="me" name="email" type="email" autocomplete="off" placeholder="nome@${esc(CONFIG.DOMINIO_EMAIL)}"></div>`;
async function acaoViagem(ac, v) {
  if (ac === 'agendas') return Agendas.abrir(v);
  const fecha = '<button type="button" class="btn" data-fechar>Voltar</button>'; const onde = `${v.cidade}/${v.uf}, ${diaMes(v.entrada)} a ${diaMes(v.saida)}`;
  const aviso = v.match ? `<p style="margin-bottom:12px"><b>${esc(primeiro(v.match.nome))}</b> será avisado e volta para a procura.</p>`.replace('avisado e volta', App.eu.sexo === 'F' ? 'avisada e volta' : 'avisado e volta') : '';
  if (ac === 'hotel') {
    const m = abrirModal({ titulo: 'Hotel da viagem', corpo: await camposHotel(v), rodape: fecha + '<button class="btn btn-primario">Salvar hotel</button>' });
    m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { await rpc('dv_hotel', { p_viagem: v.id, p_hotel: m.hotel.value, p_reservado: m.reservado.value === 'sim' }); m.fechar(); await rotear(); toast('Hotel salvo.'); }, m.erro); };
  } else if (ac === 'cancelar') {
    const m = abrirModal({ titulo: 'Cancelar viagem?', corpo: `<p style="margin-bottom:12px">${esc(onde)}</p>${aviso}`, rodape: fecha + '<button class="btn btn-perigo">Cancelar viagem</button>' });
    m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { await rpc('dv_cancelar', { p_viagem: v.id }); m.fechar(); await rotear(); toast('Viagem cancelada.'); }, m.erro); };
  } else {
    const troca = ac === 'trocar'; const podeProcurar = troca && v.entrada >= hojeISO();
    const m = abrirModal({ titulo: troca ? 'Mudar dupla' : 'Já achei dupla', corpo: `${aviso}${podeProcurar ? `<fieldset class="campo"><legend>O que você quer fazer?</legend><div class="opcoes"><label class="opcao"><input type="radio" name="acao" value="procurar" checked><span>Procurar outra</span></label><label class="opcao"><input type="radio" name="acao" value="tenho"><span>Já tenho outra</span></label></div></fieldset>` : ''}<div id="m-dupla" class="${podeProcurar ? 'hidden' : ''}">${camposDupla()}</div>`, rodape: fecha + '<button class="btn btn-primario">Salvar</button>' });
    $$('[name=acao]', m).forEach((r) => { r.onchange = () => $('#m-dupla').classList.toggle('hidden', r.value !== 'tenho'); });
    m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
      const acao = podeProcurar ? m.acao.value : 'tenho'; if (acao === 'tenho' && !m.nome.value.trim()) throw new Error('Informe o nome de quem divide o quarto com você.');
      const r = await rpc('dv_dupla', { p_viagem: v.id, p_acao: acao, p_nome: m.nome.value, p_email: m.email.value }); m.fechar();
      if (r.match) { Cena.abrir(r); await esperar(acao === 'procurar' ? 1500 : 60); Cena.match(r); } else { await rotear(); toast(acao === 'procurar' ? 'Sua viagem voltou para a procura.' : r.convite ? `Falta ${primeiro(r.dupla_nome)} confirmar o convite.` : 'Dupla registrada.'); }
    }, m.erro); };
  }
}

/* Hub de Diárias — a cena do match: as duas metades do cartão do quarto se procuram e se encaixam */
'use strict';

const CORES_CONFETE = ['#EBCD92', '#C9D9EA', '#FFFDF7', '#D8B06A'];
function linksContato(m, v) {
  const oi = `Oi, ${primeiro(m.nome)}! O Hub de Diárias mostrou que nós dois vamos para ${v.cidade}/${v.uf}. Eu fico de ${diaMes(v.entrada)} a ${diaMes(v.saida)}. Vamos dividir o quarto?`;
  return `<div class="contatos"><a class="btn btn-verde" target="_blank" rel="noopener" href="https://wa.me/55${esc(m.telefone)}?text=${encodeURIComponent(oi)}">${ic('brand-whatsapp')} WhatsApp</a>
    <a class="btn" target="_blank" rel="noopener" href="https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(m.email)}&message=${encodeURIComponent(oi)}">${ic('brand-teams')} Teams</a>
    <a class="btn" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Dividir quarto em ' + v.cidade)}&body=${encodeURIComponent(oi)}">${ic('mail')} E-mail</a></div>`;
}
const textoHotel = (x) => (x.hotel ? `${esc(x.hotel)} <span class="muted">(${x.hotel_reservado ? 'já reservado' : 'pretende ficar'})</span>` : '<span class="muted">Ainda não informou</span>');

const Cena = {
  abrir(v) {
    const conf = Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * 6.283; const d = 130 + (i * 47) % 150; return `<i class="confete" style="background:${CORES_CONFETE[i % 4]};--x:${Math.round(Math.cos(a) * d * 1.35)}px;--y:${Math.round(Math.sin(a) * d)}px;--r:${(i * 97) % 720}deg"></i>`; }).join('');
    $('#cena-raiz').innerHTML = `<div class="cena procurando" role="dialog" aria-modal="true" aria-label="Procurando dupla"><div class="cena-in">
      <div class="cartoes" aria-hidden="true">${['eu', 'ele'].map((l) => `<div class="meia ${l}"><div class="corte">${arteSVG(v, '0 134 300 220')}</div><div class="canhoto"><span class="g">${l === 'eu' ? esc(iniciais(App.eu.nome)) : '?'}</span><span class="n">${l === 'eu' ? 'Você' : 'Sua dupla'}</span></div></div>`).join('')}${carimbo()}${conf}</div>
      <div class="txt-cena" aria-live="polite"><h2>Procurando a sua dupla…</h2><p class="sub">${esc(v.cidade)}/${esc(v.uf)}, de ${diaMes(v.entrada)} a ${diaMes(v.saida)}</p></div><div id="cena-painel" style="width:100%"></div></div></div>`;
    document.body.style.overflow = 'hidden';
    this.tecla = (e) => { if (e.key === 'Escape' && !$('.cena.procurando')) this.sair(); }; document.addEventListener('keydown', this.tecla);
  },
  fechar() { $('#cena-raiz').innerHTML = ''; document.body.style.overflow = ''; document.removeEventListener('keydown', this.tecla); },
  async sair() { this.fechar(); await rotear(); },
  texto(t, s) { $('.txt-cena').innerHTML = `<h2>${t}</h2><p class="sub">${s}</p>`; $('.cena').setAttribute('aria-label', t); },

  match(v) {
    const m = v.match; const c = $('.cena');
    $('.meia.ele .g', c).textContent = iniciais(m.nome); $('.meia.ele .n', c).textContent = primeiro(m.nome);
    c.className = 'cena unida fresca';
    const outras = m.entrada !== v.entrada || m.saida !== v.saida;
    this.texto(m.tipo === 'combinada' ? 'Dupla confirmada!' : 'Deu match!', `${esc(primeiro(m.nome))} também vai para ${esc(v.cidade)}. ${outras ? `Vocês coincidem em ${plural(m.noites, 'noite', 'noites')}.` : 'Mesmas datas que você.'}`);
    $('#cena-painel').innerHTML = `<div class="painel-cena"><div class="colega"><div class="ini">${esc(iniciais(m.nome))}</div><div><b style="font-size:18px">${esc(m.nome)}</b><span class="muted">${esc(m.gerencia)}, ${esc(m.base)}</span></div></div>
      <dl class="ficha"><dt>Fica de</dt><dd>${dataBR(m.entrada)} a ${dataBR(m.saida)}</dd><dt>Hotel</dt><dd>${textoHotel(m)}</dd><dt>Telefone</dt><dd>${esc(fone(m.telefone))}</dd><dt>E-mail</dt><dd>${esc(m.email)}</dd></dl>
      ${linksContato(m, v)}<p class="ajuda" style="margin-top:12px">Combinem o hotel e reservem juntos um quarto duplo.</p><div class="cena-pe"><button class="btn btn-primario" id="c-ok">Ver minhas viagens</button></div></div>`;
    $('#c-ok').onclick = () => this.sair(); $('#c-ok').focus({ preventScroll: true });
  },

  async semMatch(v) {
    const c = $('.cena'); c.className = 'cena guardada';
    this.texto('Ninguém nessas datas ainda', 'Sua viagem ficou registrada. Se alguém marcar as mesmas datas, o Hub avisa você.');
    const lista = v.parecidas?.length ? `<h3>Tem gente em datas parecidas</h3>${listaParecidas(v)}<hr style="border:0;border-top:1px solid var(--line);margin:16px 0">` : '';
    $('#cena-painel').innerHTML = `<div class="painel-cena">${lista}<form id="c-hotel"><h3>Onde você vai ficar?</h3>${await camposHotel(v)}
      <div class="cena-pe"><button type="button" class="btn" id="c-pular">Ainda não sei</button><button class="btn btn-primario">Salvar hotel</button></div></form></div>${v.agendas?.length ? Agendas.convite(v) : ''}`;
    ligarParecidas($('#cena-painel'), v);
    // depois do hotel, quem tem outras datas possíveis segue para elas; quem não tem, sai
    const seguir = () => { if (!$('#convite')) return this.sair(); $('#c-hotel').remove(); $('#cena-painel hr')?.remove(); const p = $('#cena-painel .painel-cena'); if (!p.textContent.trim()) p.remove(); $('#convite').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    if ($('#convite')) { $('#ag-ver').onclick = () => Agendas.abrir(v); $('#ag-sair').onclick = () => this.sair(); }
    $('#c-pular').onclick = seguir;
    $('#c-hotel').onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { const f = e.target; v = await rpc('dv_hotel', { p_viagem: v.id, p_hotel: f.hotel.value, p_reservado: f.reservado.value === 'sim' }); toast('Hotel salvo.'); if (!v.agendas.length || v.match) return this.sair(); await seguir(); }); };
  },
};

async function camposHotel(v) {
  let hoteis = []; try { hoteis = await rpc('dv_hoteis', { p_cidade: v.cidade_cod }); } catch { /* sem sugestões */ }
  const r = v.hotel ? (v.hotel_reservado ? 'sim' : 'nao') : '';
  return `<fieldset class="campo"><legend>Você já fez a reserva?</legend><div class="opcoes"><label class="opcao"><input type="radio" name="reservado" value="sim" required ${r === 'sim' ? 'checked' : ''}><span>Sim, já reservei</span></label>
    <label class="opcao"><input type="radio" name="reservado" value="nao" required ${r === 'nao' ? 'checked' : ''}><span>Não, só pretendo</span></label></div></fieldset>
    <div class="campo"><label for="hotel">Hotel em ${esc(v.cidade)}</label><input class="input" id="hotel" name="hotel" required maxlength="120" list="l-hotel" autocomplete="off" value="${esc(v.hotel)}"><datalist id="l-hotel">${hoteis.map((h) => `<option value="${esc(h)}">`).join('')}</datalist></div>`;
}
const listaParecidas = (v) => v.parecidas.map((p) => `<div class="parecida"><div><b>${esc(p.nome)}</b>${diaMes(p.entrada)} a ${diaMes(p.saida)} · ${plural(p.noites, 'noite', 'noites')} com você</div><button type="button" class="btn btn-mini" data-combinar="${p.id}">Dividir</button></div>`).join('');
function ligarParecidas(raiz, v) {
  $$('[data-combinar]', raiz).forEach((b) => { b.onclick = () => {
    const p = v.parecidas.find((x) => x.id === Number(b.dataset.combinar));
    comBotao(b, async () => { const r = await rpc('dv_combinar', { p_viagem: v.id, p_outra: p.id }); if (!$('.cena')) Cena.abrir(r); await esperar(60); Cena.match(r); });
  }; });
}

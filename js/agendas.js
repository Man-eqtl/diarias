/* Hub de Diárias — outras datas com colega procurando dupla na mesma cidade */
'use strict';

const CORTES = ['0 150 204 204', '60 130 220 220', '96 150 204 204', '30 170 184 184', '80 110 200 200'];
const Agendas = {
  // a roda: recortes do destino girando em volta da contagem
  roda(v) {
    const n = v.agendas.length;
    return `<div class="roda" aria-hidden="true"><div class="giro">${Array.from({ length: 10 }, (_, i) => `<i style="--k:${i}"><span>${arteSVG(v, CORTES[i % 5])}</span></i>`).join('')}</div><div class="miolo"><b>${n}</b><span>${n === 1 ? 'data' : 'datas'}</span></div></div>`;
  },
  convite(v) {
    const n = v.agendas.length;
    return `<section class="painel-cena convite" id="convite"><h3>Sua data pode mudar?</h3><p>${n === 1 ? 'Há outra data' : `Há ${n} datas`} em ${esc(v.cidade)} com colega procurando dupla.</p>${this.roda(v)}<button class="btn btn-primario btn-grande" id="ag-ver">Ver datas possíveis ${ic('arrow-right')}</button><button type="button" class="link-btn" id="ag-sair">Ficar com as minhas datas</button></section>`;
  },
  distancia(v, a) {
    const d = noitesEntre(v.entrada, a.entrada);
    return d === 0 ? ['mesma', 'entrada'] : [plural(Math.abs(d), 'dia', 'dias'), d > 0 ? 'depois' : 'antes'];
  },
  bolso(v, a, i) {
    const [n, q] = this.distancia(v, a); const [, mes, dia] = a.entrada.split('-');
    return `<button type="button" class="bolso" data-ag="${i}" aria-pressed="false" style="--i:${i}"><span class="cx"><span class="ct c1">${arteSVG(v, CORTES[i % 5])}</span><span class="ct c3">${arteSVG(v, CORTES[(i + 2) % 5])}</span><span class="ct c2"><b>${+dia}</b>${MESES[mes - 1]}</span>
      <span class="frente"><span class="ini">${esc(iniciais(a.nome))}</span><span class="selo-p"><span><b>${n}</b>${q}</span></span></span></span><b class="per">${periodo(a.entrada, a.saida)}</b><span class="quem">${esc(primeiro(a.nome))}${a.outros ? ` e mais ${a.outros}` : ''} · ${plural(noitesEntre(a.entrada, a.saida), 'noite', 'noites')}</span></button>`;
  },

  abrir(v) {
    if (!$('.cena')) Cena.abrir(v);
    const c = $('.cena'); c.className = 'cena agendas'; c.scrollTop = 0;
    Cena.texto(`Datas em ${esc(v.cidade)}`, `Em cada uma já tem colega procurando dupla. A sua hoje é de ${periodo(v.entrada, v.saida)}.`);
    $('#cena-painel').innerHTML = `<div class="bolsos">${v.agendas.map((a, i) => this.bolso(v, a, i)).join('')}</div><div id="ag-esc" aria-live="polite"></div><div class="ag-fim"><button type="button" class="btn" id="ag-sair">Ficar com as minhas datas</button></div>`;
    $('#ag-sair').onclick = () => Cena.sair();
    $$('.bolso').forEach((b) => { b.onclick = () => this.escolher(v, Number(b.dataset.ag)); });
    $('.bolso').focus({ preventScroll: true });
  },
  escolher(v, i) {
    const a = v.agendas[i]; $$('.bolso').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('#ag-esc').innerHTML = `<div class="painel-cena"><div class="colega"><div class="ini">${esc(iniciais(a.nome))}</div><div><b>${esc(a.nome)}</b><span class="muted">${esc(a.gerencia)}</span></div></div>
      <div class="troca-datas"><div><small>Sua data hoje</small><b>${periodo(v.entrada, v.saida)}</b></div>${ic('arrow-right')}<div><small>Passa para</small><b>${periodo(a.entrada, a.saida)}</b></div></div>
      ${v.hotel_reservado ? `<p class="ajuda">Você já reservou o ${esc(v.hotel)}. Lembre de remarcar o hotel.</p>` : ''}<button class="btn btn-primario btn-grande" id="ag-ok">Mudar data e formar dupla</button></div>`;
    $('#ag-esc').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    $('#ag-ok').onclick = (e) => comBotao(e.currentTarget, async () => {
      const r = await rpc('dv_mudar_datas', { p_viagem: v.id, p_entrada: a.entrada, p_saida: a.saida });
      App.sel = r.id; Cena.fechar(); Cena.abrir(r); await esperar(1100); if ($('.cena')) Cena.match(r);
    });
  },
};

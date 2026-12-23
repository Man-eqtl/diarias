/* Hub de Diárias — ilustrações dos destinos (desenho próprio, em SVG) e bilhetes */
'use strict';

const T = { a1: '#1F3A57', a2: '#46678F', a3: '#7695BA', a4: '#A3BCD7', a5: '#C9D9EA', a6: '#E4EDF6', g1: '#B4873F', g2: '#D8B06A', g3: '#EBCD92', g4: '#F5E2B9', g5: '#FBF2DD', c: '#FFFDF7' };
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const linha = (d, c, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const bola = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const ret = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const sol = (x, y, r, f) => bola(x, y, r, f, 'class="a-sol"');
const nuvem = (x, y, f = T.c, w = 60) => `<g class="a-nuvem">${ret(x, y, w, 5, f, 2.5)}${ret(x + w * .35, y + 9, w * .7, 4, f, 2)}</g>`;
const aves = (x, y, c = T.a1) => `<g class="a-aves">${linha(`M${x} ${y}q5-5 9 0q4-5 9 0M${x + 24} ${y - 11}q4-4 7 0q3-4 7 0`, c, 1.8)}</g>`;
const palmeira = (x, y, h, t = T.a2, f = T.a1, s = 1) => { const c = y - h; return linha(`M${x} ${y}Q${x + 5 * s} ${y - h / 2} ${x} ${c}`, t, 4 * s) + `<g class="a-folha" style="transform-origin:${x}px ${c}px">` + [[-30, 10], [-26, -8], [-11, -20], [11, -20], [26, -8], [30, 10]].map(([a, b]) => p(`M${x} ${c}Q${x + a * s * .5} ${c + b * s - 9 * s} ${x + a * s} ${c + b * s}Q${x + a * s * .45} ${c + b * s * .5 + 1} ${x} ${c}`, f)).join('') + '</g>'; };
const cacto = (x, y, h, f = T.a1) => linha(`M${x} ${y}V${y - h}M${x} ${y - h * .35}h-13v${-h * .32}M${x} ${y - h * .5}h13v${-h * .28}`, f, 8);
const janelas = (x, y, col, lin, dx, dy, f, w = 5, h = 7) => Array.from({ length: col * lin }, (_, i) => ret(x + (i % col) * dx, y + Math.floor(i / col) * dy, w, h, f, 1)).join('');

const CENAS = {
  estrada: [T.a5, () => sol(150, 236, 44, T.g4) + nuvem(38, 178) + nuvem(205, 160, T.c, 50) + p('M0 262Q60 226 120 254T300 236V354H0z', T.a4) + p('M0 280Q90 250 170 270T300 262V354H0z', T.a3) + p('M0 354V288Q150 262 300 288V354z', T.g3) + p('M143 274H157L232 354H68z', T.a2) + linha('M150 282v8M150 299v12M150 322v22', T.g5, 4) + cacto(38, 322, 40) + cacto(268, 312, 28)],
  ponte: [T.a5, () => sol(214, 200, 40, T.g4) + nuvem(24, 170) + aves(232, 150) + p('M0 286Q50 262 100 280T200 274T300 268V354H0z', T.a4)
    + linha([30, 52, 74, 96, 118].map((x, i) => `M150 ${176 + i * 10}L${x - 22} 298M150 ${176 + i * 10}L${300 - x + 22} 298`).join(''), T.c, 1.6) + p('M144 164H156L163 326H137z', T.a1) + ret(133, 160, 34, 13, T.g2, 3) + ret(133, 165, 34, 3, T.g5)
    + ret(0, 298, 300, 9, T.a2) + ret(0, 296, 300, 3, T.g3) + p('M0 318Q75 311 150 318T300 318V354H0z', T.a3) + `<g class="a-agua">${linha('M22 332h38M96 342h30M176 330h44M238 343h34', T.a5, 2.5)}</g>` + bola(18, 306, 17, T.a1) + bola(42, 312, 12, T.a2) + bola(282, 306, 18, T.a1)],
  capivara: [T.g4, () => sol(72, 190, 30, T.c) + aves(196, 152) + p('M0 280L40 256L88 262L130 240L300 250V354H0z', T.g3)
    + p('M96 354V262Q92 214 122 192Q150 168 190 176Q240 176 258 214Q268 240 266 354zM150 290Q142 246 172 234Q206 226 212 262Q214 286 200 300Q168 312 150 290z', T.g2, 'fill-rule="evenodd"')
    + p('M190 176Q240 176 258 214Q268 240 266 354H226Q240 230 190 176z', T.g1) + linha('M108 226Q124 220 138 224M102 252Q118 246 134 250M108 326Q150 318 214 326', T.g1, 2.5) + p('M0 354V314Q80 300 160 322T300 312V354z', T.a3) + p('M0 354V334Q100 318 300 338V354z', T.a2) + cacto(44, 340, 56) + cacto(284, 342, 34)],
  rio: [T.g5, () => sol(196, 214, 42, T.g3) + nuvem(36, 168, T.g4) + p('M0 262Q60 230 128 254T300 240V300H0z', T.a4) + p('M0 280Q80 256 160 272T300 266V300H0z', T.a3) + ret(0, 290, 300, 64, T.a4) + `<g class="a-agua">${linha('M160 300h70M176 310h44M20 316h40M210 330h50M60 344h60', T.a6, 2.6)}</g>`
    + `<g class="a-barco">${p('M112 316H192Q184 332 172 332H130Q118 332 112 316z', T.a1)}${p('M148 238V308H108Q134 282 148 238z', T.c)}${p('M154 250V308H182Q168 288 154 250z', T.g2)}${linha('M151 234V318', T.a1, 3)}</g>` + palmeira(34, 330, 96) + palmeira(64, 340, 62, T.a2, T.a2, .8) + p('M0 354V328Q50 318 96 354z', T.a1)],
  morros: [T.g4, () => sol(222, 188, 34, T.c) + aves(56, 160) + p('M0 270Q46 190 100 236Q148 176 204 232Q250 196 300 246V354H0z', T.a4) + p('M0 300Q70 232 136 276Q206 226 300 288V354H0z', T.a3)
    + p('M127 316V256L137 238L147 256V270H165V256L175 238L185 256V316z', T.c) + p('M127 256L137 238L147 256zM165 256L175 238L185 256z', T.a2) + p('M147 270L156 258L165 270z', T.g2) + bola(156, 281, 5, T.a2) + p('M150 316V302Q156 294 162 302V316z', T.a1) + ret(134, 266, 6, 9, T.a2, 3) + ret(172, 266, 6, 9, T.a2, 3)
    + [[14, 312, T.g3], [48, 306, T.c], [86, 314, T.g2], [196, 308, T.g3], [232, 314, T.c], [264, 306, T.g2]].map(([x, y, f]) => ret(x, y, 28, 34, f) + p(`M${x - 4} ${y}L${x + 14} ${y - 13}L${x + 32} ${y}z`, T.a1) + ret(x + 6, y + 9, 6, 8, T.a2) + ret(x + 17, y + 9, 6, 8, T.a2)).join('') + p('M0 354V334Q150 318 300 334V354z', T.a2)],
  igreja: [T.a5, () => sol(60, 200, 34, T.g4) + nuvem(214, 166) + p('M0 286Q90 262 300 280V354H0z', T.a4) + p('M88 326V222H112V206H122V222H178V206H188V222H212V326z', T.c) + p('M88 222V196L100 176L112 196V222zM188 222V196L200 176L212 196V222z', T.g5) + p('M86 198L100 172L114 198zM186 198L200 172L214 198z', T.a2) + p('M112 222Q126 216 132 200Q150 176 168 200Q174 216 188 222z', T.c) + linha('M112 222H188M88 222h24M188 222h24M88 262H212', T.g2, 4)
    + linha('M150 180v-14M144 171h12', T.a1, 3) + bola(150, 205, 6, T.a2) + p('M138 326V292Q150 276 162 292V326z', T.a1) + [97, 124, 168, 195].map((x) => p(`M${x} 252V236Q${x + 4.5} 229 ${x + 9} 236V252z`, T.a2)).join('') + ret(94, 206, 11, 13, T.a1, 5) + ret(195, 206, 11, 13, T.a1, 5) + p('M0 354V324H300V354z', T.g3) + p('M126 354L140 324H160L174 354z', T.g5) + palmeira(42, 332, 92) + palmeira(256, 332, 104)],
  chapada: [T.a6, () => sol(84, 198, 32, T.g3) + nuvem(190, 160, T.a5) + p('M0 290L22 246H112L136 290zM168 290L188 226H280L300 270V290z', T.g3) + p('M60 300L86 238H176L204 300z', T.g2) + p('M150 238H176L204 300H168z', T.g1) + linha('M74 262h70M66 280h84', T.g1, 2) + p('M0 354V292Q150 278 300 292V354z', T.a3) + linha([-150, -90, -45, -15, 15, 45, 90, 150].map((x) => `M${150 + x * .35} 292L${150 + x * 1.7} 354`).join(''), T.a4, 5) + palmeira(272, 330, 70, T.a1)],
  casario: [T.a5, () => sol(238, 184, 32, T.g4) + aves(40, 160) + [[-6, 226, 66, T.g3, T.a2], [60, 204, 62, T.c, T.a3], [122, 222, 58, T.a4, T.a1], [180, 198, 66, T.g5, T.g1], [246, 224, 62, T.a3, T.a1]].map(([x, y, w, f, d]) => ret(x, y, w, 120, f) + p(`M${x - 3} ${y}L${x + 8} ${y - 15}H${x + w - 8}L${x + w + 3} ${y}z`, T.g1) + [0, 1].map((k) => [0, 1].map((n) => p(`M${x + 11 + k * (w - 38)} ${y + 36 + n * 48}v-18q8-9 16 0v18z`, d) + ret(x + 8 + k * (w - 38), y + 36 + n * 48, 22, 3, T.a1)).join('')).join('')).join('') + p('M0 354V326Q150 316 300 326V354z', T.a2) + linha('M14 340h40M84 334h46M160 342h40M228 335h48', T.a3, 3)],
  litoral: [T.g5, () => sol(150, 236, 46, T.g3) + nuvem(40, 170, T.g4) + aves(210, 164) + ret(0, 262, 300, 70, T.a3) + p('M0 282Q75 274 150 282T300 282V332H0z', T.a4) + `<g class="a-agua">${linha('M128 268h46M136 276h30M24 298h34M222 296h40', T.a6, 2.6)}</g>` + `<g class="a-barco">${p('M188 298H248L240 306H194z', T.a1)}${p('M214 226Q250 258 246 292H214z', T.c)}${linha('M214 222V298', T.a1, 3)}</g>` + p('M0 354V324Q70 296 140 322T300 314V354z', T.g4) + p('M0 354V342Q100 322 300 342V354z', T.g3) + palmeira(46, 340, 118) + palmeira(78, 344, 80, T.a2, T.a2, .85)],
  brasilia: [T.a5, () => sol(66, 204, 34, T.g4) + nuvem(196, 156) + p('M0 300Q150 284 300 300V354H0z', T.a4) + ret(136, 176, 13, 116, T.c) + ret(155, 176, 13, 116, T.c) + ret(145, 176, 4, 116, T.a3) + ret(164, 176, 4, 116, T.a3) + ret(148, 228, 8, 8, T.a2) + ret(34, 290, 232, 12, T.c, 1) + ret(34, 299, 232, 5, T.a3) + p('M66 290Q86 260 106 290z', T.c) + p('M192 268Q224 306 254 268z', T.c) + p('M192 268H254L250 272H196z', T.a3) + p('M0 354V314H300V354z', T.a3) + `<g class="a-agua">${linha('M140 322v22M160 322v22M60 332h36M206 330h44', T.a5, 3)}</g>`],
  cidade: [T.a6, () => sol(226, 196, 34, T.g4) + nuvem(28, 166, T.a5) + [[10, 244, 36], [60, 222, 34], [198, 230, 38], [252, 212, 34]].map(([x, y, w]) => ret(x, y, w, 120, T.a4, 2)).join('') + ret(34, 238, 42, 116, T.g3, 3) + janelas(41, 248, 3, 6, 11, 14, T.g1) + ret(88, 196, 46, 158, T.a2, 3) + janelas(96, 208, 3, 8, 12, 15, T.g4) + ret(142, 222, 50, 132, T.a3, 3) + janelas(150, 234, 3, 6, 13, 16, T.a6) + ret(202, 252, 42, 102, T.g2, 3) + janelas(209, 262, 3, 5, 11, 14, T.g5) + linha('M111 196v-20', T.a1, 3) + ret(0, 336, 300, 18, T.a1) + [20, 74, 196, 272].map((x) => bola(x, 330, 13, T.a1)).join('')],
  sertao: [T.g5, () => sol(188, 224, 54, T.g3) + aves(70, 170) + p('M0 280Q70 252 150 272T300 262V354H0z', T.a5) + p('M0 300Q100 278 300 296V354H0z', T.g3) + p('M176 304V280H230V304z', T.c) + p('M168 282L184 264H224L238 282z', T.a2) + ret(196, 288, 9, 16, T.a1) + ret(212, 287, 9, 8, T.a2) + p('M0 354V326Q130 308 300 328V354z', T.g2) + linha('M120 338l18-6 14 8 20-6M214 342l16-5 14 6', T.g1, 2) + cacto(62, 336, 92) + cacto(104, 344, 46, T.a2) + cacto(270, 340, 54)],
  serra: [T.a6, () => sol(214, 192, 32, T.g4) + nuvem(34, 164, T.a5) + p('M0 268L54 208L96 246L156 190L214 244L256 214L300 254V354H0z', T.a5) + p('M0 294L70 238L128 284L198 230L300 290V354H0z', T.a4) + p('M0 320L90 278L168 312L240 274L300 306V354H0z', T.a3) + p('M0 354V336Q150 312 300 336V354z', T.a2) + [[42, 340, 74], [78, 344, 50], [250, 342, 82]].map(([x, y, h]) => linha(`M${x} ${y}V${y - h}`, T.a1, 4) + p(`M${x - 25} ${y - h - 7}Q${x} ${y - h + 11} ${x + 25} ${y - h - 7}Q${x} ${y - h + 1} ${x - 25} ${y - h - 7}zM${x - 17} ${y - h + 7}Q${x} ${y - h + 20} ${x + 17} ${y - h + 7}Q${x} ${y - h + 13} ${x - 17} ${y - h + 7}z`, T.a1)).join('')],
  palmeiral: [T.g4, () => sol(100, 206, 40, T.c) + nuvem(190, 168, T.g5) + p('M0 282Q80 256 160 274T300 262V354H0z', T.a4) + p('M0 306Q150 284 300 304V354H0z', T.a3) + palmeira(150, 314, 70, T.a2, T.a2, .8) + palmeira(196, 322, 98, T.a2, T.a2) + palmeira(46, 336, 116) + palmeira(256, 338, 124) + p('M0 354V332Q150 316 300 332V354z', T.a2)],
};
const CENA_CIDADE = { 2211001: 'ponte', 2210607: 'capivara', 2203909: 'rio', 2208007: 'morros', 2207009: 'igreja', 2201903: 'chapada', 2111300: 'casario', 2207702: 'litoral', 2205706: 'litoral', 5300108: 'brasilia', 2304400: 'litoral', 2408102: 'litoral', 2507507: 'litoral', 2611606: 'ponte', 2704302: 'litoral', 2800308: 'litoral', 2927408: 'casario', 3304557: 'cidade', 3550308: 'cidade', 3106200: 'cidade', 4106902: 'cidade', 4314902: 'cidade', 1501402: 'rio', 1302603: 'rio', 1600303: 'rio', 1100205: 'rio', 5208707: 'cidade', 4205407: 'ponte', 1721000: 'chapada' };
const CENA_UF = { MA: 'palmeiral', PA: 'palmeiral', AP: 'rio', AM: 'rio', AC: 'rio', RO: 'rio', RR: 'chapada', TO: 'chapada', MT: 'chapada', MS: 'chapada', GO: 'chapada', DF: 'brasilia', MG: 'serra', ES: 'serra', RJ: 'serra', SP: 'cidade', PR: 'serra', SC: 'serra', RS: 'serra' };
function cenaDe(v) {
  if (!v?.cidade_cod) return 'estrada';
  // no interior do Piauí e do Nordeste, alterna sertão, serra seca e carnaubal para os bilhetes não ficarem iguais
  return CENA_CIDADE[v.cidade_cod] || CENA_UF[v.uf] || ['sertao', 'capivara', 'sertao', 'palmeiral'][v.cidade_cod % 4];
}
const ceuDe = (v) => CENAS[cenaDe(v)][0];
const arteSVG = (v, corte = '0 0 300 354') => { const [ceu, corpo] = CENAS[cenaDe(v)]; return `<svg class="arte" viewBox="${corte}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="300" height="354" fill="${ceu}"/>${corpo()}</svg>`; };

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function periodo(a, b) {
  const [y1, m1, d1] = a.split('-'); const [y2, m2, d2] = b.split('-');
  return m1 === m2 && y1 === y2 ? `${+d1} a ${+d2} ${MESES[m1 - 1]} ${y1}` : y1 === y2 ? `${+d1} ${MESES[m1 - 1]} a ${+d2} ${MESES[m2 - 1]} ${y1}` : `${+d1} ${MESES[m1 - 1]} a ${+d2} ${MESES[m2 - 1]} ${y2}`;
}
const carimbo = () => '<span class="carimbo" aria-hidden="true"><span><b>Dupla</b>confirmada</span></span>';

// o bilhete: destino ilustrado em cima, datas e as duas vagas do quarto no canhoto
function bilhete(v, { selo = '' } = {}) {
  const dupla = v.match?.nome || v.dupla_nome;
  const eu = App.eu ? iniciais(App.eu.nome) : (v.eu || '');
  const tam = v.cidade.length > 20 ? 'g3' : v.cidade.length > 12 ? 'g2' : '';
  return `<div class="bil" style="--ceu:${ceuDe(v)}"><div class="bil-arte">${arteSVG(v)}<div class="bil-txt"><b class="${tam}">${esc(v.cidade)}</b><span>${v.entrada && v.saida ? `${esc(v.uf)} · ${plural(noitesEntre(v.entrada, v.saida), 'noite', 'noites')}` : esc(v.uf || 'Escolha a cidade e as datas')}</span></div>${selo}${v.match ? carimbo() : ''}</div>
    <div class="bil-pe"><div><small>Datas</small><b>${v.entrada && v.saida ? periodo(v.entrada, v.saida) : '—'}</b></div><div class="vagas"><i>${esc(eu)}</i><i class="${dupla && !v.convite ? 'v2' : 'vz'}">${dupla ? esc(iniciais(dupla)) : '?'}</i></div></div></div>`;
}

/* ---------- vidro líquido: a borda do botão desvia o que está atrás, como uma lente ----------
   Chrome e Edge fazem a refração; nos outros navegadores fica o vidro fosco com o brilho nas bordas. */
const Vidro = {
  feitos: new Set(), ligado: !!(navigator.userAgentData?.brands || []).some((b) => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency: reduce)').matches,
  filtro(w, h) {
    const id = `vidro-${w}x${h}`; if (this.feitos.has(id)) return id; this.feitos.add(id);
    const r = Math.min(h / 2, 24); const b = Math.min(9, h * .2);
    const mapa = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="${w}" height="${h}"/><rect width="${w}" height="${h}" fill="url(#x)"/><rect width="${w}" height="${h}" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" rx="${r}" fill="#800080" style="filter:blur(${b * .7}px)"/></svg>`;
    let raiz = $('#vidros'); if (!raiz) { document.body.insertAdjacentHTML('beforeend', '<svg id="vidros" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); raiz = $('#vidros'); }
    raiz.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(mapa)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="-34" xChannelSelector="R" yChannelSelector="B"/></filter>`);
    return id;
  },
  aplicar(el) { const w = Math.round(el.offsetWidth); const h = Math.round(el.offsetHeight); if (w < 20 || h < 20 || w > 700) return; el.style.backdropFilter = `url(#${this.filtro(w, h)}) blur(1.5px) saturate(1.5)`; },
  iniciar() {
    document.addEventListener('pointermove', (e) => { const b = e.target.closest?.('.btn, .seta-c'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`); }, { passive: true });
    if (!this.ligado) return;
    const ro = new ResizeObserver((l) => l.forEach((x) => this.aplicar(x.target)));
    const achar = (n) => { if (n.nodeType !== 1) return; if (n.matches('.btn, .seta-c')) ro.observe(n); n.querySelectorAll('.btn, .seta-c').forEach((x) => ro.observe(x)); };
    new MutationObserver((l) => l.forEach((m) => { m.addedNodes.forEach(achar); m.removedNodes.forEach((n) => { if (n.nodeType === 1) { ro.unobserve(n); n.querySelectorAll('.btn, .seta-c').forEach((x) => ro.unobserve(x)); } }); })).observe(document.body, { childList: true, subtree: true });
    achar(document.body);
  },
};
window.addEventListener('DOMContentLoaded', () => Vidro.iniciar());

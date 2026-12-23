/* Hub de Diárias — conexão, utilidades, login, cadastro e topo */
'use strict';

const sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const App = { eu: null, viagens: [] };

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n) => `<i class="ti ti-${n}" aria-hidden="true"></i>`;
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const iniciais = (n) => { const p = String(n || '?').split(/\s+/).filter(Boolean); return ((p[0]?.[0] || '?') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const primeiro = (n) => String(n || '').split(/\s+/)[0];
const fone = (t) => String(t || '').replace(/^(\d{2})(\d+)(\d{4})$/, '($1) $2-$3');
const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '—');
const diaMes = (iso) => dataBR(iso).slice(0, 5);
const hojeISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const noitesEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
function erroMsg(e) {
  const m = e?.message || String(e || 'Erro');
  if (/Failed to fetch|NetworkError|Failed to send/i.test(m)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  if (/JWT expired/i.test(m)) return 'Sua sessão expirou. Entre de novo.';
  return m;
}
async function rpc(nome, args) { const { data, error } = await sb.rpc(nome, args); if (error) throw error; return data; }
async function acesso(corpo) {
  const { data, error } = await sb.functions.invoke(CONFIG.FUNCAO_ACESSO, { body: corpo });
  if (error) { let m = error.message; try { m = (await error.context.json()).erro || m; } catch { /* sem corpo */ } throw new Error(m); }
  return data;
}
function toast(msg, tipo = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + tipo;
  t.innerHTML = ic(tipo === 'erro' ? 'alert-circle' : 'circle-check') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), tipo === 'erro' ? 6000 : 3800);
}
async function copiar(texto) { try { await navigator.clipboard.writeText(texto); toast('Copiado.'); } catch { toast('Não consegui copiar.', 'erro'); } }
// roda uma ação com o botão travado e mostra o erro para a pessoa
async function comBotao(btn, fn, erro = (m) => toast(m, 'erro')) {
  if (btn) btn.disabled = true;
  try { return await fn(); } catch (e) { console.error(e); erro(erroMsg(e)); } finally { if (btn) btn.disabled = false; }
}

/* ---------- modal ---------- */
function abrirModal({ titulo, corpo, rodape = '' }) {
  const antes = document.activeElement;
  $('#modal-raiz').innerHTML = `<div class="fundo-modal"><form class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="modal-cab"><h2>${esc(titulo)}</h2><button type="button" class="icone-btn" data-fechar aria-label="Fechar">${ic('x')}</button></div>
    <div class="modal-corpo"><div data-erro></div>${corpo}</div>${rodape ? `<div class="modal-pe">${rodape}</div>` : ''}</form></div>`;
  const m = $('.modal'); const fundo = $('.fundo-modal');
  m.fechar = () => { $('#modal-raiz').innerHTML = ''; antes?.focus?.(); };
  m.erro = (t) => { $('[data-erro]', m).innerHTML = `<div class="erro-box" role="alert">${esc(t)}</div>`; };
  fundo.onclick = (e) => { if (e.target === fundo || e.target.closest('[data-fechar]')) m.fechar(); };
  fundo.onkeydown = (e) => { if (e.key === 'Escape') m.fechar(); };
  m.onsubmit = (e) => e.preventDefault();
  ($('.modal-corpo input:not([type=radio]), .modal-corpo select', m) || $('[data-fechar]', m)).focus();
  return m;
}

/* ---------- login ---------- */
const MARCA = () => `<span class="selo"><i></i><i></i></span><span>${esc(CONFIG.NOME)}<small>${esc(CONFIG.SUBTITULO)}</small></span>`;
function conferirSenha(s, s2) {
  if (s.length < 8 || !/[A-Za-z]/.test(s) || !/\d/.test(s)) return 'Use pelo menos 8 caracteres, com letras e números.';
  return s2 !== undefined && s !== s2 ? 'As senhas não conferem.' : null;
}
function moldura(form) {
  App.eu = App.eu?.email ? App.eu : null;
  $('#cena-raiz').innerHTML = ''; $('#modal-raiz').innerHTML = '';
  $('#app').innerHTML = `<div class="login"><div class="login-arte"><div class="marca">${MARCA()}</div>
    <div><div class="leque" aria-hidden="true">${[[2208007, 'Picos', 'MS', 'RA'], [2210607, 'São Raimundo Nonato', 'LF', ''], [2211001, 'Teresina', 'JL', 'MR']].map(([cod, cidade, eu, d]) => bilhete({ cidade_cod: cod, cidade, uf: 'PI', eu, dupla_nome: d.split('').join(' '), entrada: somaDias(hojeISO(), 12), saida: somaDias(hojeISO(), 15) })).join('')}</div>
    <h1>Mesma cidade, mesmas datas, um quarto só.</h1><p>Registre a sua viagem. Se um colega vai para o mesmo lugar, o Hub apresenta vocês dois antes da reserva.</p></div><span></span></div>
    <div class="login-lado">${form}</div></div>`;
  const f = $('#f'); f.erro = (m) => { $('#msg').innerHTML = `<div class="erro-box" role="alert">${esc(m)}</div>`; $('#msg').scrollIntoView({ block: 'nearest' }); };
  return f;
}
const campoEmail = (v = '') => `<div class="campo"><label for="email">E-mail corporativo</label><input class="input" id="email" type="email" name="email" required autocomplete="username" value="${esc(v)}" placeholder="nome@${esc(CONFIG.DOMINIO_EMAIL)}"></div>`;
const camposSenha = () => `<div class="linha2"><div class="campo"><label for="s1">Crie a sua senha</label><input class="input" id="s1" type="password" name="s1" required autocomplete="new-password"></div>
  <div class="campo"><label for="s2">Repita a senha</label><input class="input" id="s2" type="password" name="s2" required autocomplete="new-password"></div></div>
  <p class="ajuda" style="margin:-4px 0 14px">Pelo menos 8 caracteres, com letras e números.</p>`;
function camposPerfil(p = {}, comSexo = true) {
  return `<div class="campo"><label for="nome">Nome completo</label><input class="input" id="nome" name="nome" required minlength="3" maxlength="120" autocomplete="name" value="${esc(p.nome)}"></div>
    ${comSexo ? `<fieldset class="campo"><legend>Sexo</legend><div class="opcoes"><label class="opcao"><input type="radio" name="sexo" value="M" required><span>Homem</span></label><label class="opcao"><input type="radio" name="sexo" value="F" required><span>Mulher</span></label></div>
      <span class="ajuda">O Hub só forma duplas de pessoas do mesmo sexo.</span></fieldset>` : ''}
    <div class="campo"><label for="telefone">Telefone com WhatsApp</label><input class="input" id="telefone" name="telefone" type="tel" required inputmode="tel" autocomplete="tel-national" placeholder="(89) 99999-9999" value="${esc(fone(p.telefone))}"></div>
    <div class="linha2"><div class="campo"><label for="gerencia">Gerência</label><input class="input" id="gerencia" name="gerencia" required maxlength="80" list="l-ger" value="${esc(p.gerencia)}"><datalist id="l-ger">${CONFIG.GERENCIAS.map((g) => `<option value="${esc(g)}">`).join('')}</datalist></div>
    <div class="campo"><label for="base">Base</label><input class="input" id="base" name="base" required maxlength="80" list="l-base" value="${esc(p.base)}"><datalist id="l-base">${CONFIG.BASES.map((g) => `<option value="${esc(g)}">`).join('')}</datalist></div></div>
    ${comSexo ? '<p class="ajuda" style="margin-bottom:14px">Seu nome, telefone, e-mail, gerência, base, datas e hotel aparecem para o colega que der match com você. Quem procura dupla na mesma cidade vê seu nome, sua gerência e suas datas.</p>' : ''}`;
}
const lerPerfil = (f) => ({ nome: f.nome.value, sexo: f.sexo?.value, telefone: f.telefone.value.replace(/\D/g, ''), gerencia: f.gerencia.value, base: f.base.value });
const telefoneOk = (p) => /^\d{10,11}$/.test(p.telefone);

function telaEntrar(aviso = '', email = '') {
  const f = moldura(`<form class="login-card" id="f"><h2>Entrar</h2><p>Quem já usa a Central de Manutenção entra com o mesmo e-mail e senha.</p><div id="msg">${aviso}</div>${campoEmail(email)}
    <div class="campo"><label for="senha">Senha</label><input class="input" id="senha" type="password" name="senha" required autocomplete="current-password"></div>
    <button class="btn btn-primario">${ic('login-2')} Entrar</button><div class="rodape-login">Primeira vez aqui? <button type="button" class="link-btn" id="criar">Criar cadastro</button><br><button type="button" class="link-btn" id="esqueci">Esqueci a senha</button></div></form>`);
  $('#criar').onclick = () => telaCadastro(f.email.value); $('#esqueci').onclick = () => telaEsqueci(f.email.value);
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim().toLowerCase(), password: f.senha.value });
    if (error) throw new Error(/Invalid login/i.test(error.message) ? 'E-mail ou senha incorretos.' : /banned/i.test(error.message) ? 'Seu login ainda não foi liberado pelo administrador.' : error.message);
    await iniciar();
  }, f.erro); };
}

function telaCadastro(email = '') {
  const f = moldura(`<form class="login-card" id="f"><h2>Criar cadastro</h2><p>Leva um minuto e vale para todas as suas viagens.</p><div id="msg"></div>${campoEmail(email)}${camposPerfil()}${camposSenha()}
    <button class="btn btn-ouro">Continuar</button><div class="rodape-login">Já tem cadastro? <button type="button" class="link-btn" id="voltar">Entrar</button></div></form>`);
  $('#voltar').onclick = () => telaEntrar('', f.email.value);
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    const mail = f.email.value.trim().toLowerCase(); const senha = f.s1.value; const perfil = lerPerfil(f);
    if (!mail.endsWith('@' + CONFIG.DOMINIO_EMAIL)) throw new Error(`Use o seu e-mail corporativo (@${CONFIG.DOMINIO_EMAIL}).`);
    if (!telefoneOk(perfil)) throw new Error('Informe o telefone com DDD.');
    const inval = conferirSenha(senha, f.s2.value); if (inval) throw new Error(inval);
    const r = await acesso({ acao: 'codigo', email: mail, motivo: 'cadastro' });
    if (r.ja_tem_login) return telaEntrar('<div class="ok-box">Você já tem login. Entre com a mesma senha da Central de Manutenção ou use "Esqueci a senha".</div>', mail);
    if (r.via === 'teams') return telaCodigo({ email: mail, motivo: 'cadastro', senha, perfil });
    await acesso({ acao: 'pedir', email: mail, senha, perfil });
    telaEntrar('<div class="ok-box">Cadastro enviado. Assim que o administrador liberar, entre com o seu e-mail e a senha que você criou.</div>', mail);
  }, f.erro); };
}

function telaEsqueci(email = '') {
  const f = moldura(`<form class="login-card" id="f"><h2>Trocar a senha</h2><p>Enviamos um código para o seu Teams. A senha nova vale também para a Central de Manutenção.</p><div id="msg"></div>${campoEmail(email)}
    <button class="btn btn-primario">${ic('send')} Enviar código</button><div class="rodape-login"><button type="button" class="link-btn" id="voltar">Voltar</button></div></form>`);
  $('#voltar').onclick = () => telaEntrar('', f.email.value);
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    const mail = f.email.value.trim().toLowerCase();
    await acesso({ acao: 'codigo', email: mail, motivo: 'senha' }); telaCodigo({ email: mail, motivo: 'senha' });
  }, f.erro); };
}

function telaCodigo({ email, motivo, senha, perfil }) {
  const f = moldura(`<form class="login-card" id="f"><h2>Confira o seu Teams</h2><p>Mandamos um código de 6 números para <b>${esc(email)}</b>. Ele chega como mensagem do Workflows (Fluxos de trabalho) e vale por 15 minutos.</p><div id="msg"></div>
    <div class="campo"><label for="codigo">Código</label><input class="input codigo" id="codigo" name="codigo" required inputmode="numeric" maxlength="6" pattern="[0-9]{6}" title="6 números" autocomplete="one-time-code"></div>${motivo === 'senha' ? camposSenha() : ''}
    <button class="btn btn-primario">${ic('check')} Confirmar</button><div class="rodape-login"><button type="button" class="link-btn" id="de-novo">Enviar outro código</button> · <button type="button" class="link-btn" id="voltar">Voltar</button></div></form>`);
  $('#codigo').focus(); $('#voltar').onclick = () => (motivo === 'senha' ? telaEsqueci(email) : telaCadastro(email));
  $('#de-novo').onclick = (e) => comBotao(e.currentTarget, async () => { await acesso({ acao: 'codigo', email, motivo }); toast('Código novo enviado. O anterior não vale mais.'); }, f.erro);
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    if (motivo === 'senha') { const inval = conferirSenha(f.s1.value, f.s2.value); if (inval) throw new Error(inval); }
    const nova = motivo === 'senha' ? f.s1.value : senha;
    await acesso({ acao: 'confirmar', email, codigo: f.codigo.value, senha: nova, perfil });
    const { error } = await sb.auth.signInWithPassword({ email, password: nova }); if (error) throw error;
    await iniciar();
  }, f.erro); };
}

function telaCompletar() {
  const f = moldura(`<form class="login-card" id="f"><h2>Falta pouco, ${esc(primeiro(App.eu.nome) || 'colega')}</h2><p>Seu login da Central já vale aqui. Complete os dados para o Hub achar a sua dupla.</p><div id="msg"></div>${camposPerfil(App.eu)}
    <button class="btn btn-ouro">Salvar e continuar</button><div class="rodape-login"><button type="button" class="link-btn" id="sair">Sair</button></div></form>`);
  $('#sair').onclick = sair;
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { const p = lerPerfil(f); if (!telefoneOk(p)) throw new Error('Informe o telefone com DDD.'); await rpc('dv_salvar_perfil', { p }); await iniciar(); }, f.erro); };
}
function telaNovaSenha() {
  const f = moldura(`<form class="login-card" id="f"><h2>Crie a sua senha</h2><p>Você entrou com uma senha provisória. Escolha agora a sua.</p><div id="msg"></div>${camposSenha()}<button class="btn btn-primario">Salvar senha</button></form>`);
  f.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { const i = conferirSenha(f.s1.value, f.s2.value); if (i) throw new Error(i);
    const { error } = await sb.auth.updateUser({ password: f.s1.value }); if (error) throw new Error(/different from the old/i.test(error.message) ? 'A senha nova precisa ser diferente da provisória.' : error.message);
    await rpc('dv_senha_trocada'); await iniciar(); }, f.erro); };
}
async function sair() { await sb.auth.signOut({ scope: 'local' }); App.eu = null; location.hash = ''; telaEntrar(); }

function meusDados() {
  const m = abrirModal({ titulo: 'Meus dados', corpo: camposPerfil(App.eu, false) + '<p class="ajuda">Para corrigir o sexo do cadastro, fale com o administrador do Hub.</p>', rodape: '<button type="button" class="btn" data-fechar>Cancelar</button><button class="btn btn-primario">Salvar</button>' });
  m.onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => { const p = lerPerfil(m); if (!telefoneOk(p)) throw new Error('Informe o telefone com DDD.'); await rpc('dv_salvar_perfil', { p }); App.eu = await rpc('dv_eu'); m.fechar(); montarTopo(); await rotear(); toast('Dados salvos.'); }, m.erro); };
}

/* ---------- topo e rotas ---------- */
function montarTopo() {
  const eu = App.eu;
  $('#app').innerHTML = `<header class="topo"><div class="topo-in"><a class="marca" href="#/">${MARCA()}</a><div class="topo-acoes">
    ${eu.admin ? `<a class="btn btn-mini" href="#/admin" title="Painel do administrador" aria-label="Painel do administrador">${ic('chart-bar')} <span>Painel</span></a>` : ''}
    <button class="avatar" id="bt-eu" aria-label="Minha conta" aria-haspopup="true">${esc(iniciais(eu.nome))}</button><div id="menu-eu"></div></div></div></header><main id="conteudo"></main>`;
  $('#bt-eu').onclick = (e) => {
    e.stopPropagation(); const box = $('#menu-eu'); if (box.innerHTML) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="menu-pop"><div class="cab"><b>${esc(eu.nome)}</b><div class="small muted">${esc(eu.email)}</div></div><button id="m-dados">${ic('user-edit')} Meus dados</button>
      ${eu.usa_central ? `<a href="${esc(CONFIG.CENTRAL_URL)}">${ic('bolt')} Ir para a Central</a>` : ''}<button id="m-sair">${ic('logout')} Sair</button></div>`;
    $('#m-dados').onclick = meusDados; $('#m-sair').onclick = sair;
  };
}
document.addEventListener('click', () => { const b = $('#menu-eu'); if (b) b.innerHTML = ''; });

async function rotear() {
  const alvo = $('#conteudo'); if (!App.eu || !alvo) return;
  alvo.innerHTML = '<div class="tela-cheia" style="min-height:50vh"><div class="spinner" role="status" aria-label="Carregando"></div></div>';
  try { await (/^#\/admin/.test(location.hash) && App.eu.admin ? telaAdmin(alvo) : telaViagens(alvo)); } catch (e) {
    console.error(e); alvo.innerHTML = `<div class="erro-box" role="alert">Não carregou: ${esc(erroMsg(e))}</div><button class="btn" id="tentar">Tentar de novo</button>`; $('#tentar').onclick = rotear;
  }
}

async function iniciar() {
  if (/COLE_AQUI/.test(CONFIG.SUPABASE_URL + CONFIG.SUPABASE_ANON_KEY)) { $('#app').innerHTML = '<div class="tela-cheia"><div class="card"><h3>Configuração pendente</h3><p>Abra o js/config.js e cole a SUPABASE_URL e a SUPABASE_ANON_KEY da Central.</p></div></div>'; return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return telaEntrar();
  try { App.eu = await rpc('dv_eu'); } catch (e) { return telaEntrar(`<div class="erro-box" role="alert">${esc(erroMsg(e))}</div>`); }
  if (App.eu?.cadastrado && App.eu.status !== 'ativo') { await sb.auth.signOut({ scope: 'local' }); return telaEntrar('<div class="erro-box" role="alert">Seu acesso ao Hub de Diárias não está ativo. Fale com o administrador.</div>'); }
  if (App.eu.trocar_senha) return telaNovaSenha();
  if (!App.eu.cadastrado) return telaCompletar();
  montarTopo(); await rotear();
}
window.addEventListener('hashchange', rotear);
window.addEventListener('DOMContentLoaded', iniciar);

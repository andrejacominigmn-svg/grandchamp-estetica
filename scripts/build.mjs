import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';
import sharp from 'sharp';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.resolve(root, process.env.CLIENTE_CONFIG || 'config/cliente.json');
const out = path.resolve(root, process.env.BUILD_DIR || 'dist');
ensure(configPath.startsWith(root+path.sep) && out.startsWith(root+path.sep) && out !== path.join(root,'source'), 'Configuração e saída devem ficar dentro do projeto');
const c = JSON.parse(await fs.readFile(configPath, 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const money = n => Number(n).toLocaleString('pt-BR', { style:'currency',currency:'BRL',minimumFractionDigits:Number.isInteger(Number(n))?0:2,maximumFractionDigits:2 });
function ensure(ok, message) { if (!ok) throw new Error(message); }
function url(value, host) {
  if (!value) return '';
  const u = new URL(value);
  ensure(u.protocol === 'https:', 'Links devem começar com https://');
  if (host) ensure(host.test(u.hostname), 'Domínio não permitido: '+u.hostname);
  return u.href;
}
ensure(['modelo','apresentacao','publicado'].includes(c.modo), 'Modo inválido');
ensure(c.nome && c.hero.linha1 && c.hero.destaque, 'Preencha nome e H1');
ensure(c.etapas.length === 4 && c.pacotes.length === 3 && c.faq.length === 6 && c.servicos.length > 0, 'Use 4 etapas, 3 pacotes, 6 FAQs e ao menos 1 serviço para preservar o layout');
for (const p of c.pacotes) {
  ensure(Array.isArray(p.inclui) && p.inclui.length, 'Cada pacote precisa de serviços');
  ensure(p.preco === null || (typeof p.preco === 'number' && p.preco > 0), 'Preço deve ser número positivo ou null');
  const i=c.pacotes.indexOf(p);
  ensure(p.herda === null || (Number.isInteger(p.herda) && p.herda >= 0 && p.herda < i), 'Um pacote só pode herdar um pacote anterior');
}
for (const color of Object.values(c.paleta)) ensure(/^#[\da-f]{6}$/i.test(color), 'Use cores hexadecimais de 6 dígitos');
ensure(!c.whatsapp || /^55\d{10,11}$/.test(c.whatsapp), 'WhatsApp: DDI 55 + DDD + número, somente dígitos');
ensure(c.notaGoogle === null || (typeof c.notaGoogle === 'number' && c.notaGoogle >= 1 && c.notaGoogle <= 5), 'Nota inválida');
const ambienteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const site = (c.siteUrl || ambienteUrl) ? url(c.siteUrl || 'https://'+ambienteUrl).replace(/\/$/, '') : '';
const google = url(c.googleUrl, /(^|\.)google\.(com|com\.br)$|^maps\.app\.goo\.gl$/);
const insta = url(c.instagram, /(^|\.)instagram\.com$/);
const face = url(c.facebook, /(^|\.)facebook\.com$/);
const embed = url(c.mapaEmbed, /(^|\.)google\.(com|com\.br)$/);
if (embed) ensure(new URL(embed).pathname.startsWith('/maps'), 'Use uma URL de incorporação do Google Maps');
if (c.avaliacoes.length || c.notaGoogle !== null) ensure(google && c.fontes.length, 'Nota e avaliações exigem perfil Google e fonte registrada');
if (c.modo !== 'modelo') ensure(c.nome !== 'Sua estética automotiva' && c.cidade !== 'Sua cidade' && c.whatsapp && c.logo && c.fontes.length, 'Preencha identidade, cidade, WhatsApp, logo e fontes para apresentar ao cliente');
if (c.modo === 'publicado') {
  ensure(site && c.endereco && c.cidade && c.uf, 'Publicação exige URL final e endereço');
  ensure(Object.values(c.confirmado).every(v=>v === true), 'Confirme contato, serviços, pacotes, horários e imagens antes da publicação indexável');
}
await fs.mkdir(out,{recursive:true});
await fs.cp(path.join(root,'source'),out,{recursive:true});
await fs.mkdir(path.join(out,'img'),{recursive:true});
const { document:d } = parseHTML(await fs.readFile(path.join(root,'source/index.html'),'utf8'));
const q = s => { const e=d.querySelector(s); ensure(e,'Elemento ausente no template: '+s); return e; };
const all = s => [...d.querySelectorAll(s)];
const text = (s,t) => { q(s).textContent=t; };
const html = (s,h) => { q(s).innerHTML=h; };
const zap = msg => c.whatsapp ? `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(msg)}` : '#orcamento';
const msg = service => `Olá! Vim pelo site de ${c.nome}. Gostaria de ${service || 'solicitar um orçamento'}.`;
const link = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
const address = [c.endereco,c.bairro,c.cidade,c.uf,c.cep].filter(Boolean).join(', ');
const hours = c.horarios.length ? c.horarios.map(esc).join('<br>') : 'Consulte os horários com a equipe';
const location = [c.bairro,c.cidade].filter(Boolean).join(' · ');
const socials = [insta && link(insta,'Instagram'),face && link(face,'Facebook'),c.email && (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email) ? link('mailto:'+c.email,'E-mail') : '')].filter(Boolean).join('<br>');

// Retira metadados do cliente anterior; mantém os créditos e a licença do template.
all('meta[property^="og:"],meta[name^="twitter:"],meta[name="robots"],link[rel="canonical"],link[rel*="icon"],link[href="css/cliente.css"],script[type="application/ld+json"],.modelo-aviso').forEach(e=>e.remove());
d.title = [c.nome,c.cidade].filter(Boolean).join(' | ');
q('meta[name="theme-color"]').setAttribute('content',c.paleta.fundo);
q('meta[name="description"]').setAttribute('content', `${c.hero.descricao.replace(/[.]+$/,'')}. ${c.nome}, ${location}. Solicite um orçamento.`);
function meta(key,value,property=false) { const e=d.createElement('meta'); e.setAttribute(property?'property':'name',key); e.setAttribute('content',value); d.head.append(e); }
function headLink(rel,href) { const e=d.createElement('link');e.rel=rel;e.href=href;d.head.append(e); }
meta('robots',c.modo === 'publicado' ? 'index,follow' : 'noindex,nofollow');
const ogUrl = `${site}/img/compartilhamento.png`;
for (const [key,value] of Object.entries({title:`${c.nome} | ${c.hero.linha1} ${c.hero.linha2Antes}${c.hero.destaque}`,description:c.hero.descricao,site_name:c.nome,type:'website',locale:'pt_BR',...(site?{url:site,image:ogUrl,'image:secure_url':ogUrl,'image:type':'image/png','image:width':'1200','image:height':'630','image:alt':`${c.nome} · Estética automotiva em ${c.cidade}`}:{})})) meta('og:'+key,value,true);
meta('twitter:card','summary_large_image'); meta('twitter:title',d.title); meta('twitter:description',c.hero.descricao);
if (site) {headLink('canonical',site+'/');meta('twitter:image',ogUrl);}
headLink('icon','img/icone.png');
headLink('stylesheet','css/cliente.css');
if(insta) q('.topo__abrir').insertAdjacentHTML('beforebegin',`<a class="topo__instagram" href="${esc(insta)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Grandchamp Estética Automotiva"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>`);
text('.hero__texto > .rotulo',['Estética automotiva',c.cidade].filter(Boolean).join(' · '));
html('h1',`<span class="hero__titulo-linha">${esc(c.hero.linha1)}</span> <span class="hero__titulo-linha">${esc(c.hero.linha2Antes)}<em>${esc(c.hero.destaque)}</em></span>`);
html('.hero__lead',esc(c.hero.descricao) + (c.hero.complemento ? `<span class="hero__lead-complemento">${esc(c.hero.complemento)}</span>` : ''));
text('.hero__acoes > .botao',c.hero.cta);
const precos = c.pacotes.map(p=>p.preco).filter(p=>p!==null);
const menorPreco = precos.length ? Math.min(...precos) : null;
html('.hero__specs', `<div><dt>Nota Google</dt><dd><span class="hero__specs-estrela" aria-hidden="true">★</span> <span ${c.notaGoogle!==null?'class="conta" data-ate="'+c.notaGoogle+'"':''}>${c.notaGoogle!==null?esc(c.notaGoogle.toLocaleString('pt-BR')):'—'}</span><small>/5</small></dd></div><div><dt>Pacotes</dt><dd><span class="conta" data-ate="${c.pacotes.length}">${c.pacotes.length}</span> <small>opções</small></dd></div><div><dt>A partir de</dt><dd><small>R$</small> <span ${menorPreco!==null?'class="conta" data-ate="'+menorPreco+'"':''}>${menorPreco!==null?esc(menorPreco.toLocaleString('pt-BR')):'—'}</span></dd></div>`);
{ const cell=q('.hero__specs > div:last-child');cell.innerHTML=c.hero.estatisticaFinal ? `<dt>${esc(c.hero.estatisticaFinal.rotulo)}</dt><dd><span>${esc(c.hero.estatisticaFinal.valor)}</span></dd>` : '<dt>Orçamento</dt><dd><span>Sob consulta</span></dd>'; }
if(c.notaGoogle===null) q('.hero__specs > div:first-child').innerHTML=`<dt>Serviços</dt><dd><span class="conta" data-ate="${c.servicos.length}">${c.servicos.length}</span> <small>cuidados</small></dd>`;
if (c.notaGoogle !== null) {
  let badge=d.querySelector('.hero__nota');
  if (!badge) { badge=d.createElement('a');badge.className='hero__nota';badge.innerHTML='<span class="hero__estrela">★</span><strong class="conta"></strong><span>Google</span>';q('.hero__leitura').append(badge); }
  badge.href=google;badge.setAttribute('aria-label',`Nota ${c.notaGoogle} no Google. Ver ${c.nome}`);
  const n=badge.querySelector('.conta');n.textContent=c.notaGoogle.toLocaleString('pt-BR');n.dataset.ate=c.notaGoogle;
} else d.querySelector('.hero__nota')?.remove();
html('.faixa__trilho',Array.from({length:2},()=>c.servicos.map(s=>`<span>${esc(s.nome)}</span>`).join('')).join(''));
text('#servicos .cabeca__texto','Conheça os cuidados disponíveis e converse com a equipe para escolher o serviço adequado ao seu carro');
html('.servicos',c.servicos.map((s,i)=>`<li class="servico ${i===0?'servico--destaque ':''}revela"><span class="servico__marca" aria-hidden="true"></span><div class="servico__corpo"><h3>${esc(s.nome)}</h3><p>${esc(s.descricao)}</p></div><span class="servico__tempo servico__tipo">${esc(s.categoria)}</span><div class="servico__preco"><a class="servico__consultar" href="${esc(zap(msg('consultar '+s.nome)))}" data-whatsapp="${esc(msg('consultar '+s.nome))}">${s.preco==null?'Consultar':esc(money(s.preco))} ↗</a></div></li>`).join(''));
html('.passos',c.etapas.map((s,i)=>`<li class="passo"><span class="passo__num">0${i+1}</span><h3>${esc(s.titulo)}</h3><p>${esc(s.texto)}</p></li>`).join(''));
text('.processo__cena-etapa','O CUIDADO EM ETAPAS');text('.processo__cena-titulo',c.etapas[0].titulo);
text('.rodape__links a[href="#pacotes"]','Cuidados em destaque');
text('.hero__specs > div:nth-child(2) dt','Destaques');
text('#pacotes .rotulo','03 · CUIDADOS EM DESTAQUE');
text('.menu a[href="#pacotes"]','Cuidados');
text('#pacotes .cabeca__texto','Explore os serviços em destaque e consulte o escopo e o orçamento com a equipe');
html('.pacotes__seletor',c.pacotes.map((p,i)=>`<a href="#pacote-${i+1}">${esc(p.nomeCurto || p.nome)}</a>`).join(''));
html('.pacotes',c.pacotes.map((p,i)=>`<article class="pacote ${i===1?'pacote--destaque ':i===2?'pacote--exclusiva ':''}revela" id="pacote-${i+1}"><div class="pacote__topo"><div class="pacote__cabeca"><span class="pacote__nivel">${esc(p.categoria || 'Cuidados automotivos')}</span>${p.selo?`<span class="pacote__selo">${esc(p.selo)}</span>`:''}</div><h3 class="pacote__nome">${esc(p.nome)}</h3></div><p class="pacote__preco">${p.aPartirDe && p.preco!==null?'<small class="pacote__a-partir">A partir de</small>':''}${p.preco===null?'Sob consulta':esc(money(p.preco))}</p><p class="pacote__resumo">${p.herda!==null?`<strong>Base de ${esc(c.pacotes[p.herda].nome)} +</strong> `:''}${esc(p.resumo)}</p><ul class="pacote__itens">${p.inclui.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><a class="botao ${i===1?'':'botao--linha'}" href="${esc(zap(msg('consultar '+p.nome)))}" data-whatsapp="${esc(msg('consultar '+p.nome))}">Quero este cuidado</a></article>`).join(''));
// Galeria preservada, com descrição honesta: as fotos de base são ilustrativas.
text('#galeria .cabeca__texto','Imagens ilustrativas de cuidados automotivos · toque para explorar');
all('.galeria__item').forEach((e,i)=>{ e.querySelector('figcaption').innerHTML=`<span>0${i+1}</span> ${['Lavagem detalhada','Acabamento','Interior','Rodas','Detalhes'][i]}`; });
if (!c.avaliacoes.length) q('#depoimentos').remove();
else {
  q('.depoimentos__selo-topo').remove();
  html('#avaliacoes-trilho',c.avaliacoes.map(a=>{
    ensure(a.nome && a.texto && Number.isInteger(a.nota) && a.nota>=1 && a.nota<=5 && a.fonte,'Avaliação exige nome, texto, nota e fonte');
    return `<blockquote class="depo" cite="${esc(url(a.fonte))}"><div class="depo__cabeca"><p class="depo__estrelas" aria-label="${a.nota} estrelas">${'★'.repeat(a.nota)}</p><span class="depo__origem">Google</span></div><p class="depo__texto">“${esc(a.texto)}”</p><footer><span class="depo__avatar" aria-hidden="true">${esc(a.nome.slice(0,2).toUpperCase())}</span><div><strong>${esc(a.nome)}</strong><small>Avaliação no Google</small></div></footer></blockquote>`;
  }).join(''));
  q('.depoimentos__fonte a').href=google;
}
text('#faq .cabeca__texto','Respostas para escolher o cuidado e conversar com a equipe');
html('.faq__lista',c.faq.map(f=>`<details class="faq__item" name="duvidas"><summary>${esc(f.pergunta)}</summary><p>${esc(f.resposta)}</p></details>`).join(''));
html('.orcamento__notas','<li>Conte o que seu carro precisa</li><li>Confirme o escopo e o orçamento com a equipe</li><li>Combine a disponibilidade pelo WhatsApp</li>');
html('#f-servico',[...c.servicos,...c.pacotes].map(s=>`<option>${esc(s.nome)}</option>`).join('')+'<option>Ainda não sei, quero orientação</option>');
html('#contato-titulo',`Cuide do seu carro<br><span><em>${esc(c.cidade)}</em></span>`);
html('.dados',`<div><dt>Horário</dt><dd>${hours}</dd></div><div><dt>WhatsApp</dt><dd>${c.whatsapp?link(zap(msg()),c.telefoneExibicao||c.whatsapp):'Contato a configurar'}</dd></div>${socials?`<div><dt>Redes sociais</dt><dd>${socials}</dd></div>`:''}`);
const directions = c.endereco ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}` : '';
html('.contato__mapa-legenda',`<div><span class="rotulo">Localização</span><strong>${esc(c.endereco || 'Endereço a configurar')}</strong><p>${esc([c.bairro,c.cidade,c.uf].filter(Boolean).join(' · '))}</p></div>${directions?link(directions,'Traçar rota ↗'):''}`);
if (embed) {html('.contato__mapa-quadro','<iframe width="600" height="280" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>');const frame=q('#mapa iframe');frame.src=embed;frame.title=`Localização de ${c.nome}`;}
else html('.contato__mapa-quadro','<p style="padding:32px;color:var(--texto-suave)">O mapa será exibido quando o endereço de incorporação do cliente estiver configurado</p>');
// Dados locais ausentes: omitir mapa e manter o contato direto.
if(!c.endereco && !embed){
 q('#mapa').remove();
 html('#contato-titulo','Cuide do seu carro<br><span><em>Fale com a equipe</em></span>');
 const label=q('#contato .rotulo'); if(label) label.textContent='Contato e agendamento';
 q('#contato').setAttribute('aria-label','Contato e agendamento');
}
text('.rodape__frase',c.rodapeFrase);
text('.rodape__endereco',address || 'Endereço a configurar');
html('.rodape__horarios',hours);
if (google || directions) {
  let mapLink=d.querySelector('.rodape__mapa');
  if(!mapLink) {mapLink=d.createElement('a');mapLink.className='rodape__mapa';mapLink.textContent='Abrir no Google Maps ↗';q('.rodape__horarios').after(mapLink);}
  mapLink.href=google||directions;mapLink.target='_blank';mapLink.rel='noopener';
} else d.querySelector('.rodape__mapa')?.remove();
html('.rodape__grade > div:last-child .rodape__links',`<li>${c.whatsapp?link(zap(msg()),'WhatsApp · '+(c.telefoneExibicao||c.whatsapp)):'Contato a configurar'}</li>${insta?'<li>'+link(insta,'Instagram')+'</li>':''}${face?'<li>'+link(face,'Facebook')+'</li>':''}`);
if(!address){
 const local=q('.rodape__endereco').parentElement;
 local.querySelector('h2')?.remove();
 q('.rodape__endereco').remove();
}
html('.rodape__base > span',`© <span id="ano">${new Date().getFullYear()}</span> ${esc(c.nome)}`);
all('.marca').forEach(a=>a.setAttribute('aria-label',`${c.nome}, voltar ao início`));
all('.marca__logo').forEach(img=>{img.src='img/logo-cliente.png';img.removeAttribute('srcset');img.alt=c.nome;img.width=720;img.height=300;});
all('[data-whatsapp]').forEach(a=>{ const service=a.closest('.pacote')?.querySelector('.pacote__nome')?.textContent || a.closest('.servico')?.querySelector('h3')?.textContent; const message=msg(service ? 'consultar '+service : 'solicitar informações');a.setAttribute('data-whatsapp',message);a.href=zap(message); });
// Renumeração automática caso a seção opcional de avaliações não seja exibida.
all('main > section:not(.hero)').forEach((s,i)=>{const label=s.querySelector('.rotulo');if(label)label.textContent=label.textContent.replace(/^\d+\s*·/,String(i+1).padStart(2,'0')+' ·');});
// Sem faixas de demonstração ou proposta no layout. O modo controla somente a indexação.
if (c.modo === 'publicado') {
  const data=d.createElement('script');data.type='application/ld+json';
  data.textContent=JSON.stringify({'@context':'https://schema.org','@type':'AutomotiveBusiness',name:c.nome,url:site,telephone:'+'+c.whatsapp,image:ogUrl,address:{'@type':'PostalAddress',streetAddress:c.endereco,addressLocality:c.cidade,addressRegion:c.uf,postalCode:c.cep,addressCountry:'BR'},sameAs:[google,insta,face].filter(Boolean)}).replace(/</g,'\\u003c');d.head.append(data);
}

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ');
const style=`.botao:not(.botao--linha):not(.botao--ouro),.pacote__selo,.menu .menu__orcamento,.servico--aberto .servico__alternar::after{color:#18090C}.botao:not(.botao--linha){border-color:rgba(var(--acento-rgb),.5)}.botao:not(.botao--linha):hover{border-color:var(--acento-vivo)}.pacote--destaque{border-top-color:rgba(var(--acento-rgb),.75)}.hero__specs > div:last-child dd{font-size:clamp(16px,1.8vw,24px)}.rodape .marca__logo{filter:none!important}.pacote__preco{font-size:clamp(30px,3vw,40px)}.pacote__preco .pacote__a-partir{display:block;font-size:13px;line-height:1.5;margin-bottom:6px;letter-spacing:.06em}.pacote__preco{font-variant-numeric:tabular-nums;flex-direction:column;align-items:flex-start;gap:0}:root{--acento:${c.paleta.acento};--acento-vivo:${c.paleta.acento};--acento-escuro:${c.paleta.acento};--acento-rgb:${rgb(c.paleta.acento)};--ouro:${c.paleta.secundaria};--ouro-rgb:${rgb(c.paleta.secundaria)};--fundo:${c.paleta.fundo};} .marca .marca__logo{display:block!important;opacity:1!important;object-fit:contain} .marca::before,.marca::after{display:none!important}.marca{mask:none!important;-webkit-mask:none!important;background:none!important}`;
await fs.writeFile(path.join(out,'css/cliente.css'),style);
await fs.appendFile(path.join(out,'css/cliente.css'),':root{--marca-pontual:'+c.paleta.pontual+'}'+await fs.readFile(path.join(root,'assets-cliente/identidade.css'),'utf8'));
let main = await fs.readFile(path.join(out,'js/main.js'),'utf8');
main=main.replace(/const NEGOCIO = \{[\s\S]*?\};/,`const NEGOCIO = ${JSON.stringify({whatsapp:c.whatsapp,mensagemPadrao:msg()})};`);
main=main.replace("ev.preventDefault();",`ev.preventDefault();\n  if (!NEGOCIO.whatsapp) { document.getElementById('form-erro').textContent = 'Demonstração: configure o WhatsApp do cliente para ativar o contato'; return; }`);
main=main.replace(/Familia[’']s Car|EMPRESA_DO_CLIENTE/g,()=>c.nome.replace(/[`$\\]/g,''));
main=main.replace("a.href = linkZap(a.dataset.whatsapp);", "a.href = NEGOCIO.whatsapp ? linkZap(a.dataset.whatsapp) : '#orcamento';");
main=main.replace("a.target = '_blank';", "a.target = NEGOCIO.whatsapp ? '_blank' : '_self';");
await fs.writeFile(path.join(out,'js/main.js'),main);

// Logo normalizada, favicon e cartão social gerados uma vez no build.
let logo;
if (c.logo) {
  const logoPath=path.resolve(root,c.logo);
  ensure(logoPath.startsWith(path.join(root,'assets-cliente')+path.sep),'A logo deve estar em assets-cliente/');
  logo=await sharp(await fs.readFile(logoPath)).trim().resize(720,300,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
} else {
  logo=await sharp(Buffer.from(`<svg width="720" height="300" xmlns="http://www.w3.org/2000/svg"><path d="M60 110 Q210 10 355 82 L500 110" fill="none" stroke="${c.paleta.acento}" stroke-width="7"/><text x="60" y="195" font-family="sans-serif" font-size="49" font-weight="700" fill="#f4f6fa">ESTÉTICA AUTO</text><text x="62" y="235" font-family="sans-serif" font-size="18" letter-spacing="8" fill="${c.paleta.acento}">SUA MARCA AQUI</text></svg>`)).png().toBuffer();
}
await fs.writeFile(path.join(out,'img/logo-cliente.png'),logo);
await sharp(logo).resize(192,192,{fit:'contain',background:c.paleta.fundo}).png().toFile(path.join(out,'img/icone.png'));
const photo=await fs.readFile(path.join(out,'img/hero-carro-limpo.jpg'));
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="shade"><stop offset=".42" stop-color="${c.paleta.fundo}"/><stop offset=".76" stop-color="${c.paleta.fundo}" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="${c.paleta.fundo}"/><image href="data:image/jpeg;base64,${photo.toString('base64')}" x="650" y="0" width="550" height="630" preserveAspectRatio="xMidYMid slice"/><rect width="1200" height="630" fill="url(#shade)"/><image href="data:image/png;base64,${logo.toString('base64')}" x="46" y="35" width="300" height="125"/><g font-family="sans-serif"><text x="65" y="210" font-size="16" letter-spacing="3" fill="#bac0c9">ESTÉTICA AUTOMOTIVA</text><text x="60" y="290" font-size="54" font-weight="700" fill="#f4f6fa">${esc(c.hero.linha1)}</text><text x="60" y="360" font-size="54" font-weight="700" fill="${c.paleta.acento}">${esc(c.hero.linha2Antes+c.hero.destaque)}</text><text x="65" y="460" font-size="22" fill="#c5cad2">${esc(c.nome)}</text><path d="M65 545 H1135" stroke="#ffffff33"/><text x="65" y="580" font-size="18" fill="#c5cad2">${esc(c.cidade + (c.uf?' · '+c.uf:''))}</text><text x="890" y="580" font-size="16" fill="${c.paleta.acento}">PEDIR ORÇAMENTO ↗</text></g></svg>`;
if (c.openGraphArte) {
  const arte=path.resolve(root,c.openGraphArte);
  ensure(arte.startsWith(path.join(root,'assets-cliente')+path.sep),'A arte OG deve ficar em assets-cliente');
  await sharp(await fs.readFile(arte)).resize(1200,630,{fit:'cover'}).png().toFile(path.join(out,'img/compartilhamento.png'));
} else {
  const svgClaro=svg.replace('<defs>','<defs><filter id="marca-clara" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>').replace('<image href="data:image/png;base64,','<image filter="url(#marca-clara)" href="data:image/png;base64,');
  await sharp(Buffer.from(svg)).png().toFile(path.join(out,'img/compartilhamento.png'));
}
await fs.writeFile(path.join(out,'index.html'),'<!doctype html>\n'+d.documentElement.outerHTML);
await fs.writeFile(path.join(out,'robots.txt'),c.modo==='publicado'?`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
if(site) await fs.writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(site)}/</loc></url></urlset>`);
// Remove qualquer ativo antigo de identidade do cliente de origem do diretório de entrega.
for (const f of await fs.readdir(path.join(out,'img'))) if (/familias|logo-familias|hero-sujeira-overlay/i.test(f)) await fs.rm(path.join(out,'img',f));
console.log(`Site gerado em dist · ${c.nome} · modo ${c.modo}`);

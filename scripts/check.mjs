import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import sharp from 'sharp';
const root=process.cwd();
const dir=path.join(root,'.checks');
await fs.mkdir(dir,{recursive:true});
const base=JSON.parse(await fs.readFile('config/cliente.json','utf8'));
async function run(config, expected=true) {
  await fs.writeFile(path.join(dir,'cliente.json'),JSON.stringify(config));
  const r=spawnSync(process.execPath,['scripts/build.mjs'],{cwd:root,encoding:'utf8',env:{...process.env,CLIENTE_CONFIG:'.checks/cliente.json',BUILD_DIR:'.checks/output'}});
  assert.equal(r.status===0,expected,r.stderr);
  if(!expected) return;
  const html=await fs.readFile('.checks/output/index.html','utf8');
  assert(!/Garage Premium Detail|5512981366001|Amin José|Rafinha|César Augusto|Gama Detail|5512982531121|gamadetail|Tarsila do Amaral|Dakar|5512992053070|Bertolini|Josimar Sena|Tailane Santana|Garagem do Ferrari|5511910650704|Vila Arens|Talita Chagas|Alexandre Santiago|Unidos Car|5512988850906|Toledo Pontes|Ronaldo Raimundo|Kedma Torres|Aislan Eduardo|Stilo Car|5512996072735|Piraquara|Wal Maciel|Juliana Gomes|Thiago Figueira|Impala|5512988477862|Bevilacqua|Lavale|5512978123366|Vinte e Nove|CM Estética|5547992454595|Casemiro de Abreu|Matheus Philipe|Felipe Henrique|Danielly Crepaldi|LV Detalhamentos|5512988255057|Maria Francisca Fróes|BB Estética|5512996310291|Antonio Batalha|Claudia Batalha|Janderson Claus|Fabinho|fabinho|5512988480303|Plínio Marcos|Invictos|invictos|5512997916232|Leonor de Almeida|Caroline Faria|maria Queiroz|Aquarius Estética|5512996508346|João Batista de Souza Soares|Wesley Santos|Rafael Bianchi|Eduardo Marins|Familia[’']s Car|familiascar|5512974030369|18019570539781968358|Lava\+|5512981736551|Campos Elíseos|Fernanda Prado|Júlia Fonseca Dutra|Rua Cedro|JW Estética|5512982908109|Benedito Osvaldo|Edivan Da Silva Costa|Lucas Dias|MARLON E MARCELO|Vonixx|V80|Jardim das Indústrias|Paulo Emílio|Harrison de Faria/.test(html),'Vazamento de dados do cliente original');
  const {document:d}=parseHTML(html);
  assert.equal(d.querySelectorAll('h1').length,1);
  assert.equal(d.querySelectorAll('.hero__titulo-linha').length,2);
  assert.equal(d.querySelectorAll('.pacote').length,3);
  assert.equal(d.querySelectorAll('.faq__item').length,6);
  assert.equal(d.querySelectorAll('.passo').length,4);
  assert.equal(d.querySelector('#depoimentos')!==null,config.avaliacoes.length>0);
  assert.equal(d.querySelector('.marca__logo').getAttribute('src'),'img/logo-cliente.png');
  const ids=new Set([...d.querySelectorAll('[id]')].map(e=>e.id));
  for(const a of d.querySelectorAll('a[href^="#"]')) assert(ids.has(a.getAttribute('href').slice(1)),`Âncora quebrada: ${a.outerHTML}`);
  const img=await sharp('.checks/output/img/compartilhamento.png').metadata();
  assert.equal(img.width,1200);assert.equal(img.height,630);
  return d;
}
try {
  await run(base);
  const cliente=structuredClone(base);
  Object.assign(cliente,{modo:'publicado',nome:'Studio Teste & Cuidado',cidade:'Campinas',uf:'SP',endereco:'Rua de Teste, 100',whatsapp:'5511999999999',siteUrl:'https://cliente-exemplo.vercel.app',logo:'assets-cliente/logo-teste.png',fontes:[{url:'https://www.google.com/maps',consultadoEm:'2026-11-18'}]});
  cliente.confirmado=Object.fromEntries(Object.keys(cliente.confirmado).map(k=>[k,true]));
  cliente.paleta.acento='#3468ce';
  await fs.copyFile('.checks/output/img/logo-cliente.png','assets-cliente/logo-teste.png');
  const d=await run(cliente);
  assert.equal(d.querySelector('meta[property="og:image"]').getAttribute('content'),'https://cliente-exemplo.vercel.app/img/compartilhamento.png');
  assert.equal(d.querySelector('meta[name="robots"]').content,'index,follow');
  assert(d.title.includes('Studio Teste & Cuidado'));
  assert((await fs.readFile('.checks/output/css/cliente.css','utf8')).includes('--acento:#3468ce'));
  const js=await fs.readFile('.checks/output/js/main.js','utf8');
  assert(js.includes('5511999999999'));assert(!js.includes('5512974030369'));
  cliente.confirmado.contato=false;await run(cliente,false);
  cliente.confirmado.contato=true;cliente.notaGoogle=4.8;cliente.googleUrl='https://www.google.com/maps?cid=123';
  cliente.avaliacoes=[{nome:'Pessoa Exemplo',texto:'Texto de teste, não publicar',nota:4,fonte:cliente.googleUrl}];
  const reviews=await run(cliente);assert.equal(reviews.querySelectorAll('.depo').length,1);
  cliente.pacotes[0].herda=2;await run(cliente,false);
  console.log('OK: geração de dois clientes, isolamento de dados, identidade, contatos, OG, avaliações opcionais, âncoras e bloqueios de publicação');
} finally {
  await fs.rm(path.join(root,'assets-cliente/logo-teste.png'),{force:true});
  assert(dir===path.join(root,'.checks'));await fs.rm(dir,{recursive:true,force:true});
}

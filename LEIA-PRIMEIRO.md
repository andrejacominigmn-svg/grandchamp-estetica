# Template Estética Cinematográfica

Cópia independente do projeto aprovado. A base mantém layout, design system, transformações da hero, galeria, linha do tempo, gestos e responsividade. Não está conectada ao repositório da Familia’s Car.

H1 padrão: **Seu carro merece cuidado de verdade**. CTA: **Pedir orçamento**.

## Para o próximo cliente

Duplique esta pasta, dê o nome do cliente à cópia e use BRIEFING-NOVO-CLIENTE.md. Você pode trazer só o link do Google, a logo e o WhatsApp confirmado; completamos os dados verificáveis juntos. Não é necessário refazer a página. O catálogo depende do que a empresa realmente oferece.

O arquivo config/cliente.json concentra a personalização. Não altere nome, telefone ou endereço espalhados nos arquivos. Os arquivos em source são a base visual. O gerador atualiza os componentes e entrega tudo pronto em dist, inclusive logo normalizada, favicon e imagem OG de 1200 × 630.

Com Node 20 ou superior:

```powershell
npm ci
npm run build
npm run check
npm run preview
```

Abra http://127.0.0.1:8801. O comando de prévia deve continuar em execução. O build cria o site estático; a Vercel não precisa de servidor Node para servir as páginas.

## Modos

- `modelo`: conteúdo de demonstração, sem contatos ativos e sem indexação. Não enviar ao prospect como se fosse a empresa.
- `apresentacao`: identidade e dados reais, `noindex`, sem faixa visual de proposta. Use para mostrar o trabalho ao prospect em uma URL própria. Não é canal oficial da empresa até sua aprovação.
- `publicado`: versão definitiva, com sitemap e dados estruturados. Exige contato, endereço, URL, logo, fontes e confirmações dos serviços e imagens.

Campos opcionais: notaGoogle `null` não mostra nota; avaliacoes `[]` omite depoimentos; preco `null` mostra sob consulta; redes vazias não aparecem. A numeração das seções se ajusta. A base preserva três pacotes, quatro etapas e seis perguntas; cada item é editável. `herda: 0` inclui a base do primeiro pacote e permite listar só diferenciais; use `null` se os pacotes não forem cumulativos. Não use “mais escolhido” sem confirmação.

`logo`: caminho local, por exemplo `assets-cliente/logo.png`. Use PNG transparente, SVG confiável ou WebP com transparência. O build redimensiona sem distorcer; ele não redesenha a marca nem remove fundo automaticamente.

`mapaEmbed`: somente o endereço https do iframe em Google Maps → Compartilhar → Incorporar um mapa. Não colar o HTML completo. `googleUrl` é o link público para o perfil/avaliações. URLs e telefones são validados.

`siteUrl`: URL HTTPS da Vercel ou domínio final do próprio cliente. Ela alimenta canonical, OG e sitemap. Troque ao conectar o domínio; execute o build novamente. O cartão usa a logo, cores e textos desse cliente, nunca a arte da Familia’s Car.

`fontes`: registre objetos como `{ "url": "https://www.google.com/maps/...", "consultadoEm": "AAAA-MM-DD", "dados": "nome, endereço, horários" }`. Confirme WhatsApp e catálogo com a empresa. Informação não encontrada não deve ser inventada.

As fotos padrão são ilustrativas. O par sujo/limpo e as animações são preservados. Para usar fotos reais, substitua os ativos correspondentes com o mesmo enquadramento e revise a descrição; não transforme imagens ilustrativas em supostos resultados da empresa.

## GitHub e Vercel

Recomendação: um repositório **privado por cliente** e um projeto Vercel por cliente. Não é obrigatório, mas evita misturar domínios, informações, acessos e atualizações. O modelo fica em uma pasta/repositório privado separado. Não faça um único projeto Vercel alternar entre clientes.

1. Duplique a pasta para o cliente, excluindo node_modules, dist e .git.
2. Preencha o briefing e config/cliente.json; gere e confira a prévia.
3. Crie um repositório privado, por exemplo `site-estetica-nome-cidade`. Envie código, config, assets-cliente, source, scripts, package.json, package-lock.json e vercel.json. .gitignore já exclui dependências e arquivos gerados. Não enviar a pasta do projeto de outro cliente.
4. Na Vercel, escolha Add New → Project → repositório do cliente. A configuração já define `npm ci`, `npm run build` e saída `dist`.
5. Copie a URL gerada para siteUrl e envie a configuração atualizada. A nova implantação terá o cartão de WhatsApp com URL absoluta correta. Use esse link para apresentar e negociar; manter modo apresentacao até aprovação.
6. Aprovado o site, confirme os dados, mude para publicado, conecte o domínio e atualize siteUrl. Idealmente o cliente deve controlar o domínio. Um projeto novo não interfere nos demais.

Você pode usar “Use this template” do GitHub com um repositório privado de base, ou simplesmente copiar a pasta e criar um repo novo. Não precisa criar manualmente todos os arquivos de novo. Mantenha o modelo sem contatos de clientes e sem remote herdado. Custos e termos de hospedagem variam; confira o plano Vercel adequado ao uso comercial.

## O que sempre conferir

O build e os testes detectam vazamento de dados antigos, âncoras quebradas e campos essenciais ausentes. Antes de enviar: veja celular e desktop, abra o mapa, confira o número real dos links e envie uma mensagem de teste somente com autorização. Revise a logo e o corte das imagens. Conteúdo real pode ter comprimentos diferentes; nenhuma automação garante ausência absoluta de ajustes visuais.

Licença e créditos estão preservados. A licença da base permite adaptação para clientes finais, mas não sua revenda como template redistribuível. Mantenha o modelo para seu processo interno e entregue os sites dos clientes.

Para duplicar sem trazer Git nem dependencias: .\Novo-Cliente.ps1 -Nome nome-da-estetica-cidade. A pasta site-nome-da-estetica-cidade sera criada ao lado do template, sem sobrescrever uma pasta existente.

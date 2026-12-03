# Personalização de clientes

Este é o modelo reutilizável. O site original da Familia’s Car não deve ser alterado.

- Comece por LEIA-PRIMEIRO.md e config/cliente.json. O conteúdo final é gerado no build, não por JavaScript no navegador.
- Crie uma cópia independente por cliente antes de trabalhar. Não configure o repositório original como remoto.
- Preserve o design, a hero com duas linhas, a transformação sujo/limpo, os tempos desktop/mobile, a linha do tempo, a galeria e os gestos. Ajustes visuais devem ficar no arquivo de cliente. Não reestilize toda a base.
- Nome, cores, contatos, endereço, serviços, pacotes, FAQ, nota e avaliações ficam exclusivamente em config/cliente.json. Logos ficam em assets-cliente/.
- Consulte somente informações públicas pertinentes à empresa e dados fornecidos. Registre URL e data em fontes. Nunca invente avaliações, anos de experiência, quantidade de carros, nota, garantias, preços ou produtos usados.
- Não considere telefone do Google automaticamente WhatsApp. Confirme ou mantenha inativo até confirmar.
- Os serviços e pacotes do JSON inicial são exemplos de estrutura, não ofertas de uma empresa real. Substitua e confirme antes da publicação indexável.
- Sem avaliações verificadas, omita a seção. Sem nota verificada, omita a nota. Sem preço confirmado, use null (sob consulta). Não mantenha alegações do cliente de origem.
- Sem logo transparente, prepare uma versão adequada mantendo a marca reconhecível. Não invente uma marca. A geração normaliza o tamanho, mas não remove fundo de fotografia automaticamente.
- Fotos padrão são ilustrativas; não apresentá-las como portfólio do cliente. Conserve o aviso. Mantenha o par de imagens hero alinhado ao substituir.
- Há três modos: modelo, apresentacao (proposta noindex) e publicado. O site público indexável exige confirmações. Não remova essas validações para apressar a entrega.
- Execute npm ci, npm run build, npm run check. Confira mobile 390 px, desktop 1280 px, formulário, destinos dos botões, mapa e OG. Gere dist novamente depois de qualquer alteração.
- Não edite dist como fonte e não publique node_modules, .git, credenciais ou dados de outro cliente.
- Compartilhamento exige siteUrl preenchido com a URL do próprio cliente. O PNG OG e os metadados são gerados automaticamente a cada build.
- Preserve LICENCA.txt, CREDITOS.txt e as atribuições técnicas. Uso para clientes finais permitido; não disponibilizar o template como produto para revenda.
- GitHub/Vercel: um repositório privado e um projeto por cliente. Só publicar/alterar remotos se autorizado pelo usuário. Conferir o remoto antes de cada envio.

- Nunca adicionar faixa, banner ou aviso visual de modelo/apresentação no header ou na página. Esta preferência do usuário vale para todos os próximos clientes. Manter noindex nos modos de proposta, sem aviso visível.

- Hero: o destaque do H1 começa branco, herda a cor da linha durante a varredura e só assume a cor da marca após titulo--lavado. Nunca antecipar a cor com uma regra global em h1 em. Preservar também ao duplicar para próximos clientes.

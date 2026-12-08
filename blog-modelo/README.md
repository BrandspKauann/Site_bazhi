# Reportagens do Blog Bazhi
Duplique a reportagem em public/blog/<slug>/index.html e use a mesma folha de estilos. Atualize o título, a descrição, a URL canônica, os metadados sociais e o JSON-LD BlogPosting. O catálogo e o sitemap são gerados por npm run build. Use a data de publicação em datePublished e a duração no formato PT3M.

Cada pauta tem uma fotografia editorial panorâmica de 2048 × 768 px, sem texto nem marca. Coloque a ação à direita e deixe a esquerda escura. Salve o PNG original em blog-modelo/capas/ com o nome do slug. O build cria a capa em public/assets/blog/<slug>.webp e a miniatura da prévia. Aponte para o WebP e use a mesma foto na capa, no JSON-LD e nos metadados sociais. O catálogo exibe essa imagem automaticamente.

Preserve título com trecho amarelo em HTML, autoria, tempo de leitura, faixa tricolor, quatro seções com sumário vinculado, dois destaques, grifos verdes, quadro final, três leituras complementares e diagnóstico. Identifique qualquer simulação. Revise os links e a leitura em 1440 e 390 px.

Logo abaixo do quadro prático, ainda na coluna de leitura e antes de “Continue a leitura”, encerre cada reportagem com uma chamada ligada ao assunto e o botão “Receber diagnóstico grátis”. O build aplica o botão do formulário do site ou insere a seção padrão quando ela estiver ausente.

## Intenção de busca e links no corpo

Cada reportagem deve responder a uma dúvida real do responsável pela compra: custo, substituição de assinaturas, etapas do projeto, integração ou autonomia após a entrega. Use “desenvolvimento de software” para descrever o processo, “software sob medida” para a solução e as expressões “empresa de software” ou “empresa de desenvolvimento de software” quando o leitor estiver avaliando um fornecedor. Escolha o vocabulário que ajude naquele ponto da leitura; pauta editorial não exige repetir as quatro expressões.

Quando houver um próximo passo pertinente, inclua no parágrafo um link HTML com texto que explique o destino: /solucoes/ para exemplos de funções, /economia/ para critérios de custo e /como-funciona/ para diagnóstico, construção e entrega. Consulte o acervo antes de criar uma pauta para que ela complemente os artigos publicados. Preserve o assunto específico do H1, a leitura em celular e o diagnóstico logo abaixo do texto.

## Títulos comerciais

Use até 55 caracteres contando espaços e pontuação. Parta de uma dor de quem compra e indique uma decisão ou benefício que a reportagem realmente explica. Exemplo: “Cansado de pagar CRM por usuário? Tenha o seu.” Use o mesmo título no H1, no `og:title` e no `headline` de BlogPosting. O build usa o `headline` no título da página e nos cards, sem acrescentar o nome da marca. Ao renomear um artigo, atualize também as chamadas de leituras relacionadas.

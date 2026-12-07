# Reportagens do Blog Bazhi
Duplique a reportagem em public/blog/<slug>/index.html e use a mesma folha de estilos. Atualize o título, a descrição, a URL canônica, os metadados sociais e o JSON-LD BlogPosting. O catálogo e o sitemap são gerados por npm run build. Use a data de publicação em datePublished e a duração no formato PT3M.

Cada pauta tem uma fotografia editorial panorâmica de 2048 × 768 px, sem texto nem marca. Coloque a ação à direita e deixe a esquerda escura. Salve o PNG original em blog-modelo/capas/ com o nome do slug. O build cria a capa em public/assets/blog/<slug>.webp e a miniatura da prévia. Aponte para o WebP e use a mesma foto na capa, no JSON-LD e nos metadados sociais. O catálogo exibe essa imagem automaticamente.

Preserve título com trecho amarelo em HTML, autoria, tempo de leitura, faixa tricolor, quatro seções com sumário vinculado, dois destaques, grifos verdes, quadro final, três leituras complementares e diagnóstico. Identifique qualquer simulação. Revise os links e a leitura em 1440 e 390 px.

Logo abaixo do quadro prático, ainda na coluna de leitura e antes de “Continue a leitura”, encerre cada reportagem com uma chamada ligada ao assunto e o botão “Receber diagnóstico grátis”. O build aplica o botão do formulário do site ou insere a seção padrão quando ela estiver ausente.

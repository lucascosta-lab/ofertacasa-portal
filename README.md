# Portal de Ofertas (Engenharia Reversa + Clone Amazon)

Este projeto foi construído a partir da engenharia reversa do portal [promocaoai.com](https://promocaoai.com/), reproduzindo sua arquitetura de alto contraste, histórico de preços, busca universal com fallback de afiliado e montador de PC — adaptado para trabalhar 100% com links de afiliado da **Amazon Brasil**.

## Como o site original funciona (Engenharia Reversa)

1. **Arquitetura e Stack**:
   - Aplicação HTML Server-Side Rendered (SSR) enxuta, sem frameworks pesados (React/Next/WordPress), usando a fonte `Archivo`, variáveis CSS e JavaScript vanilla.
   - Identidade visual editorial/etiqueta de preço: amarelo `#FFD60A`, preto `#111111`, bordas sólidas de `2px`, sem cantos arredondados (`border-radius: 0`).
2. **Catálogo + Busca Universal (o segredo da "geladeira")**:
   - O site mantém um catálogo monitorado de produtos de PC/informática com histórico de preços (régua de preço, gráfico SVG de degraus e tabela expansível).
   - Quando alguém busca algo fora do catálogo (como `"geladeira"`), o site não mostra "vazio": ele aciona uma busca em parceiros e exibe um botão direto para a busca da **Amazon** com a tag de afiliado (`https://www.amazon.com.br/s?k=geladeira&tag=ofertasgamers-20`).
   - Assim, qualquer compra feita na Amazon após o clique no portal gera comissão de afiliado (inclusive geladeiras, eletrodomésticos, livros, etc.).

## Como configurar o seu portal

1. Abra o arquivo [config.js](file:///C:/Users/admin/.gemini/antigravity/scratch/portal-ofertas/config.js) e substitua `amazonTag: "seutag-20"` pelo seu ID de Associado da Amazon Brasil.
2. Você também pode configurar a tag e adicionar novos produtos (por ASIN e URL de imagem da Amazon) diretamente pela tela **Configurar Tag** (`#/admin`) no próprio navegador.
3. Para publicar online, basta subir esta pasta (`index.html`, `styles.css`, `config.js`, `data.js`, `app.js`) em qualquer hospedagem estática (Hostinger, Vercel, Netlify, GitHub Pages ou Cloudflare Pages).

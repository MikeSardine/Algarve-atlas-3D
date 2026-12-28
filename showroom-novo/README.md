# Showroom 3D

Site estático, sem compilação: basta servir a pasta (GitHub Pages ou `python3 -m http.server`).

- `index.html`: o que o comprador vê. `studio.html`: conteúdo real de cada casa (fotografias para 3D, 360º, planta, visita fotográfica).
- `js/project.js`: os dados do empreendimento. É o ficheiro que muda por cliente: casas, preços, estados, plantas, `models` (GLB por bloco) e `media` (conteúdo real por casa).
- Testes: `node tests/dados.mjs` e `node tests/browser.mjs 1` a `5` (precisa do Playwright).
- Qualidade: `?q=ultra`, `high`, `balanced` ou `performance`. Sem o parâmetro, escolhe sozinho.
- Medir num aparelho: abrir com `?medir` (exterior) ou `?medir=casa` (interior). Mostra o tempo até à primeira imagem e os fotogramas por segundo.

## Sala de demonstração

É uma página à parte, com motor próprio, e abre por cima do showroom. Está em `/sala/`, na raiz do site, e liga-se com `sala:'../sala/'` em `js/project.js`. A sala é fictícia e a página di-lo. Com `sala` vazio, o botão não aparece.

## Publicar conteúdo real de uma casa

1. No estúdio, escolher a casa, juntar o conteúdo e carregar em "Exportar pacote".
2. Descompactar em `media/A-3.2/`.
3. Em `js/project.js`, escrever `media:{'A-3.2':'media/A-3.2/'}`.

O estúdio guarda tudo no navegador de quem o usa. Não há contas nem servidor: o modo promotor serve para demonstração e as alterações não chegam a outros visitantes. Não guardar aqui dados pessoais nem chaves; o repositório é público.

## Limites conhecidos

- Os interiores 3D são ilustrativos, criados a partir das plantas. A ficha di-lo.
- A reconstrução por fotografias processa-se fora do site; o estúdio avalia as fotografias e abre o resultado.

# Apresentações de imóveis

Página do comprador em `index.html`, estúdio do agente em `estudio/`. Sem compilação: são ficheiros estáticos com caminhos relativos, por isso funciona no GitHub Pages dentro de `/Algarve-atlas-3D/imoveis/`.

| Endereço | O que abre |
|---|---|
| `./` | Imóvel fictício de demonstração (`p/exemplo/imovel.json`) |
| `./?p=<nome>` | Imóvel publicado em `p/<nome>/`, ou no servidor quando está ligado |
| `./?rascunho=<id>` | Pré-visualização de um rascunho, só no browser que o criou |
| `./estudio/` | Criar e editar imóveis |

## Onde ficam os dados

Os rascunhos ficam no IndexedDB do browser do agente. Não são publicados nem passam para outro aparelho. A publicação só existe quando `js/config.js` tem o endereço e a chave pública de um projeto Supabase. Nunca se colocam chaves privadas nesta pasta. O agente entra com email e palavra-passe; as contas são criadas no painel do Supabase e associadas a uma imobiliária. `analiseIA` só passa a `true` com a função de IA instalada.

## Níveis do modelo 3D

| Origem | O que a página diz ao comprador |
|---|---|
| Sem planta | Volume ilustrativo |
| Planta desenhada ou lida no estúdio | Modelo feito a partir da planta, sem mobília |
| GLB de um arquiteto | Modelo de arquitetura |
| GLB feito com imagens do imóvel | Reconstrução de imagens reais |

"Digitalizar imóvel" guarda as fotografias por divisão e cria um ZIP para COLMAP ou Nerfstudio. A reconstrução corre fora do browser.

## Código

- `js/pagina.js`: página do comprador. `js/estudio.js`: os cinco passos.
- `js/mobilar.js` decide onde fica cada móvel a partir da planta (sem DOM, com testes) e `js/mobilia.js` constrói as peças. São uma sugestão ilustrativa e a página di-lo. Modelos e texturas em `modelos/` são da Poly Haven (CC0): ceramic_vase_01, modern_arm_chair_01, modern_ceiling_lamp_01, modern_coffee_table_01, potted_plant_01, 02 e 04, wooden_bowl_01, outdoor_table_chair_set_01, rough_linen, oak_veneer_01, marble_01. Vieram de cópias no GitHub, simplificados e comprimidos.
- O separador "Sala realista" aparece com `"sala": true` no `imovel.json` e abre a pasta `../sala/`.
- `renders` no `imovel.json` (mesma forma das `fotos`): imagens geradas em Blender a partir da planta. Têm secção própria, separada das fotografias, e a página diz que são ilustrativas. Fazem-se com `blender/`, ver o README dessa pasta.
- `js/mapa3d.js`: mapa 3D da zona (MapLibre e OpenFreeMap, sem chave), com relevo e edifícios de dados abertos. Se não abrir, a página mostra o mapa plano. Os tempos são estimados pela distância (`tempos` em `js/dados.js`).
- `js/credito.js`: simulador de crédito para o comprador. Só aparece com `"credito": true`. É indicativo e não inclui impostos.
- Línguas: português e inglês sempre; espanhol e francês quando a ficha tem o título nessa língua. O teste confirma que as quatro têm os mesmos textos.
- Vários pisos: cada divisão e cada vão da planta pode ter `piso` (em falta é o 0), nas mesmas coordenadas. Divisões do tipo `escadas` ligam pisos seguidos. As escadas não são desenhadas, só assinaladas, e no estúdio a imagem de fundo é só do piso 0.
- `js/planta.js` e `js/solar.js`: geometria e posição do sol, sem DOM. `js/modelo3d.js`: a cena 3D, substituível (`vista`, `sol`, `destruir`).
- `js/fotos.js`, `js/importar.js`, `js/planta-detetar.js`: análise feita no próprio browser, sem IA.
- `vendor/`: three.js 0.188 e o seu sombreado de proximidade (`ao.js`), MapLibre GL, Leaflet, qrcode-generator, PDF.js e fflate alojados aqui, para a página não depender de servidores de terceiros.

Testes: `npm test` nesta pasta. Para ver localmente: `python3 -m http.server` e abrir a pasta no browser.

O mapa 3D usa o OpenFreeMap e o relevo da Tilezen, sem garantia de serviço. Mapas planos e moradas usam o OpenStreetMap (blocos, Nominatim e Overpass), que tem limites de utilização. Com muito tráfego, trocar por um fornecedor pago.

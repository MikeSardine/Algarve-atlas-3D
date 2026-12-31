# Imagens de um imóvel em Blender

Transforma a planta de `p/<nome>/imovel.json` em imagens com luz e sombras calculadas. Usa a mesma maquete e a mesma mobília da página. Sem custo: o Blender corre no processador, sem conta nem placa gráfica.

```
python3.13 -m venv v && v/bin/pip install bpy==5.3.1 pillow
npm i --no-save three@0.188 playwright
node exportar.mjs exemplo casa.glb
v/bin/python fotografar.py casa.glb ../p/exemplo/maquete maquete,sala,cozinha,quarto1,terraco 1600 56
```

Os nomes das vistas são `maquete` (a casa sem teto) e os `id` das divisões da planta. Sem lista, faz todas. Numa casa com vários pisos, o número do piso vai no fim do `exportar.mjs` e cada piso faz-se à parte. Cada imagem demora alguns minutos num computador normal. Depois juntam-se a `renders` no `imovel.json`; a página mostra cinco em mosaico, ou só a primeira quando há menos.

A mobília, os materiais e a envolvente são inventados. Por isso estas imagens nunca entram em `fotos`.

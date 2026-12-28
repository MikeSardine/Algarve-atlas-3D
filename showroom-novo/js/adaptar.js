// Resolução adaptativa. Recebe a duração de 24 imagens seguidas em movimento (ms) e devolve a nova escala.
// Usa a mediana: um soluço de carregamento não é falta de capacidade.
// O iPhone em poupança de energia fixa 30 imagens/s (33 ms). Como um aparelho no limite dá o mesmo valor,
// experimenta-se subir e, se piorar, volta-se atrás e não se insiste.
export function adaptador(min=.55){let s=1,max=1,lento=0,bom=0,subiu=false;return{get escala(){return s},medir(dt){const m=[...dt].sort((a,b)=>a-b)[dt.length>>1];
  if(m>36){bom=0;if(s>min&&++lento>1){lento=0;if(subiu)max=s=s/1.08;else s=Math.max(min,s*.85);subiu=false}}
  else{lento=0;if((m<18.5||m>32&&m<34.5)&&s<max){if(++bom>5){bom=0;s=Math.min(max,s*1.08);subiu=true}}else{bom=0;if(s>=max)subiu=false}}
  return s}}}

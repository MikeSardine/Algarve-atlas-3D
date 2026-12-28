// Textos da página do comprador. O estúdio do agente é só em português.
const PT = {
  tipos: { sala: 'Sala', cozinha: 'Cozinha', suite: 'Suíte', quarto: 'Quarto', wc: 'Casa de banho', hall: 'Entrada', corredor: 'Corredor', escritorio: 'Escritório', lavandaria: 'Lavandaria', despensa: 'Despensa', garagem: 'Garagem', varanda: 'Varanda', terraco: 'Terraço', jardim: 'Jardim', piscina: 'Piscina', fachada: 'Fachada', vista: 'Vista', outro: 'Outras fotografias' },
  rumos: ['norte', 'nordeste', 'nascente', 'sudeste', 'sul', 'sudoeste', 'poente', 'noroeste'], pontos: ['N', 'E', 'S', 'O'],
  meses: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  outra: 'English', partilhar: 'Partilhar', copiado: 'Ligação copiada', soLocal: 'Este rascunho só existe neste browser. Publique-o para ter uma ligação que possa enviar.',
  explorar: 'Explorar imóvel', visita: 'Visita virtual', saltar: 'Saltar para o conteúdo',
  quartos: 'Quartos', banhos: 'Casas de banho', area: 'Área útil', areaB: 'Área bruta', areaE: 'Área exterior', estac: 'Estacionamento', piso: 'Piso', rc: 'R/C', pisos: 'Pisos', energia: 'Classe energética', curso: 'Em curso', m2: 'Por metro quadrado', lugares: n => n === 1 ? '1 lugar' : n + ' lugares',
  tFotos: 'Fotografias', tPano: 'Visita 360º', tVideo: 'Vídeo', t3d: 'Modelo 3D', tPlanta: 'Planta', tSol: 'Sol', tLocal: 'Localização', expH: 'Percorra a casa',
  descH: 'A casa', orig: 'Texto disponível só em português.', carac: { pool: 'Piscina', garden: 'Jardim', lift: 'Elevador', ac: 'Ar condicionado', balconies: 'Varandas', terraces: 'Terraços', year: 'Ano de construção', state: 'Estado' },
  estados: { novo: 'Novo', renovado: 'Renovado', bom: 'Bom estado', recuperar: 'Para recuperar' },
  galH: 'Fotografias', todas: n => `Ver as ${n} fotografias`, foto: (i, n) => `Fotografia ${i} de ${n}`, fechar: 'Fechar', ant: 'Anterior', seg: 'Seguinte', seguir: 'Seguir para', ecra: 'Ecrã completo',
  planH: 'A planta', planP: 'Escolha uma divisão para ver as fotografias e as medidas.', dims: 'Medidas', janelas: 'Janelas viradas a', semFoto: 'Ainda não há fotografias desta divisão.', aprox: 'Medidas aproximadas, tiradas da planta fornecida pelo agente.',
  solH: 'O sol ao longo do dia', solMes: 'Mês', solHora: 'Hora', solDia: 'Ver o dia', solParar: 'Parar', solQuadro: 'Quando há sol direto', solAno: 'O ano inteiro', solNascer: (a, b) => `Nasce às ${a} e põe-se às ${b}`, verao: 'Verão', inverno: 'Inverno', noite: 'sem sol',
  solNota: 'Cálculo para um dia sem nuvens, pela posição do sol e pela orientação indicada. Não conta com prédios, árvores ou relevo à volta.', solSemRumo: 'A orientação do imóvel não foi indicada, por isso só mostramos o percurso do sol neste local.', solAprox: 'Localização calculada pelo distrito.', solVer: 'Ver as sombras no modelo 3D', solFrente: 'Frente', solTras: 'Traseiras', solEsq: 'Lado esquerdo', solDir: 'Lado direito', solHoras: n => `${n} h`, solMapa: d => `${d}: sol direto por mês e hora`,
  fr: { todo: q => `${q} com sol direto durante quase todo o dia.`, manha: q => `${q} com sol direto de manhã.`, tarde: q => `${q} com sol direto à tarde.`, meio: q => `${q} com sol direto a meio do dia.`, manhaTarde: q => `${q} com sol direto de manhã e à tarde.`, nenhum: q => `${q} sem sol direto.` }, frMes: m => `Em ${m}`,
  locH: 'Onde fica', mapa: 'Mostrar o mapa', mapaNota: 'O mapa é carregado do OpenStreetMap.', zona: 'A zona assinalada é aproximada.', perto: 'Aqui perto', linha: 'Distâncias em linha reta.', falhaMapa: 'O mapa não abriu. A localização indicada é esta:',
  conH: 'Fale com o consultor', conP: 'Peça mais informações ou combine uma visita.', wa: 'Abrir no WhatsApp', mail: 'Enviar email', copiar: 'Copiar mensagem', copiou: 'Mensagem copiada', semCont: 'O contacto direto ainda não está disponível. Copie a mensagem e responda por onde recebeu esta página.', msgRot: 'A sua mensagem',
  msg: (t, l, p) => `Olá, tenho interesse em "${t}", em ${l} (${p}). Podemos marcar uma visita?`,
  niveis: { ilustrativo: 'Modelo ilustrativo, não reproduz a geometria do imóvel.', planta: 'Modelo feito a partir da planta. Sem mobília; materiais e envolvente são simplificados.', fotos: 'Visita fotográfica.', pano: 'Visita panorâmica com imagens 360º.', real: 'Reconstrução tridimensional a partir de imagens do imóvel.', arquitetura: 'Modelo de arquitetura fornecido pelo agente.' },
  vistas: { exterior: 'Exterior', aerea: 'Aérea', semteto: 'Sem teto', topo: 'De cima', interior: 'Interior', varanda: 'Terraço', andar: 'Percorrer', cinema: 'Filme' }, andarDica: 'Arraste para olhar. Toque no chão para avançar.', orbDica: 'Arraste para rodar.', carregar3d: 'A preparar o modelo', falha3d: 'O modelo 3D não está disponível neste dispositivo. Veja as fotografias.',
  exemplo: 'Imóvel fictício, criado para demonstração.', criar: 'Criar a página do meu imóvel', ami: 'Licença AMI', creditos: 'Créditos das fotografias', nav: { fotos: 'Fotos', explorar: 'Visita', planta: 'Planta', sol: 'Sol', contacto: 'Contacto' },
  erroH: 'Esta página não está disponível', erroP: 'A ligação pode estar incompleta ou o imóvel pode já não estar no mercado. Confirme com o agente que lha enviou.', certificado: 'Ver o certificado energético', panoDica: 'Arraste para olhar à volta.', irPara: d => `Ir para ${d}`,
};
const EN = {
  tipos: { sala: 'Living room', cozinha: 'Kitchen', suite: 'Master suite', quarto: 'Bedroom', wc: 'Bathroom', hall: 'Entrance', corredor: 'Hallway', escritorio: 'Study', lavandaria: 'Laundry', despensa: 'Pantry', garagem: 'Garage', varanda: 'Balcony', terraco: 'Terrace', jardim: 'Garden', piscina: 'Pool', fachada: 'Facade', vista: 'View', outro: 'More photographs' },
  rumos: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], pontos: ['N', 'E', 'S', 'W'],
  meses: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  outra: 'Português', partilhar: 'Share', copiado: 'Link copied', soLocal: 'This draft only exists in this browser. Publish it to get a link you can send.',
  explorar: 'Explore the home', visita: 'Virtual visit', saltar: 'Skip to content',
  quartos: 'Bedrooms', banhos: 'Bathrooms', area: 'Usable area', areaB: 'Gross area', areaE: 'Outdoor area', estac: 'Parking', piso: 'Floor', rc: 'Ground', pisos: 'Storeys', energia: 'Energy rating', curso: 'In progress', m2: 'Per square metre', lugares: n => n === 1 ? '1 space' : n + ' spaces',
  tFotos: 'Photographs', tPano: '360º visit', tVideo: 'Video', t3d: '3D model', tPlanta: 'Floor plan', tSol: 'Sun', tLocal: 'Location', expH: 'Walk through the home',
  descH: 'The home', orig: 'Text available in Portuguese only.', carac: { pool: 'Pool', garden: 'Garden', lift: 'Lift', ac: 'Air conditioning', balconies: 'Balconies', terraces: 'Terraces', year: 'Year built', state: 'Condition' },
  estados: { novo: 'New', renovado: 'Renovated', bom: 'Good condition', recuperar: 'To renovate' },
  galH: 'Photographs', todas: n => `See all ${n} photographs`, foto: (i, n) => `Photograph ${i} of ${n}`, fechar: 'Close', ant: 'Previous', seg: 'Next', seguir: 'Continue to', ecra: 'Full screen',
  planH: 'The floor plan', planP: 'Choose a room to see its photographs and size.', dims: 'Size', janelas: 'Windows facing', semFoto: 'There are no photographs of this room yet.', aprox: 'Approximate sizes, taken from the plan supplied by the agent.',
  solH: 'The sun through the day', solMes: 'Month', solHora: 'Time', solDia: 'Play the day', solParar: 'Stop', solQuadro: 'When there is direct sun', solAno: 'The whole year', solNascer: (a, b) => `Rises at ${a} and sets at ${b}`, verao: 'Summer', inverno: 'Winter', noite: 'no sun',
  solNota: 'Calculated for a cloudless day from the sun position and the stated orientation. Nearby buildings, trees and hills are not counted.', solSemRumo: 'The orientation of this home was not given, so we only show the path of the sun at this place.', solAprox: 'Location taken from the district.', solVer: 'See the shadows on the 3D model', solFrente: 'Front', solTras: 'Back', solEsq: 'Left side', solDir: 'Right side', solHoras: n => `${n} h`, solMapa: d => `${d}: direct sun by month and time`,
  fr: { todo: q => `${q}: direct sun for most of the day.`, manha: q => `${q}: direct sun in the morning.`, tarde: q => `${q}: direct sun in the afternoon.`, meio: q => `${q}: direct sun around midday.`, manhaTarde: q => `${q}: direct sun in the morning and afternoon.`, nenhum: q => `${q}: no direct sun.` }, frMes: m => `In ${m}`,
  locH: 'Where it is', mapa: 'Show the map', mapaNota: 'The map is loaded from OpenStreetMap.', zona: 'The marked area is approximate.', perto: 'Nearby', linha: 'Straight-line distances.', falhaMapa: 'The map did not open. The stated location is:',
  conH: 'Talk to the agent', conP: 'Ask for details or arrange a visit.', wa: 'Open in WhatsApp', mail: 'Send email', copiar: 'Copy message', copiou: 'Message copied', semCont: 'Direct contact is not available yet. Copy the message and reply where you received this page.', msgRot: 'Your message',
  msg: (t, l, p) => `Hello, I am interested in "${t}" in ${l} (${p}). Could we arrange a visit?`,
  niveis: { ilustrativo: 'Illustrative model. It does not reproduce the shape of this home.', planta: 'Model built from the floor plan. Unfurnished; materials and surroundings are simplified.', fotos: 'Photographic visit.', pano: 'Panoramic visit with 360º images.', real: 'Three-dimensional reconstruction from images of this home.', arquitetura: 'Architectural model supplied by the agent.' },
  vistas: { exterior: 'Outside', aerea: 'Aerial', semteto: 'Roof off', topo: 'From above', interior: 'Inside', varanda: 'Terrace', andar: 'Walk', cinema: 'Film' }, andarDica: 'Drag to look around. Tap the floor to move.', orbDica: 'Drag to rotate.', carregar3d: 'Preparing the model', falha3d: 'The 3D model is not available on this device. Here are the photographs.',
  exemplo: 'Fictional home, made for demonstration.', criar: 'Make a page for my property', ami: 'AMI licence', creditos: 'Photo credits', nav: { fotos: 'Photos', explorar: 'Visit', planta: 'Plan', sol: 'Sun', contacto: 'Contact' },
  erroH: 'This page is not available', erroP: 'The link may be incomplete, or the home may no longer be on the market. Please check with the agent who sent it.', certificado: 'See the energy certificate', panoDica: 'Drag to look around.', irPara: d => `Go to ${d}`,
};
export const TEXTOS = { pt: PT, en: EN };

// "Quarto 1", "Quarto 2" quando há vários do mesmo tipo; só "Sala" quando há uma.
export function nomeDivisao(div, divisoes, l = 'pt') {
  const T = TEXTOS[l];
  if (div.nome?.[l]) return div.nome[l];
  if (div.nome?.pt) return div.nome.pt;
  const iguais = divisoes.filter(d => d.tipo === div.tipo && !d.nome?.pt);
  return T.tipos[div.tipo] + (iguais.length > 1 ? ' ' + (iguais.indexOf(div) + 1) : '');
}

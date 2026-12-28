const L=['pt','en','fr','es','de'];
// cada linha: chave | pt | en | fr | es | de
const RAW=`all|Todas|All|Tous|Todas|Alle
type|Tipologia|Type|Type|Tipología|Typ
max|Preço até|Price up to|Prix max.|Precio hasta|Preis bis
minA|Área a partir de|Area from|Surface min.|Superficie desde|Fläche ab
st|Estado|Status|Statut|Estado|Status
livre|Disponível|Available|Disponible|Disponible|Verfügbar
reservado|Reservado|Reserved|Réservé|Reservado|Reserviert
vendido|Vendido|Sold|Vendu|Vendido|Verkauft
indisponivel|Indisponível|Unavailable|Indisponible|No disponible|Nicht verfügbar
none|Nenhuma casa com estes filtros.|No homes match these filters.|Aucun logement ne correspond.|Ninguna vivienda con estos filtros.|Keine Wohnung mit diesen Filtern.
clear|Limpar filtros|Clear filters|Effacer les filtres|Limpiar filtros|Filter löschen
filters|Filtros|Filters|Filtres|Filtros|Filter
sort|Ordenar|Sort|Trier|Ordenar|Sortieren
sPrice|Preço|Price|Prix|Precio|Preis
sArea|Área|Area|Surface|Superficie|Fläche
sSun|Horas de sol|Sun hours|Heures de soleil|Horas de sol|Sonnenstunden
home|Empreendimento|Development|Résidence|Promoción|Anlage
ov|Geral|Overview|Général|General|Überblick
homes|Casas|Homes|Logements|Viviendas|Wohnungen
floor|Piso|Floor|Étage|Planta|Etage
ground|Rés-do-chão|Ground floor|Rez-de-chaussée|Planta baja|Erdgeschoss
allFloors|Todos os pisos|All floors|Tous les étages|Todas las plantas|Alle Etagen
area|Área bruta|Gross area|Surface brute|Superficie construida|Bruttofläche
net|Área útil|Usable area|Surface utile|Superficie útil|Nutzfläche
balc|Varanda|Balcony|Balcon|Terraza|Balkon
block|Bloco|Block|Bâtiment|Bloque|Block
beds|Quartos|Bedrooms|Chambres|Dormitorios|Schlafzimmer
baths|Casas de banho|Bathrooms|Salles de bain|Baños|Bäder
m2|Preço por m²|Price per m²|Prix au m²|Precio por m²|Preis pro m²
orient|Orientação|Orientation|Orientation|Orientación|Ausrichtung
energy|Certificado energético|Energy rating|Classe énergétique|Certificado energético|Energieklasse
park|Estacionamento|Parking|Stationnement|Aparcamiento|Stellplätze
stor|Arrecadação|Storage room|Cave|Trastero|Abstellraum
viewT|Vista|View|Vue|Vista|Aussicht
ready|Conclusão prevista|Expected completion|Livraison prévue|Entrega prevista|Fertigstellung
sunT|Sol direto na varanda|Direct sun on the balcony|Soleil direct sur le balcon|Sol directo en la terraza|Direkte Sonne auf dem Balkon
sunN|Simulação indicativa: posição do sol e sombra dos edifícios, no centro da varanda. Não conta árvores nem nuvens e não substitui um estudo solar validado.|Indicative simulation: sun position and building shadows, at the centre of the balcony. It ignores trees and clouds and does not replace a validated solar study.|Simulation indicative : position du soleil et ombre des bâtiments, au centre du balcon. Sans arbres ni nuages ; ne remplace pas une étude solaire validée.|Simulación indicativa: posición del sol y sombra de los edificios, en el centro de la terraza. No incluye árboles ni nubes y no sustituye un estudio solar validado.|Unverbindliche Simulation: Sonnenstand und Gebäudeschatten in der Balkonmitte. Ohne Bäume und Wolken; ersetzt kein geprüftes Sonnengutachten.
facS|Fachada sul|South façade|Façade sud|Fachada sur|Südfassade
facN|Fachada norte|North façade|Façade nord|Fachada norte|Nordfassade
dec|Dezembro|December|Décembre|Diciembre|Dezember
mar|Março|March|Mars|Marzo|März
jun|Junho|June|Juin|Junio|Juni
view|Ver da varanda|View from the balcony|Vue du balcon|Ver desde la terraza|Blick vom Balkon
exit|Sair da varanda|Leave the balcony|Quitter le balcon|Salir de la terraza|Balkon verlassen
enter|Visitar o interior|Tour the interior|Visiter l’intérieur|Visitar el interior|Innenraum besichtigen
leave|Sair da visita|Leave the tour|Quitter la visite|Salir de la visita|Rundgang beenden
walk|Percorrer|Walk|Parcourir|Recorrer|Begehen
doll|Maquete|Dollhouse|Maquette|Maqueta|Puppenhaus
plan|Planta|Floor plan|Plan|Plano|Grundriss
planN|Planta ilustrativa. As áreas úteis são estimadas a partir dela.|Illustrative plan. Usable areas are estimated from it.|Plan illustratif. Les surfaces utiles en sont estimées.|Plano ilustrativo. Las superficies útiles se estiman a partir de él.|Illustrativer Grundriss. Nutzflächen daraus geschätzt.
inN|Interior ilustrativo, criado a partir da planta.|Illustrative interior, generated from the plan.|Intérieur illustratif, généré à partir du plan.|Interior ilustrativo, creado a partir del plano.|Illustrativer Innenraum, aus dem Grundriss erzeugt.
measure|Medir|Measure|Mesurer|Medir|Messen
measureH|Toque em dois pontos|Tap two points|Touchez deux points|Toque dos puntos|Zwei Punkte antippen
furn|Mobiliário|Furniture|Mobilier|Mobiliario|Möbel
finish|Acabamentos|Finishes|Finitions|Acabados|Oberflächen
oak|Carvalho natural|Natural oak|Chêne naturel|Roble natural|Natureiche
walnut|Nogueira|Walnut|Noyer|Nogal|Nussbaum
stoneF|Pedra clara|Light stone|Pierre claire|Piedra clara|Heller Stein
micro|Microcimento|Microcement|Béton ciré|Microcemento|Mikrozement
ceilH|pé-direito|ceiling height|hauteur sous plafond|altura libre|Raumhöhe
floorM|Pavimento|Floor|Sol|Pavimento|Boden
winSun|Sol direto na janela|Direct sun at the window|Soleil direct à la fenêtre|Sol directo en la ventana|Direkte Sonne am Fenster
i_sofa|Sofá|Sofa|Canapé|Sofá|Sofa
i_tv|Móvel e televisão|TV unit|Meuble TV|Mueble de TV|TV-Möbel
i_coffee|Mesa de centro|Coffee table|Table basse|Mesa de centro|Couchtisch
i_arm|Poltrona|Armchair|Fauteuil|Sillón|Sessel
i_lounge|Poltrona|Armchair|Fauteuil|Sillón|Sessel
i_dining|Mesa de jantar|Dining table|Table à manger|Mesa de comedor|Esstisch
i_bed|Cama|Bed|Lit|Cama|Bett
i_ward|Roupeiro|Wardrobe|Armoire|Armario|Kleiderschrank
i_chest|Cómoda|Chest of drawers|Commode|Cómoda|Kommode
i_console|Consola|Console table|Console|Consola|Konsole
i_shelf|Prateleiras|Shelves|Étagères|Estanterías|Regal
i_plant|Planta|Plant|Plante|Planta|Pflanze
i_plant2|Planta|Plant|Plante|Planta|Pflanze
i_vanity|Lavatório|Washbasin|Lavabo|Lavabo|Waschtisch
i_wc|Sanita suspensa|Wall-hung toilet|WC suspendu|Inodoro suspendido|Wand-WC
i_shower|Duche|Shower|Douche|Ducha|Dusche
i_bath|Banheira|Bathtub|Baignoire|Bañera|Badewanne
i_counter|Bancada com lava-loiça e placa|Worktop with sink and hob|Plan de travail avec évier et plaque|Encimera con fregadero y placa|Arbeitsplatte mit Spüle und Kochfeld
i_tall|Forno, micro-ondas e frigorífico|Oven, microwave and fridge|Four, micro-ondes et réfrigérateur|Horno, microondas y frigorífico|Backofen, Mikrowelle und Kühlschrank
i_upper|Armários superiores|Wall cabinets|Meubles hauts|Muebles altos|Oberschränke
i_island|Ilha|Island|Îlot|Isla|Kochinsel
i_floorlamp|Candeeiro de pé|Floor lamp|Lampadaire|Lámpara de pie|Stehlampe
photo|Guardar imagem|Save image|Enregistrer l’image|Guardar imagen|Bild speichern
share|Partilhar ligação|Share link|Partager le lien|Compartir enlace|Link teilen
linked|Ligação copiada|Link copied|Lien copié|Enlace copiado|Link kopiert
ask|Pedir informações|Ask about this home|Demander des informations|Pedir información|Informationen anfragen
nm|O seu nome|Your name|Votre nom|Su nombre|Ihr Name
wa|Abrir no WhatsApp|Open in WhatsApp|Ouvrir dans WhatsApp|Abrir en WhatsApp|In WhatsApp öffnen
copy|Copiar mensagem|Copy message|Copier le message|Copiar mensaje|Nachricht kopieren
copied|Copiado|Copied|Copié|Copiado|Kopiert
dev|Modo promotor|Developer mode|Mode promoteur|Modo promotor|Bauträgermodus
devOff|Sair do modo promotor|Leave developer mode|Quitter le mode promoteur|Salir del modo promotor|Bauträgermodus beenden
studio|Estúdio de interiores|Interior studio|Studio d’intérieurs|Estudio de interiores|Innenraum-Studio
price|Preço (€)|Price (€)|Prix (€)|Precio (€)|Preis (€)
saved|Fica guardado só neste navegador.|Saved in this browser only.|Enregistré uniquement dans ce navigateur.|Se guarda solo en este navegador.|Nur in diesem Browser gespeichert.
reset|Repor dados|Reset data|Réinitialiser|Restablecer datos|Daten zurücksetzen
load|A preparar o modelo 3D|Preparing the 3D model|Préparation du modèle 3D|Preparando el modelo 3D|3D-Modell wird vorbereitet
loadI|A preparar a visita|Preparing the tour|Préparation de la visite|Preparando la visita|Rundgang wird vorbereitet
fail|O modelo 3D não abriu neste dispositivo. A lista de casas continua a funcionar.|The 3D model did not open on this device. The list of homes still works.|Le modèle 3D ne s’est pas ouvert sur cet appareil. La liste reste disponible.|El modelo 3D no se abrió en este dispositivo. La lista sigue funcionando.|Das 3D-Modell ließ sich nicht öffnen. Die Liste funktioniert weiterhin.
pitch|Quero isto no meu projeto|I want this for my project|Je le veux pour mon projet|Lo quiero para mi proyecto|Das will ich für mein Projekt
hour|Hora do dia|Time of day|Heure|Hora del día|Uhrzeit
season|Mês|Month|Mois|Mes|Monat
date|Data|Date|Date|Fecha|Datum
close|Fechar|Close|Fermer|Cerrar|Schließen
rv|Repor a vista|Reset view|Vue initiale|Vista inicial|Ansicht zurücksetzen
present|Apresentação|Presentation|Présentation|Presentación|Präsentation
stop|Parar apresentação|Stop presentation|Arrêter la présentation|Parar presentación|Präsentation beenden
full|Ecrã completo|Full screen|Plein écran|Pantalla completa|Vollbild
states|Mostrar estados|Show status|Afficher les statuts|Mostrar estados|Status anzeigen
heat|Mapa de sol|Sun map|Carte du soleil|Mapa de sol|Sonnenkarte
heatN|Horas de sol direto na varanda, na data escolhida|Hours of direct sun on the balcony on the chosen date|Heures de soleil direct sur le balcon à la date choisie|Horas de sol directo en la terraza en la fecha elegida|Direkte Sonnenstunden auf dem Balkon am gewählten Tag
sunS|Simulador solar|Sun simulator|Simulateur solaire|Simulador solar|Sonnensimulator
play|Ver o dia completo|Play the whole day|Voir la journée|Ver el día completo|Ganzen Tag abspielen
rise|Nascer|Sunrise|Lever|Amanecer|Aufgang
set|Pôr|Sunset|Coucher|Puesta|Untergang
tDawn|Nascer do sol|Sunrise|Lever du soleil|Amanecer|Sonnenaufgang
tMorn|Manhã|Morning|Matin|Mañana|Morgen
tNoon|Meio-dia|Midday|Midi|Mediodía|Mittag
tAft|Final da tarde|Late afternoon|Fin d’après-midi|Final de la tarde|Spätnachmittag
tGold|Golden hour|Golden hour|Heure dorée|Hora dorada|Goldene Stunde
tNight|Noite|Night|Nuit|Noche|Nacht
sWin|Solstício de inverno|Winter solstice|Solstice d’hiver|Solsticio de invierno|Wintersonnenwende
sEq|Equinócio|Equinox|Équinoxe|Equinoccio|Tagundnachtgleiche
sSum|Solstício de verão|Summer solstice|Solstice d’été|Solsticio de verano|Sommersonnenwende
noon|ao meio-dia solar|at solar noon|à midi solaire|al mediodía solar|am Sonnenhöchststand
list|Lista de casas|List of homes|Liste des logements|Lista de viviendas|Wohnungsliste
quality|Qualidade gráfica|Graphics quality|Qualité graphique|Calidad gráfica|Grafikqualität
auto|Automática|Automatic|Automatique|Automática|Automatisch
r_kitchen|Cozinha|Kitchen|Cuisine|Cocina|Küche
r_living|Sala|Living room|Séjour|Salón|Wohnzimmer
r_hall|Entrada|Entrance hall|Entrée|Recibidor|Eingang
r_corridor|Circulação|Hallway|Dégagement|Pasillo|Flur
r_storage|Arrumos|Storage|Rangement|Trastero|Abstellraum
r_closet|Closet|Dressing room|Dressing|Vestidor|Ankleide
r_bed1|Suíte|Main bedroom|Suite|Suite|Hauptschlafzimmer
r_bed|Quarto|Bedroom|Chambre|Dormitorio|Schlafzimmer
r_bath|Casa de banho|Bathroom|Salle de bain|Baño|Bad`;
export const T=Object.fromEntries(L.map(l=>[l,{}]));RAW.split('\n').forEach(r=>{const [k,...v]=r.split('|');L.forEach((l,i)=>T[l][k]=v[i])});
const F={pt:[n=>n+(n===1?' casa':' casas'),(u,p,n,N)=>`Olá, tenho interesse na casa ${u.id} (${u.t}, ${u.area} m², ${p}) da ${N}. Podemos marcar uma visita?${n?'\n'+n:''}`],en:[n=>n+(n===1?' home':' homes'),(u,p,n,N)=>`Hello, I am interested in home ${u.id} (${u.t}, ${u.area} m², ${p}) at ${N}. Could we arrange a visit?${n?'\n'+n:''}`],fr:[n=>n+(n===1?' logement':' logements'),(u,p,n,N)=>`Bonjour, le logement ${u.id} (${u.t}, ${u.area} m², ${p}) de ${N} m’intéresse. Pouvons-nous convenir d’une visite ?${n?'\n'+n:''}`],es:[n=>n+(n===1?' vivienda':' viviendas'),(u,p,n,N)=>`Hola, me interesa la vivienda ${u.id} (${u.t}, ${u.area} m², ${p}) de ${N}. ¿Podemos concertar una visita?${n?'\n'+n:''}`],de:[n=>n+(n===1?' Wohnung':' Wohnungen'),(u,p,n,N)=>`Guten Tag, ich interessiere mich für die Wohnung ${u.id} (${u.t}, ${u.area} m², ${p}) in ${N}. Können wir einen Besichtigungstermin vereinbaren?${n?'\n'+n:''}`]};
for(const l of L){T[l].found=F[l][0];T[l].hello=F[l][1];T[l].s=[T[l].dec,T[l].mar,T[l].jun]}
export const LANGS={pt:'Português',en:'English',fr:'Français',es:'Español',de:'Deutsch'};
export const room=(t,n)=>t['r_'+n]||(n.startsWith('bed')?t.r_bed+' '+n.slice(3):n.startsWith('bath')?t.r_bath+(n.length>4?' '+n.slice(4):''):n);
const DIR={pt:['norte','nordeste','este','sudeste','sul','sudoeste','oeste','noroeste'],en:['north','north-east','east','south-east','south','south-west','west','north-west'],fr:['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'],es:['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'],de:['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest']};
export const compass=(l,az)=>DIR[l][Math.round(((az%360)+360)%360/45)%8];

// Posição do sol (algoritmo NOAA simplificado; erro típico abaixo de 0,1°). x=este, y=cima, z=sul.
const R=Math.PI/180;
export function tzOffset(date,tz){ // horas de diferença para UTC nessa data e fuso
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(date).map(x=>[x.type,+x.value]));
  return (Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(date/6e4)*6e4)/36e5}
export function utcOf(day,hour,tz){const [y,m,d]=day.split('-').map(Number),noon=new Date(Date.UTC(y,m-1,d,12));return new Date(Date.UTC(y,m-1,d)+(hour-tzOffset(noon,tz))*36e5)}
function eph(date){const T=(date/864e5+2440587.5-2451545)/36525,L=(280.46646+T*(36000.76983+T*.0003032))%360,M=357.52911+T*(35999.05029-.0001537*T),e=.016708634-T*.000042037,
  C=Math.sin(M*R)*(1.914602-T*.004817)+Math.sin(2*M*R)*(.019993-.000101*T)+Math.sin(3*M*R)*.000289,om=125.04-1934.136*T,la=(L+C-.00569-.00478*Math.sin(om*R))*R,ob=(23.4392911-.0130042*T+.00256*Math.cos(om*R))*R,
  dec=Math.asin(Math.sin(ob)*Math.sin(la)),y=Math.tan(ob/2)**2,eot=4/R*(y*Math.sin(2*L*R)-2*e*Math.sin(M*R)+4*e*y*Math.sin(M*R)*Math.cos(2*L*R)-.5*y*y*Math.sin(4*L*R)-1.25*e*e*Math.sin(2*M*R));return{dec,eot}}
export function sun(date,lat,lon){const {dec,eot}=eph(date),min=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60,ha=((min+eot+4*lon)/4-180)*R,la=lat*R;
  const y=Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha),x=-Math.cos(dec)*Math.sin(ha),z=Math.sin(la)*Math.cos(dec)*Math.cos(ha)-Math.cos(la)*Math.sin(dec);
  return{x,y,z,alt:Math.asin(y)/R,az:(Math.atan2(x,-z)/R+360)%360}}
export const sunAt=(p,day,hour)=>sun(utcOf(day,hour,p.tz),p.lat,p.lon);
export function riseSet(p,day){const [y,m,d]=day.split('-').map(Number),noon=new Date(Date.UTC(y,m-1,d,12)),{dec,eot}=eph(noon),la=p.lat*R,c=(Math.cos(90.833*R)-Math.sin(la)*Math.sin(dec))/(Math.cos(la)*Math.cos(dec));
  if(c>1||c<-1)return null;const h=Math.acos(c)/R*4,mid=720-4*p.lon-eot+tzOffset(noon,p.tz)*60;return{rise:(mid-h)/60,set:(mid+h)/60,noon:mid/60}}

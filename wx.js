(function(){
var hours=null,SUN=['17:30','18:05','19:35','20:05','20:35','20:55','20:55','20:20','19:35','18:45','17:15','17:05'];
var BAD=/rain|shower|snow|thunder|storm|sleet|ice|freez|flurr|drizzle|wintry|blizzard/i;
function mins(t){var a=t.split(':');return +a[0]*60+ +a[1]}
function eastern(){var p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'long',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});return p}
function pad(n){return (n<10?'0':'')+n}
function line(box,text,bold){var e=document.createElement('div');e.textContent=text;if(bold)e.style.fontWeight='700';box.append(e)}
function decorate(){
 if(!hours)return;
 var p=eastern(),today=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(p.weekday),now=(+p.hour%24)*60+ +p.minute;
 document.querySelectorAll('[data-s]').forEach(function(el){
  var old=el.querySelector('.wx');if(old)old.remove();
  var s=mins(el.dataset.s),e=el.dataset.e?mins(el.dataset.e):s+60,a=(+el.dataset.d-today+7)%7;
  if(a===0&&now>=e)a=7;if(a>3)return;
  var d=new Date(Date.UTC(+p.year,+p.month-1,+p.day+a)),key=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+'T'+pad(Math.floor(s/60));
  var h=hours.filter(function(x){return x.startTime.indexOf(key)===0})[0];if(!h)return;
  var rain=(h.probabilityOfPrecipitation&&h.probabilityOfPrecipitation.value)||0,t=h.temperature;
  var rough=(BAD.test(h.shortForecast)&&rain>=30)||rain>=50||t<=20||t>=90;
  var nice=!rough&&t>=55&&t<=85&&rain<30&&!BAD.test(h.shortForecast)&&!/fog|windy/i.test(h.shortForecast);
  var dark=e>mins(SUN[d.getUTCMonth()])-30;
  var box=document.createElement('div');box.className='wx';box.style.cssText='margin:6px 0;padding:6px 10px;font-size:15px;background:'+(nice?'#E6F0DE':'#F4EBE2');
  line(box,'Forecast at meeting time: '+t+'°F, '+h.shortForecast+(rain>=20?', '+rain+'% chance of precipitation':''),true);
  if(rough)line(box,'Rough weather expected. Plan a safe trip.');
  else if(nice&&!el.classList.contains('u'))line(box,'Nice out. If you live nearby and have a safe route, consider walking or biking to this one.');
  if(dark&&!el.classList.contains('u'))line(box,'Heading home after dark? Use lights and wear something bright.');
  var before=el.querySelector('a.dir');if(before)el.insertBefore(box,before);else el.append(box);
 });
}
window.sgoDecorate=decorate;
function load(){fetch('https://api.weather.gov/points/40.272,-81.8596').then(function(r){return r.json()}).then(function(j){return fetch(j.properties.forecastHourly)}).then(function(r){return r.json()}).then(function(j){hours=j.properties.periods;decorate()}).catch(function(){})}
load();setInterval(load,1800000);
})();

/* Top card on the home page: weather from the National Weather Service and meetings read from meetings.html, so there is one list to keep up. */
(function(){
var $=function(i){return document.getElementById(i)};
if(!$('hero'))return;
var TZ='America/New_York';
function parts(d){var o={};new Intl.DateTimeFormat('en-US',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',weekday:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(function(p){o[p.type]=p.value});return o}
var now=parts(new Date()),days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],day=days.indexOf(now.weekday),mins=+now.hour*60+ +now.minute,today=now.year+'-'+now.month+'-'+now.day;
$('hdate').textContent=now.weekday+', '+new Intl.DateTimeFormat('en-US',{timeZone:TZ,month:'short',day:'numeric'}).format(new Date());
var next=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}).format(new Date(Date.UTC(+now.year,+now.month-1,+now.day+1,12)));
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}
function m2(t){var p=t.split(':');return +p[0]*60+ +p[1]}
function clock(t){var p=t.split(':'),h=+p[0];if(h===12&&p[1]==='00')return'Noon';return(h%12||12)+(p[1]==='00'?'':':'+p[1])+(h<12?' a.m.':' p.m.')}
fetch('meetings.html').then(function(r){return r.text()}).then(function(s){
  var M=JSON.parse(s.match(/var M=(\[[\s\S]*?\]),D=/)[1]);
  function on(d){return M.filter(function(m){return m.day===d}).sort(function(a,b){return m2(a.start)-m2(b.start)})}
  var left=on(day).filter(function(m){return m.end?m2(m.end)>mins:m2(m.start)+45>mins});
  var box=$('ml');box.textContent='';var room=3;
  function group(label,list,d){
    if(!list.length||room<1)return;
    var head=el('h2','',label.split(': ')[0]);var date=label.split(': ')[1];if(date){var sp=el('span','',date);sp.style.cssText='display:block;font-size:24px;line-height:1.25;letter-spacing:0;text-transform:none;color:#18351F';head.appendChild(sp)}box.appendChild(head);
    list.slice(0,room).forEach(function(m){
      var a=el('a','row');a.href='meetings.html#'+days[d].toLowerCase();
      a.appendChild(el('b','',clock(m.start)));
      var t=el('span');t.appendChild(el('strong','',m.name));
      t.appendChild(el('small','',m.place.replace(/ \(.*\)/,'')+(m.who==='Open'?'':' · '+m.who.split(',')[0])+(m.checked?'':' · call first')+(/can vary/.test(m.place)?' · place can vary':'')));
      a.appendChild(t);box.appendChild(a);
    });
    var more=list.length-Math.min(list.length,room);room-=list.length-more;
    if(more){var x=el('a','more','+ '+more+' more '+(/tomorrow/.test(label)?'tomorrow':'today'));x.href='meetings.html#'+days[d].toLowerCase();box.appendChild(x)}
  }
  group('Meetings today',left,day);
  group('Meetings tomorrow: '+next,on((day+1)%7),(day+1)%7);
}).catch(function(){});
fetch('notice.txt',{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){t=t.trim();if(t){$('hn').textContent=t;$('hn').hidden=false}}).catch(function(){});
function look(f,night){f=f.toLowerCase();
  if(/thunder/.test(f))return['⛈️','storm'];if(/snow|sleet|flurr|ice|freezing|wintry/.test(f))return['🌨️','snow'];
  if(/rain|shower|drizzle/.test(f))return['🌧️','rain'];if(/fog|haze/.test(f))return['🌫️','cloud'];
  if(/partly|mostly sunny/.test(f))return[night?'☁️':'⛅',night?'night':'sun'];if(/cloud|overcast/.test(f))return['☁️','cloud'];
  return night?['🌙','night']:['☀️','sun'];
}
var get=function(u){return fetch(u).then(function(r){return r.json()})};
get('https://api.weather.gov/points/40.272,-81.8596').then(function(p){return get(p.properties.forecast)}).then(function(j){
  var ps=j.properties.periods.filter(function(x){return new Date(x.endTime)>new Date()}),first=ps[0];
  var hi=ps.filter(function(x){return x.isDaytime&&x.startTime.slice(0,10)===today})[0];
  var lo=ps.filter(function(x){return !x.isDaytime})[0];
  var main=hi||first,l=look(main.shortForecast,!main.isDaytime),rain=main.probabilityOfPrecipitation&&main.probabilityOfPrecipitation.value;
  $('wi').textContent=l[0];
  $('wt').textContent=hi?'High '+hi.temperature+'°'+(lo?'  Low '+lo.temperature+'°':''):'Tonight '+first.temperature+'°';
  $('ww').textContent=main.shortForecast.split(' then ')[0]+(rain>=20?' · '+rain+'% chance':'');
  $('sky').className='sky '+l[1];$('wx').hidden=false;
}).catch(function(){});
$('share').addEventListener('click',function(){
  var b=this,d={title:'Coshocton meetings today',text:'Today’s recovery meetings and weather in Coshocton:',url:'https://www.strongergroundsohio.org/'};
  if(navigator.share){navigator.share(d).catch(function(){});return}
  if(navigator.clipboard)navigator.clipboard.writeText(d.url).then(function(){b.textContent='Link copied. Paste it to a friend.'});
  else location.href='sms:?&body='+encodeURIComponent(d.text+' '+d.url);
});
})();

/* Site search. Reads the pages listed in sitemap.xml, so new pages are included on their own. Nothing typed here is sent or stored. */
(function(){
var box=document.getElementById('sq'),out=document.getElementById('sr'),form=document.getElementById('sf');
if(!box||!out)return;
var data=null,loading=null;
var syn={hungry:['food','meal','pantry','lunch'],sleep:['shelter','warming'],probation:['court'],id:['identification','license'],ssn:['social security'],rehab:['treatment','detox'],detox:['withdrawal'],aa:['alcoholics anonymous'],na:['narcotics anonymous'],
narcan:['naloxone'],naloxone:['narcan'],od:['overdose'],food:['meal','pantry','lunch','bread'],eat:['food','meal','lunch'],homeless:['shelter','warming'],shelter:['warming','homeless'],
ride:['transportation','transit'],bus:['transit'],job:['employment','work'],school:['college','ged'],clothes:['clothing'],doctor:['psychiatrist','provider'],
counselor:['therapist','counseling'],counseling:['therapist','therapy'],meeting:['meetings'],fish:['fishing'],heat:['energy','heap'],electric:['energy','heap'],bills:['energy','assistance'],medicaid:['insurance']};
var skip={im:1,"i'm":1,am:1,place:1,a:1,an:1,the:1,i:1,to:1,of:1,in:1,is:1,my:1,me:1,for:1,and:1,or:1,do:1,how:1,can:1,where:1,get:1,need:1,help:1,near:1};
function clean(s){return s.replace(/\s+/g,' ').trim()}
function parse(url,html){
  var d=new DOMParser().parseFromString(html,'text/html'),today=new Date(),t=today.getFullYear()+'-'+('0'+(today.getMonth()+1)).slice(-2)+'-'+('0'+today.getDate()).slice(-2);
  d.querySelectorAll('[data-until]').forEach(function(e){if(t>e.getAttribute('data-until'))e.remove()});
  d.querySelectorAll('script,style,nav,header,footer,.skip,#menu,#search,noscript').forEach(function(e){e.remove()});
  var title=clean((d.querySelector('h1')||d.querySelector('title')||{textContent:url}).textContent);
  var items=[],cur={p:title,u:url,h:'',x:''};items.push(cur);
  (function walk(n){
    for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){cur.x+=c.textContent;continue}
      if(c.nodeType!==1)continue;
      var head=/^H[23]$/.test(c.tagName),card=c.classList.contains('m');
      if(head||card){
        var h=head?c:c.querySelector('h2,h3,b'),a=c.id||(card&&h&&h.id)||'';
        cur={p:title,u:url+(a?'#'+a:''),h:h?clean(h.textContent):'',x:''};items.push(cur);
        if(!a&&cur.h)cur.u=url+'#:~:text='+encodeURIComponent(cur.h.slice(0,60)).replace(/-/g,'%2D');
        if(head)continue;
      }
      walk(c);cur.x+=' ';
    }
  })(d.body);
  return items.map(function(i){i.x=clean(i.x);return i}).filter(function(i){return i.x.length>3});
}
function load(){
  if(loading)return loading;
  loading=fetch('sitemap.xml').then(function(r){return r.text()}).then(function(x){
    var urls=(x.match(/<loc>[^<]+/g)||[]).map(function(l){return l.slice(5).replace(/^https?:\/\/[^\/]+\//,'')||'./'});
    return Promise.all(urls.map(function(u){return fetch(u).then(function(r){return r.ok?r.text():''}).then(function(h){return h?parse(u,h):[]}).catch(function(){return []})}));
  }).then(function(a){data=[].concat.apply([],a);if(!data.length){data=null;loading=null;throw new Error('empty')}});
  loading.catch(function(){loading=null});
  return loading;
}
function has(text,w){return new RegExp('\\b'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+(w.length<4?'\\b':''),'i').test(text)}
function find(q){
  var words=q.toLowerCase().split(/[^a-z0-9']+/).filter(function(w){return w});
  var key=words.filter(function(w){return !skip[w]});if(key.length)words=key;
  var res=[];
  data.forEach(function(i){
    var score=0,hit=0,at=-1;
    words.forEach(function(w){
      var base=w.length>4?w.replace(/s$/,''):w,alts=[base].concat(syn[w]||syn[base]||[]),best=0;
      alts.forEach(function(a,n){var s=(has(i.h,a)?8:0)+(has(i.p,a)?4:0)+(has(i.x,a)?2:0);if(n)s*=.6;if(s>best){best=s;var k=i.x.toLowerCase().indexOf(a);if(k>-1&&at<0)at=k}});
      if(best){hit++;score+=best}
    });
    if(hit)res.push({i:i,s:score+hit*20,at:at});
  });
  res.sort(function(a,b){return b.s-a.s});
  var seen={},per={};
  return res.filter(function(r){var k=r.i.p+'|'+r.i.h;if(seen[k]||(per[r.i.p]||0)>=2)return false;seen[k]=1;per[r.i.p]=(per[r.i.p]||0)+1;return true}).slice(0,8);
}
/* Answers that should always come first. */
var pins=[
 [/suicid|kill myself|want to die|end my life|self.?harm|depress|hopeless|crisis|panic|anxi/i,'Call or text 988 now','Free, any time, day or night. In an emergency call 911.','tel:988'],
 [/overdos|not breathing|passed out/i,'Overdose: call 911 now','Then give naloxone (Narcan) if you have it.','tel:911'],
 [/\bmeetings?\b|\baa\b|\bna\b|smart recovery|al.?anon/i,'Meeting calendar','Days, times and places in Coshocton.','meetings.html']
];
function pinned(q){
  var n=0;pins.forEach(function(p){if(p[0].test(q)){var a=el('a','sx');a.href=p[3];a.appendChild(el('b','',p[1]));a.appendChild(el('span','',p[2]));out.insertBefore(a,out.children[n++]||null)}});
  return n;
}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}
function note(x){out.textContent='';out.appendChild(el('div','sn',x));out.hidden=false}
function show(){
  var q=box.value.trim();
  if(q.length<2){out.hidden=true;return}
  if(!data){note('Searching…');pinned(q);load().then(show,function(){note('Search did not load. Try again, or use the menu.')});return}
  var r=find(q);out.textContent='';out.hidden=false;
  var top=pinned(q);
  if(!r.length){if(!top)out.appendChild(el('div','sn','Nothing found. Try one word, like food, detox or ID. You can also call or text 740-291-3585.'));return}
  r.forEach(function(m){
    if(top&&m.i.u.indexOf('meetings.html')===0&&!m.i.h)return;
    var i=m.i,a=el('a','sx');a.href=i.u;
    a.appendChild(el('b','',i.h&&i.h!==i.p?i.h:i.p));
    var from=Math.max(0,m.at-40);
    a.appendChild(el('span','',(from?'… ':'')+i.x.slice(from,from+120)+(i.x.length>from+120?' …':'')));
    if(i.h&&i.h!==i.p)a.appendChild(el('i','',i.p));
    out.appendChild(a);
  });
}
var t;
box.addEventListener('focus',function(){load().catch(function(){})});
box.addEventListener('input',function(){clearTimeout(t);t=setTimeout(show,200)});
box.addEventListener('keydown',function(e){if(e.key==='Escape'){out.hidden=true}});
form.addEventListener('submit',function(e){e.preventDefault();show();box.blur()});
})();

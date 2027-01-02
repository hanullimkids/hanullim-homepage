(()=>{
const SITE="https://hanullimkids.github.io/hanullim-homepage/",TUBE="https://www.youtube.com/@hanullimtv";
const $=i=>document.getElementById(i);
const mem={get(k){try{return localStorage.getItem("ha_"+k)}catch(e){return null}},set(k,v){try{localStorage.setItem("ha_"+k,v)}catch(e){}}};
/* tiny element builder: text always goes in as text */
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a)){if(v==null)continue;if(n==="class")e.className=v;else if(n.startsWith("on"))e[n]=v;else e.setAttribute(n,v)}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const ic=n=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("class","ic");s.setAttribute("aria-hidden","true");const u=document.createElementNS("http://www.w3.org/2000/svg","use");u.setAttribute("href","#i-"+n);s.append(u);return s};
const ext={target:"_blank",rel:"noopener"};
let ui=mem.get("ui")||((navigator.language||"ko").startsWith("ko")?"ko":"en");
const W={ko:{home:"홈",live:"통역",word:"말씀",bulletin:"주보",q5:"Language",sw:"English",photos:"사진",more:"더보기",svc:"예배 안내",noti:"알림 설정",lng:"언어 설정",bulT:"주보",bulA:"지난 주보 보기",bulN:"주보를 펴는 중이에요",copy:"복사",copied:"복사했어요",setL:"앱 화면 언어",setI:"통역 듣는 언어",notiS:"받고 싶은 소식을 골라 두세요.",notiW:"알림은 앱스토어와 구글 플레이 앱이 나오면 오기 시작해요. 지금 고른 내용은 이 폰에 저장돼요.",n1:"예배 시작 전",n1s:"주일예배와 수요찬양예배",n2:"실시간 통역 시작",n2s:"통역 방송이 켜질 때",n3:"새 주보",n3s:"이번 주 주보가 올라올 때",n4:"교회 소식",n4s:"행사와 일정이 바뀔 때",next:"다음 예배",now:"지금 예배를 통역하고 있어요",hear:"통역 듣기",open:"실시간 통역 열기",latest:"최근 주일 설교",bul:"이번 주 주보",alb:"교회 사진",byev:"행사별로 보기",cal:"교회 일정",news:"교회 소식",all:"소식 더 보기",less:"접기",ser:"설교",col:"목회칼럼",buls:"주보",photosS:"행사마다 한 묶음으로 모았어요",load:"불러오는 중이에요",fail:"불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.",back:"뒤로",times:"예배 시간",con:"교회 연락처",give:"헌금 안내",giveS:"Zelle, Bill Pay, 수표",yt:"한울림tv",ytS:"유튜브에서 예배드리기",site:"교회 홈페이지",dir:"오시는 길",q1:"최신 설교",q2:"이번 주 주보",q3:"목회칼럼",q4:"교회 사진",wk:"이번 주",rest:"모임이 없는 날이에요",today:"오늘",see:"모두 보기",tel:"전화",mail:"이메일",inst:"홈 화면에 추가하기",instB:"추가하기",ios:"Safari의 공유 버튼(네모에서 화살표가 위로 나온 모양)을 누르고 ‘홈 화면에 추가’를 고르세요. 공유 버튼이 안 보이면 점 세 개(•••) 버튼을 먼저 눌러 보세요.",oth:"브라우저 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 고르세요.",older:"더 보기",sheet:"장",motto:"다시 세우고 새롭게 하라",mottoS:"2027 표어, 예레미야애가 5:21"},
en:{home:"Home",live:"Listen",word:"Sermons",bulletin:"News",q5:"언어",sw:"한국어",photos:"Photos",more:"More",svc:"Services",noti:"Notifications",lng:"Language",bulT:"Bulletin (Korean)",bulA:"Past bulletins",bulN:"Opening the bulletin",copy:"Copy",copied:"Copied",setL:"App language",setI:"Interpretation language",notiS:"Choose what you want to hear about.",notiW:"Notifications begin when the App Store and Google Play versions come out. Your choices are saved on this phone.",n1:"Before services",n1s:"Sunday and Wednesday praise services",n2:"Live interpretation starts",n2s:"When interpretation goes on air",n3:"New bulletin",n3s:"When this week's bulletin is posted",n4:"Church news",n4s:"Events and schedule changes",next:"Next service",now:"The service is being interpreted now",hear:"Listen now",open:"Open live interpretation",latest:"Latest Sunday sermon",bul:"This week's bulletin",alb:"Church photos",byev:"Browse by event",cal:"Church calendar",news:"Church news",all:"Show more news",less:"Show less",ser:"Sermons",col:"Column (Korean)",buls:"Bulletins (Korean)",photosS:"One album for each event",load:"Loading",fail:"This didn't load. Check your internet connection and open it again.",back:"Back",times:"Service times",con:"Contact and directions",give:"Giving",giveS:"Zelle, Bill Pay, check",yt:"Hanullim TV",ytS:"Worship with us on YouTube",site:"Church website",dir:"Directions",q1:"Latest sermon",q2:"News",q3:"Column",q4:"Photos",wk:"This week",rest:"Nothing scheduled",today:"Today",see:"See all",tel:"Phone",mail:"Email",inst:"Add to your home screen",instB:"Add",ios:"In Safari, tap Share (a square with an arrow pointing up), then choose Add to Home Screen. If you don't see Share, tap the three dots (•••) first.",oth:"In your browser menu, choose Add to Home screen or Install app.",older:"Show more",sheet:"photos",motto:"Restore us and make us new",mottoS:"2027 theme, Lamentations 5:21"}};
const t=k=>W[ui][k];
const day=d=>{const[y,m,x]=d.split("-").map(Number);return ui==="ko"?`${y}년 ${m}월 ${x}일`:new Date(y,m-1,x).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"})};

/* data from the church homepage; the last copy is kept for when the phone is offline */
const box={};
const data=p=>box[p]||(box[p]=fetch(SITE+p).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(e=>{delete box[p];throw e}));
/* English for text that comes from the Korean homepage: en.json, keyed by the Korean text */
let EN={};const english=async()=>{if(ui==="en")try{EN=await data("church-app/en.json")}catch(e){}};
const tr=x=>ui==="en"&&EN[String(x).trim().replace(/\s+/g," ")]||x;
const BK=Object.fromEntries("창세기 Genesis,출애굽기 Exodus,레위기 Leviticus,민수기 Numbers,신명기 Deuteronomy,여호수아 Joshua,사사기 Judges,룻기 Ruth,사무엘상 1_Samuel,사무엘하 2_Samuel,열왕기상 1_Kings,열왕기하 2_Kings,역대상 1_Chronicles,역대하 2_Chronicles,에스라 Ezra,느헤미야 Nehemiah,에스더 Esther,욥기 Job,시편 Psalms,잠언 Proverbs,전도서 Ecclesiastes,아가 Song_of_Songs,이사야 Isaiah,예레미야 Jeremiah,예레미야애가 Lamentations,에스겔 Ezekiel,다니엘 Daniel,호세아 Hosea,요엘 Joel,아모스 Amos,오바댜 Obadiah,요나 Jonah,미가 Micah,나훔 Nahum,하박국 Habakkuk,스바냐 Zephaniah,학개 Haggai,스가랴 Zechariah,말라기 Malachi,마태복음 Matthew,마가복음 Mark,누가복음 Luke,요한복음 John,사도행전 Acts,로마서 Romans,고린도전서 1_Corinthians,고린도후서 2_Corinthians,갈라디아서 Galatians,에베소서 Ephesians,빌립보서 Philippians,골로새서 Colossians,데살로니가전서 1_Thessalonians,데살로니가후서 2_Thessalonians,디모데전서 1_Timothy,디모데후서 2_Timothy,디도서 Titus,빌레몬서 Philemon,히브리서 Hebrews,야고보서 James,베드로전서 1_Peter,베드로후서 2_Peter,요한일서 1_John,요한이서 2_John,요한삼서 3_John,유다서 Jude,요한계시록 Revelation".split(",").map(x=>x.split(" ")));
const verse=x=>ui==="en"&&x?x.replace(/[가-힣]+/g,k=>BK[k]?BK[k].replace(/_/g," "):k):x;
const when=x=>ui==="en"?x.replace(/\(([가-힣]+)\)/,(m,d)=>({주일:" (Sun)",일:" (Sun)",월:" (Mon)",화:" (Tue)",수:" (Wed)",목:" (Thu)",금:" (Fri)",토:" (Sat)"})[d]||m):x;
const wait=(v,...k)=>v.replaceChildren(...k,el("p",{class:"msg"},t("load")));
const fail=(v,...k)=>v.replaceChildren(...k,el("p",{class:"msg"},t("fail")));

/* services, always in New York time */
const S=[[0,9,0,"1부 예배","1st service (Korean)"],[0,11,0,"2부 예배","2nd service (Korean)"],[0,13,30,"3부 예배 (English Service)","3rd service (English)"]];
function nextService(){
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour12:false,year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(new Date()).map(x=>[x.type,+x.value]));
 const now=Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute);
 for(let d=0;d<8;d++){const D=new Date(Date.UTC(p.year,p.month-1,p.day+d));if(D.getUTCDay())continue;
  for(const[,h,m,ko,en]of S){const at=Date.UTC(p.year,p.month-1,p.day+d,h,m);if(at>now)return{d,h,m,date:D,name:ui==="ko"?ko:en}}}
}
const clock=(h,m)=>ui==="ko"?`${h<12?"오전":"오후"} ${h%12||12}:${String(m).padStart(2,"0")}`:`${h%12||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`;

const upcoming=b=>(b.news?.schedule||[]).filter(x=>{const m=/^(\d{1,2})\/(\d{1,2})/.exec(x.when);if(!m||!b.news.date)return true;const[y,mo]=b.news.date.split("-").map(Number);return Date.UTC(y+(+m[1]<mo-6?1:0),m[1]-1,+m[2])>=nyToday()});
/* ---- home ---- */
function hero(){
 const n=nextService(),air=onAir(),when=n.d===0?(ui==="ko"?"오늘":"Today"):n.d===1?(ui==="ko"?"내일":"Tomorrow"):n.date.toLocaleDateString(ui==="ko"?"ko-KR":"en-US",{timeZone:"UTC",month:"long",day:"numeric",weekday:"long"});
 const logo=document.createElementNS("http://www.w3.org/2000/svg","svg");logo.innerHTML='<use href="#logo"/>';
 return el("section",{class:"hero on-dark",id:"hero"},el("div",{class:"br"},logo,ui==="ko"?"한울림교회":"Hanullim Church",el("button",{class:"ls",lang:ui==="ko"?"en":"ko",onclick:()=>{ui=ui==="ko"?"en":"ko";mem.set("ui",ui);$("home").replaceChildren();route()}},ic("web"),t("sw"))),
  air?el("h1",{class:"air"},t("now")):[el("p",{class:"k"},`${t("next")}, ${when}`),el("h1",{},clock(n.h,n.m)),el("p",{class:"s"},n.name+(ui==="ko"?", 미스바 예배당":", Mizpah Sanctuary"))],
  el("a",{class:"cta"+(air?"":" q"),href:"#live"},ic("live"),air?t("hear"):t("open")))}
/* this week: pick a day, see what is on */
let wd=null;
const DAWN={2:["Zoom","Zoom"],3:["Zoom","Zoom"],4:["예배당, Zoom","Sanctuary and Zoom"],5:["예배당, Zoom","Sanctuary and Zoom"],6:["예배당","Sanctuary"]};
const nyToday=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date()).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day)};
function dayItems(D,ev){const iso=D.toISOString().slice(0,10),w=D.getUTCDay(),k=ui==="ko",own=ev.filter(e=>e.date<=iso&&(e.end||e.date)>=iso),o=own.map(e=>[e.time||"",tr(e.title),e.place||""]);
 if(own.some(e=>e.instead))return o;
 const a=[];if(w===0)S.forEach(([,h,m,ko,en])=>a.push([clock(h,m),k?ko:en,k?"미스바 예배당":"Mizpah Sanctuary"]));
 if(w>=2)a.push([clock(5,30),k?"새벽기도회":"Early morning prayer",DAWN[w][k?0:1]]);
 if(w===3&&new Date(+D+7*864e5).getUTCMonth()!==D.getUTCMonth())a.push([clock(20,0),k?"수요찬양예배":"Wednesday praise service",""]);return[...a,...o]}
function week(ev){const t0=nyToday(),ds=[...Array(7)].map((_,i)=>new Date(t0+i*864e5));if(wd==null||wd>6)wd=0;const bx=el("div",{class:"wk"}),out=el("div",{class:"wl","aria-live":"polite"});
 const fill=()=>{bx.replaceChildren(...ds.map((d,i)=>el("button",{"aria-pressed":String(i===wd),"aria-label":d.toLocaleDateString(ui==="ko"?"ko-KR":"en-US",{timeZone:"UTC",month:"long",day:"numeric",weekday:"long"}),onclick:()=>{wd=i;fill()}},el("small",{},i?d.toLocaleDateString(ui==="ko"?"ko-KR":"en-US",{timeZone:"UTC",weekday:"short"}):t("today")),el("b",{},String(d.getUTCDate())))));
  const it=dayItems(ds[wd],ev);out.replaceChildren(...(it.length?it.map(([c,n,p])=>el("p",{},el("b",{},c),el("span",{},n,p&&el("small",{},p)))):[el("p",{class:"sub"},t("rest"))]))};fill();return el("div",{},bx,out)}
let newsOpen=false;
async function home(){
 const v=$("home");await english();if(!v.firstChild)v.replaceChildren(hero(),el("p",{class:"msg"},t("load")));
 let b;try{b=await data("bulletins/index.json")}catch(e){return v.replaceChildren(hero(),el("p",{class:"msg"},t("fail")))}
 let ev=[];try{ev=await data("events.json")}catch(e){}
 const co=b.columns?.[0],s=b.sermons?.[0],bu=b.bulletins?.[0],items=b.news?.items||[],sch=upcoming(b);
 const list=el("ul",{class:"news"},(newsOpen?items:items.slice(0,4)).map(x=>el("li",{},tr(x))));
 v.replaceChildren(hero(),
  el("nav",{class:"qk","aria-label":t("home")},[[bu&&"#bulletin","doc","q2"],[co&&"#word/"+co.date,"word","q3"],["#photos","photos","q4"],["#more/language","web","q5"]].filter(x=>x[0]).map(([h,i,k,o])=>el("a",{href:h,...(o?ext:{})},ic(i),t(k)))),
  s&&el("a",{class:"ser",href:"https://www.youtube.com/watch?v="+s.id,...ext},el("span",{},el("b",{},t("latest")),el("h2",{},tr(s.title)),el("p",{class:"sub"},[verse(s.scripture),day(s.date)].filter(Boolean).join(", "))),el("span",{class:"pl"},ic("tri"))),
  el("h2",{},t("wk")),week(ev),
  sch.length&&el("h2",{},t("cal")),sch.length&&el("ul",{class:"sch"},sch.map(x=>el("li",{},el("b",{},when(x.when)),el("span",{},tr(x.what))))),
  items.length&&el("h2",{},t("news")),items.length&&list,
  items.length>4&&el("button",{class:"more",onclick:()=>{newsOpen=!newsOpen;home()}},newsOpen?t("less"):t("all")),
  el("p",{class:"motto"},t("motto"),el("small",{},t("mottoS"))));
 [...v.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});
}
/* ---- sermons, columns, bulletins ---- */
let wt="ser",wn=20;
const seg=(list,cur,pick)=>el("div",{class:"seg"},list.map(([k,l])=>el("button",{"aria-pressed":String(k===cur),onclick:()=>pick(k)},l)));
async function word(sub){
 const v=$("word");if(sub)return column(v,sub);
 const head=()=>[el("h1",{},t("word")),seg([["ser",t("ser")],["col",t("col")],["bul",t("buls")]],wt,k=>{wt=k;wn=20;word()})];
 wait(v,...head());await english();let b;try{b=await data("bulletins/index.json")}catch(e){return fail(v,...head())}
 let rows,total;
 if(wt==="ser"){rows=b.sermons.map(s=>el("a",{class:"li",href:"https://www.youtube.com/watch?v="+s.id,...ext},el("span",{},el("h3",{},tr(s.title)),el("p",{class:"sub"},[verse(s.scripture),day(s.date)].filter(Boolean).join(", "))),el("span",{class:"pl"},ic("tri"))));rows.push(el("a",{class:"li",href:TUBE,...ext},el("span",{},el("h3",{},t("yt")),el("p",{class:"sub"},t("ytS"))),ic("go")));total=0}
 else if(wt==="col"){const c=b.columns.filter((x,i,a)=>!i||x.title!==a[i-1].title);total=c.length;rows=c.slice(0,wn).map(x=>el("a",{class:"li",href:"#word/"+x.date},el("span",{},el("h3",{},tr(x.title)),el("p",{class:"sub"},[ui==="ko"&&x.author,day(x.date)].filter(Boolean).join(", "))),ic("go")))}
 else{total=b.bulletins.length;rows=b.bulletins.slice(0,wn).map(x=>el("a",{class:"li",...(/^https?:/.test(x.file)?{href:x.file,...ext}:{href:"#bulletin/"+x.date})},ic("doc"),el("h3",{},day(x.date)),ic("go")))}
 v.replaceChildren(...head(),el("div",{},rows));if(total>wn)v.append(el("button",{class:"more",onclick:()=>{wn+=30;const y=scrollY;word().then(()=>scrollTo(0,y))}},t("older")));
}
async function column(v,d){
 const bk=el("a",{class:"bk",href:"#word"},ic("back"),t("col"));wt="col";wait(v,bk);
 try{const c=(await data("columns/all.json")).find(x=>x.date===d);if(!c)throw 0;
  v.replaceChildren(bk,el("article",{class:"art"},el("p",{class:"sub",style:"margin:0;font-size:15px"},[ui==="ko"&&c.author,day(c.date),ui==="en"&&"in Korean"].filter(Boolean).join(", ")),el("h1",{},tr(c.title)),c.paragraphs.map(p=>el("p",{},p))))}catch(e){fail(v,bk)}
}
/* ---- photos ---- */
let yr=null;
async function photos(sub){
 const v=$("photos");if(sub)return album(v,sub);
 const head=()=>[el("h1",{},t("photos")),el("p",{class:"sub"},t("photosS"))];wait(v,...head());
 await english();let g;try{g=(await data("gallery/index.json")).albums}catch(e){return fail(v,...head())}
 const ys=[...new Set(g.map(a=>a.date.slice(0,4)))].sort().reverse();if(!ys.includes(yr))yr=ys[0];
 v.replaceChildren(...head(),seg(ys.map(y=>[y,ui==="ko"?y+"년":y]),yr,y=>{yr=y;photos()}),el("div",{class:"al"},g.filter(a=>a.date.startsWith(yr)).map(a=>el("a",{href:"#photos/"+a.id},el("img",{src:a.cover.u+"=w800-h533-c",alt:"",loading:"lazy",referrerpolicy:"no-referrer"}),el("div",{},el("h2",{},tr(a.title)),el("span",{},ui==="ko"?`${+a.date.slice(5,7)}월, ${a.count}장`:`${a.count} photos`))))));
}
let shots=[],si=0;
async function album(v,id){
 const bk=el("a",{class:"bk",href:"#photos"},ic("back"),t("photos"));wait(v,bk);if(!/^[\w-]+$/.test(id))return fail(v,bk);
 await english();try{const a=await data(`gallery/albums/${id}.json`);shots=a.photos;
  v.replaceChildren(bk,el("h1",{},tr(a.title)),el("p",{class:"sub"},day(a.date)),el("div",{class:"gr"},a.photos.map((p,i)=>el("button",{style:p.w&&p.h?`aspect-ratio:${p.w}/${p.h}`:null,"aria-label":`${i+1}/${a.photos.length}`,onclick:()=>show(i)},el("img",{src:p.u+"=w500",alt:"",loading:"lazy",referrerpolicy:"no-referrer"})))))}catch(e){fail(v,bk)}
}
const lb=$("lb"),li=lb.querySelector("img");li.referrerPolicy="no-referrer";
function show(i){si=(i+shots.length)%shots.length;li.src=shots[si].u+"=w1600";if(!lb.open)lb.showModal()}
lb.querySelector(".x").onclick=()=>lb.close();lb.querySelector(".p").onclick=()=>show(si-1);lb.querySelector(".n").onclick=()=>show(si+1);
lb.onclick=e=>{if(e.target===lb)lb.close()};lb.onkeydown=e=>{if(e.key==="ArrowLeft")show(si-1);if(e.key==="ArrowRight")show(si+1)};
let tx=null;lb.ontouchstart=e=>{tx=e.touches.length===1?e.touches[0].clientX:null};lb.ontouchend=e=>{if(tx==null)return;const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)show(si+(d<0?1:-1))};
/* ---- more ---- */
let ask=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;if(cur==="more")route()});
const act=(i,h,b,s,o)=>el("a",{class:"ac",href:h,...(o?ext:{})},ic(i),el("span",{},el("b",{},b),s&&el("small",{},s)),!o&&h[0]==="#"&&ic("go"));
const back=()=>el("button",{class:"bk",onclick:()=>{moved?history.back():location.hash=cur==="bulletin"?"bulletin":"more"}},ic("back"),t("back"));
function more(sub){
 const v=$("more"),k=ui==="ko";
 if(sub==="services")return services(v,k);if(sub==="giving")return giving(v,k);if(sub==="notifications")return notis(v);if(sub==="language")return language(v);
 if(/^(bulletin|\d{4}-\d\d-\d\d)$/.test(sub||""))return location.replace("#bulletin/"+(sub==="bulletin"?"":sub));
 const app=matchMedia("(display-mode:standalone)").matches||navigator.standalone,ios=/iPhone|iPad/.test(navigator.userAgent);
 v.replaceChildren(el("h1",{},t("more")),
  el("div",{class:"mn"},act("cal","#more/services",t("svc")),act("photos","#photos",t("photos")),act("gift","#more/giving",t("give"),t("giveS")),act("bell","#more/notifications",t("noti")),act("web","#more/language",t("lng"),k?"한국어":"English")),
  el("h2",{},t("con")),
  el("div",{},act("pin","https://www.google.com/maps/search/?api=1&query=219+Westbury+Ave+Carle+Place+NY+11514",t("dir"),"219 Westbury Ave, Carle Place, NY 11514",1),act("tel","tel:+18452446305",t("tel"),"845-244-6305~6"),act("mail","mailto:hello@hanullim.org",t("mail"),"hello@hanullim.org"),
   act("play",TUBE,t("yt"),t("ytS"),1),act("home",k?SITE:"https://english.hanullim.org",t("site"),k?"":"english.hanullim.org",1)),
  app?"":el("div",{class:"inst"},el("b",{},t("inst")),ask?el("div",{},el("button",{class:"b",onclick:async()=>{ask.prompt();await ask.userChoice;ask=null;route()}},t("instB"))):el("p",{class:"sub",style:"margin-top:6px"},ios?t("ios"):t("oth"))));
}
function services(v,k){const row=(a,b,c)=>el("div",{class:"ti"},el("span",{},a,c&&el("small",{},c)),el("b",{},b));
 v.replaceChildren(back(),el("h1",{},t("svc")),el("h2",{},k?"주일":"Sunday"),
  el("div",{},S.map(([,h,m,ko,en])=>row(k?ko:en,clock(h,m),k?"미스바 예배당":"Mizpah Sanctuary")),
   row("Starkids",k?"오전 11:00, 오후 1:30":"11:00 AM, 1:30 PM",k?"아동부, 테바 아동부실":"Children"),row("Youth",clock(11,0),k?"중고등부, 헵시바 중고등부실":"Middle and high school")),
  el("h2",{},k?"주중":"Weekdays"),el("div",{},row(k?"수요찬양예배":"Wednesday praise service",clock(20,0),k?"매달 마지막 수요일":"Last Wednesday of the month"),row(k?"새벽기도회":"Early morning prayer",clock(5,30),k?"화, 수: Zoom":"Tue, Wed: Zoom"),row(k?"새벽기도회":"Early morning prayer",clock(5,30),k?"목, 금: 예배당과 Zoom":"Thu, Fri: sanctuary and Zoom"),row(k?"새벽기도회":"Early morning prayer",clock(5,30),k?"토: 예배당":"Sat: sanctuary")),
  el("h2",{},k?"멀리서 드리는 예배":"From home"),el("div",{},act("play",TUBE+"/live",t("yt"),k?"주일 2부, 3부 생중계":"2nd and 3rd services, live on YouTube",1),row(k?"라디오 설교":"Radio sermon (Korean)",k?"토 오후 6:30, 주일 오전 6:30":"Sat 6:30 PM, Sun 6:30 AM","KRB FM 87.7, 101.5")))}
function giving(v,k){
 const cp=(l,x)=>el("div",{class:"cp"},el("span",{},el("small",{},l),el("b",{},x)),el("button",{onclick:async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(x)}catch(_){const r=document.createRange();r.selectNodeContents(b.previousSibling.lastChild);getSelection().removeAllRanges();getSelection().addRange(r);return}b.textContent=t("copied");setTimeout(()=>b.textContent=t("copy"),1600)}},t("copy")));
 v.replaceChildren(back(),el("h1",{},t("give")),
  el("h2",{},"Zelle"),el("p",{class:"sub"},k?"은행 앱의 Zelle에서 이 이메일로 보내시면 돼요.":"In your bank's app, send with Zelle to this email."),cp(k?"받는 곳":"Send to","hanullimch@gmail.com"),
  el("h2",{},k?"은행 Bill Pay":"Bank Bill Pay"),el("p",{class:"sub"},k?"거래하시는 은행에서 교회 계좌로 바로 보내는 방법이에요. 추가 비용은 없어요.":"Send from your bank straight to the church account. There is no extra fee."),cp(k?"은행":"Bank","Chase"),cp("Routing #","021000021"),cp("Account #","713973173"),
  el("h2",{},k?"수표":"Check"),el("p",{class:"sub"},k?"수표를 써서 우편으로 보내 주세요.":"Write a check and mail it to the church."),cp("Pay to","Hanullim Presbyterian Church"),cp(k?"주소":"Address","219 Westbury Ave, Carle Place, NY 11514"),
  el("div",{class:"inst"},el("b",{},k?"헌금하신 뒤에":"After you give"),el("p",{class:"sub",style:"margin-top:6px"},k?"우편이나 Bill Pay로 헌금하셨으면 이메일로 알려 주세요. 빠짐없이 기록하려고 확인하고 있어요.":"If you gave by mail or Bill Pay, please email us so your gift is recorded."),el("a",{class:"b",href:"mailto:hello@hanullim.org?subject="+encodeURIComponent(k?"헌금 확인":"Giving confirmation")},k?"이메일 보내기":"Send an email")))}
function notis(v){const on=(()=>{try{return JSON.parse(mem.get("noti"))||{}}catch(e){return{}}})();
 v.replaceChildren(back(),el("h1",{},t("noti")),el("p",{class:"sub"},t("notiS")),el("div",{style:"margin-top:18px"},["n1","n2","n3","n4"].map(n=>el("button",{class:"sw",role:"switch","aria-checked":String(!!on[n]),onclick:e=>{on[n]=!on[n];mem.set("noti",JSON.stringify(on));e.currentTarget.setAttribute("aria-checked",on[n])}},el("span",{},el("b",{},t(n)),el("small",{},t(n+"s"))),el("i",{})))),el("p",{class:"inst sub"},t("notiW")))}
function language(v){const list=(now,o,f)=>el("div",{class:"rd",role:"radiogroup"},o.map(([id,a,b])=>el("button",{role:"radio","aria-checked":String(id===now),onclick:()=>f(id)},el("span",{},el("b",{},a),b&&el("small",{},b)),el("i",{}))));
 v.replaceChildren(back(),el("h1",{},t("lng")),el("h2",{},t("setL")),list(ui,[["ko","한국어"],["en","English"]],id=>{ui=id;mem.set("ui",id);$("home").replaceChildren();nav();language(v)}),
  el("h2",{},t("setI")),list(lang,Object.entries(L).map(([id,[a]])=>[id,a]),id=>{if(!mem.get("ui"))mem.set("ui",ui);choose(id);language(v)}))}
/* bulletin pages drawn inside the app */
let pdfjs,bulRun=0;
async function announce(v){
 const h=()=>el("h1",{},"Announcements");wait(v,h());await english();
 let b;try{b=await data("bulletins/index.json")}catch(e){return fail(v,h())}
 const c=upcoming(b);v.replaceChildren(h(),el("p",{class:"sub"},day(b.news.date)),el("ul",{class:"news",style:"margin-top:20px"},(b.news.items||[]).map(x=>el("li",{},tr(x)))),
  c.length?el("h2",{},t("cal")):"",el("ul",{class:"sch"},c.map(x=>el("li",{},el("b",{},when(x.when)),el("span",{},tr(x.what))))),
  el("a",{class:"more",style:"display:inline-block;text-decoration:none",href:"#bulletin/"+b.bulletins[0].date},"Open the Korean bulletin"))}
async function bulletin(d){
 if(ui==="en"&&!d){bulRun++;return announce($("bulletin"))}
 const v=$("bulletin"),run=++bulRun,top=()=>[d?back():"",el("h1",{},t("bulT"))];v.replaceChildren(...top(),el("p",{class:"msg"},t("bulN")));
 try{const b=(await data("bulletins/index.json")).bulletins,x=!d?b[0]:b.find(y=>y.date===d);if(!x||/^https?:/.test(x.file))throw 0;
  if(!pdfjs){pdfjs=await import("./pdf.js");pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdf.worker.js",location.href.split("#")[0]).href}
  const doc=await pdfjs.getDocument({url:SITE+x.file,isEvalSupported:false}).promise;if(run!==bulRun)return doc.destroy();
  const box=el("div",{class:"bp"});v.replaceChildren(...top(),el("p",{class:"sub"},day(x.date)),box,el("a",{class:"more",style:"display:inline-block;text-decoration:none",href:"#word",onclick:()=>{wt="bul";wn=20}},t("bulA")));
  for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),txt=(await p.getTextContent()).items.map(y=>y.str).join("");
   if(run!==bulRun)break;
   if(/선\s*교\s*사/.test(txt))continue; /* missionaries' names and fields stay off public pages */
   const w=p.getViewport({scale:1}).width,c=el("canvas",{role:"img","aria-label":txt.slice(0,1500)}),vp=p.getViewport({scale:Math.min(1600,Math.max(1000,v.clientWidth*devicePixelRatio*1.4))/w});c.width=vp.width;c.height=vp.height;box.append(c);await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise}
  doc.destroy()}catch(e){if(run===bulRun)fail(v,...top())}}

/* ---- live interpretation ---- */
const L={en:["English","영어"],ko:["한국어","Korean"],es:["Español","스페인어"],zh:["中文","중국어"]};
const T={en:{ti:"Live interpretation",on:"On air",off:"Waiting",re:"Reconnecting",play:"Listen with earphones",mute:"Turn sound off",org:"Show original",wait:"Captions will appear here when the sermon begins. Keep this screen open.",no:"This language isn't being broadcast right now. Choose another one above."},
 ko:{ti:"실시간 통역",on:"방송 중",off:"대기 중",re:"다시 연결 중",play:"이어폰으로 듣기",mute:"소리 끄기",org:"원문 같이 보기",wait:"설교가 시작되면 여기에 자막이 나와요. 이 화면을 켜 두세요.",no:"지금은 이 언어로 방송하지 않아요. 위에서 다른 언어를 골라 주세요."},
 es:{ti:"Interpretación en vivo",on:"En vivo",off:"En espera",re:"Reconectando",play:"Escuchar con audífonos",mute:"Apagar sonido",org:"Ver original",wait:"Los subtítulos aparecerán aquí cuando comience el sermón. Mantenga esta pantalla abierta.",no:"Este idioma no se está transmitiendo ahora. Elija otro arriba."},
 zh:{ti:"实时翻译",on:"直播中",off:"等待中",re:"正在重新连接",play:"用耳机收听",mute:"关闭声音",org:"显示原文",wait:"讲道开始后，字幕会显示在这里。请保持屏幕开启。",no:"目前没有播出这种语言。请在上方选择其他语言。"}};
let lang=L[mem.get("lang")]?mem.get("lang"):null,caps=[],size=+(mem.get("size")||30),sound=false,live=false,net=false,seen=0,langsOn=null,src="ko",main=null,au=null,parts={},q=[],playing=false,was=false;
const onAir=()=>live&&Date.now()-seen<25000;
const SIL=(()=>{const n=800,b=new Uint8Array(44+n).fill(128),d=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,k)=>b[o+k]=c.charCodeAt(0));w(0,"RIFF");d.setUint32(4,36+n,true);w(8,"WAVEfmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,"data");d.setUint32(40,n,true);return URL.createObjectURL(new Blob([b],{type:"audio/wav"}))})();
const A=new Audio();
const sb=window.supabase?.createClient("https://gfwlckxdnrpztnzenjdm.supabase.co","sb_publishable_UUcgQ_2z2IiSUGZuknEqgg_sC7Q82vA",{auth:{persistSession:false}});
function status(){const on=onAir();document.querySelector("#nav .d")?.classList.toggle("on",on);
 if(on!==was){was=on;const h=$("hero");if(h)h.replaceWith(hero())}
 if(!lang)return;$("st").textContent=!net?T[lang].re:on?T[lang].on:T[lang].off;$("st").classList.toggle("on",net&&on)}
function draw(){
 $("lp").hidden=!!lang;$("lr").hidden=!lang;$("lr").style.display=lang?"contents":"none";if(!lang)return status();
 const x=T[lang];$("lti").textContent=x.ti;$("snd").textContent=sound?x.mute:x.play;$("snd").setAttribute("aria-pressed",sound);$("org").textContent=x.org;
 $("langs").replaceChildren(...Object.keys(L).map(id=>el("button",{role:"radio","aria-checked":String(id===lang),onclick:()=>choose(id)},L[id][0])));
 const see=caps.map(c=>[lang===src?c.s:c.t[lang],c.s]).filter(y=>y[0]).slice(-30),has=see.length,b=$("caps");b.style.setProperty("--s",size+"px");
 if(!has)see.push([live&&langsOn&&lang!==src&&!langsOn.includes(lang)?x.no:x.wait,""]);
 b.replaceChildren(...see.map(([y,s],i)=>el("div",{class:"c"+(has&&i===see.length-1?" now":"")},el("p",{},y),s&&s!==y&&el("small",{},s))));b.scrollTop=b.scrollHeight;status()}
const add=c=>{if(!c||!c.t||typeof c.s!=="string"||caps.some(y=>y.i===c.i))return false;caps.push(c);caps.sort((a,b)=>a.i-b.i);if(caps.length>60)caps.shift();return true};
function choose(id){if(id===lang)return;lang=id;mem.set("lang",id);if(!mem.get("ui")){ui=id==="ko"?"ko":"en";nav()}hush();draw();listen()}
function connect(){if(!sb)return;main=sb.channel("sermon",{config:{private:true,presence:{key:"p"+Math.random().toString(36).slice(2)}}})
 .on("broadcast",{event:"cap"},({payload:c})=>{live=true;seen=Date.now();if(add(c))draw()})
 .on("broadcast",{event:"hb"},({payload:h})=>{live=!!h.on;seen=Date.now();src=h.src||src;langsOn=h.langs;let n=false;(h.last||[]).forEach(c=>n=add(c)||n);if(n||!caps.length)draw();else status()})
 .on("presence",{event:"sync"},()=>{});
 main.subscribe(s=>{net=s==="SUBSCRIBED";if(net&&cur==="live")main.track({l:lang}).catch?.(()=>{});status()})}
function listen(){if(au){sb.removeChannel(au);au=null}parts={};if(!sound||!sb)return;
 au=sb.channel("sermon-"+lang,{config:{private:true}}).on("broadcast",{event:"au"},({payload:m})=>{const k=parts[m.i]=parts[m.i]||[];k[m.p]=m.d;if(k.filter(Boolean).length<m.n)return;delete parts[m.i];
  const b=atob(k.join("")),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);q.push(URL.createObjectURL(new Blob([u],{type:"audio/mpeg"})));while(q.length>5)URL.revokeObjectURL(q.shift());play()}).subscribe()}
function play(){if(playing||!q.length||!sound)return;playing=true;const u=q.shift(),end=()=>{A.onended=A.onerror=null;URL.revokeObjectURL(u);playing=false;play()};
 A.onended=A.onerror=end;A.src=u;A.playbackRate=q.length>1?1.2:q.length?1.1:1;A.play().catch(e=>{if(e.name==="NotAllowedError"){sound=false;draw()}end()})}
function hush(){A.onended=A.onerror=null;A.pause();q.forEach(u=>URL.revokeObjectURL(u));q=[];playing=false}
$("snd").onclick=()=>{sound=!sound;if(sound){A.src=SIL;A.play().catch(()=>{});wake()}else hush();listen();draw()};
$("sm").onclick=()=>{size=Math.max(20,size-5);mem.set("size",size);draw()};$("lg").onclick=()=>{size=Math.min(60,size+5);mem.set("size",size);draw()};
$("caps").classList.add("nosrc");$("org").onclick=()=>$("org").setAttribute("aria-pressed",!$("caps").classList.toggle("nosrc"));
$("pick").append(...Object.entries(L).map(([id,[n,h]])=>el("button",{onclick:()=>choose(id)},n,el("small",{},h))));
let wl;const wake=async()=>{if(cur!=="live"&&!sound)return;try{wl=await navigator.wakeLock?.request("screen")}catch(e){}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden){wake();status()}});
setInterval(status,5000);setInterval(()=>{const h=$("hero");if(h&&cur==="home")h.replaceWith(hero())},60000);

/* ---- navigation ---- */
let cur="home";const V={home,live:draw,bulletin,word,photos,more},TABS=["home","live","bulletin","word","more"];let moved=false;
function nav(){$("nav").replaceChildren(...TABS.map(k=>el("a",{href:"#"+k,"aria-current":k===(cur==="photos"?"more":cur)?"page":null},el("span",{class:"d"},ic(k==="bulletin"?"doc":k)),t(k))));$("nav").querySelectorAll(".d").forEach((d,i)=>{if(i!==1)d.className=""})}
function route(){bulRun++;const[a,sub]=location.hash.slice(1).replace(/^info$/,"more").split("/");const before=cur;cur=V[a]?a:"home";Object.keys(V).forEach(k=>$(k).hidden=k!==cur);document.body.classList.toggle("dark",cur==="live");
 document.documentElement.lang=cur==="live"&&lang?lang:ui;document.querySelector("meta[name=theme-color]").content=cur==="live"?"#132336":cur==="home"?"#2A3A66":"#FFFFFF";
 nav();if(lb.open)lb.close();V[cur](sub&&decodeURIComponent(sub));scrollTo(0,0);status();if(cur==="live"){wake();if(net&&main)main.track({l:lang}).catch?.(()=>{})}else{if(before==="live"&&net)main?.untrack?.();if(!sound)wl?.release?.().catch(()=>{})}}
addEventListener("hashchange",()=>{moved=true;route()});route();connect();
if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
})();

import { execFileSync as X } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
// Тесты на условном экране: настоящую Figma не заменяют.
const SRC=path.join(path.dirname(fileURLToPath(import.meta.url)),"../skills/unslop-figma-ru"), D=path.join(fs.mkdtempSync(path.join(os.tmpdir(),"unslop-")),"s")+"/";
fs.cpSync(SRC,D,{recursive:true,filter:(f)=>!f.endsWith("my-rules.md")});
let failed=0;
const AF=Object.getPrototypeOf(async function(){}).constructor;
const B=(m,r,e,p)=>X("node",[D+"scripts/build.mjs",m,"--root",r,"--extra",JSON.stringify(e),...(p?["--passport",D+"passports/"+p]:[])]).toString();
let id=0; const by={}; const MIX=Symbol();
class N{constructor(t,p={},k){Object.assign(this,{id:"1:"+ ++id,type:t,name:t,visible:true,x:0,y:0,width:200,height:20,fills:[],strokes:[],effects:[],absoluteTransform:[[1,0,0],[0,1,0]],boundVariables:{}},p);if(t==="TEXT")Object.assign(this,{fontSize:16,fontWeight:400,fontName:{family:"M",style:"R"},lineHeight:{unit:"AUTO"},textAutoResize:"HEIGHT",textAlignHorizontal:"LEFT",...p});if(k){this.children=k;k.forEach(c=>c.parent=this)}by[this.id]=this}
 get absoluteBoundingBox(){return{x:this.x,y:this.y,width:this.width,height:this.height}}
 clone(){const p={...this};delete p.id;delete p.children;delete p.parent;return new N(this.type,JSON.parse(JSON.stringify(p)),this.children&&this.children.map(c=>c.clone()))}
 appendChild(c){this.children.push(c);c.parent=this} remove(){this.removed=true;this.parent.children=this.parent.children.filter(c=>c!==this)}
 findOne(f){for(const c of this.children||[]){if(f(c))return c;const r=c.findOne(f);if(r)return r}return null}
 resize(w,h){this.width=w;this.height=h} getRangeAllFontNames(){return[this.fontName]}
 insertCharacters(i,c){this.characters=this.characters.slice(0,i)+c+this.characters.slice(i)} deleteCharacters(a,b){this.characters=this.characters.slice(0,a)+this.characters.slice(b)}}
const T=(c,p)=>new N("TEXT",{characters:c,...p});
const g=(...c)=>({type:"GRADIENT_LINEAR",gradientStops:c.map((x,i)=>({position:i,color:{r:x[0],g:x[1],b:x[2],a:1}}))});
const sym=T("→"),chain=T("Футболка · синяя · M"),br=T("Подберём растение\nпод свет\nв вашей комнате",{height:60}),addr=T("ООО «Ромашка»\nИНН 7714\n12 корпус"),big=T("Финал",{fontSize:72}),sp=T("Поездка в Казань"),vnd=T("5 VND"),don=T("5 000 ₫"),it=T("Заказ в пути",{fontSize:13}),kept=T("Логотип в утверждённом виде"),dash=T("Финал сезона — ярмарка");
const inst=new N("INSTANCE",{layoutMode:"HORIZONTAL",paddingLeft:13,paddingTop:0,paddingRight:0,paddingBottom:0,itemSpacing:7},[it]);
const btn=new N("FRAME",{fills:[g([.3,.5,.7],[.2,.4,.6],[.1,.3,.5])],effects:[{type:"DROP_SHADOW",radius:24,color:{r:.2,g:.2,b:.9,a:.4}}]},[]);
const ic=new N("VECTOR",{width:16,height:16,strokes:[{}],strokeWeight:2});
const bv=new N("FRAME",{layoutMode:"VERTICAL",paddingLeft:13,paddingTop:0,paddingRight:0,paddingBottom:18,itemSpacing:0,boundVariables:{paddingLeft:{id:"v"}}},[]);
const root=new N("FRAME",{name:"Экран",height:900,width:400},[sym,chain,br,addr,big,sp,vnd,don,inst,btn,ic,bv,kept,dash]);
const page=new N("PAGE",{},[root]);
const figma={mixed:MIX,getNodeByIdAsync:async i=>by[i],setCurrentPageAsync:async()=>{},loadFontAsync:async()=>{},createText:()=>{const t=T("");t.parent=page;page.children.push(t);t.width=10;return t}};
const run=c=>new AF("figma",c)(figma), J=o=>JSON.stringify(o);
const s=await run(B("scan",root.id,{dumpTexts:true}));
console.log(Object.keys(s.findings).join("; "), "| instances", s.instances);
const before=J(root.children.map(c=>[c.characters,c.fontSize,c.paddingLeft,c.strokeWeight]));
const f=await run(B("fix",root.id,{copy:true,ops:["breaks","spaces","grid","icons","type","color","cards"],sizes:[14,16,24,56,80],palette:["#336699"],texts:{[chain.id]:"Синяя футболка, размер M"},remove:[sym.id],keep:[kept.id],want:[big.id],stroke:1.35}));
console.log(J(f.done),J(f.skipped),J(f.map));
const c=by[f.root]; const A=(l,v)=>{if(!v)failed++;console.log(v?"ok  ":"FAIL",l)};
const q=t=>c.children.find(x=>x.characters&&x.characters.replace(/\u00a0/g," ").includes(t));
A("оригинал цел",before===J(root.children.map(c=>[c.characters,c.fontSize,c.paddingLeft,c.strokeWeight])));
A("символ удалён",!q("→")); A("текст заменён",!!q("Синяя футболка")); A("переносы склеены",!q("Подберём").characters.includes("\n")); A("адрес цел",q("ИНН").characters.split("\n").length===3);
A("72 вниз до 56",c.children.find(x=>x.characters==="Финал").fontSize===56); A("компонент: отступ цел",c.children.find(x=>x.type==="INSTANCE").paddingLeft===13); A("компонент: размер цел",c.children.find(x=>x.type==="INSTANCE").children[0].fontSize===13);
A("переменная цела",c.children.find(x=>x.paddingBottom===20||x.paddingBottom===16).paddingLeft===13); A("обводка",c.children.find(x=>x.type==="VECTOR").strokeWeight===1.35);
const b=c.children.find(x=>x.fills[0]); A("кнопка ровная",b.fills[0].type==="SOLID"&&!b.effects.length&&Math.abs(b.fills[0].color.b-0x99/255)<.01); A("keep не тронут",q("утверждённом").characters===kept.characters); A("тире привязано",q("Финал сезона").characters.includes("\u00a0—"));
const k=await run(B("check",f.root,{})); console.log("check:",J(Object.keys(k.problems)));

// Личные правила и паспорт
const dbl=T("Теплица  и\u00a0 рассада"),r3=new N("FRAME",{height:900,width:400},[dbl]);page.appendChild(r3);
A("двойной пробел найден",(await run(B("scan",r3.id,{}))).findings["двойной пробел"].count===1); await run(B("fix",r3.id,{ops:["spaces"]})); A("двойной пробел убран",dbl.characters==="Теплица и\u00a0рассада");
const num=T("1 234",{fontSize:60,fills:[g([.2,.2,.2],[.1,.1,.1]),g([.8,.1,.15],[.46,.03,.08])]}),soft=T("Теплица \u2028и рассада"),pale=T("Название",{fills:[{type:"SOLID",color:{r:.09,g:.09,b:.09}}],opacity:.4}),r4=new N("FRAME",{height:900,width:400,fills:[{type:"SOLID",color:{r:1,g:1,b:1}}]},[num,soft,pale]);page.appendChild(r4);
await run(B("fix",r4.id,{ops:["color","spaces","breaks"],palette:["#AA0000","#770000","#444444"]}));
A("две заливки: берётся верхняя",num.fills[0].type==="SOLID"&&num.fills[0].color.r>.4&&num.fills[0].color.g<.1); A("мягкий перенос Figma сохранён",soft.characters.includes("\u2028"));
A("контраст учитывает прозрачность слоя",(await run(B("check",r4.id,{}))).problems["слабый контраст"].count===1);
const slog=T("Наша экосистема"),pod=T("Ремонт под ключ"),msk=T("Начало 10:00 МСК"),r2=new N("FRAME",{height:900,width:400},[slog,pod,msk,T("Готово!")]);page.appendChild(r2);
let z=(await run(B("scan",r2.id,{}))).findings;
A("без настроек: свой штамп не ищется, встроенный находится, МСК выключен",z["штамп"].count===1&&!z["МСК вместо «по Москве»"]&&!!z["восклицательный знак"]);
fs.writeFileSync(D+"my-rules.md",'```json\n{"stamps":["экосистема"],"allow":["под ключ"],"checks":["мск"],"ignore":["восклицательный знак"],"stroke":1.5}\n```');
z=(await run(B("scan",r2.id,{}))).findings;
A("my-rules.md: свой штамп, исключение, доп. проверка, отключение",z["штамп"].count===1&&z["штамп"].examples[0][1].includes("экосистема")&&!!z["МСК вместо «по Москве»"]&&!z["восклицательный знак"]);
fs.writeFileSync(D+"passports/p.md",'```json\n{"stroke":2,"stamps":["под звёздами"]}\n```');
const cfg=B("scan",r2.id,{},"p.md").match(/const C = (\{.*?\}), NB/)[1], o=JSON.parse(cfg);
A("паспорт важнее личных правил, списки складываются",o.stroke===2&&o.stamps.length===2);
const nf=await run(B("fix",r2.id,{ops:["icons","type"],stroke:null}));
A("без обводки и шкалы ничего не ломает",Object.keys(nf.skipped).length===2);
fs.writeFileSync(D+"my-rules.md","```json\n{ошибка}\n```"); let msg=""; try{X("node",[D+"scripts/build.mjs","scan","--root","1:2"],{stdio:"pipe"})}catch(e){msg=e.stderr.toString()}
A("понятная ошибка в настройках",msg.includes("Ошибка в настройках"));
console.log(failed?"Не прошло: "+failed:"Все тесты прошли"); process.exit(failed?1:0);

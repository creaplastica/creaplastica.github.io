/* CreaPlástica CAD · modo 2D */
const $=s=>document.querySelector(s);
const COL={aux1:'#2453a6',aux2:'#2f7d5b',res:'#d6402b',dat:'#1F2433'};
const LTW={cg:2.6,cf:1.2,dis:1.2,eje:1.1},LTD={cg:'',cf:'',dis:'8 5',eje:'16 4 2 4'};
let PKIND='tec',PAPER={w:297,h:210},PSZ='A4',POR='h',K=1,IMG=null,imgDrag=null,E=[],hist=[],tool='seg',role='res',LT='auto',D=null,grid=true,vb={x:-25,y:-225,w:347,h:260},mouse=null,SEL=new Set(),RP=null,RET=null;
const LAY={aux:true,res:true,dat:true,dim:true,txt:true,hatch:true,fill:true,img:true};let FILLCOL='#D8B04A';
let CJ={tit:'',nom:'',gru:'',num:'1'};try{const p=JSON.parse(localStorage.getItem('ap.perfil')||'{}');CJ.nom=p.n||'';CJ.gru=p.g||'';}catch(e){}
const css=`#m2d{display:flex;gap:2px;background:#EEF1F6;border-radius:10px;padding:3px;margin:0 6px;flex:none}#m2d button{border:0;background:none;padding:6px 12px;border-radius:8px;font:600 13px Inter;color:#5b6274;cursor:pointer}#m2d button.on{background:#fff;color:#343A56;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#cad2d{position:fixed;left:0;right:0;top:56px;bottom:0;display:grid;grid-template-columns:104px 1fr 270px;background:#F5F6F8;z-index:30}#cad2d[hidden]{display:none}
#c2tools{background:#fff;border-right:1px solid #E3E7EE;padding:6px 6px 14px;overflow:auto}#c2tools h5{font:700 9px Inter;letter-spacing:.08em;color:#8FA6C4;margin:9px 3px 3px;text-transform:uppercase}
#c2tools .c2g{display:grid;grid-template-columns:1fr 1fr;gap:3px}#c2tools button{display:flex;align-items:center;justify-content:center;height:38px;border:1px solid transparent;background:none;border-radius:9px;color:#343A56;cursor:pointer}#c2tools svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#c2tools svg [fill]:not([fill=none]){stroke-width:1.1}#c2tools button:hover{background:#EEF1F6}#c2tools button.on{background:#DCE5F2;border-color:#4E6E9E}
#c2wrap{position:relative;overflow:hidden}#c2svg{width:100%;height:100%;display:block;user-select:none;-webkit-user-select:none;background:#D9DEE6;cursor:crosshair;touch-action:none}
#c2fillc{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;max-width:calc(100% - 24px);background:#fff;border:1px solid #E3E7EE;border-radius:12px;padding:6px 8px;font:600 12.5px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.08);z-index:4}#c2fillc[hidden]{display:none}#c2fillc button{width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #C9D2E0;cursor:pointer;padding:0}#c2fillc button.on{box-shadow:0 0 0 2px #343A56}#c2fillc input{width:30px;height:26px;border:0;padding:0;background:none;cursor:pointer}#c2mbox{position:absolute;right:12px;top:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:min(560px,calc(100% - 24px));background:#fff;border:2px solid #D8B04A;border-radius:12px;padding:7px 10px;font:500 13px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.1);z-index:5}#c2mbox[hidden]{display:none}#c2mbox b{font-weight:700;color:#1F2433}#c2mbox label{display:flex;align-items:center;gap:4px;white-space:nowrap}#c2mbox input{width:62px;padding:5px 6px;border:1px solid #C9D2E0;border-radius:8px;font:600 14px Inter;text-align:right}#c2mbox input:focus{outline:2px solid #D8B04A;border-color:#D8B04A}#c2mbox button{font:700 12.5px Inter;border:1px solid #C9961F;background:#D8B04A;color:#1F2433;border-radius:8px;padding:6px 11px;cursor:pointer}#c2mbox span{color:#5B6380}#c2selc{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid #E3E7EE;border-radius:12px;padding:6px 8px;font:500 13px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.08);z-index:4}#c2selc[hidden]{display:none}#c2selc button{font:600 12.5px Inter;border:1px solid #E3E7EE;background:#fff;border-radius:8px;padding:5px 9px;color:#343A56;cursor:pointer}#c2selc button.red{color:#B3362D;border-color:#EBC3BF}#c2selc button:disabled{opacity:.45;cursor:default}#c2selN{font-weight:700;color:#4E6E9E}#c2ptc{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid #E3E7EE;border-radius:12px;padding:6px 8px;font:500 13px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.08);z-index:4}#c2ptc[hidden]{display:none}#c2ptc button{font:600 12.5px Inter;border:1px solid #E3E7EE;background:#fff;border-radius:8px;padding:5px 9px;color:#343A56;cursor:pointer}#c2ptc button.on{background:#EEF2F8;border-color:#4E6E9E}#c2comp{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid #E3E7EE;border-radius:12px;padding:6px 8px;font:500 13px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.08);z-index:4}#c2comp[hidden]{display:none}#c2comp button{border:1px solid #DCE3EE;background:#F5F6F8;border-radius:8px;padding:5px 9px;font:600 12.5px Inter;color:#343A56;cursor:pointer}#c2comp button.on{background:#D8B04A;border-color:#C9961F;color:#1F2433}#c2comp button:disabled{opacity:.45;cursor:default}
#c2hint{position:absolute;left:12px;bottom:12px;max-width:70%;background:#fff;border:1px solid #E3E7EE;border-radius:10px;padding:8px 12px;font:500 13px Inter;color:#343A56;box-shadow:0 4px 14px rgba(0,0,0,.06)}
#c2side{background:#fff;border-left:1px solid #E3E7EE;padding:12px 14px 30px;overflow:auto;font:400 13px/1.45 Inter}#c2side details{border-bottom:1px solid #E3E7EE;padding:7px 0}#c2side summary{font:600 13.5px Lexend,Inter;color:#343A56;cursor:pointer;list-style:none}#c2side summary::before{content:'▸ ';color:#8FA6C4}#c2side details[open] summary::before{content:'▾ '}
#c2side .row{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}#c2side .sw{border:2px solid transparent;border-radius:8px;padding:4px 7px;font:600 12px Inter;cursor:pointer;background:#F5F6F8}#c2side .sw.on{border-color:#343A56}#c2side label{display:flex;align-items:center;gap:6px;margin:5px 0}#c2side label[hidden],#c2side p[hidden]{display:none}
#c2side input[type=number],#c2side input[type=text],#c2side select{padding:5px 6px;border:1px solid #E3E7EE;border-radius:8px;font:500 13px Inter;min-width:0}#c2side input[type=number]{width:64px}#c2side input[type=text]{flex:1}
#c2side .b{display:block;width:100%;margin:5px 0;padding:8px;border-radius:10px;border:1px solid #E3E7EE;background:#fff;font:600 13px Inter;cursor:pointer}#c2side .b.p{background:#343A56;color:#fff;border-color:#343A56}#c2side .b.y{background:#D8B04A;border-color:#D8B04A;color:#1F2433}#c2side .two{display:flex;gap:5px}#c2side .two .b{margin:3px 0}
#c2side .lt{display:inline-block;width:34px;height:0;border-top:2px solid #1F2433;vertical-align:middle}#c2retMsg{font-weight:600}#c2retMsg.ok{color:#2f7d5b}#c2retMsg.ko{color:#9a4337}
@media (orientation:portrait) and (max-width:760px){:root{--hh:46px}
 #app{grid-template-rows:46px 1fr auto!important;grid-template-columns:1fr!important}#app>header{grid-row:1}#view{grid-row:2;grid-column:1}
 nav#tools{grid-row:3;grid-column:1;display:flex!important;flex-direction:row;align-items:stretch;overflow-x:auto;overflow-y:hidden;gap:2px;padding:4px 6px!important;border-right:0;border-top:1px solid #E3E7EE;height:auto}
 nav#tools .tg{display:flex;align-items:center;gap:2px;padding:0 4px!important;border-right:1px solid #EEF1F6;flex:none}nav#tools .tgl{display:none}nav#tools .tgb{display:flex!important;gap:2px}nav#tools .ib{width:40px!important;height:40px}
 #app.showpanel aside{top:46px!important;bottom:52px!important}header .t{display:none!important}header .ib{height:36px;min-width:36px;padding:0 6px}#hint{bottom:8px!important;left:8px!important;right:8px!important;padding:5px 9px!important;font-size:11.5px}#badge{font-size:11px}
 #cad2d{top:46px;grid-template-columns:1fr!important;grid-template-rows:1fr auto}#c2wrap{grid-row:1}#c2tools{grid-row:2;display:flex;overflow-x:auto;overflow-y:hidden;padding:4px 6px;border-right:0;border-top:1px solid #E3E7EE;gap:2px}
 #c2tools h5{display:none}#c2tools .c2g{display:flex;gap:2px;padding-right:6px;border-right:1px solid #EEF1F6}#c2tools button{width:40px;height:40px;flex:none}
 #cad2d.side #c2side{display:block;position:absolute;left:0!important;right:0!important;top:auto!important;bottom:52px!important;height:58%!important;width:auto!important;border-radius:16px 16px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.2);z-index:6}}
#rotTip{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:90;background:#343A56;color:#fff;border-radius:12px;padding:9px 12px 9px 14px;font:500 13px Inter;display:none;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:90vw}
#rotTip button{border:0;background:#D8B04A;color:#1F2433;border-radius:8px;padding:5px 9px;font:600 12px Inter}
@media (orientation:portrait) and (max-width:760px){body:not(.rotOk) #rotTip{display:flex}}
@media (max-width:900px),(max-height:520px){#cad2d{grid-template-columns:76px 1fr}#c2side{display:none}#cad2d.side #c2side{display:block;position:absolute;right:0;top:0;bottom:0;width:min(300px,82vw);z-index:5;box-shadow:-10px 0 30px rgba(0,0,0,.18)}
 #c2tools{padding:4px 3px 12px}#c2tools button{height:32px}#c2tools svg{width:20px;height:20px}#c2tools h5{font-size:7.5px;margin:6px 2px 2px}#c2hint{font-size:11.5px;padding:5px 8px;left:6px;bottom:6px}#m2d button{padding:5px 8px}
 #app.showpanel{grid-template-columns:52px 1fr 0!important}#app.showpanel aside{display:block!important;position:fixed;right:0;top:var(--hh,56px);bottom:0;width:min(300px,82vw);z-index:40;box-shadow:-10px 0 30px rgba(0,0,0,.18)}}
@media (max-width:900px),(max-height:520px){#bPanel{position:sticky;right:0;z-index:3;background:#fff;box-shadow:-8px 0 10px #fff}}
@media (max-height:520px){:root{--hh:46px}#hint{padding:5px 10px!important;font-size:12px;bottom:56px!important}#app{grid-template-rows:46px 1fr!important}#cad2d{top:46px}header .t{display:none!important}header .ib{height:36px;min-width:36px;padding:0 6px}}
`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const brand=$('.brand');brand.querySelector('.b3').textContent='CAD';
brand.insertAdjacentHTML('afterend','<div id="m2d" role="group" aria-label="Modo de trabajo"><button type="button" data-m="2d" aria-pressed="false">2D</button><button type="button" data-m="3d" class="on" aria-pressed="true">3D</button></div>');

/* móvil: panel desplegable y aviso para girar */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#bPanel')&&!$('#cad2d').hidden){e.stopPropagation();e.preventDefault();$('#cad2d').classList.toggle('side');}},true);
document.body.insertAdjacentHTML('beforeend','<div id="rotTip">En horizontal se ve más grande<button id="rotOk">Entendido</button></div>');
try{if(localStorage.getItem('cp.rotOk'))document.body.classList.add('rotOk');}catch(e){}
document.getElementById('rotOk').onclick=()=>{document.body.classList.add('rotOk');try{localStorage.setItem('cp.rotOk','1');}catch(e){}};
addEventListener('orientationchange',()=>setTimeout(()=>dispatchEvent(new Event('resize')),300));
const IC_NEW={"fill": "<path d=\"M5 11l6-6 8 8-6 6z\" fill=\"#F4E1A0\"/><path d=\"M11 5l-1.5-1.5\"/><path d=\"M19.5 16c0 1.6 1 2.5 1 3.5a1 1 0 0 1-2 0c0-1 1-1.9 1-3.5z\" fill=\"#D8B04A\"/>", "pl": "<path d=\"M3 18L9 8l6 7 6-10\"/><circle cx=\"3\" cy=\"18\" r=\"1.6\" fill=\"#D8B04A\"/><circle cx=\"9\" cy=\"8\" r=\"1.6\" fill=\"#D8B04A\"/><circle cx=\"15\" cy=\"15\" r=\"1.6\" fill=\"#D8B04A\"/><circle cx=\"21\" cy=\"5\" r=\"1.6\" fill=\"#D8B04A\"/>", "rect": "<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\"/><circle cx=\"4\" cy=\"18\" r=\"1.6\" fill=\"#D8B04A\"/><circle cx=\"20\" cy=\"6\" r=\"1.6\" fill=\"#D8B04A\"/>", "poly": "<path d=\"M12 3l8 5v8l-8 5-8-5V8z\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" fill=\"#D8B04A\"/>", "bez": "<path d=\"M4 18C7 4 17 20 20 6\"/><path d=\"M4 18L9 9M20 6l-4 9\" stroke-dasharray=\"2 2\"/><rect x=\"2.5\" y=\"16.5\" width=\"3\" height=\"3\" fill=\"#D8B04A\"/><rect x=\"18.5\" y=\"4.5\" width=\"3\" height=\"3\" fill=\"#D8B04A\"/><circle cx=\"9\" cy=\"9\" r=\"1.4\" fill=\"#fff\"/><circle cx=\"16\" cy=\"15\" r=\"1.4\" fill=\"#fff\"/>", "dimL": "<path d=\"M4 7v10M20 7v10M4 12h16\"/><path d=\"M4 12l3-2v4zM20 12l-3-2v4z\" fill=\"currentColor\"/>", "dimR": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M12 12l5.6-5.6\"/><path d=\"M17.6 6.4l-3.2.9 2.3 2.3z\" fill=\"currentColor\"/><text x=\"5\" y=\"20\" font-size=\"7\" font-weight=\"700\" fill=\"currentColor\" stroke=\"none\">R</text>", "dimD": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M6.3 17.7L17.7 6.3\"/><path d=\"M17.7 6.3l-3.2.9 2.3 2.3zM6.3 17.7l3.2-.9-2.3-2.3z\" fill=\"currentColor\"/>"};
const IC={"pt": "<circle cx=\"12\" cy=\"12\" r=\"2.6\" fill=\"currentColor\"/><path d=\"M12 4v4M12 16v4M4 12h4M16 12h4\"/>", "seg": "<path d=\"M5 19L19 5\"/><rect x=\"2.5\" y=\"16.5\" width=\"5\" height=\"5\" fill=\"#D8B04A\"/><rect x=\"16.5\" y=\"2.5\" width=\"5\" height=\"5\" fill=\"#D8B04A\"/>", "line": "<path d=\"M2 22L22 2\"/><circle cx=\"8\" cy=\"16\" r=\"2\" fill=\"#D8B04A\"/><circle cx=\"16\" cy=\"8\" r=\"2\" fill=\"#D8B04A\"/>", "circ": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 12L18 6\"/><circle cx=\"12\" cy=\"12\" r=\"1.6\" fill=\"#D8B04A\"/>", "arc": "<path d=\"M4 17A9 9 0 0 1 20 17\"/><path d=\"M12 17L4 17M12 17L20 17\" stroke-dasharray=\"2 2\"/><circle cx=\"12\" cy=\"17\" r=\"1.6\" fill=\"#D8B04A\"/>", "par": "<path d=\"M3 15L15 3M9 21L21 9\"/><path d=\"M10 9l4 4\" stroke-dasharray=\"2 2\"/><path d=\"M14 13l-.5-2.5M14 13l-2.5-.5\"/>", "perp": "<path d=\"M4 20H20M12 20V4\"/><path d=\"M12 15h5v5\" fill=\"none\"/>", "meas": "<path d=\"M3 17L17 3l4 4L7 21z\" fill=\"#F4E1A0\"/><path d=\"M7 13l2 2M10 10l1.5 1.5M13 7l2 2M8.5 11.5l1 1M11.5 8.5l1 1\"/>", "del": "<path d=\"M4 15l9-9 7 7-6 6H8z\" fill=\"#F3D9D4\"/><path d=\"M8 19L4 15M13 19h7M9.5 9.5l7 7\"/>", "pan": "<path d=\"M8 13V6a1.5 1.5 0 0 1 3 0v6M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3 13.5a1.5 1.5 0 0 1 2.3-1.9L8 14\"/>"};
Object.assign(IC,IC_NEW,{
sel:'<path d="M5 3l13 9-6 1.5L9 20z" fill="#DCE5F2"/>',
trim:'<path d="M3 12h18M12 3v18" /><path d="M14.5 9.5l5-5M14.5 4.5l5 5" stroke="#d6402b"/>',
extend:'<path d="M3 15h10" /><path d="M13 15h5" stroke-dasharray="2 2"/><path d="M20 4v16"/><path d="M15 12l3 3-3 3"/>',
fil:'<path d="M4 20V11a7 7 0 0 1 7-7h9"/><path d="M4 4h4M4 4v4" stroke-dasharray="1.5 2"/>',
cha:'<path d="M4 20V9l5-5h11"/><path d="M4 4h5M4 4v5" stroke-dasharray="1.5 2"/>',
mov:'<path d="M12 3v18M3 12h18"/><path d="M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
cop:'<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
rot:'<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/><circle cx="12" cy="12" r="1.5" fill="#D8B04A"/>',
sca:'<rect x="3" y="11" width="10" height="10"/><path d="M8 3h13v13" stroke-dasharray="2 2"/><path d="M13 11l6-6M15 5h4v4"/>',
mir:'<path d="M12 2v20" stroke-dasharray="2 2"/><path d="M9 6L3 18h6z" fill="#DCE5F2"/><path d="M15 6l6 12h-6z"/>',
arr:'<circle cx="12" cy="12" r="1.5" fill="#D8B04A"/><circle cx="12" cy="4.5" r="2"/><circle cx="18.5" cy="8.3" r="2"/><circle cx="18.5" cy="15.7" r="2"/><circle cx="12" cy="19.5" r="2"/><circle cx="5.5" cy="15.7" r="2"/><circle cx="5.5" cy="8.3" r="2"/>',
hat:'<rect x="4" y="4" width="16" height="16"/><path d="M4 12l8-8M4 20L20 4M12 20l8-8"/>',
txt:'<path d="M5 5h14M12 5v14M9 19h6"/>'});
Object.assign(IC,{c3:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="4" r="1.6" fill="#D8B04A"/><circle cx="5.1" cy="16" r="1.6" fill="#D8B04A"/><circle cx="18.9" cy="16" r="1.6" fill="#D8B04A"/>',
a3:'<path d="M4 17a9 9 0 0 1 16 0"/><circle cx="4" cy="17" r="1.6" fill="#D8B04A"/><circle cx="12" cy="8.2" r="1.6" fill="#D8B04A"/><circle cx="20" cy="17" r="1.6" fill="#D8B04A"/>',
polyL:'<path d="M7 19h10l3-9-8-6-8 6z"/><path d="M7 19h10" stroke="#D8B04A" stroke-width="2.4"/>',
ell:'<ellipse cx="12" cy="12" rx="9" ry="5.5"/><path d="M3 12h18M12 6.5v11" stroke-dasharray="1.6 1.6"/>',
div:'<path d="M3 19h18"/><path d="M3 19L19 5" stroke-dasharray="2 2"/><circle cx="7.5" cy="19" r="1.4" fill="#D8B04A"/><circle cx="12" cy="19" r="1.4" fill="#D8B04A"/><circle cx="16.5" cy="19" r="1.4" fill="#D8B04A"/>',
off:'<path d="M4 18c4-10 12-10 16 0"/><path d="M4 12c4-8 12-8 16 0" stroke-dasharray="2 2"/>',
brk:'<path d="M3 12h7M14 12h7"/><path d="M12 6v3M12 15v3" stroke="#D8B04A"/>',
arrR:'<rect x="3" y="3" width="5" height="5"/><rect x="10" y="3" width="5" height="5"/><rect x="17" y="3" width="4" height="5"/><rect x="3" y="10" width="5" height="5"/><rect x="10" y="10" width="5" height="5"/><rect x="3" y="17" width="5" height="4"/>'});
const T=[['Dibujo',[['pt','Punto'],['seg','Segmento'],['line','Recta'],['pl','Polilínea'],['rect','Rectángulo'],['poly','Polígono regular'],['polyL','Polígono dado el lado'],['ell','Elipse por sus ejes'],['bez','Curva Bézier (pluma)'],['txt','Texto']]],
 ['Compás',[['circ','Circunferencia con compás'],['arc','Arco con compás'],['c3','Circunferencia por tres puntos'],['a3','Arco por tres puntos']]],['Escuadra y cartabón',[['par','Paralela'],['perp','Perpendicular'],['div','Dividir en partes iguales']]],
 ['Modificar',[['sel','Seleccionar'],['trim','Recortar'],['extend','Alargar'],['fil','Empalme'],['cha','Chaflán'],['mov','Mover'],['cop','Copiar'],['rot','Girar'],['sca','Escalar'],['mir','Simetría'],['arr','Matriz polar'],['arrR','Matriz rectangular'],['off','Equidistancia'],['brk','Partir'],['del','Borrar']]],
 ['Acotar y rayar',[['dimL','Cota lineal'],['dimR','Cota de radio'],['dimD','Cota de diámetro'],['hat','Rayado'],['fill','Relleno de color']]],['Medir y vista',[['meas','Medir con el escalímetro'],['pan','Mover la vista']]]];
const RET2=[
 {t:'Mediatriz de un segmento',c:'1.º y 2.º ESO',set:()=>[{t:'seg',a:[90,95],b:[200,120]}],chk:()=>{const A=[90,95],B=[200,120],M=[(A[0]+B[0])/2,(A[1]+B[1])/2],u=dirU(sub(B,A));return redL().some(e=>Math.abs(dot(dirU(sub(e.b,e.a)),u))<.01&&lineD(e,M)<.6);}},
 {t:'Bisectriz de un ángulo',c:'1.º y 2.º ESO',set:()=>[{t:'seg',a:[90,60],b:[230,60]},{t:'seg',a:[90,60],b:[175,160]}],chk:()=>{const V2=[90,60],a1=0,a2=Math.atan2(100,85),bi=[Math.cos((a1+a2)/2),Math.sin((a1+a2)/2)];return redL().some(e=>Math.abs(Math.abs(dot(dirU(sub(e.b,e.a)),bi))-1)<2e-4&&lineD(e,V2)<.6);}},
 {t:'Perpendicular por un punto',c:'1.º y 2.º ESO',set:()=>[{t:'line',a:[60,80],b:[230,110]},{t:'pt',p:[140,150]}],chk:()=>{const u=dirU([170,30]);return redL().some(e=>Math.abs(dot(dirU(sub(e.b,e.a)),u))<.01&&lineD(e,[140,150])<.6);}},
 {t:'Triángulo equilátero dado el lado',c:'2.º ESO',set:()=>[{t:'seg',a:[110,70],b:[190,70]}],chk:()=>{const A=[110,70],B=[190,70],C=[150,70+80*Math.sqrt(3)/2],ok=(p,q)=>redL().some(e=>e.t==='seg'&&(dist(e.a,p)<.6&&dist(e.b,q)<.6||dist(e.a,q)<.6&&dist(e.b,p)<.6));return ok(A,C)&&ok(B,C);}},
 {t:'Hexágono inscrito en una circunferencia',c:'2.º ESO',set:()=>[{t:'circ',c:[148,105],rad:50},{t:'pt',p:[148,105]}],chk:()=>polyChk([148,105],50,6)},
 {t:'Pentágono inscrito en una circunferencia',c:'2.º ESO y 1.º Bach.',set:()=>[{t:'circ',c:[148,105],rad:50},{t:'pt',p:[148,105]}],chk:()=>polyChk([148,105],50,5)},
 {t:'Tangente a una circunferencia desde un punto',c:'3.º ESO y 1.º Bach.',set:()=>[{t:'circ',c:[120,105],rad:35},{t:'pt',p:[120,105]},{t:'pt',p:[215,105]}],chk:()=>redL().some(e=>lineD(e,[215,105])<.6&&Math.abs(lineD(e,[120,105])-35)<.6)},
 {t:'Enlace de dos rectas con un arco de radio 25',c:'3.º ESO y 1.º Bach.',set:()=>[{t:'seg',a:[60,60],b:[200,60]},{t:'seg',a:[60,60],b:[60,170]}],chk:()=>arcChk([[[85,85],25]])},
 {t:'Circunferencia tangente exterior con centro dado',c:'3.º ESO y 1.º Bach.',set:()=>[{t:'circ',c:[110,105],rad:30},{t:'pt',p:[110,105]},{t:'pt',p:[200,105]}],chk:()=>arcChk([[[200,105],60]])},
 {t:'Pentágono dado el lado',c:'1.º Bach.',set:()=>[{t:'seg',a:[125,60],b:[175,60]}],chk:()=>polyChk([150,60+25/Math.tan(Math.PI/5)],25/Math.sin(Math.PI/5),5)},
 {t:'Hexágono dado el lado',c:'2.º ESO',set:()=>[{t:'seg',a:[125,60],b:[175,60]}],chk:()=>polyChk([150,60+25*Math.sqrt(3)],50,6)},
 {t:'Óvalo dado el eje mayor',c:'3.º ESO y 1.º Bach.',set:()=>[{t:'seg',a:[60,100],b:[180,100]}],chk:()=>arcChk([[[100,100],40],[[140,100],40],[[120,100+20*Math.sqrt(3)],80],[[120,100-20*Math.sqrt(3)],80]])},
 {t:'Ovoide dado el eje menor',c:'1.º Bach.',set:()=>[{t:'seg',a:[110,80],b:[190,80]}],chk:()=>arcChk([[[150,80],40],[[110,80],80],[[190,80],80],[[150,120],40*(2-Math.SQRT2)]])},
 {t:'Elipse, los focos dados los ejes',c:'1.º Bach.',set:()=>[{t:'seg',a:[90,105],b:[210,105]},{t:'seg',a:[150,69],b:[150,141]}],chk:()=>[[102,105],[198,105]].every(f=>E.some(e=>e.r==='res'&&e.t==='pt'&&dist(e.p,f)<.6))}];
const HELP_LT='<span class="lt"></span>';
document.body.insertAdjacentHTML('beforeend',`<div id="cad2d" hidden><div id="c2tools">${T.map(([g,L])=>`<h5>${g}</h5><div class="c2g">`+L.map(([k,n])=>`<button data-t="${k}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24">${IC[k]}</svg></button>`).join('')+'</div>').join('')}</div>
<div id="c2wrap"><svg id="c2svg"></svg><svg id="c2ins" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></svg><div id="c2hint"></div></div>
<div id="c2side">
<details open><summary>Trazo</summary><div class="row"><span class="sw" data-r="aux1" style="color:${COL.aux1}">Auxiliar azul</span><span class="sw" data-r="aux2" style="color:${COL.aux2}">Auxiliar verde</span><span class="sw" data-r="res" style="color:${COL.res}">Resultado</span></div>
<div class="row"><span class="sw on" data-lt="auto">Automático</span><span class="sw" data-lt="cg">Continua gruesa</span><span class="sw" data-lt="cf">Continua fina</span><span class="sw" data-lt="dis">Discontinua</span><span class="sw" data-lt="eje">Trazo y punto</span></div>
<p style="color:#5b6274;font-size:12px;margin:2px 0">Azul y verde para la construcción. Rojo para el resultado, que es lo que pasa a 3D.</p></details>
<details open id="c2med"><summary>Medidas de la herramienta</summary><label data-for="poly polyL">Lados del polígono <input type="number" id="c2n" min="3" max="24" value="6"></label><label data-for="circ arc">Abertura fija del compás <input type="number" id="c2r" min="0" value="0"> mm</label>
<label data-for="fil cha">Radio o distancia de empalme y chaflán <input type="number" id="c2f" min="0" value="10"> mm</label><label data-for="rot">Ángulo para girar <input type="number" id="c2a" value="90"> °</label><label data-for="sca">Factor para escalar <input type="number" id="c2s" step="0.1" value="2"></label><label data-for="arr">Copias de la matriz <input type="number" id="c2c" min="2" max="36" value="6"></label>
<label data-for="par perp">Trazar como <select id="c2pm"><option value="seg">Segmento, el siguiente clic marca el final</option><option value="line">Recta hasta los márgenes</option></select></label>
<label data-for="par off">Distancia <input type="number" id="c2d" min="0" step="0.5" value="0"> mm <small style="color:#7b8396">0 = por donde hagas clic</small></label>
<label data-for="div">Partes iguales <input type="number" id="c2p" min="2" max="40" value="5"></label>
<label data-for="arrR">Filas <input type="number" id="c2rf" min="1" max="30" value="3"></label><label data-for="arrR">Columnas <input type="number" id="c2rc" min="1" max="30" value="4"></label><label data-for="arrR">Separación horizontal <input type="number" id="c2rx" step="1" value="30"> mm</label><label data-for="arrR">Separación vertical <input type="number" id="c2ry" step="1" value="30"> mm</label>
<label data-for="txt">Texto <input type="text" id="c2t" placeholder="A, B, O1…"></label><label data-for="txt">Altura del texto <input type="number" id="c2th" min="2" value="5"> mm</label><p id="c2medNo" style="color:#7b8396;font-size:12px;margin:4px 0">Esta herramienta no necesita medidas. Elige una con compás, polígono, matriz o equidistancia para ver aquí sus valores.</p></details>
<details><summary>Lámina y cajetín</summary><div class="two"><select id="c2tpl" style="flex:1"><option value="">Plantilla…</option><option value="blanco">Lámina en blanco</option><option value="diedrico">Diédrico, con línea de tierra</option><option value="vistas">Hoja de vistas, sistema europeo</option><option value="cartel">Cartel A3 con márgenes y tercios</option></select><button class="b" id="c2tplGo" style="width:auto;margin:0">Aplicar</button></div><div class="row"><span class="sw on" data-pk="tec">Técnica, con cajetín</span><span class="sw" data-pk="lib">Libre, sin margen ni cajetín</span></div><div class="row"><span class="sw on" data-pp="A4">A4</span><span class="sw" data-pp="A3">A3</span><span class="sw on" data-po="h">Horizontal</span><span class="sw" data-po="v">Vertical</span></div>
<label>Escala <select id="c2k"><option value="1">1:1</option><option value="0.5">1:2</option><option value="0.2">1:5</option><option value="2">2:1</option><option value="5">5:1</option></select></label>
<label>Título <input type="text" id="cjT"></label><label>Nombre <input type="text" id="cjN"></label><label>Curso y grupo <input type="text" id="cjG"></label><label>Lámina n.º <input type="number" id="cjL" min="1" value="1"></label>
<label><input type="checkbox" id="c2grid" checked> Cuadrícula</label><label><input type="checkbox" id="c2gd" checked> Guías de alineación a 0°, 30°, 45°, 60° y 90°</label></details>
<details><summary>Capas</summary>${[['aux','Auxiliares'],['res','Resultado'],['dat','Datos del ejercicio'],['dim','Cotas'],['txt','Texto'],['hatch','Rayados'],['fill','Colores'],['img','Imagen de referencia']].map(([k,n])=>`<label><input type="checkbox" data-lay="${k}" checked> ${n}</label>`).join('')}</details>
<details><summary>Imagen de referencia</summary><button class="b" id="c2img">Insertar una imagen</button><input type="file" id="c2imgIn" accept="image/*" hidden>
<div id="c2imgOpt" hidden><label>Transparencia <input type="range" id="c2op" min="10" max="100" value="45" style="flex:1"></label><label>Ancho <input type="number" id="c2iw" min="10" step="5"> mm</label><div class="two"><button class="b" id="c2imv">Mover la imagen</button><button class="b" id="c2irm">Quitar</button></div></div></details>
<details><summary>Retos que se corrigen solos</summary><select id="c2ret" style="width:100%;margin:6px 0">${RET2.map((r,i)=>`<option value="${i}">${r.t} · ${r.c}</option>`).join('')}</select><div class="two"><button class="b" id="c2retGo">Empezar</button><button class="b p" id="c2retChk">Comprobar</button></div><p id="c2retMsg"></p></details>
<div class="two" style="margin-top:8px"><button class="b" id="c2undo">Deshacer</button><button class="b" id="c2clear">Limpiar</button></div>
<button class="b" id="c2play">Repetir la construcción</button><button class="b" id="c2demo">Ejemplo, un óvalo</button>
<div class="two"><button class="b" id="c2png">Descargar</button><button class="b" id="c2ent">Entregar</button></div>
<button class="b y" id="c2to3">Pasar a 3D</button></div></div>`);
const svg=$('#c2svg'),hint=$('#c2hint');
const HINT={c3:'Clic en tres puntos. La circunferencia pasa por los tres; su centro es el cruce de las mediatrices.',a3:'Clic en el punto de inicio, en un punto intermedio y en el punto final del arco.',polyL:'Clic en los dos extremos de un lado. El polígono se construye a la izquierda del lado, del primer punto al segundo. Los lados se eligen en el panel.',ell:'Clic en el centro, en el extremo del eje mayor y en un punto que marque la mitad del eje menor.',div:'Clic en un segmento. Se marcan los puntos que lo dividen en las partes iguales del panel, como con el teorema de Tales.',off:'Clic en un segmento, una recta, una circunferencia o un arco y luego hacia el lado de la copia. Con una distancia en el panel la copia sale a esa distancia; con 0, pasa por donde hagas clic.',brk:'Clic en un segmento o un arco justo en el punto por donde quieres partirlo en dos.',arrR:'Selecciona trazos con la flecha y haz clic en cualquier punto de la lámina. Se copian en filas y columnas con la separación del panel.',ptd:'Punto a distancia. Haz clic en el punto de partida (se engancha a puntos, extremos y centros). Luego escribe la distancia, o distancia;ángulo en grados, y pulsa Intro.',fill:'Elige un color arriba y haz clic dentro de una zona cerrada por trazos rojos o de datos. Haz clic en un color ya puesto para cambiarlo.',pt:'Haz clic para marcar un punto.',seg:'Clic en el primer punto y clic en el segundo. Para una medida exacta, tras el primer clic escribe la longitud (o longitud;ángulo) y pulsa Intro.',line:'Dos puntos por los que pasa la recta.',circ:'Clic en el centro y clic en un punto de la circunferencia. Para un radio exacto, tras clicar el centro escribe el radio (por ejemplo 20) y pulsa Intro. Arriba puedes mantener la abertura para seguir con la misma, como con el compás sin cerrar (tecla M).',arc:'Centro, punto de inicio y punto final, hacia cualquier lado. Con «Mantener la abertura» (tecla M) todos los arcos salen con la misma, ideal para mediatrices.',
 par:'Clic en una recta o segmento y luego en el punto por el que pasa la paralela. Si trazas segmentos, un clic más marca dónde acaba. Con una distancia en el panel, el segundo clic solo elige el lado.',perp:'Clic en una recta o segmento y luego en el punto por el que pasa la perpendicular. Si trazas segmentos, un clic más marca dónde acaba.',meas:'Clic en dos puntos para medir la distancia real, según la escala.',del:'Clic en un trazo para borrarlo, o arrastra un recuadro para borrar varios a la vez (de izquierda a derecha, lo que queda entero dentro; de derecha a izquierda, todo lo que toca).',pl:'Clic en cada vértice. Doble clic o Intro para terminar. Clic en el primer punto para cerrarla.',rect:'Clic en una esquina y clic en la esquina opuesta.',poly:'Clic en el centro y clic en un vértice. El número de lados está en el panel.',bez:'Clic para poner un nodo. Arrastra al hacer clic para curvar. Doble clic o Intro para terminar. Clic en el primer nodo para cerrarla.',
 dimL:'Clic en el primer punto, en el segundo y en el sitio de la línea de cota.',dimR:'Clic en una circunferencia o arco para poner su radio.',dimD:'Clic en una circunferencia para poner su diámetro.',pan:'Arrastra para mover la lámina. La rueda acerca y aleja.',img:'Arrastra la imagen para colocarla.',
 sel:'Clic en un trazo para seleccionarlo. Para coger muchos, arrastra un recuadro en una zona vacía. De izquierda a derecha (azul) coge lo que queda entero dentro; de derecha a izquierda (verde) coge todo lo que toca. Ctrl+A selecciona todo.',trim:'Clic en el trozo de trazo que quieres quitar. Se corta en las intersecciones.',extend:'Clic cerca del extremo de un segmento para alargarlo hasta el siguiente trazo.',fil:'Clic en dos segmentos que se cortan. Se redondea la esquina con el radio del panel.',cha:'Clic en dos segmentos que se cortan. Se corta la esquina con la distancia del panel.',
 mov:'Con trazos seleccionados, clic en el punto base y clic en el destino.',cop:'Con trazos seleccionados, clic en el punto base y clic en el destino de la copia.',rot:'Con trazos seleccionados, clic en el centro de giro. Usa el ángulo del panel.',sca:'Con trazos seleccionados, clic en el centro. Usa el factor del panel.',mir:'Con trazos seleccionados, clic en dos puntos del eje de simetría.',arr:'Con trazos seleccionados, clic en el centro de la matriz. Usa las copias del panel.',
 hat:'Clic dentro de un contorno cerrado de trazos rojos para rayarlo.',txt:'Escribe el texto en el panel y haz clic donde quieras ponerlo.'};
function setTool(t){tool=t;D=null;{let n=0;document.querySelectorAll('#c2med [data-for]').forEach(l=>{const on=l.dataset.for.split(' ').includes(t);l.hidden=!on;if(on)n++;});const m=document.getElementById('c2medNo');if(m)m.hidden=n>0;}if(typeof fillUI==='function')fillUI();if(typeof compUI==='function'){TAKE=null;compUI();}document.querySelectorAll('#c2tools button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));hint.textContent=HINT[t]||'';draw();}
function setRole(r){role=r;document.querySelectorAll('[data-r]').forEach(b=>b.classList.toggle('on',b.dataset.r===r));}
document.querySelectorAll('#c2tools button').forEach(b=>b.onclick=()=>setTool(b.dataset.t));document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>setRole(b.dataset.r));
document.querySelectorAll('[data-lt]').forEach(b=>b.onclick=()=>{LT=b.dataset.lt;document.querySelectorAll('[data-lt]').forEach(x=>x.classList.toggle('on',x===b));});
document.querySelectorAll('[data-lay]').forEach(c=>c.onchange=()=>{LAY[c.dataset.lay]=c.checked;draw();});
const push=()=>{hist.push(JSON.stringify(E));if(hist.length>200)hist.shift();};
const stamp=e=>{if(!e.r)e.r=role;if(!e.lt)e.lt=LT==='auto'?(e.r==='res'?'cg':e.r==='dat'?'cg':'cf'):LT;if(!e.tool)e.tool=tool;return e;};
const add=e=>{push();E.push(stamp(e));draw();};
function addMany(L){push();L.forEach(e=>E.push(stamp(e)));draw();}
/* geometría */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),dist=(a,b)=>len(sub(a,b)),dirU=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l];};
const NA=x=>((x%(2*Math.PI))+2*Math.PI)%(2*Math.PI),ang=(c,p)=>Math.atan2(p[1]-c[1],p[0]-c[0]),onC=(c,r,a)=>[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)];
const angOk=(e,p)=>{if(e.t!=='arc')return true;return NA(ang(e.c,p)-e.a0)<=NA(e.a1-e.a0)+1e-6;};
const onSeg=(e,p)=>{if(e.t!=='seg')return true;const d=sub(e.b,e.a),L=dot(d,d),t=dot(sub(p,e.a),d)/L;return t>-1e-6&&t<1+1e-6;};
const isL=e=>e.t==='seg'||e.t==='line',isC=e=>e.t==='circ'||e.t==='arc',geo=e=>isL(e)||isC(e);
function inter(e1,e2){let P=[];
 if(isL(e1)&&isL(e2)){const r=sub(e1.b,e1.a),s=sub(e2.b,e2.a),den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return [];const q=sub(e2.a,e1.a),t=(q[0]*s[1]-q[1]*s[0])/den;P=[[e1.a[0]+t*r[0],e1.a[1]+t*r[1]]];}
 else if(isL(e1)&&isC(e2)||isC(e1)&&isL(e2)){const L=isL(e1)?e1:e2,C=isL(e1)?e2:e1,d=sub(L.b,L.a),f=sub(L.a,C.c),a=dot(d,d),b=2*dot(f,d),c=dot(f,f)-C.rad*C.rad,D2=b*b-4*a*c;if(D2<0)return [];const sq=Math.sqrt(D2);P=[(-b-sq)/(2*a),(-b+sq)/(2*a)].map(t=>[L.a[0]+t*d[0],L.a[1]+t*d[1]]);}
 else if(isC(e1)&&isC(e2)){const d=dist(e1.c,e2.c);if(d<1e-9||d>e1.rad+e2.rad+1e-9||d<Math.abs(e1.rad-e2.rad)-1e-9)return [];const a=(e1.rad*e1.rad-e2.rad*e2.rad+d*d)/(2*d),h=Math.sqrt(Math.max(0,e1.rad*e1.rad-a*a)),u=sub(e2.c,e1.c).map(v=>v/d),m=[e1.c[0]+a*u[0],e1.c[1]+a*u[1]];P=[[m[0]-h*u[1],m[1]+h*u[0]],[m[0]+h*u[1],m[1]-h*u[0]]];}
 return P.filter(p=>onSeg(e1,p)&&onSeg(e2,p)&&angOk(e1,p)&&angOk(e2,p));}
const bzSeg=(P,i,j)=>[P[i].p,[P[i].p[0]+P[i].h[0],P[i].p[1]+P[i].h[1]],[P[j].p[0]-P[j].h[0],P[j].p[1]-P[j].h[1]],P[j].p];
const bzPt=(c,t)=>{const u=1-t;return [u*u*u*c[0][0]+3*u*u*t*c[1][0]+3*u*t*t*c[2][0]+t*t*t*c[3][0],u*u*u*c[0][1]+3*u*u*t*c[1][1]+3*u*t*t*c[2][1]+t*t*t*c[3][1]];};
function bzSamples(e){const P=e.P,o=[P[0].p],n=P.length,m=e.closed?n:n-1;for(let i=0;i<m;i++){const c=bzSeg(P,i,(i+1)%n);for(let k=1;k<=24;k++)o.push(bzPt(c,k/24));}return o;}
function keyPts(){const K2=[],A=(p,k)=>{const q=[p[0],p[1]];q.k=k;K2.push(q);};E.forEach(e=>{if(!visE(e))return;if(e.t==='bez')e.P.forEach(q=>A(q.p,'Nodo'));if(e.t==='pt')A(e.p,'Punto');if(e.t==='seg'){A(e.a,'Extremo');A(e.b,'Extremo');A([(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2],'Punto medio');}if(e.t==='line')A(e.a,'Punto');if(e.t==='circ'){A(e.c,'Centro');[0,1,2,3].forEach(i=>A(onC(e.c,e.rad,i*Math.PI/2),'Cuadrante'));}if(e.t==='arc'){A(e.c,'Centro');A(onC(e.c,e.rad,e.a0),'Extremo');A(onC(e.c,e.rad,e.a1),'Extremo');}});
 if(D){const lp=D.a||D.c||(D.pts&&D.pts[0])||(D.P&&D.P[0]&&D.P[0].p);if(lp)A(lp,'Inicio');}
 const C=E.filter(e=>geo(e)&&visE(e));for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++)inter(C[i],C[j]).forEach(q=>A(q,'Intersección'));return K2;}
function nearOn(e,p){if(e.t==='circ'){const u=dirU(sub(p,e.c));return [e.c[0]+u[0]*e.rad,e.c[1]+u[1]*e.rad];}if(e.t==='arc'){if(!angOk(e,p))return null;const u=dirU(sub(p,e.c));return [e.c[0]+u[0]*e.rad,e.c[1]+u[1]*e.rad];}if(isL(e)){const d=sub(e.b,e.a),L=dot(d,d);let t=dot(sub(p,e.a),d)/L;if(e.t==='seg')t=Math.max(0,Math.min(1,t));return [e.a[0]+t*d[0],e.a[1]+t*d[1]];}return null;}
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>p[1])!==(P[j][1]>p[1])&&p[0]<(P[j][0]-P[i][0])*(p[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;}return c;};
function eDist(e,p){if(e.t==='pt')return dist(e.p,p);if(e.t==='txt')return dist(e.p,p)<e.s*1.2?0:1e9;if(e.t==='hatch')return inPoly(p,e.poly)?0.5:1e9;if(e.t==='fill')return e.polys.reduce((c,P)=>c^inPoly(p,P),false)?0.8:1e9;
 if(e.t==='bez'){const S=bzSamples(e);let m=1e9;for(let i=1;i<S.length;i++)m=Math.min(m,eDist({t:'seg',a:S[i-1],b:S[i]},p));return m;}if(e.t==='dim')return Math.min(dist(e.tp||e.o||e.a,p),e.k==='L'?dist([(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2],p):1e9);
 if(e.t==='circ')return Math.abs(dist(e.c,p)-e.rad);if(e.t==='arc')return angOk(e,p)?Math.abs(dist(e.c,p)-e.rad):1e9;
 const d=sub(e.b,e.a),L=dot(d,d);let t=dot(sub(p,e.a),d)/L;if(e.t==='seg')t=Math.max(0,Math.min(1,t));return dist(p,[e.a[0]+t*d[0],e.a[1]+t*d[1]]);}
function ePts(e){if(e.t==='pt'||e.t==='txt')return [e.p];if(e.t==='seg'||e.t==='line'){const o=[];for(let i=0;i<=24;i++)o.push(lerp2(e.a,e.b,i/24));return o;}if(e.t==='hatch')return e.poly;if(e.t==='fill')return [].concat(...e.polys);if(e.t==='dim'){if(e.k==='L')return [e.a,e.b,e.o];return [e.c,e.tp];}try{return samples(e);}catch(_){return [];}}
function DA(){const PW=PAPER.w,PH=PAPER.h,m=PKIND==='tec'?10:0;return [m,m,PW-m,PH-m];}
function clipL(a,b){/* recta infinita por a y b recortada a la zona de dibujo (dentro de los márgenes) */const [x0,y0,x1,y1]=DA(),d=[b[0]-a[0],b[1]-a[1]];let t0=-1e9,t1=1e9;
 for(const [p,q] of [[-d[0],a[0]-x0],[d[0],x1-a[0]],[-d[1],a[1]-y0],[d[1],y1-a[1]]]){if(Math.abs(p)<1e-12){if(q<0)return null;continue;}const r=q/p;if(p<0){if(r>t1)return null;if(r>t0)t0=r;}else{if(r<t0)return null;if(r<t1)t1=r;}}
 return [[a[0]+d[0]*t0,a[1]+d[1]*t0],[a[0]+d[0]*t1,a[1]+d[1]*t1]];}
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function boxPick(a,b){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]),win=b[0]>=a[0],inB=q=>q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1;return E.filter(e=>{if(!visE(e))return false;const P=ePts(e);if(!P.length)return false;return win?P.every(inB):P.some(inB);});}
function selMsg(){hint.textContent=SEL.size?SEL.size+' '+(SEL.size===1?'trazo seleccionado':'trazos seleccionados')+'. Pulsa Supr o «Borrar selección» para eliminarlos, o elige Mover, Copiar, Girar, Escalar, Simetría o Matriz.':HINT.sel;selUI();}
function pick(p,filt){let best=null,bd=8*pxmm();E.forEach(e=>{if(filt&&!filt(e))return;if(!visE(e))return;const d=eDist(e,p);if(d<bd){bd=d;best=e;}});return best;}
const redL=()=>E.filter(e=>e.r==='res'&&isL(e)),lineD=(e,p)=>{const u=dirU(sub(e.b,e.a)),q=sub(p,e.a);return Math.abs(q[0]*u[1]-q[1]*u[0]);};
function arcChk(L){return L.every(([c,r])=>E.some(e=>e.r==='res'&&(e.t==='arc'||e.t==='circ')&&dist(e.c,c)<.6&&Math.abs(e.rad-r)<.6));}
function polyChk(c,r,n){const side=2*r*Math.sin(Math.PI/n),S=E.filter(e=>e.r==='res'&&e.t==='seg'&&Math.abs(dist(e.a,c)-r)<.6&&Math.abs(dist(e.b,c)-r)<.6&&Math.abs(dist(e.a,e.b)-side)<.6);return S.length>=n;}
/* vista */
const pxmm=()=>vb.w/(svg.clientWidth||800);
function toMM(ev){const r=svg.getBoundingClientRect();return [vb.x+(ev.clientX-r.left)/r.width*vb.w,-(vb.y+(ev.clientY-r.top)/r.height*vb.h)];}
function snap(p){const px=pxmm(),tol=20*px;let best=null,bd=tol;const KP=keyPts();KP.forEach(k=>{const d=dist(k,p)*(k.k==='Punto medio'||k.k==='Cuadrante'?1.35:1);if(d<bd){bd=d;best=k;}});if(best)return {p:[best[0],best[1]],s:true,k:best.k};
 let on=null,od=9*px;E.forEach(e=>{if(!geo(e)||!visE(e))return;const q=nearOn(e,p);if(q){const d=dist(q,p);if(d<od){od=d;on=q;}}});if(on&&od<4*px)return {p:on,s:true,k:'Sobre el trazo'};
 if(GUIDES){const C=[];KP.filter(k=>k.k!=='Cuadrante'&&dist(k,p)<400).forEach(q=>GA.forEach(a=>{const u=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)],v=sub(p,q),t=dot(v,u),pd=Math.abs(v[0]*u[1]-v[1]*u[0]);if(pd<7*px&&Math.abs(t)>6*px)C.push({q,u,a,pd,P:[q[0]+u[0]*t,q[1]+u[1]*t],pri:q.k==='Inicio'?0:1});}));
  if(C.length){C.sort((x,y)=>(x.pri-y.pri)||(x.pd-y.pd));const g=C[0];const h=C.find(c=>dist(c.q,g.q)>1e-6&&Math.abs(c.u[0]*g.u[1]-c.u[1]*g.u[0])>.2);
   if(h){const r=g.u,s=h.u,den=r[0]*s[1]-r[1]*s[0],qq=sub(h.q,g.q),t=(qq[0]*s[1]-qq[1]*s[0])/den,X=[g.q[0]+t*r[0],g.q[1]+t*r[1]];if(dist(X,p)<10*px)return {p:X,s:true,k:'Cruce de guías',G:[g,h]};}
   return {p:g.P,s:true,k:(g.q.k==='Inicio'?'Desde el inicio ':'Alineado ')+(g.a%180)+'°',G:[g]};}}
 if(on)return {p:on,s:true,k:'Sobre el trazo'};
 if(grid){const g=[Math.round(p[0]/5)*5,Math.round(p[1]/5)*5];if(dist(g,p)<tol*.6)return {p:g,s:false};}return {p,s:false};}
const Y=v=>-v,fm=v=>String(Math.round(v*10)/10).replace('.',','),real=v=>v/K;
let GUIDES=true;const GA=[0,30,45,60,90,120,135,150];
const layOf=e=>e.t==='dim'?'dim':e.t==='txt'?'txt':e.t==='hatch'?'hatch':e.t==='fill'?'fill':e.r==='dat'?'dat':e.r==='res'?'res':'aux',visE=e=>LAY[layOf(e)];
/* dibujo de los elementos */
function dimShape(e,col){const w=`stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" fill="none"`,fs=3.5,ar=(p,u)=>{const n=[-u[1],u[0]],L=3,W=.9;return `<polygon points="${p[0]},${Y(p[1])} ${p[0]-u[0]*L+n[0]*W},${Y(p[1]-u[1]*L+n[1]*W)} ${p[0]-u[0]*L-n[0]*W},${Y(p[1]-u[1]*L-n[1]*W)}" fill="${col}"/>`;},tx=(p,a,t)=>`<text x="${p[0]}" y="${Y(p[1])}" font-size="${fs}" font-family="Inter" font-weight="600" fill="${col}" text-anchor="middle" transform="rotate(${-a} ${p[0]} ${Y(p[1])})">${t}</text>`;
 if(e.k==='L'){const d=sub(e.b,e.a),L=len(d),u=[d[0]/L,d[1]/L],n=[-u[1],u[0]],o=dot(sub(e.o,e.a),n),A=[e.a[0]+n[0]*o,e.a[1]+n[1]*o],B=[e.b[0]+n[0]*o,e.b[1]+n[1]*o],sg=Math.sign(o)||1,ex=1.5*sg;
  let a=Math.atan2(u[1],u[0])*180/Math.PI;if(a>90)a-=180;if(a<-90)a+=180;const M=[(A[0]+B[0])/2+n[0]*1.4*sg,(A[1]+B[1])/2+n[1]*1.4*sg];
  return `<line x1="${e.a[0]+n[0]*sg}" y1="${Y(e.a[1]+n[1]*sg)}" x2="${A[0]+n[0]*ex}" y2="${Y(A[1]+n[1]*ex)}" ${w}/><line x1="${e.b[0]+n[0]*sg}" y1="${Y(e.b[1]+n[1]*sg)}" x2="${B[0]+n[0]*ex}" y2="${Y(B[1]+n[1]*ex)}" ${w}/><line x1="${A[0]}" y1="${Y(A[1])}" x2="${B[0]}" y2="${Y(B[1])}" ${w}/>`+ar(A,[-u[0],-u[1]])+ar(B,u)+tx(M,a,fm(real(L)));}
 const c=e.c,r=e.rad,u0=sub(e.tp,c),l0=len(u0)||1,u=[u0[0]/l0,u0[1]/l0],P=[c[0]+u[0]*r,c[1]+u[1]*r],Q=e.k==='D'?[c[0]-u[0]*r,c[1]-u[1]*r]:c,T2=[c[0]+u[0]*(r+8),c[1]+u[1]*(r+8)];
 let a=Math.atan2(u[1],u[0])*180/Math.PI;if(a>90)a-=180;if(a<-90)a+=180;
 return `<line x1="${Q[0]}" y1="${Y(Q[1])}" x2="${T2[0]}" y2="${Y(T2[1])}" ${w}/>`+ar(P,u)+(e.k==='D'?ar(Q,[-u[0],-u[1]]):'')+tx([T2[0]+u[0]*2,T2[1]+u[1]*2+1.2],a,(e.k==='D'?'Ø ':'R ')+fm(real(e.k==='D'?2*r:r)));}
let hid=0;
function shape(e,col,w,dash){const st=`stroke="${col}" stroke-width="${w}" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round"${dash?` stroke-dasharray="${dash}"`:''}`;
 if(e.t==='dim')return dimShape(e,col);
 if(e.t==='txt')return `<text x="${e.p[0]}" y="${Y(e.p[1])}" font-size="${e.s}" font-family="Inter" font-style="italic" font-weight="500" fill="${col}">${String(e.txt).replace(/[<&]/g,'')}</text>`;
 if(e.t==='fill')return `<path d="${e.polys.map(P=>'M'+P.map(p=>(+p[0]).toFixed(2)+' '+(-p[1]).toFixed(2)).join('L')+'Z').join('')}" fill="${col}" fill-rule="evenodd" stroke="none"/>`;
 if(e.t==='hatch'){const id='hc'+(hid++),pts=e.poly.map(p=>p[0]+','+Y(p[1])).join(' '),xs=e.poly.map(p=>p[0]),ys=e.poly.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let l='';
  for(let t=x0-(y1-y0);t<x1;t+=3)l+=`<line x1="${t}" y1="${Y(y0)}" x2="${t+(y1-y0)}" y2="${Y(y1)}"/>`;return `<clipPath id="${id}"><polygon points="${pts}"/></clipPath><g clip-path="url(#${id})" stroke="${col}" stroke-width=".9" vector-effect="non-scaling-stroke">${l.replace(/\/>/g,' vector-effect="non-scaling-stroke"/>')}</g>`;}
 if(e.t==='bez'){const P=e.P,n=P.length,m=e.closed?n:n-1;let d=`M${P[0].p[0]} ${Y(P[0].p[1])}`;for(let i=0;i<m;i++){const c=bzSeg(P,i,(i+1)%n);d+=` C${c[1][0]} ${Y(c[1][1])} ${c[2][0]} ${Y(c[2][1])} ${c[3][0]} ${Y(c[3][1])}`;}return `<path d="${d}" ${st}/>`;}
 if(e.t==='pt')return `<circle cx="${e.p[0]}" cy="${Y(e.p[1])}" r="${3*pxmm()}" fill="${col}"/>`;
 if(e.t==='seg')return `<line x1="${e.a[0]}" y1="${Y(e.a[1])}" x2="${e.b[0]}" y2="${Y(e.b[1])}" ${st}/>`;
 if(e.t==='line'){const c=clipL(e.a,e.b);if(!c)return '';return `<line x1="${c[0][0]}" y1="${Y(c[0][1])}" x2="${c[1][0]}" y2="${Y(c[1][1])}" ${st}/>`;}
 if(e.t==='circ')return `<circle cx="${e.c[0]}" cy="${Y(e.c[1])}" r="${e.rad}" ${st}/>`;
 if(e.t==='arc'){const sw=NA(e.a1-e.a0),p0=onC(e.c,e.rad,e.a0),p1=onC(e.c,e.rad,e.a1);return `<path d="M${p0[0]} ${Y(p0[1])} A${e.rad} ${e.rad} 0 ${sw>Math.PI?1:0} 0 ${p1[0]} ${Y(p1[1])}" ${st}/>`;}return '';}
const eShape=e=>e.t==='fill'?shape(e,e.col):shape(e,COL[e.r]||COL.dat,LTW[e.lt]||1.2,LTD[e.lt]);
function cajetin(){const PW=PAPER.w,PH=PAPER.h,w=Math.min(130,PW-20),h=24,x0=PW-10-w,y0=10,R=(x,y,ww,hh)=>`<rect x="${x}" y="${Y(y+hh)}" width="${ww}" height="${hh}" fill="#fff" stroke="#343A56" stroke-width="1" vector-effect="non-scaling-stroke"/>`,
 L=(x,y,t)=>`<text x="${x+1.2}" y="${Y(y)+2.6}" font-size="2" font-family="Inter" fill="#7b8396">${t}</text>`,V2=(x,y,t,s)=>`<text x="${x+1.2}" y="${Y(y)+6.6}" font-size="${s||3.4}" font-family="Inter" font-weight="600" fill="#1F2433">${String(t||'').replace(/[<&]/g,'')}</text>`,
 ks=K>=1?K+':1':'1:'+Math.round(1/K),fe=new Date().toLocaleDateString('es-ES');
 return R(x0,y0+16,w,8)+L(x0,y0+24,'TÍTULO')+V2(x0,y0+24,CJ.tit)+R(x0,y0+8,w*.68,8)+L(x0,y0+16,'NOMBRE')+V2(x0,y0+16,CJ.nom)+R(x0+w*.68,y0+8,w*.32,8)+L(x0+w*.68,y0+16,'CURSO Y GRUPO')+V2(x0+w*.68,y0+16,CJ.gru)+
  R(x0,y0,w*.4,8)+L(x0,y0+8,'FECHA')+V2(x0,y0+8,fe)+R(x0+w*.4,y0,w*.3,8)+L(x0+w*.4,y0+8,'ESCALA')+V2(x0+w*.4,y0+8,ks)+R(x0+w*.7,y0,w*.3,8)+L(x0+w*.7,y0+8,'LÁMINA N.º')+V2(x0+w*.7,y0+8,CJ.num)+
  `<text x="${x0+w}" y="${Y(y0-3.4)}" font-size="2.2" font-family="Inter" fill="#8FA6C4" text-anchor="end">creaplástica CAD</text>`;}
function partial(e,t){if(e.t==='seg')return {...e,b:[e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]};if(e.t==='line'){const c=clipL(e.a,e.b)||[e.a,e.b];return {...e,t:'seg',a:c[0],b:lerp2(c[0],c[1],t)};}
 if(e.t==='circ')return t>.995?e:{...e,t:'arc',a0:0,a1:2*Math.PI*t};if(e.t==='arc')return {...e,a1:e.a0+NA(e.a1-e.a0)*t};
 if(e.t==='bez'){const S=bzSamples(e),n=Math.max(2,Math.round(S.length*t)),o=[];for(let i=1;i<n;i++)o.push({t:'seg',a:S[i-1],b:S[i],r:e.r,lt:e.lt});return o;}return e;}
function penAt(e,t){if(e.t==='seg'||e.t==='line'){const q=partial(e,t);return q.b;}if(e.t==='circ')return onC(e.c,e.rad,2*Math.PI*t);if(e.t==='arc')return onC(e.c,e.rad,e.a0+NA(e.a1-e.a0)*t);if(e.t==='bez'){const S=bzSamples(e);return S[Math.min(S.length-1,Math.round((S.length-1)*t))];}return e.p||e.a||[0,0];}
let saveT=0;
function draw(){if(typeof selUI==='function')selUI();if(typeof mbUI==='function')mbUI();const W=svg.clientWidth||800,H=svg.clientHeight||600;vb.h=vb.w*H/W;svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);hid=0;let o='';const PW=PAPER.w,PH=PAPER.h;
 o+=`<rect class="desk" x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="#D9DEE6"/><rect class="desk" x="1.6" y="${-PH+2.2}" width="${PW}" height="${PH}" fill="rgba(31,36,51,.18)"/><rect x="0" y="${-PH}" width="${PW}" height="${PH}" fill="#fff"/>`;
 if(IMG&&LAY.img)o+=`<image href="${IMG.src}" x="${IMG.x}" y="${-(IMG.y+IMG.h)}" width="${IMG.w}" height="${IMG.h}" opacity="${IMG.op}" preserveAspectRatio="none"/>`+(tool==='img'?`<rect class="imgf" x="${IMG.x}" y="${-(IMG.y+IMG.h)}" width="${IMG.w}" height="${IMG.h}" fill="none" stroke="#4E6E9E" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`:'');
 if(grid){let g='';for(let x=0;x<=PW+1e-6;x+=5)g+=`<line x1="${x}" y1="${-PH}" x2="${x}" y2="0" stroke="${x%10?'#EEF1F6':'#DCE3EE'}" vector-effect="non-scaling-stroke"/>`;for(let y=0;y<=PH+1e-6;y+=5)g+=`<line x1="0" y1="${-y}" x2="${PW}" y2="${-y}" stroke="${y%10?'#EEF1F6':'#DCE3EE'}" vector-effect="non-scaling-stroke"/>`;o+=`<g class="grid">${g}</g>`;}
 o+=`<defs><clipPath id="c2clip"><rect x="0" y="${-PH}" width="${PW}" height="${PH}"/></clipPath></defs><g clip-path="url(#c2clip)">`;
 const list=RP?E.slice(0,RP.i):E;
 list.filter(e=>e.t==='fill').concat(list.filter(e=>e.t!=='fill')).forEach(e=>{if(!visE(e))return;if(SEL.has(e))o+=shape(e,'#F2C94C',(LTW[e.lt]||1.2)+5,'');o+=eShape(e);});
 if(RP&&E[RP.i]){const e=E[RP.i],q=partial(e,RP.t);(Array.isArray(q)?q:[q]).forEach(x=>o+=eShape(x));}
 o+='</g>';
 if(PKIND==='tec')o+=`<rect x="10" y="${-PH+10}" width="${PW-20}" height="${PH-20}" fill="none" stroke="#343A56" stroke-width="1.6" vector-effect="non-scaling-stroke"/><rect x="0" y="${-PH}" width="${PW}" height="${PH}" fill="none" stroke="#B9C2D0" vector-effect="non-scaling-stroke"/>`+cajetin();
 else o+=`<rect x="0" y="${-PH}" width="${PW}" height="${PH}" fill="none" stroke="#B9C2D0" vector-effect="non-scaling-stroke"/>`;
 LBL=[];if(D&&mouse&&!RP)o+=preview(mouse.p);
 else if(mouse&&!RP&&(tool==='circ'||tool==='arc')&&typeof radFix==='function'&&radFix()>0&&!TAKE)o+=pv({t:'circ',c:mouse.p,rad:radFix()},'3 4');
 if(mouse&&mouse.G&&!RP)mouse.G.forEach(g=>{const gc=clipL(g.q,[g.q[0]+g.u[0],g.q[1]+g.u[1]])||[g.q,g.q];o+=`<line x1="${gc[0][0]}" y1="${Y(gc[0][1])}" x2="${gc[1][0]}" y2="${Y(gc[1][1])}" stroke="#C9961F" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" opacity=".85"/><circle cx="${g.q[0]}" cy="${Y(g.q[1])}" r="${3*pxmm()}" fill="#C9961F"/>`;});
 if(mouse&&mouse.s&&!RP){const k=pxmm(),x=mouse.p[0],y=Y(mouse.p[1]),sym=mouse.k==='Punto medio'?`<polygon points="${x},${y-7*k} ${x+6*k},${y+4*k} ${x-6*k},${y+4*k}"`:mouse.k==='Centro'?`<circle cx="${x}" cy="${y}" r="${6*k}"`:mouse.k==='Intersección'?`<path d="M${x-6*k} ${y-6*k}L${x+6*k} ${y+6*k}M${x+6*k} ${y-6*k}L${x-6*k} ${y+6*k}"`:mouse.k==='Sobre el trazo'?`<path d="M${x-6*k} ${y+5*k}L${x+6*k} ${y+5*k}M${x} ${y-6*k}L${x} ${y+5*k}"`:`<rect x="${x-5.5*k}" y="${y-5.5*k}" width="${11*k}" height="${11*k}"`;
  o+=sym+` fill="rgba(216,176,74,.18)" stroke="#C9961F" stroke-width="2.2" vector-effect="non-scaling-stroke"/><text x="${x+9*k}" y="${y-9*k}" font-size="${11*k}" font-family="Inter" font-weight="700" fill="#8a6512" paint-order="stroke" stroke="#fff" stroke-width="${3*k}">${mouse.k||''}</text>`;}
 svg.innerHTML=o;drawIns();
 if(!RP){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('cp2d',JSON.stringify({E,CJ,PSZ,POR,K,PKIND}));}catch(e){}},700);}}
const pv=(e,da)=>shape(e,'#8FA6C4',1.2,da||'5 4');
const degOf=(a,b)=>(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)+360)%360;
let LBL=[];
function lbl(x,y,t){LBL.push(t);return '';}
function lblPx(P){return LBL.map((t,i)=>{const w=t.length*7.4+16,x=P.x+20,y=P.y+22+i*26;return `<rect x="${x}" y="${y}" width="${w}" height="22" rx="7" fill="#1F2433" fill-opacity=".88"/><text x="${x+w/2}" y="${y+15.5}" font-size="13" font-family="Inter" font-weight="700" fill="#fff" text-anchor="middle">${t}</text>`;}).join('');}
function segLbl(a,b){const n=[-(b[1]-a[1]),b[0]-a[0]],L=Math.hypot(n[0],n[1])||1,off=16*pxmm();return lbl((a[0]+b[0])/2+n[0]/L*off,(a[1]+b[1])/2+n[1]/L*off,fm(real(dist(a,b)))+' mm · '+degOf(a,b)+'°');}
function preview(p){let o='',lb='';
 if(D&&D.box){const a=D.box,b=D.b,win=b[0]>=a[0],x=Math.min(a[0],b[0]),w=Math.abs(b[0]-a[0]),y=Y(Math.max(a[1],b[1])),h=Math.abs(b[1]-a[1]),c=tool==='del'?'#D2453B':win?'#3D6FB6':'#2F8F5B';return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-width="${1.2*pxmm()}" ${win?'':`stroke-dasharray="${5*pxmm()} ${4*pxmm()}"`}/>`;}
 if(tool==='pt'&&D&&D.ref){o+=pv({t:'seg',a:D.ref,b:p},'3 3');const g=Math.round(Math.atan2(p[1]-D.ref[1],p[0]-D.ref[0])*180/Math.PI);o+=`<text x="${(D.ref[0]+p[0])/2}" y="${Y((D.ref[1]+p[1])/2)-3*pxmm()}" font-size="${13*pxmm()}" font-family="Inter" font-weight="700" fill="#343A56" text-anchor="middle">${fm(real(dist(D.ref,p)))} mm · ${(g+360)%360}°</text>`;}
 if(tool==='seg'||tool==='line'||tool==='meas')o+=pv({t:tool==='line'?'line':'seg',a:D.a,b:p});
 if((tool==='seg'||tool==='line')&&D.a&&dist(D.a,p)>1e-6)lb+=segLbl(D.a,p);
 if(tool==='meas')o+=`<text x="${(D.a[0]+p[0])/2}" y="${Y((D.a[1]+p[1])/2)-3*pxmm()}" font-size="${13*pxmm()}" font-family="Inter" font-weight="700" fill="#343A56" text-anchor="middle">${fm(real(dist(D.a,p)))} mm</text>`;
 if(tool==='circ')o+=pv({t:'circ',c:D.c,rad:dist(D.c,p)});if(tool==='arc'&&!D.p0)o+=pv({t:'circ',c:D.c,rad:radFix()>0?radFix():dist(D.c,p)},'3 4');
 if((tool==='circ'||(tool==='arc'&&!D.p0))&&D.c){const r=tool==='arc'&&radFix()>0?radFix():dist(D.c,p);if(r>1e-6){const u=dirU(sub(p,D.c)),q=[D.c[0]+u[0]*r,D.c[1]+u[1]*r];o+=pv({t:'seg',a:D.c,b:q},'2 3');lb+=lbl((D.c[0]+q[0])/2+(-u[1])*14*pxmm(),(D.c[1]+q[1])/2+u[0]*14*pxmm(),'R '+fm(real(r))+' mm · Ø '+fm(real(2*r))+' mm');}}
 if(tool==='arc'&&D.p0&&D.rad){lb+=lbl(p[0],p[1]+22*pxmm(),'R '+fm(real(D.rad))+' mm · '+Math.round(Math.abs(D.sw)*180/Math.PI)+'°');}
 if(tool==='arc'&&D.p0&&Math.abs(D.sw)>1e-3)o+=pv(D.sw>0?{t:'arc',c:D.c,rad:D.rad,a0:D.a0,a1:D.a0+D.sw}:{t:'arc',c:D.c,rad:D.rad,a0:D.a0+D.sw,a1:D.a0});
 if(tool==='pl'&&D.pts){o+=pv({t:'seg',a:D.pts[D.pts.length-1],b:p});if(dist(D.pts[D.pts.length-1],p)>1e-6)lb+=segLbl(D.pts[D.pts.length-1],p);for(let i=1;i<D.pts.length;i++)o+=shape({t:'seg',a:D.pts[i-1],b:D.pts[i]},COL[role],2);}
 if(tool==='rect'&&D.a){[[D.a,[p[0],D.a[1]]],[[p[0],D.a[1]],p],[p,[D.a[0],p[1]]],[[D.a[0],p[1]],D.a]].forEach(([a,b])=>o+=pv({t:'seg',a,b}));lb+=lbl((D.a[0]+p[0])/2,(D.a[1]+p[1])/2,fm(real(Math.abs(p[0]-D.a[0])))+' × '+fm(real(Math.abs(p[1]-D.a[1])))+' mm');}
 if(tool==='poly'&&D.c){const A=polyPts(D.c,p);A.forEach((q,i)=>o+=pv({t:'seg',a:q,b:A[(i+1)%A.length]}));if(A.length>1)lb+=lbl(D.c[0],D.c[1]-18*pxmm(),'Radio '+fm(real(dist(D.c,p)))+' mm · lado '+fm(real(dist(A[0],A[1])))+' mm');}
 if(tool==='bez'&&D.P){const P=D.P.concat(D.drag?[]:[{p,h:[0,0]}]);if(P.length>1)o+=shape({t:'bez',P},COL[role],2);D.P.forEach(q=>{o+=`<line x1="${q.p[0]-q.h[0]}" y1="${Y(q.p[1]-q.h[1])}" x2="${q.p[0]+q.h[0]}" y2="${Y(q.p[1]+q.h[1])}" stroke="#8FA6C4" vector-effect="non-scaling-stroke"/><rect x="${q.p[0]-2*pxmm()}" y="${Y(q.p[1])-2*pxmm()}" width="${4*pxmm()}" height="${4*pxmm()}" fill="#D8B04A"/><circle cx="${q.p[0]+q.h[0]}" cy="${Y(q.p[1]+q.h[1])}" r="${2*pxmm()}" fill="#fff" stroke="#4E6E9E" vector-effect="non-scaling-stroke"/>`;});}
 if(tool==='dimL'&&D.a&&!D.b)o+=pv({t:'seg',a:D.a,b:p},'3 3');if(tool==='dimL'&&D.b)o+=dimShape({k:'L',a:D.a,b:D.b,o:p},'#8FA6C4');
 if((tool==='par'||tool==='perp')&&D.ref){if(!D.p){const P=parBase(p),v=parDir();o+=pv({t:'line',a:P,b:[P[0]+v[0],P[1]+v[1]]});if(c2dist()>0&&tool==='par')lb+=lbl(P[0],P[1],'a '+fm(real(c2dist()))+' mm');}else{const t=dot(sub(p,D.p),D.v),Q=[D.p[0]+D.v[0]*t,D.p[1]+D.v[1]*t];o+=pv({t:'line',a:D.p,b:Q},'2 4')+shape({t:'seg',a:D.p,b:Q},COL[role],2);lb+=lbl(Q[0],Q[1],fm(real(Math.abs(t)))+' mm');}}
 if((tool==='c3'||tool==='a3')&&D.pts){const P=[...D.pts,p];P.forEach(q=>o+=`<circle cx="${q[0]}" cy="${Y(q[1])}" r="${2.2*pxmm()}" fill="#D8B04A"/>`);if(P.length===3){const c=circ3(...P);if(c)o+=pv(tool==='c3'?{t:'circ',c:c.c,rad:c.r}:arc3(P[0],P[1],P[2],c));}else if(P.length===2)o+=pv({t:'seg',a:P[0],b:P[1]},'3 3');}
 if(tool==='polyL'&&D.a&&dist(D.a,p)>1e-6){const A=polyLado(D.a,p);A.forEach((q,i)=>o+=pv({t:'seg',a:q,b:A[(i+1)%A.length]}));lb+=lbl(p[0],p[1],'Lado '+fm(real(dist(D.a,p)))+' mm');}
 if(tool==='ell'&&D.c){if(!D.a){o+=pv({t:'seg',a:D.c,b:p},'3 3');lb+=lbl(p[0],p[1],'Semieje mayor '+fm(real(dist(D.c,p)))+' mm');}else{const e=elipse(D.c,D.a,p);if(e)o+=pv(e);}}
 if(tool==='off'&&D.src){const q=offOf(D.src,p);if(q){o+=pv(q);lb+=lbl(p[0],p[1],'Distancia '+fm(real(isL(D.src)?dist(q.a,D.src.a):Math.abs(q.rad-D.src.rad)))+' mm');}o+=shape(D.src,'#F2C94C',5,'');}
 if((tool==='mov'||tool==='cop')&&D.base){const d=sub(p,D.base);SEL.forEach(e=>o+=pv(xform(e,[1,0,0,1,d[0],d[1]])));o+=pv({t:'seg',a:D.base,b:p},'2 3');}
 if(tool==='mir'&&D.a){const M=mirM(D.a,p);if(M)SEL.forEach(e=>o+=pv(xform(e,M)));o+=pv({t:'line',a:D.a,b:p},'10 3 2 3');}
 if((tool==='fil'||tool==='cha')&&D.s1)o+=shape(D.s1,'#F2C94C',5,'');
 return o;}
function polyPts(c,v){const n=Math.max(3,Math.min(24,+$('#c2n').value||6)),r=dist(c,v),a0=ang(c,v),o=[];for(let i=0;i<n;i++)o.push(onC(c,r,a0+i*2*Math.PI/n));return o;}
function finishPl(close){if(!D||!D.pts||D.pts.length<2){D=null;draw();return;}const P=D.pts,L=[];for(let i=1;i<P.length;i++)L.push({t:'seg',a:P[i-1],b:P[i]});if(close&&P.length>2)L.push({t:'seg',a:P[P.length-1],b:P[0]});D=null;addMany(L);}
function finishBez(close){if(!D||!D.P||D.P.length<2){D=null;draw();return;}const e={t:'bez',P:D.P.map(q=>({p:q.p,h:q.h})),closed:!!close};D=null;add(e);}
/* transformaciones afines [a,b,c,d,e,f] */
const ap=(M,p)=>[M[0]*p[0]+M[1]*p[1]+M[4],M[2]*p[0]+M[3]*p[1]+M[5]],av=(M,v)=>[M[0]*v[0]+M[1]*v[1],M[2]*v[0]+M[3]*v[1]];
function rotM(c,a){const co=Math.cos(a),si=Math.sin(a);return [co,-si,si,co,c[0]-co*c[0]+si*c[1],c[1]-si*c[0]-co*c[1]];}
function mirM(a,b){const d=dirU(sub(b,a));if(!len(sub(b,a)))return null;const xx=d[0]*d[0]-d[1]*d[1],xy=2*d[0]*d[1];return [xx,xy,xy,-xx,a[0]-xx*a[0]-xy*a[1],a[1]-xy*a[0]+xx*a[1]];}
function xform(e,M){const det=M[0]*M[3]-M[1]*M[2],sc=Math.sqrt(Math.abs(det)),q=JSON.parse(JSON.stringify(e));
 ['p','a','b','c','o','tp'].forEach(k=>{if(q[k])q[k]=ap(M,q[k]);});if(q.rad)q.rad*=sc;if(q.s)q.s*=sc;if(q.poly)q.poly=q.poly.map(p=>ap(M,p));if(q.polys)q.polys=q.polys.map(P=>P.map(p=>ap(M,p)));
 if(q.P)q.P=q.P.map(n=>({p:ap(M,n.p),h:av(M,n.h)}));
 if(e.t==='arc'){const s=ap(M,onC(e.c,e.rad,e.a0)),f=ap(M,onC(e.c,e.rad,e.a1));if(det>0){q.a0=ang(q.c,s);q.a1=ang(q.c,f);}else{q.a0=ang(q.c,f);q.a1=ang(q.c,s);}}return q;}
function applySel(M,copy){if(!SEL.size){hint.textContent='Primero selecciona trazos con la flecha.';return false;}push();const out=[];SEL.forEach(e=>{const q=xform(e,M);if(copy){E.push(q);out.push(q);}else{Object.keys(e).forEach(k=>delete e[k]);Object.assign(e,q);out.push(e);}});SEL=new Set(out);draw();return true;}
/* recortar, alargar, empalme y chaflán */
function trim(e,p){const others=E.filter(x=>x!==e&&geo(x)),X=[];others.forEach(o=>X.push(...inter(e.t==='line'?e:e,o)));
 const keep=x=>Object.assign(x,{r:e.r,lt:e.lt,tool:e.tool});let pieces=[];
 if(isL(e)){const d=sub(e.b,e.a),L2=dot(d,d),tp=q=>dot(sub(q,e.a),d)/L2,P=t=>[e.a[0]+d[0]*t,e.a[1]+d[1]*t],tc=tp(p);let ts=X.map(tp);if(e.t==='seg')ts=ts.filter(t=>t>1e-6&&t<1-1e-6);
  const lo=Math.max(...ts.filter(t=>t<tc),e.t==='seg'?0:-Infinity),hi=Math.min(...ts.filter(t=>t>tc),e.t==='seg'?1:Infinity),far=4000/Math.sqrt(L2);
  if(e.t==='seg'){if(lo>1e-6)pieces.push({t:'seg',a:e.a,b:P(lo)});if(hi<1-1e-6)pieces.push({t:'seg',a:P(hi),b:e.b});}
  else{if(isFinite(lo))pieces.push({t:'seg',a:P(lo-far),b:P(lo)});if(isFinite(hi))pieces.push({t:'seg',a:P(hi),b:P(hi+far)});}}
 else if(e.t==='circ'){const as=X.map(q=>NA(ang(e.c,q)));if(as.length<2){pieces=[];}else{const ac=NA(ang(e.c,p)),rel=as.map(a=>NA(a-ac)).sort((a,b)=>a-b),hi=ac+rel[0],lo=ac+rel[rel.length-1]-2*Math.PI;pieces.push({t:'arc',c:e.c,rad:e.rad,a0:hi,a1:lo+2*Math.PI});}}
 else if(e.t==='arc'){const sw=NA(e.a1-e.a0),sp=q=>NA(ang(e.c,q)-e.a0),sc=sp(p),ss=X.map(sp).filter(s=>s>1e-6&&s<sw-1e-6),lo=Math.max(0,...ss.filter(s=>s<sc)),hi=Math.min(sw,...ss.filter(s=>s>sc));
  if(lo>1e-6)pieces.push({t:'arc',c:e.c,rad:e.rad,a0:e.a0,a1:e.a0+lo});if(hi<sw-1e-6)pieces.push({t:'arc',c:e.c,rad:e.rad,a0:e.a0+hi,a1:e.a1});}
 else return false;push();const i=E.indexOf(e);E.splice(i,1,...pieces.map(keep));draw();return true;}
function extend(e,p){if(e.t!=='seg')return false;const endB=dist(p,e.b)<dist(p,e.a),d=sub(e.b,e.a),L2=dot(d,d),ln={t:'line',a:e.a,b:e.b};let best=null;
 E.filter(x=>x!==e&&geo(x)).forEach(o=>inter(ln,o).forEach(q=>{const t=dot(sub(q,e.a),d)/L2;if(endB?t>1+1e-6:t<-1e-6){const k=endB?t-1:-t;if(!best||k<best.k)best={k,q};}}));
 if(!best){hint.textContent='No hay ningún trazo en esa dirección hasta donde alargar.';return false;}push();if(endB)e.b=best.q;else e.a=best.q;draw();return true;}
function corner(s1,s2,dd,round){const r1=sub(s1.b,s1.a),r2=sub(s2.b,s2.a),den=r1[0]*r2[1]-r1[1]*r2[0];if(Math.abs(den)<1e-9){hint.textContent='Los segmentos son paralelos.';return;}
 const q=sub(s2.a,s1.a),t=(q[0]*r2[1]-q[1]*r2[0])/den,P=[s1.a[0]+t*r1[0],s1.a[1]+t*r1[1]];
 const far1=dist(s1.a,P)>dist(s1.b,P)?'a':'b',far2=dist(s2.a,P)>dist(s2.b,P)?'a':'b',u1=dirU(sub(s1[far1],P)),u2=dirU(sub(s2[far2],P)),th=Math.acos(Math.max(-1,Math.min(1,dot(u1,u2))));
 const dt=round?dd/Math.tan(th/2):dd;if(dt>dist(s1[far1],P)-1e-6||dt>dist(s2[far2],P)-1e-6){hint.textContent='El radio o la distancia es demasiado grande para estos segmentos.';return;}
 const T1=[P[0]+u1[0]*dt,P[1]+u1[1]*dt],T2=[P[0]+u2[0]*dt,P[1]+u2[1]*dt];push();s1[far1==='a'?'b':'a']=T1;s2[far2==='a'?'b':'a']=T2;
 if(round){const bi=dirU([u1[0]+u2[0],u1[1]+u2[1]]),C=[P[0]+bi[0]*dd/Math.sin(th/2),P[1]+bi[1]*dd/Math.sin(th/2)],a1=ang(C,T1),a2=ang(C,T2);E.push(stamp(NA(a2-a1)<Math.PI?{t:'arc',c:C,rad:dd,a0:a1,a1:a2,r:s1.r}:{t:'arc',c:C,rad:dd,a0:a2,a1:a1,r:s1.r}));}
 else E.push(stamp({t:'seg',a:T1,b:T2,r:s1.r}));draw();}

/* relleno de color por zonas cerradas */
function fillRegion(pt){const g=.25,PW=PAPER.w,PH=PAPER.h,W=Math.ceil(PW/g),H=Math.ceil(PH/g);
 if(pt[0]<0||pt[1]<0||pt[0]>PW||pt[1]>PH)return {err:'Haz clic dentro de la lámina.'};
 let B=E.filter(e=>visE(e)&&(e.r==='res'||e.r==='dat')&&['seg','line','circ','arc','bez'].includes(e.t));
 if(!B.length)B=E.filter(e=>visE(e)&&['seg','line','circ','arc','bez'].includes(e.t));
 if(!B.length)return {err:'Primero dibuja el contorno de la zona que quieres colorear.'};
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.lineWidth=2.2;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#000';
 const tp=q=>[q[0]/g,(PH-q[1])/g];
 B.forEach(e=>{let pts;if(e.t==='line'){pts=clipL(e.a,e.b);if(!pts)return;}
  else if(e.t==='circ'||e.t==='arc'){const sw=e.t==='circ'?2*Math.PI:NA(e.a1-e.a0),n=Math.max(24,Math.ceil(sw*e.rad/g/2));pts=[];for(let i=0;i<=n;i++)pts.push(onC(e.c,e.rad,(e.t==='circ'?0:e.a0)+sw*i/n));}
  else pts=samples(e);x.beginPath();pts.forEach((q,i)=>{const t=tp(q);i?x.lineTo(t[0],t[1]):x.moveTo(t[0],t[1]);});x.stroke();});
 const A=x.getImageData(0,0,W,H).data,M=new Uint8Array(W*H);for(let i=0;i<W*H;i++)if(A[i*4+3]>60)M[i]=2;
 const s0=tp(pt),sx=Math.floor(s0[0]),sy=Math.floor(s0[1]);if(sx<0||sy<0||sx>=W||sy>=H)return {err:'Haz clic dentro de la lámina.'};
 if(M[sy*W+sx])return {err:'Has hecho clic justo encima de un trazo. Haz clic un poco más dentro de la zona.'};
 const st=[sy*W+sx];M[sy*W+sx]=1;let leak=false,cnt=0;
 while(st.length){const i=st.pop(),cx=i%W,cy=(i-cx)/W;cnt++;if(cx===0||cy===0||cx===W-1||cy===H-1){leak=true;break;}
  for(const j of [i-1,i+1,i-W,i+W])if(!M[j]){M[j]=1;st.push(j);}}
 if(leak)return {err:'Esa zona no está cerrada y el color se saldría. Revisa que los trazos se toquen.'};
 // engorda la zona hasta la mitad del trazo para que no queden huecos blancos
 for(let r=0;r<2;r++){const add=[];for(let i=0;i<W*H;i++)if(M[i]===1){for(const j of [i-1,i+1,i-W,i+W])if(M[j]===2)add.push(j);}add.forEach(j=>M[j]=1);}
 const F=i=>M[i]===1,ed=new Map(),key=(a,b)=>a*(H+2)+b;
 for(let i=0;i<W*H;i++){if(!F(i))continue;const cx=i%W,cy=(i-cx)/W,e=(a,b,c,d)=>{const k=key(a,b);if(!ed.has(k))ed.set(k,[]);ed.get(k).push([c,d]);};
  if(!F(i-W))e(cx,cy,cx+1,cy);if(!F(i+1))e(cx+1,cy,cx+1,cy+1);if(!F(i+W))e(cx+1,cy+1,cx,cy+1);if(!F(i-1))e(cx,cy+1,cx,cy);}
 const polys=[];for(const [k0,l0] of ed){while(l0.length){const sy0=k0%(H+2),sx0=(k0-sy0)/(H+2),pts=[[sx0,sy0]];let cur=l0.pop(),guard=0;
  while(guard++<4e6){pts.push(cur);if(cur[0]===sx0&&cur[1]===sy0)break;const L=ed.get(key(cur[0],cur[1]));if(!L||!L.length)break;cur=L.pop();}
  const mid=[];for(let i=0;i<pts.length-1;i++)mid.push([(pts[i][0]+pts[i+1][0])/2*g,PH-(pts[i][1]+pts[i+1][1])/2*g]);
  const P=dpS(mid,.12);if(P.length>2)polys.push(P.map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]));}}
 return polys.length?{polys}:{err:'No se ha podido colorear esa zona.'};}
function dpS(P,t){if(P.length<4)return P;const m=Math.floor(P.length/2),a=dpL(P.slice(0,m+1),t),b=dpL(P.slice(m),t);return a.slice(0,-1).concat(b.slice(0,-1));}
function dpL(P,t){if(P.length<3)return P;const a=P[0],b=P[P.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let im=0,dm=0;for(let i=1;i<P.length-1;i++){const d=Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/L;if(d>dm){dm=d;im=i;}}
 if(dm<=t)return [a,b];const l=dpL(P.slice(0,im+1),t),r=dpL(P.slice(im),t);return l.slice(0,-1).concat(r);}
const FCOLS=['#B5584A','#E07A5F','#D8B04A','#F2CC8F','#81B29A','#4F6F65','#4E6E9E','#343A56','#9B5DE5','#F4A6C0','#1F2433','#FFFFFF'];
function fillUI(){const c=document.getElementById('c2fillc');if(!c)return;c.hidden=tool!=='fill';if(c.hidden)return;
 c.querySelectorAll('[data-fc]').forEach(b=>b.classList.toggle('on',b.dataset.fc.toLowerCase()===FILLCOL.toLowerCase()));document.getElementById('c2fcIn').value=FILLCOL;}
document.getElementById('c2wrap').insertAdjacentHTML('beforeend','<div id="c2fillc" hidden><span>Color</span>'+FCOLS.map(k=>`<button data-fc="${k}" title="${k}" style="background:${k}"></button>`).join('')+'<label title="Otro color"><input type="color" id="c2fcIn" value="#D8B04A"></label></div>');
document.getElementById('c2fillc').addEventListener('click',ev=>{const b=ev.target.closest('[data-fc]');if(!b)return;FILLCOL=b.dataset.fc;fillUI();});
document.getElementById('c2fcIn').addEventListener('input',ev=>{FILLCOL=ev.target.value;fillUI();});
/* contornos cerrados de trazos rojos */
function samples(e){if(e.t==='seg')return [e.a,e.b];if(e.t==='bez')return bzSamples(e);const sw=e.t==='circ'?2*Math.PI:NA(e.a1-e.a0),k=Math.max(8,Math.ceil(sw/(Math.PI/36))),o=[];for(let i=0;i<=k;i++)o.push(onC(e.c,e.rad,(e.t==='circ'?0:e.a0)+sw*i/k));return o;}
function loops(){const R=E.filter(e=>e.r==='res'&&(e.t==='seg'||e.t==='arc'||e.t==='circ'||e.t==='bez')),out=[];R.filter(e=>e.t==='circ'||e.t==='bez'&&e.closed).forEach(e=>out.push(samples(e).slice(0,-1)));
 const P=R.filter(e=>!(e.t==='circ'||e.t==='bez'&&e.closed)).map(samples),tol=.5;
 while(P.length){let loop=P.shift().slice(),g=0;while(P.length&&g++<800){const end=loop[loop.length-1];const i=P.findIndex(s=>dist(s[0],end)<tol||dist(s[s.length-1],end)<tol);if(i<0)break;let s=P.splice(i,1)[0];if(dist(s[0],end)>=tol)s=s.slice().reverse();loop.push(...s.slice(1));if(dist(loop[0],loop[loop.length-1])<tol)break;}
  if(loop.length>3&&dist(loop[0],loop[loop.length-1])<tol){loop.pop();out.push(loop);}}return out;}
const area=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2);
const V=(x,y)=>({x,y}),va=(a,b)=>V(a.x+b.x,a.y+b.y),vs=(a,b)=>V(a.x-b.x,a.y-b.y),vm=(a,k)=>V(a.x*k,a.y*k),vl=a=>Math.hypot(a.x,a.y),vn=a=>{const l=vl(a)||1;return V(a.x/l,a.y/l);},F=v=>v.toFixed(1),PT=a=>a.map(p=>F(p.x)+','+F(p.y)).join(' ');
function scr(p){const r=svg.getBoundingClientRect();return V((p[0]-vb.x)/vb.w*r.width,(-p[1]-vb.y)/vb.h*r.height);}
function iCompass(C,Pn){const r=vl(vs(Pn,C));if(r<3)return iPencil(Pn);const u=vn(vs(Pn,C)),n=V(u.y,-u.x),L=r/2+Math.max(46,r*.3),h=Math.sqrt(Math.max(1,L*L-r*r/4)),M=vm(va(C,Pn),.5),H0=va(M,vm(n,-h)),H1=va(M,vm(n,h)),H=H0.y<H1.y?H0:H1,
 dl=vn(vs(Pn,H)),Q=vs(Pn,vm(dl,16)),dn=vn(vs(C,H)),Qn=vs(C,vm(dn,8));
 return `<g opacity=".93"><line x1="${F(H.x)}" y1="${F(H.y)}" x2="${F(Qn.x)}" y2="${F(Qn.y)}" stroke="#6b7385" stroke-width="5.5" stroke-linecap="round"/><line x1="${F(Qn.x)}" y1="${F(Qn.y)}" x2="${F(C.x)}" y2="${F(C.y)}" stroke="#2b2f3a" stroke-width="2"/>
 <line x1="${F(H.x)}" y1="${F(H.y)}" x2="${F(Q.x)}" y2="${F(Q.y)}" stroke="#6b7385" stroke-width="5.5" stroke-linecap="round"/><line x1="${F(Q.x)}" y1="${F(Q.y)}" x2="${F(Pn.x)}" y2="${F(Pn.y)}" stroke="#E2A72E" stroke-width="4.5"/><circle cx="${F(Pn.x)}" cy="${F(Pn.y)}" r="2" fill="#2b2f3a"/>
 <line x1="${F(H.x)}" y1="${F(H.y)}" x2="${F(H.x+vn(vs(H,M)).x*20)}" y2="${F(H.y+vn(vs(H,M)).y*20)}" stroke="#343A56" stroke-width="6.5" stroke-linecap="round"/><circle cx="${F(H.x)}" cy="${F(H.y)}" r="7" fill="#343A56"/><circle cx="${F(H.x)}" cy="${F(H.y)}" r="2.6" fill="#E2A72E"/></g>`;}
function iPencil(Pn,dir){const d=vn(dir||V(.45,-1)),T=va(Pn,vm(d,12)),E2=va(Pn,vm(d,62)),n=V(-d.y,d.x),w=5.5;
 return `<g opacity=".96"><polygon points="${PT([Pn,va(T,vm(n,w)),va(E2,vm(n,w)),va(E2,vm(n,-w)),va(T,vm(n,-w))])}" fill="#E2A72E" stroke="#a87414" stroke-width="1"/><polygon points="${PT([Pn,va(T,vm(n,w)),va(T,vm(n,-w))])}" fill="#f1d9a8"/><circle cx="${F(Pn.x)}" cy="${F(Pn.y)}" r="1.8" fill="#2b2f3a"/>
 <polygon points="${PT([va(E2,vm(n,w)),va(E2,vm(n,-w)),va(va(E2,vm(d,8)),vm(n,-w)),va(va(E2,vm(d,8)),vm(n,w))])}" fill="#e98b8b"/></g>`;}
function iRuler(A,B){const u=vn(vs(B,A)),n0=V(-u.y,u.x),n=n0.y>0?n0:vm(n0,-1),l=vl(vs(B,A)),a=vs(A,vm(u,24)),b=va(B,vm(u,60)),W=28,mm=1/pxmm();let t='';
 const step=mm>=4?mm:mm*5;for(let s2=0,i=0;s2<=l+84;s2+=step,i++){const p=va(a,vm(u,s2)),k=(mm>=4?(i%10===0?12:i%5===0?8:5):(i%2===0?12:6));t+=`<line x1="${F(p.x)}" y1="${F(p.y)}" x2="${F(p.x+n.x*k)}" y2="${F(p.y+n.y*k)}" stroke="#8a7440" stroke-width=".9"/>`;}
 return `<g><polygon points="${PT([a,b,va(b,vm(n,W)),va(a,vm(n,W))])}" fill="rgba(244,225,160,.62)" stroke="#b39a5c" stroke-width="1.2"/>${t}</g>`;}
function iEscal(A,B){const u=vn(vs(B,A)),n0=V(-u.y,u.x),n=n0.y>0?n0:vm(n0,-1),l=vl(vs(B,A)),a=vs(A,vm(u,16)),b=va(B,vm(u,60)),W=30,mm=1/pxmm(),step=mm*5;let t='';
 for(let s2=0,i=0;s2<=l+50;s2+=step,i++){const p=va(A,vm(u,s2)),k=i%2===0?12:6;t+=`<line x1="${F(p.x)}" y1="${F(p.y)}" x2="${F(p.x+n.x*k)}" y2="${F(p.y+n.y*k)}" stroke="#555" stroke-width=".9"/>`;
  if(i%2===0&&step*2>18){const q=va(p,vm(n,21));t+=`<text x="${F(q.x)}" y="${F(q.y+3)}" style="font:700 9px Inter,sans-serif" fill="#444" text-anchor="middle">${fm(i*5/K)}</text>`;}}
 return `<g><polygon points="${PT([a,b,va(b,vm(n,W)),va(a,vm(n,W))])}" fill="rgba(250,250,250,.94)" stroke="#9aa0aa" stroke-width="1.2"/>${t}</g>`;}
function iSquares(A,B,perp){const u=vn(vs(B,A)),n=V(-u.y,u.x),l=170,o=A;
 const esc=[vs(o,vm(u,20)),va(vs(o,vm(u,20)),vm(u,l)),va(vs(o,vm(u,20)),vm(n,-l))];
 const sh=vm(u,-20),c0=va(va(o,sh),vm(n,-l*.95)),cart=[va(c0,vm(u,-0)),va(c0,vm(n,l*1.4)),va(c0,vm(u,-l*.8))];
 return `<g><polygon points="${PT(cart)}" fill="rgba(120,160,225,.30)" stroke="#3d6fb5" stroke-width="1.3" stroke-linejoin="round"/><polygon points="${PT(esc)}" fill="rgba(120,195,150,.34)" stroke="#3f8f68" stroke-width="1.3" stroke-linejoin="round"/></g>`;}
function drawIns(){const g=document.getElementById('c2ins');if(!g)return;
 if(RP){const e=E[RP.i];if(!e){g.innerHTML='';return;}const P=scr(penAt(e,RP.t));let o='';
  if(e.t==='circ'||e.t==='arc')o=iCompass(scr(e.c),P);else if(e.t==='seg'||e.t==='line'){const q=partial(e,RP.t),A=scr(e.t==='line'?q.a:e.a);o=(e.tool==='par'||e.tool==='perp'?iSquares(A,P):iRuler(A,P))+iPencil(P);}else o=iPencil(P);g.innerHTML=o;return;}
 if(!mouse||['pan','del','img','sel','trim','extend','fil','cha','hat','txt','dimR','dimD'].includes(tool)){g.innerHTML='';return;}const P=scr(mouse.p);let o='';
 if(tool==='circ'||tool==='arc'){const fr=radFix();if(D&&D.c){const ref=tool==='arc'&&D.p0?onC(D.c,D.rad,ang(D.c,mouse.p)):mouse.p;o=iCompass(scr(D.c),scr(ref));}else o=fr>0?iCompass(P,scr([mouse.p[0]+fr,mouse.p[1]])):iCompass(P,va(P,V(40,0)));}
 else if((tool==='seg'||tool==='line')&&D)o=iRuler(scr(D.a),P)+iPencil(P);
 else if(tool==='meas'&&D)o=iEscal(scr(D.a),P);
 else if((tool==='pl'&&D&&D.pts)||(tool==='rect'&&D&&D.a)||(tool==='dimL'&&D&&D.a&&!D.b))o=iRuler(scr(tool==='pl'?D.pts[D.pts.length-1]:D.a),P)+iPencil(P);
 else if((tool==='par'||tool==='perp')&&D&&D.ref){const d=sub(D.ref.b,D.ref.a),v=tool==='par'?d:[-d[1],d[0]];o=iSquares(P,scr([mouse.p[0]+v[0],mouse.p[1]+v[1]]))+iPencil(P);}
 else if(['mov','cop','rot','sca','mir','arr'].includes(tool))o='';else o=iPencil(P);
 g.innerHTML=o+(D&&LBL.length?lblPx(P):'');}

/* abertura del compás: recordar, bloquear y tomar de dos puntos */
let lastR=0,LOCK=false,TAKE=null;
function radFix(){if(LOCK&&lastR>0)return lastR;const f=(+$('#c2r').value||0)*K;return f>0?f:0;}
function selAll(){if(tool!=='sel')setTool('sel');E.forEach(e=>{if(visE(e))SEL.add(e);});draw();selMsg();}
function delSel(){if(!SEL.size){hint.textContent='No hay nada seleccionado.';return;}const n=SEL.size;push();E=E.filter(e=>!SEL.has(e));SEL.clear();draw();selUI();hint.textContent=n+(n===1?' trazo borrado.':' trazos borrados.')+' Si te equivocas, Deshacer (Ctrl+Z).';}
function selUI(){const c=$('#c2selc');if(!c)return;c.hidden=!(tool==='sel'||tool==='del');const n=$('#c2selN');if(n)n.textContent=SEL.size?SEL.size+' sel.':'';$('#c2selDel').disabled=!SEL.size;$('#c2selNone').disabled=!SEL.size;}
function ptUI(){selUI();const c=$('#c2ptc');if(!c)return;c.hidden=tool!=='pt';$('#c2ptFree').classList.toggle('on',!PTD);$('#c2ptDist').classList.toggle('on',PTD);}
function compUI(){ptUI();const c=$('#c2comp');if(!c)return;const on=tool==='circ'||tool==='arc';c.hidden=!on;if(!on)return;
 $('#c2cR').textContent=lastR>0?fm(real(lastR))+' mm':'sin abrir';const b=$('#c2cLock');b.classList.toggle('on',LOCK);b.textContent=LOCK?'🔒 Abertura fija':'Mantener la abertura';b.disabled=!(lastR>0)&&!LOCK;$('#c2cTake').classList.toggle('on',!!TAKE);}
document.getElementById('c2wrap').insertAdjacentHTML('beforeend','<div id="c2mbox" hidden></div>');
document.getElementById('c2wrap').insertAdjacentHTML('beforeend','<div id="c2selc" class="c2chip" hidden><button id="c2selAll">Seleccionar todo</button><button id="c2selDel" class="red">Borrar selección</button><button id="c2selNone">Quitar selección</button><span id="c2selN"></span></div>');
$('#c2selAll').onclick=selAll;$('#c2selDel').onclick=delSel;$('#c2selNone').onclick=()=>{SEL.clear();draw();selMsg();};
document.getElementById('c2wrap').insertAdjacentHTML('beforeend','<div id="c2ptc" class="c2chip" hidden><span>Punto</span><button id="c2ptFree" class="on">Donde hago clic</button><button id="c2ptDist">A una distancia de otro punto</button></div>');
$('#c2ptFree').onclick=()=>{PTD=false;D=null;ptUI();hint.textContent=HINT.pt;draw();};$('#c2ptDist').onclick=()=>{PTD=true;D=null;ptUI();hint.textContent=HINT.ptd;draw();};
document.getElementById('c2wrap').insertAdjacentHTML('beforeend','<div id="c2comp" hidden><span>Abertura del compás <b id="c2cR">sin abrir</b></span><button id="c2cLock">Mantener la abertura</button><button id="c2cTake">Tomar de dos puntos</button></div>');
$('#c2cLock').onclick=()=>{if(!LOCK&&!(lastR>0))return;LOCK=!LOCK;compUI();hint.textContent=LOCK?'Abertura fija de '+fm(real(lastR))+' mm. Cada clic es un centro, como con el compás sin cerrar.':HINT[tool];draw();};
$('#c2cTake').onclick=()=>{TAKE=TAKE?null:{};D=null;compUI();hint.textContent=TAKE?'Haz clic en dos puntos para tomar su distancia con el compás.':HINT[tool];};
/* ratón */
let panS=null,lastDn=null;
svg.addEventListener('pointerdown',ev=>{if(RP){stopReplay();return;}
 if(tool==='img'&&IMG&&ev.button===0){const p=toMM(ev);imgDrag={p,x:IMG.x,y:IMG.y};svg.setPointerCapture(ev.pointerId);return;}
 if(tool==='pan'||ev.button===1||ev.button===2){panS={x:ev.clientX,y:ev.clientY,vx:vb.x,vy:vb.y};svg.setPointerCapture(ev.pointerId);return;}
 const raw=toMM(ev),p=snap(raw).p;
 if(tool==='del'){const e=pick(raw);if(e){push();E.splice(E.indexOf(e),1);SEL.delete(e);draw();}else{ev.preventDefault();D={box:raw,b:raw};try{svg.setPointerCapture(ev.pointerId);}catch(_){}}return;}
 if(tool==='sel'){const e=pick(raw);if(e){SEL.has(e)?SEL.delete(e):SEL.add(e);draw();selMsg();}else{ev.preventDefault();D={box:raw,b:raw};try{svg.setPointerCapture(ev.pointerId);}catch(_){}}return;}
 if(tool==='trim'){const e=pick(raw,geo);if(e)trim(e,raw);return;}
 if(tool==='extend'){const e=pick(raw,x=>x.t==='seg');if(e)extend(e,raw);return;}
 if(tool==='fil'||tool==='cha'){const e=pick(raw,x=>x.t==='seg');if(!e)return;if(!D){D={s1:e};hint.textContent='Ahora el segundo segmento.';draw();return;}if(e!==D.s1)corner(D.s1,e,(+$('#c2f').value||0)*K,tool==='fil');D=null;hint.textContent=HINT[tool];draw();return;}
 if(tool==='fill'){const hit=E.find(e=>e.t==='fill'&&visE(e)&&eDist(e,raw)<1);if(hit){push();hit.col=FILLCOL;draw();return;}const R=fillRegion(raw);if(R.err){hint.textContent=R.err;return;}add({t:'fill',polys:R.polys,col:FILLCOL,r:'res'});hint.textContent='Zona coloreada. Sigue con otra zona o cambia de color.';return;}
 if(tool==='hat'){const L=loops().filter(P=>inPoly(raw,P)).sort((a,b)=>area(a)-area(b));if(!L.length){hint.textContent='No hay un contorno rojo cerrado alrededor de ese punto.';return;}add({t:'hatch',poly:L[0],r:'res'});return;}
 if(tool==='txt'){const t=$('#c2t').value.trim();if(!t){hint.textContent='Escribe primero el texto en el panel.';$('#c2t').focus();return;}add({t:'txt',p,txt:t,s:(+$('#c2th').value||5)});return;}
 if(tool==='pt'){if(PTD){if(!D){D={ref:p};hint.textContent='Punto de partida marcado. Mueve el ratón hacia donde va el nuevo punto y escribe la distancia (o distancia;ángulo) y pulsa Intro. También puedes hacer clic.';draw();return;}add({t:'pt',p});D=null;hint.textContent=HINT.ptd;return;}add({t:'pt',p});return;}
 if(tool==='mov'||tool==='cop'){if(!SEL.size){hint.textContent='Primero selecciona trazos con la flecha.';return;}if(!D){D={base:p};hint.textContent='Ahora el punto de destino.';return;}const d=sub(p,D.base);applySel([1,0,0,1,d[0],d[1]],tool==='cop');D=null;hint.textContent=HINT[tool];return;}
 if(tool==='rot'){applySel(rotM(p,(+$('#c2a').value||0)*Math.PI/180),false);return;}
 if(tool==='sca'){const f=+$('#c2s').value||1;applySel([f,0,0,f,p[0]-f*p[0],p[1]-f*p[1]],false);return;}
 if(tool==='arr'){if(!SEL.size){hint.textContent='Primero selecciona trazos con la flecha.';return;}const n=Math.max(2,Math.min(36,+$('#c2c').value||6)),base=[...SEL];push();for(let i=1;i<n;i++)base.forEach(e=>E.push(xform(e,rotM(p,i*2*Math.PI/n))));draw();return;}
 if(tool==='mir'){if(!SEL.size){hint.textContent='Primero selecciona trazos con la flecha.';return;}if(!D){D={a:p};hint.textContent='Ahora el segundo punto del eje.';return;}const M=mirM(D.a,p);D=null;if(M)applySel(M,true);hint.textContent=HINT.mir;return;}
 const now=performance.now(),dbl=lastDn&&now-lastDn.t<380&&dist(lastDn.p,p)<3*pxmm();lastDn={t:now,p};
 if(dbl&&tool==='pl'&&D&&D.pts){finishPl(false);return;}if(dbl&&tool==='bez'&&D&&D.P){D.P.pop();finishBez(false);return;}
 if(tool==='pl'){if(!D)D={pts:[p]};else{if(D.pts.length>2&&dist(p,D.pts[0])<1e-6){finishPl(true);return;}if(dist(p,D.pts[D.pts.length-1])>1e-6)D.pts.push(p);}draw();return;}
 if(tool==='rect'){if(!D){D={a:p};return;}const a=D.a;if(Math.abs(a[0]-p[0])<1e-6||Math.abs(a[1]-p[1])<1e-6)return;const c2=[p[0],a[1]],c4=[a[0],p[1]];D=null;addMany([{t:'seg',a,b:c2},{t:'seg',a:c2,b:p},{t:'seg',a:p,b:c4},{t:'seg',a:c4,b:a}]);return;}
 if(tool==='poly'){if(!D){D={c:p};return;}if(dist(D.c,p)<1e-6)return;const A=polyPts(D.c,p);D=null;addMany(A.map((q,i)=>({t:'seg',a:q,b:A[(i+1)%A.length]})));return;}
 if(tool==='bez'){if(!D)D={P:[]};if(D.P.length>2&&dist(p,D.P[0].p)<1e-6){finishBez(true);return;}D.P.push({p,h:[0,0]});D.drag=true;svg.setPointerCapture(ev.pointerId);draw();return;}
 if(tool==='dimL'){if(!D){D={a:p};return;}if(!D.b){if(dist(D.a,p)>1e-6)D.b=p;return;}add({t:'dim',k:'L',a:D.a,b:D.b,o:raw});D=null;return;}
 if(tool==='dimR'||tool==='dimD'){const e=pick(raw,isC);if(e)add({t:'dim',k:tool==='dimR'?'R':'D',c:e.c,rad:e.rad,tp:raw});return;}
 if(tool==='seg'||tool==='line'||tool==='meas'){if(!D){D={a:p};return;}if(dist(D.a,p)<1e-6)return;if(tool==='meas'){hint.textContent='Distancia real '+fm(real(dist(D.a,p)))+' mm';D=null;draw();return;}add({t:tool,a:D.a,b:p});D=null;return;}
 if((tool==='circ'||tool==='arc')&&TAKE){if(!TAKE.a){TAKE.a=p;hint.textContent='Ahora el segundo punto de la medida.';return;}const r=dist(TAKE.a,p);TAKE=null;if(r>1e-6){lastR=r;LOCK=true;}compUI();hint.textContent='Abertura tomada y bloqueada, '+fm(real(lastR))+' mm. Haz clic en el centro.';return;}
 if(tool==='circ'){const fr=radFix();if(fr>0){add({t:'circ',c:p,rad:fr});lastR=fr;compUI();return;}if(!D){D={c:p};return;}const r=dist(D.c,p);if(r>1e-6){add({t:'circ',c:D.c,rad:r});lastR=r;}D=null;compUI();return;}
 if(tool==='arc'){if(!D){D={c:p};return;}if(!D.p0){const fr=radFix();D.rad=fr>0?fr:dist(D.c,p);lastR=D.rad;compUI();D.p0=p;D.a0=ang(D.c,p);D.last=D.a0;D.sw=0;return;}if(Math.abs(D.sw)<1e-3)return;const sw=Math.max(-2*Math.PI+1e-4,Math.min(2*Math.PI-1e-4,D.sw));add(sw>0?{t:'arc',c:D.c,rad:D.rad,a0:D.a0,a1:D.a0+sw}:{t:'arc',c:D.c,rad:D.rad,a0:D.a0+sw,a1:D.a0});D=null;return;}
 if(tool==='par'||tool==='perp'){if(!D){const e=pick(raw,isL);if(e){D={ref:e};hint.textContent=tool==='par'&&c2dist()>0?'Ahora haz clic hacia el lado en el que va la paralela.':'Ahora haz clic en el punto por el que pasa.';}return;}
  if(!D.p){const P=parBase(p),v=parDir();if($('#c2pm').value==='line'){add({t:'line',a:P,b:[P[0]+v[0],P[1]+v[1]]});D=null;hint.textContent=HINT[tool];return;}D.p=P;D.v=v;hint.textContent='Ahora haz clic donde acaba el segmento.';draw();return;}
  const t=dot(sub(p,D.p),D.v);if(Math.abs(t)<1e-6)return;add({t:'seg',a:D.p,b:[D.p[0]+D.v[0]*t,D.p[1]+D.v[1]*t]});D=null;hint.textContent=HINT[tool];return;}
 if(tool==='c3'||tool==='a3'){if(!D)D={pts:[]};D.pts.push(p);if(D.pts.length<3){draw();return;}const [A,B,C]=D.pts;D=null;const c=circ3(A,B,C);if(!c){hint.textContent='Los tres puntos están alineados. No hay ninguna circunferencia que pase por ellos.';draw();return;}
  if(tool==='c3')add({t:'circ',c:c.c,rad:c.r});else add(arc3(A,B,C,c));hint.textContent=HINT[tool];return;}
 if(tool==='polyL'){if(!D){D={a:p};return;}if(dist(D.a,p)<1e-6)return;const P=polyLado(D.a,p);D=null;addMany(P.map((q,i)=>({t:'seg',a:q,b:P[(i+1)%P.length]})));return;}
 if(tool==='ell'){if(!D){D={c:p};hint.textContent='Ahora el extremo del eje mayor.';return;}if(!D.a){if(dist(D.c,p)<1e-6)return;D.a=p;hint.textContent='Ahora un punto que marque la mitad del eje menor.';return;}const e=elipse(D.c,D.a,p);D=null;if(e)add(e);hint.textContent=HINT.ell;return;}
 if(tool==='div'){const e=pick(raw,x=>x.t==='seg');if(!e){hint.textContent='Haz clic sobre un segmento.';return;}const n=Math.max(2,Math.min(40,Math.round(+$('#c2p').value||5))),L=[];for(let i=1;i<n;i++)L.push({t:'pt',p:lerp2(e.a,e.b,i/n)});addMany(L);hint.textContent='Segmento dividido en '+n+' partes iguales de '+fm(real(dist(e.a,e.b)/n))+' mm.';return;}
 if(tool==='off'){if(!D){const e=pick(raw,x=>isL(x)||isC(x));if(e){D={src:e};hint.textContent='Ahora haz clic hacia el lado en el que va la copia.';}return;}const q=offOf(D.src,p);D=null;if(q)add(q);hint.textContent=HINT.off;return;}
 if(tool==='brk'){const e=pick(raw,x=>x.t==='seg'||x.t==='arc');if(!e){hint.textContent='Haz clic sobre un segmento o un arco.';return;}const q=nearOn(e,raw);if(!q)return;let A,B;
  if(e.t==='seg'){if(dist(q,e.a)<.3||dist(q,e.b)<.3){hint.textContent='Haz clic más lejos de los extremos.';return;}A={...e,b:q};B={...e,a:q};}
  else{const a=ang(e.c,q);if(NA(a-e.a0)<.01||NA(e.a1-a)<.01){hint.textContent='Haz clic más lejos de los extremos.';return;}A={...e,a1:a};B={...e,a0:a};}
  push();E.splice(E.indexOf(e),1,A,B);SEL.delete(e);draw();hint.textContent='Trazo partido en dos.';return;}
 if(tool==='arrR'){if(!SEL.size){hint.textContent='Primero selecciona trazos con la flecha.';return;}const f=Math.max(1,Math.round(+$('#c2rf').value||1)),c=Math.max(1,Math.round(+$('#c2rc').value||1)),dx=(+$('#c2rx').value||0)*K,dy=(+$('#c2ry').value||0)*K;if(f*c<2)return;
  push();const out=[...SEL];for(let i=0;i<f;i++)for(let j=0;j<c;j++){if(!i&&!j)continue;SEL.forEach(e=>{const q=xform(e,[1,0,0,1,dx*j,dy*i]);E.push(q);out.push(q);});}SEL=new Set(out);draw();hint.textContent=(f*c-1)+' copias en '+f+' filas y '+c+' columnas.';return;}});
/* herramientas nuevas: ayudas geométricas */
function c2dist(){return Math.max(0,+String($('#c2d').value).replace(',','.')||0)*K;}
function parDir(){const d=dirU(sub(D.ref.b,D.ref.a));return tool==='par'?d:[-d[1],d[0]];}
function parBase(p){if(tool!=='par'||!(c2dist()>0))return p;const u=dirU(sub(D.ref.b,D.ref.a)),n=[-u[1],u[0]],q=sub(p,D.ref.a),side=Math.sign(q[0]*n[0]+q[1]*n[1])||1,t=dot(q,u),f=[D.ref.a[0]+u[0]*t,D.ref.a[1]+u[1]*t];return [f[0]+n[0]*side*c2dist(),f[1]+n[1]*side*c2dist()];}
function circ3(A,B,C){const d=2*(A[0]*(B[1]-C[1])+B[0]*(C[1]-A[1])+C[0]*(A[1]-B[1]));if(Math.abs(d)<1e-9)return null;const a2=dot(A,A),b2=dot(B,B),c2=dot(C,C),c=[(a2*(B[1]-C[1])+b2*(C[1]-A[1])+c2*(A[1]-B[1]))/d,(a2*(C[0]-B[0])+b2*(A[0]-C[0])+c2*(B[0]-A[0]))/d];return {c,r:dist(c,A)};}
function arc3(A,B,C,cc){const c=cc||circ3(A,B,C);const a0=ang(c.c,A),am=ang(c.c,B),a1=ang(c.c,C);return NA(am-a0)<NA(a1-a0)?{t:'arc',c:c.c,rad:c.r,a0,a1}:{t:'arc',c:c.c,rad:c.r,a0:a1,a1:a0};}
function polyLado(A,B){const n=Math.max(3,Math.min(24,Math.round(+$('#c2n').value||6))),d=sub(B,A),o=[A];let P=A;for(let i=0;i<n-1;i++){const a=i*2*Math.PI/n,v=[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)];P=[P[0]+v[0],P[1]+v[1]];o.push(P);}return o;}
function elipse(C,A,p){const a=dist(C,A),u=dirU(sub(A,C)),v=[-u[1],u[0]],b=Math.abs(dot(sub(p,C),v));if(a<.5||b<.5)return null;const k=0.5522847498,P=(x,y)=>[C[0]+u[0]*x+v[0]*y,C[1]+u[1]*x+v[1]*y],H=(x,y)=>[u[0]*x+v[0]*y,u[1]*x+v[1]*y];
 return {t:'bez',closed:true,P:[{p:P(a,0),h:H(0,k*b)},{p:P(0,b),h:H(-k*a,0)},{p:P(-a,0),h:H(0,-k*b)},{p:P(0,-b),h:H(k*a,0)}]};}
function offOf(e,p){const d0=c2dist();if(isL(e)){const u=dirU(sub(e.b,e.a)),n=[-u[1],u[0]],q=sub(p,e.a),s=dot(q,n),side=Math.sign(s)||1,dd=d0>0?d0:Math.abs(s);if(dd<1e-6)return null;const o=[n[0]*side*dd,n[1]*side*dd];return {...e,a:[e.a[0]+o[0],e.a[1]+o[1]],b:[e.b[0]+o[0],e.b[1]+o[1]],tool:'off'};}
 if(isC(e)){const s=dist(p,e.c)-e.rad,dd=d0>0?d0*(Math.sign(s)||1):s,r=e.rad+dd;if(r<=.05||Math.abs(dd)<1e-6)return null;return {...e,rad:r,tool:'off'};}return null;}
svg.addEventListener('pointerdown',()=>setTimeout(()=>{if(typeof mbUI==='function')mbUI();},0));
svg.addEventListener('pointermove',ev=>{if(RP)return;if(imgDrag){const p=toMM(ev);IMG.x=imgDrag.x+p[0]-imgDrag.p[0];IMG.y=imgDrag.y+p[1]-imgDrag.p[1];draw();return;}if(panS){const k=vb.w/svg.clientWidth;vb.x=panS.vx-(ev.clientX-panS.x)*k;vb.y=panS.vy-(ev.clientY-panS.y)*k;draw();return;}
 if(D&&D.box){D.b=toMM(ev);mouse={p:D.b};draw();return;}
 const s=snap(toMM(ev));mouse=s;LASTMP=s.p;if(D&&tool==='arc'&&D.p0){const a=ang(D.c,s.p);let d=a-D.last;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;D.sw+=d;D.last=a;}if(D&&tool==='bez'&&D.drag){const q=D.P[D.P.length-1];q.h=[s.p[0]-q.p[0],s.p[1]-q.p[1]];if(len(q.h)<.8)q.h=[0,0];}draw();});
svg.addEventListener('pointerup',()=>{panS=null;imgDrag=null;if(D&&D.box){const a=D.box,b=D.b;D=null;if(dist(a,b)>3*pxmm()){const L=boxPick(a,b);if(tool==='del'){if(L.length){push();const S=new Set(L);E=E.filter(e=>!S.has(e));L.forEach(e=>SEL.delete(e));hint.textContent=L.length+(L.length===1?' trazo borrado.':' trazos borrados.')+' Si te equivocas, Deshacer (Ctrl+Z).';}}else{L.forEach(e=>SEL.add(e));selMsg();}}draw();return;}if(D&&D.drag){D.drag=false;draw();}});svg.addEventListener('pointerleave',()=>{mouse=null;drawIns();});svg.addEventListener('contextmenu',e=>e.preventDefault());
svg.addEventListener('wheel',ev=>{ev.preventDefault();const k=ev.deltaY>0?1.12:1/1.12,r=svg.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width,fy=(ev.clientY-r.top)/r.height,nw=Math.min(3000,Math.max(20,vb.w*k));vb.x+=(vb.w-nw)*fx;vb.y+=(vb.w-nw)*(vb.h/vb.w)*fy;vb.w=nw;draw();},{passive:false});
addEventListener('keydown',ev=>{if($('#cad2d').hidden||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(D&&KBT.includes(tool)&&!ev.ctrlKey&&!ev.metaKey){if(/^[0-9.,]$/.test(ev.key)&&!KB){const f=document.querySelector('#c2mbox:not([hidden]) input');if(f){f.focus();f.value+=ev.key;ev.preventDefault();return;}}if(/^[0-9.,;]$/.test(ev.key)){KB+=ev.key;kbShow();ev.preventDefault();return;}if(KB&&ev.key==='Backspace'){KB=KB.slice(0,-1);kbShow();ev.preventDefault();return;}if(KB&&ev.key==='Enter'){ev.preventDefault();kbApply();return;}if(KB&&ev.key==='Escape'){KB='';kbShow();return;}}
 if(ev.key==='Escape'||ev.key==='Enter'){if(tool==='pl'&&D&&D.pts)finishPl(false);else if(tool==='bez'&&D&&D.P)finishBez(false);else{if(!D&&ev.key==='Escape')SEL.clear();D=null;draw();}}
 if((ev.key==='m'||ev.key==='M')&&(tool==='circ'||tool==='arc')){$('#c2cLock').click();return;}
 if((ev.ctrlKey||ev.metaKey)&&(ev.key==='a'||ev.key==='A')){ev.preventDefault();selAll();return;}
 if(ev.key==='Delete'||ev.key==='Backspace'){if(SEL.size){delSel();}}
 if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'){ev.preventDefault();$('#c2undo').click();}});
$('#c2undo').onclick=()=>{const h=hist.pop();if(h){E=JSON.parse(h);SEL.clear();draw();}};$('#c2clear').onclick=()=>{if(E.length){push();E=[];SEL.clear();RET=null;draw();}};
$('#c2grid').onchange=e=>{grid=e.target.checked;draw();};$('#c2gd').onchange=e=>{GUIDES=e.target.checked;draw();};
/* lámina, escala y cajetín */
function fitPaper(){const W=svg.clientWidth||900,H=svg.clientHeight||600,m=16,k=Math.max((PAPER.w+2*m)/W,(PAPER.h+2*m)/H);vb.w=W*k;vb.h=H*k;vb.x=PAPER.w/2-vb.w/2;vb.y=-PAPER.h/2-vb.h/2;draw();}
function setPaper(fit){const a=PSZ==='A3'?[420,297]:[297,210];PAPER=POR==='h'?{w:a[0],h:a[1]}:{w:a[1],h:a[0]};document.querySelectorAll('[data-pp]').forEach(x=>x.classList.toggle('on',x.dataset.pp===PSZ));document.querySelectorAll('[data-po]').forEach(x=>x.classList.toggle('on',x.dataset.po===POR));if(fit!==false)fitPaper();}
document.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{PSZ=b.dataset.pp;setPaper();});
function setKind(k){PKIND=k;document.querySelectorAll('[data-pk]').forEach(x=>x.classList.toggle('on',x.dataset.pk===k));document.querySelectorAll('#cjT,#cjN,#cjG,#cjL').forEach(i=>i.closest('label').style.display=k==='tec'?'':'none');draw();}
document.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>setKind(b.dataset.pk));document.querySelectorAll('[data-po]').forEach(b=>b.onclick=()=>{POR=b.dataset.po;setPaper();});
$('#c2k').onchange=e=>{K=+e.target.value;draw();};
[['cjT','tit'],['cjN','nom'],['cjG','gru'],['cjL','num']].forEach(([id,k])=>{const el=$('#'+id);el.value=CJ[k];el.oninput=()=>{CJ[k]=el.value;draw();};});
/* imagen de referencia */
$('#c2img').onclick=()=>$('#c2imgIn').click();
$('#c2imgIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const w=Math.min(PAPER.w-40,180),h=w*im.naturalHeight/im.naturalWidth;IMG={src:rd.result,ar:im.naturalHeight/im.naturalWidth,w,h,x:(PAPER.w-w)/2,y:(PAPER.h-h)/2,op:.45};$('#c2imgOpt').hidden=false;$('#c2iw').value=Math.round(w);$('#c2op').value=45;setTool('img');};im.src=rd.result;};rd.readAsDataURL(f);e.target.value='';};
$('#c2op').oninput=e=>{if(IMG){IMG.op=e.target.value/100;draw();}};
$('#c2iw').onchange=e=>{if(!IMG)return;const w=Math.max(10,+e.target.value||IMG.w),cx=IMG.x+IMG.w/2,cy=IMG.y+IMG.h/2;IMG.w=w;IMG.h=w*IMG.ar;IMG.x=cx-w/2;IMG.y=cy-IMG.h/2;draw();};
$('#c2imv').onclick=()=>setTool('img');$('#c2irm').onclick=()=>{IMG=null;$('#c2imgOpt').hidden=true;if(tool==='img')setTool('seg');else draw();};

/* plantillas */
function tplEls(k){const W=PAPER.w,H=PAPER.h,d=(e,lt)=>Object.assign(e,{r:'dat',lt:lt||'cf',tool:'dat'}),a=(e,lt)=>Object.assign(e,{r:'aux2',lt:lt||'dis',tool:'dat'});
 if(k==='diedrico'){const y=H/2+12;return [d({t:'seg',a:[20,y],b:[W-20,y]},'cg'),d({t:'seg',a:[20,y-3],b:[34,y-3]},'cg'),d({t:'seg',a:[W-34,y-3],b:[W-20,y-3]},'cg'),d({t:'txt',p:[22,y+2],txt:'LT',s:4})];}
 if(k==='vistas'){const xm=W/2,ym=H/2+12;return [d({t:'seg',a:[xm,15],b:[xm,H-15]},'eje'),d({t:'seg',a:[15,ym],b:[W-15,ym]},'eje'),d({t:'txt',p:[16,H-17],txt:'ALZADO',s:4}),d({t:'txt',p:[xm+4,H-17],txt:'PERFIL IZQUIERDO',s:4}),d({t:'txt',p:[16,ym-6],txt:'PLANTA',s:4})];}
 if(k==='cartel'){const m=15,L=[[[m,m],[W-m,m]],[[W-m,m],[W-m,H-m]],[[W-m,H-m],[m,H-m]],[[m,H-m],[m,m]]].map(([p,q])=>a({t:'seg',a:p,b:q}));
  [1,2].forEach(i=>{L.push(a({t:'seg',a:[W*i/3,m],b:[W*i/3,H-m]}),a({t:'seg',a:[m,H*i/3],b:[W-m,H*i/3]}));});L.push(a({t:'seg',a:[W/2,m],b:[W/2,H-m]},'eje'));return L;}
 return [];}
$('#c2tplGo').onclick=()=>{const k=$('#c2tpl').value;if(!k)return;if(E.length&&!confirm('La plantilla sustituye la lámina actual. ¿Seguir? Puedes deshacerlo.'))return;push();
 if(k==='cartel'){PSZ='A3';POR='v';setKind('lib');}else{PSZ='A4';POR='h';setKind('tec');}setPaper(false);E=tplEls(k);SEL.clear();RET=null;if(k==='vistas'||k==='diedrico'){CJ.tit=k==='vistas'?'Vistas':'Sistema diédrico';$('#cjT').value=CJ.tit;}fitPaper();hint.textContent='Plantilla aplicada. Los trazos de la plantilla son datos y se pueden ocultar en Capas.';};
/* medidas con el teclado */
let KB='',PTD=false,LASTMP=null,MBK='';const KBT=['seg','line','pl','circ','arc','rect','poly','mov','cop','pt'];
function mbFields(){const st=D?1:0;
 if(tool==='seg'||tool==='line')return D&&D.a?[['l','Longitud','mm'],['g','Ángulo','°']]:null;
 if(tool==='pl')return D&&D.pts?[['l','Longitud del tramo','mm'],['g','Ángulo','°']]:null;
 if(tool==='circ')return D&&D.c?[['r','Radio','mm'],['d','o diámetro','mm']]:null;
 if(tool==='arc')return D&&D.c&&!D.p0?[['r','Radio','mm'],['g','Ángulo de inicio','°']]:D&&D.p0?[['s','Abertura del arco','°']]:null;
 if(tool==='rect')return D&&D.a?[['w','Ancho','mm'],['h','Alto','mm']]:null;
 if(tool==='poly')return D&&D.c?[['r','Radio','mm'],['s','o lado','mm'],['g','Giro','°']]:null;
 if(tool==='pt'&&PTD)return D&&D.ref?[['l','Distancia','mm'],['g','Ángulo','°']]:null;
 if(tool==='mov'||tool==='cop')return D&&D.base?[['l','Distancia','mm'],['g','Ángulo','°']]:null;
 return undefined;}
const MBWAIT={seg:'Haz clic en el primer punto',line:'Haz clic en el primer punto',pl:'Haz clic en el primer punto',circ:'Haz clic en el centro',arc:'Haz clic en el centro',rect:'Haz clic en la primera esquina',poly:'Haz clic en el centro',pt:'Haz clic en el punto de partida',mov:'Haz clic en el punto base',cop:'Haz clic en el punto base'};
function mbUI(){const b=$('#c2mbox');if(!b)return;const F=mbFields();if(F===undefined){b.hidden=true;MBK='';return;}b.hidden=false;const key=tool+'|'+(F?F.map(f=>f[0]).join(''):'w');if(key===MBK)return;MBK=key;
 b.innerHTML='<b>Medida exacta</b>'+(F?F.map((f,i)=>`<label>${f[1]} <input type="text" inputmode="decimal" data-k="${f[0]}" placeholder="${f[0]==='g'?'ratón':''}" autocomplete="off"> ${f[2]}</label>`).join('')+'<button id="c2mbGo">Aplicar</button>':`<span>${MBWAIT[tool]||''} y escribe aquí la medida.</span>`);
 if(F){b.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();mbApply();}else if(ev.key==='Escape'){i.blur();}ev.stopPropagation();}));$('#c2mbGo').onclick=mbApply;}}
function mbApply(){const g=k=>{const i=document.querySelector('#c2mbox input[data-k="'+k+'"]');if(!i||!i.value.trim())return null;const v=parseFloat(i.value.replace(',','.'));return isNaN(v)?null:v;};
 let a=null,b=null;
 if(tool==='circ'){a=g('r');if(a===null&&g('d')!==null)a=g('d')/2;}
 else if(tool==='arc'){a=D&&D.p0?g('s'):g('r');b=D&&D.p0?null:g('g');}
 else if(tool==='rect'){a=g('w');b=g('h');}
 else if(tool==='poly'){a=g('r');if(a===null&&g('s')!==null){const n=Math.max(3,Math.min(24,+$('#c2n').value||6));a=g('s')/(2*Math.sin(Math.PI/n));}b=g('g');}
 else{a=g('l');b=g('g');}
 if(a===null||a<=0){hint.textContent='Escribe un número mayor que cero en la medida.';return;}
 if(tool==='arc'&&!(D&&D.p0)&&b!==null){LASTMP=[D.c[0]+Math.cos(b*Math.PI/180),D.c[1]+Math.sin(b*Math.PI/180)];mouse=null;}
 KB=String(a)+(b!==null?';'+b:'');MBK='';kbApply();
 const f=document.querySelector('#c2mbox input');if(f)f.focus();}
function kbShow(){hint.textContent=KB?('Medida '+KB.replace('.',',')+(tool==='rect'?' (ancho;alto)':tool==='arc'&&D&&D.p0?' °':(tool==='pt'||tool==='seg'||tool==='line'||tool==='pl')?' mm (o mm;grados)':' mm')+' · Intro para aplicar · Esc para borrar'):(HINT[tool]||'');}
function kbApply(){const v=KB.split(';').map(x=>parseFloat(x.replace(',','.'))).filter(x=>!isNaN(x));KB='';if(!v.length){kbShow();return;}const L=v[0]*K,mp=mouse?mouse.p:LASTMP,dirTo=(a)=>{if(v.length>1&&tool!=='rect'&&tool!=='arc'){const g=v[1]*Math.PI/180;return [Math.cos(g),Math.sin(g)];}const d=mp?sub(mp,a):[1,0];return len(d)>1e-6?dirU(d):[1,0];};
 if(tool==='pt'&&D&&D.ref){const u=dirTo(D.ref);add({t:'pt',p:[D.ref[0]+u[0]*L,D.ref[1]+u[1]*L]});D=null;hint.textContent=HINT.ptd;draw();return;}
 if((tool==='seg'||tool==='line')&&D&&D.a){const u=dirTo(D.a),b=[D.a[0]+u[0]*L,D.a[1]+u[1]*L];add({t:tool,a:D.a,b});D=null;}
 else if(tool==='pl'&&D&&D.pts){const a=D.pts[D.pts.length-1],u=dirTo(a);D.pts.push([a[0]+u[0]*L,a[1]+u[1]*L]);}
 else if(tool==='circ'&&D&&D.c){add({t:'circ',c:D.c,rad:L});lastR=L;D=null;compUI();}
 else if(tool==='arc'&&D&&D.c&&!D.p0){const u=dirTo(D.c);D.rad=L;lastR=L;compUI();D.a0=Math.atan2(u[1],u[0]);D.p0=onC(D.c,L,D.a0);D.last=D.a0;D.sw=0;}
 else if(tool==='arc'&&D&&D.p0){const sw=(D.sw<0?-1:1)*v[0]*Math.PI/180;add(sw>0?{t:'arc',c:D.c,rad:D.rad,a0:D.a0,a1:D.a0+sw}:{t:'arc',c:D.c,rad:D.rad,a0:D.a0+sw,a1:D.a0});D=null;}
 else if(tool==='rect'&&D&&D.a){const w2=v[0]*K,h2=(v[1]!==undefined?v[1]:v[0])*K,sx=mp&&mp[0]<D.a[0]?-1:1,sy=mp&&mp[1]<D.a[1]?-1:1,a=D.a,p=[a[0]+sx*w2,a[1]+sy*h2],c2=[p[0],a[1]],c4=[a[0],p[1]];D=null;addMany([{t:'seg',a,b:c2},{t:'seg',a:c2,b:p},{t:'seg',a:p,b:c4},{t:'seg',a:c4,b:a}]);}
 else if(tool==='poly'&&D&&D.c){const u=dirTo(D.c),A=polyPts(D.c,[D.c[0]+u[0]*L,D.c[1]+u[1]*L]);D=null;addMany(A.map((q,i)=>({t:'seg',a:q,b:A[(i+1)%A.length]})));}
 else if((tool==='mov'||tool==='cop')&&D&&D.base){const u=dirTo(D.base);applySel([1,0,0,1,u[0]*L,u[1]*L],tool==='cop');D=null;}
 kbShow();draw();}
/* retos */
$('#c2retGo').onclick=()=>{const i=+$('#c2ret').value,R=RET2[i];push();setKind('tec');E=R.set().map(e=>Object.assign(e,{r:'dat',lt:e.t==='pt'?'cg':'cg',tool:'dat'}));SEL.clear();RET=i;CJ.tit=R.t;$('#cjT').value=R.t;$('#c2retMsg').className='';$('#c2retMsg').textContent='Reto «'+R.t+'». Construye con los auxiliares en azul o verde y marca el resultado en rojo.';setRole('aux1');fitPaper();};
$('#c2retChk').onclick=()=>{const m=$('#c2retMsg');if(RET===null){m.className='ko';m.textContent='Primero pulsa Empezar.';return;}const R=RET2[RET],ok=R.chk(),aux=E.filter(e=>e.r==='aux1'||e.r==='aux2').length;
 if(ok&&aux>=2){m.className='ok';m.textContent='¡Correcto! El resultado es exacto y se ve la construcción. Puedes entregarlo.';}else if(ok){m.className='ko';m.textContent='El resultado rojo es correcto, pero falta la construcción. Deja visibles los trazos auxiliares en azul o verde.';}
 else{m.className='ko';m.textContent='Todavía no. Revisa que el resultado esté en rojo y pase exactamente por los puntos de la construcción. Usa el imán.';}};
/* repetir la construcción */
function stopReplay(){if(!RP)return;cancelAnimationFrame(RP.raf);RP=null;draw();hint.textContent='Construcción completa.';}
$('#c2play').onclick=()=>{if(RP){stopReplay();return;}if(!E.length)return;D=null;SEL.clear();RP={i:0,t:0,t0:null};hint.textContent='Repitiendo la construcción paso a paso. Haz clic en la lámina para pararla.';
 const step=ts=>{if(!RP)return;const e=E[RP.i];if(!e){stopReplay();return;}const anim=geo(e)||e.t==='bez',dur=anim?Math.min(1400,500+(e.t==='circ'?400:0)):150;if(RP.t0===null)RP.t0=ts;RP.t=Math.min(1,(ts-RP.t0)/dur);draw();if(RP.t>=1){RP.i++;RP.t=0;RP.t0=null;}RP.raf=requestAnimationFrame(step);};RP.raf=requestAnimationFrame(step);};
/* ejemplo */
$('#c2demo').onclick=()=>{push();const A=[60,100],B=[150,100],O1=[90,100],O2=[120,100],r=30,R=60,h=r*Math.sqrt(3)/2,O3=[105,100+h],O4=[105,100-h];
 const L=[{t:'seg',a:A,b:B,r:'aux1',tool:'seg'},{t:'circ',c:O1,rad:r,r:'aux1',tool:'circ'},{t:'circ',c:O2,rad:r,r:'aux1',tool:'circ'},{t:'line',a:O3,b:O1,r:'aux2',tool:'line'},{t:'line',a:O3,b:O2,r:'aux2',tool:'line'},{t:'line',a:O4,b:O1,r:'aux2',tool:'line'},{t:'line',a:O4,b:O2,r:'aux2',tool:'line'}];
 const T1=[2*O1[0]-O3[0],2*O1[1]-O3[1]],T2=[2*O2[0]-O3[0],2*O2[1]-O3[1]],T3=[2*O1[0]-O4[0],2*O1[1]-O4[1]],T4=[2*O2[0]-O4[0],2*O2[1]-O4[1]];
 L.push({t:'arc',c:O1,rad:r,a0:ang(O1,T3),a1:ang(O1,T1),r:'res',tool:'arc'},{t:'arc',c:O3,rad:R,a0:ang(O3,T1),a1:ang(O3,T2),r:'res',tool:'arc'},{t:'arc',c:O2,rad:r,a0:ang(O2,T2),a1:ang(O2,T4),r:'res',tool:'arc'},{t:'arc',c:O4,rad:R,a0:ang(O4,T4),a1:ang(O4,T3),r:'res',tool:'arc'});
 E=L.map(e=>{e.lt=e.r==='res'?'cg':'cf';return e;});SEL.clear();RET=null;fitPaper();hint.textContent='Óvalo construido con cuatro centros. Prueba «Repetir la construcción» o «Pasar a 3D».';};
/* exportar y entregar */
function lamPNG(){return new Promise(res=>{SEL.clear();const was=D;D=null;draw();D=was;const cl=svg.cloneNode(true);cl.querySelectorAll('image,.imgf,.desk').forEach(n=>n.remove());cl.setAttribute('viewBox',`0 ${-PAPER.h} ${PAPER.w} ${PAPER.h}`);
 const s=new XMLSerializer().serializeToString(cl),img=new Image(),W=2000,H=Math.round(2000*PAPER.h/PAPER.w);img.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);res(c.toDataURL('image/png'));};
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('<svg','<svg width="'+W+'" height="'+H+'"'));});}
$('#c2png').onclick=()=>lamPNG().then(u=>{const a=document.createElement('a');a.href=u;a.download=(CJ.tit||'lamina').replace(/[^\wáéíóúñ -]/gi,'')+'.png';a.click();});
$('#c2ent').onclick=()=>{const C=window.CP3D;if(!C||!C.ent){hint.textContent='La entrega todavía está cargando.';return;}const ok=$('#c2retMsg').className==='ok';lamPNG().then(u=>C.ent({actividad:'Lámina 2D · '+(CJ.tit||'Sin título'),resultado:RET!==null?(ok?'Reto superado':'Reto sin comprobar'):'Entregada',detalle:E.length+' trazos, escala '+(K>=1?K+':1':'1:'+Math.round(1/K))},u));};
/* pasar a 3D */
$('#c2to3').onclick=()=>{const L=loops();if(!L.length){hint.textContent='Los trazos rojos no forman un contorno cerrado. Revisa que cada trazo empiece donde acaba el anterior.';return;}
 L.sort((a,b)=>area(b)-area(a));const outer=L[0],holes=L.slice(1).filter(h=>inPoly(h[0],outer)),loop=outer.map(p=>[p[0]/K,p[1]/K]),C=window.CP3D;if(!C){hint.textContent='El modo 3D todavía está cargando.';return;}
 const xs=loop.map(p=>p[0]),ys=loop.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 let o;const MF=C.mf&&C.mf();if(holes.length&&MF&&C.meshFromMF){const cs=new MF.CrossSection([outer,...holes].map(P=>P.map(p=>[p[0]/K-cx,p[1]/K-cy])),'EvenOdd');o=C.meshFromMF(cs.extrude(20),'add','#8FA6C4');}
 else o=C.add('ext',[0,0,0],{pts:loop.map(p=>[+(p[0]-cx).toFixed(2),+(p[1]-cy).toFixed(2)]),h:20});C.commit();C.select&&C.select(o);setMode('3d');setTimeout(()=>{const f=document.getElementById('bFit');if(f)f.click();},80);};
/* modos y arranque */
let fitted=false;
function setMode(m){document.querySelectorAll('#m2d button').forEach(b=>{b.classList.toggle('on',b.dataset.m===m);b.setAttribute('aria-pressed',String(b.dataset.m===m));});$('#cad2d').hidden=m!=='2d';if(m==='2d'){if(!fitted){fitted=true;requestAnimationFrame(fitPaper);}else draw();}else if(RP)stopReplay();}
document.querySelectorAll('#m2d button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
addEventListener('resize',()=>{if(!$('#cad2d').hidden)draw();});
try{const s=JSON.parse(localStorage.getItem('cp2d')||'null');if(s&&Array.isArray(s.E)){E=s.E;CJ=Object.assign(CJ,s.CJ||{});PSZ=s.PSZ||'A4';PKIND=s.PKIND||'tec';POR=s.POR||'h';K=+s.K||1;$('#c2k').value=String(K);[['cjT','tit'],['cjN','nom'],['cjG','gru'],['cjL','num']].forEach(([id,k])=>$('#'+id).value=CJ[k]||'');}}catch(e){}
setPaper(false);setKind(PKIND);setTool('seg');setRole('res');window.CP2D={setMode,E:()=>E,SEL:()=>SEL,state:()=>({RET,K,PAPER}),dump:()=>JSON.parse(JSON.stringify({E,CJ,PSZ,POR,K,PKIND})),restore:o=>{if(!o||!Array.isArray(o.E))return;push();E=o.E;CJ=Object.assign({tit:'',nom:'',gru:'',num:'1'},o.CJ||{});PSZ=o.PSZ||'A4';POR=o.POR||'h';K=+o.K||1;$('#c2k').value=String(K);[['cjT','tit'],['cjN','nom'],['cjG','gru'],['cjL','num']].forEach(([id,k])=>$('#'+id).value=CJ[k]||'');setPaper(false);setKind(o.PKIND||'tec');SEL.clear();RET=null;draw();}};

/* ===== CreaStudio · DXF, SVG y PDF, construcciones rápidas y coordenadas ===== */
(function(){
 const LAYN={aux1:['AUXILIAR',5],aux2:['AUXILIAR_VERDE',3],res:['RESULTADO',1],dat:['DATOS',7]};
 function dxf(){const o=[],g=(c,v)=>o.push(String(c),String(v)),k=1/K,P=(x,y)=>[+(x*k).toFixed(4),+(y*k).toFixed(4)];
  const layers=[...Object.values(LAYN),['COTAS',4],['TEXTO',7],['RAYADO',8],['COLOR',2]];
  g(0,'SECTION');g(2,'HEADER');g(9,'$ACADVER');g(1,'AC1009');g(9,'$INSUNITS');g(70,4);g(0,'ENDSEC');
  g(0,'SECTION');g(2,'TABLES');g(0,'TABLE');g(2,'LAYER');g(70,layers.length);layers.forEach(([n,c])=>{g(0,'LAYER');g(2,n);g(70,0);g(62,c);g(6,'CONTINUOUS');});g(0,'ENDTAB');g(0,'ENDSEC');
  g(0,'SECTION');g(2,'ENTITIES');
  const L=(ly,a,b)=>{const p=P(...a),q=P(...b);g(0,'LINE');g(8,ly);g(10,p[0]);g(20,p[1]);g(30,0);g(11,q[0]);g(21,q[1]);g(31,0);};
  const PL=(ly,pts,cl)=>{g(0,'POLYLINE');g(8,ly);g(66,1);g(70,cl?1:0);pts.forEach(p=>{const q=P(...p);g(0,'VERTEX');g(8,ly);g(10,q[0]);g(20,q[1]);g(30,0);});g(0,'SEQEND');g(8,ly);};
  const TX=(ly,p,h,t)=>{const q=P(...p);g(0,'TEXT');g(8,ly);g(10,q[0]);g(20,q[1]);g(30,0);g(40,+(h*k).toFixed(3));g(1,String(t).replace(/[\r\n]/g,' '));};
  const diag=Math.hypot(PAPER.w,PAPER.h);
  E.forEach(e=>{if(typeof visE==='function'&&!visE(e))return;const ly=(LAYN[e.r]||LAYN.dat)[0];
   if(e.t==='seg')L(ly,e.a,e.b);
   else if(e.t==='line'){const c=clipL(e.a,e.b);if(c)L(ly,c[0],c[1]);}
   else if(e.t==='circ'){const q=P(...e.c);g(0,'CIRCLE');g(8,ly);g(10,q[0]);g(20,q[1]);g(30,0);g(40,+(e.rad*k).toFixed(4));}
   else if(e.t==='arc'){const q=P(...e.c);g(0,'ARC');g(8,ly);g(10,q[0]);g(20,q[1]);g(30,0);g(40,+(e.rad*k).toFixed(4));g(50,+(NA(e.a0)*180/Math.PI).toFixed(4));g(51,+(NA(e.a1)*180/Math.PI).toFixed(4));}
   else if(e.t==='bez')PL(ly,bzSamples(e),e.closed);
   else if(e.t==='pt'){const q=P(...e.p);g(0,'POINT');g(8,ly);g(10,q[0]);g(20,q[1]);g(30,0);}
   else if(e.t==='txt')TX('TEXTO',e.p,e.s||5,e.txt);
   else if(e.t==='hatch'){PL('RAYADO',e.poly,true);}
   else if(e.t==='fill')e.polys.forEach(Q=>PL('COLOR',Q,true));
   else if(e.t==='dim'){if(e.k==='L'){const u=dirU(sub(e.b,e.a)),n=[-u[1],u[0]],d=dot(sub(e.o,e.a),n),p1=[e.a[0]+n[0]*d,e.a[1]+n[1]*d],p2=[e.b[0]+n[0]*d,e.b[1]+n[1]*d];L('COTAS',e.a,p1);L('COTAS',e.b,p2);L('COTAS',p1,p2);TX('COTAS',[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2+1],3.5,fm(real(dist(e.a,e.b))));}
    else if(e.c&&e.tp){const r=dist(e.c,e.tp);const far=e.k==='D'?[2*e.c[0]-e.tp[0],2*e.c[1]-e.tp[1]]:e.c;L('COTAS',far,e.tp);TX('COTAS',e.tp,3.5,(e.k==='D'?'Ø':'R')+fm(real(e.k==='D'?2*r:r)));}}});
  g(0,'ENDSEC');g(0,'EOF');return o.join('\r\n');}
 const nombre=()=>(CJ.tit||'lamina').replace(/[^\wáéíóúñ -]/gi,'').trim()||'lamina';
 const bajar=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);};
 function svgTxt(){SEL.clear();const was=D;D=null;draw();D=was;const cl=svg.cloneNode(true);cl.querySelectorAll('image,.imgf,.desk').forEach(n=>n.remove());cl.setAttribute('viewBox',`0 ${-PAPER.h} ${PAPER.w} ${PAPER.h}`);cl.setAttribute('width',PAPER.w+'mm');cl.setAttribute('height',PAPER.h+'mm');cl.removeAttribute('style');cl.removeAttribute('id');cl.setAttribute('xmlns','http://www.w3.org/2000/svg');draw();return new XMLSerializer().serializeToString(cl);}
 let jsPDFp=null;const loadPDF=()=>jsPDFp||(jsPDFp=new Promise((ok,ko)=>{if(window.jspdf)return ok(window.jspdf);const s=document.createElement('script');s.src='/studio/lib/jspdf.umd.min.js';s.onload=()=>ok(window.jspdf);s.onerror=ko;document.head.appendChild(s);}));
 async function pdf(){const jp=await loadPDF();const W=3508,u=await new Promise(res=>{SEL.clear();const s=svgTxt(),img=new Image(),H=Math.round(W*PAPER.h/PAPER.w);img.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);res(c.toDataURL('image/jpeg',.92));};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace(/width="[^"]*mm" height="[^"]*mm"/,`width="${W}" height="${Math.round(W*PAPER.h/PAPER.w)}"`));});
  const doc=new jp.jsPDF({orientation:PAPER.w>PAPER.h?'landscape':'portrait',unit:'mm',format:[PAPER.w,PAPER.h]});doc.addImage(u,'JPEG',0,0,PAPER.w,PAPER.h);doc.setProperties({title:CJ.tit||'Lámina',creator:'CreaPlástica CAD 2D'});return doc.output('blob');}
 /* construcciones rápidas sobre la selección */
 const sel=()=>[...SEL],isLin=e=>e.t==='seg'||e.t==='line',isCir=e=>e.t==='circ'||e.t==='arc';
 const say=t=>{hint.textContent=t;};
 function mediatriz(){const s=sel().filter(e=>e.t==='seg');const pts=sel().filter(e=>e.t==='pt');let A,B;if(s.length===1){A=s[0].a;B=s[0].b;}else if(pts.length===2){A=pts[0].p;B=pts[1].p;}else return say('Selecciona un segmento, o dos puntos, y pulsa Mediatriz.');
  const M=[(A[0]+B[0])/2,(A[1]+B[1])/2],u=dirU(sub(B,A));addMany([{t:'line',a:M,b:[M[0]-u[1],M[1]+u[0]],tool:'auto'},{t:'pt',p:M,tool:'auto'}]);say('Mediatriz trazada, con el punto medio.');}
 function bisectriz(){const l=sel().filter(isLin);if(l.length!==2)return say('Selecciona dos rectas o segmentos que se corten y pulsa Bisectriz.');
  const X=inter({t:'line',a:l[0].a,b:l[0].b},{t:'line',a:l[1].a,b:l[1].b});if(!X.length)return say('Esas dos rectas son paralelas. Su «bisectriz» es la paralela media.');const V=X[0];
  const far=e=>dist(e.a,V)>dist(e.b,V)?e.a:e.b,u1=dirU(sub(far(l[0]),V)),u2=dirU(sub(far(l[1]),V)),b=dirU([u1[0]+u2[0],u1[1]+u2[1]]);
  addMany([{t:'line',a:V,b:[V[0]+b[0],V[1]+b[1]],tool:'auto'}]);say('Bisectriz trazada por el vértice.');}
 function tangPunto(){const c=sel().find(isCir),p=sel().find(e=>e.t==='pt');if(!c||!p)return say('Selecciona una circunferencia y un punto exterior, y pulsa Tangentes.');
  const d=dist(c.c,p.p);if(d<=c.rad+1e-6)return say('El punto está dentro de la circunferencia: no hay tangentes desde él.');
  const a=ang(c.c,p.p),b=Math.acos(c.rad/d),T1=onC(c.c,c.rad,a+b),T2=onC(c.c,c.rad,a-b);addMany([{t:'seg',a:p.p,b:T1,tool:'auto'},{t:'seg',a:p.p,b:T2,tool:'auto'},{t:'pt',p:T1,tool:'auto'},{t:'pt',p:T2,tool:'auto'}]);say('Dos tangentes desde el punto, con sus puntos de tangencia.');}
 function tangComunes(){const cs=sel().filter(isCir);if(cs.length!==2)return say('Selecciona dos circunferencias y pulsa Tangentes comunes.');
  const [A,B]=cs,d=dist(A.c,B.c),L=[];if(d<1e-6)return say('Las circunferencias son concéntricas: no tienen tangentes comunes.');
  const base=ang(A.c,B.c);
  const add2=(r2s)=>{const x=(A.rad-r2s)/d;if(Math.abs(x)>1)return;const g=Math.acos(x);[1,-1].forEach(sg=>{const t=base+sg*g,T1=onC(A.c,A.rad,t),T2=onC(B.c,r2s>=0?B.rad:-r2s,r2s>=0?t:t+Math.PI);L.push({t:'seg',a:T1,b:T2,tool:'auto'});});};
  add2(B.rad);add2(-B.rad);if(!L.length)return say('Una circunferencia está dentro de la otra: no hay tangentes comunes.');addMany(L);say(L.length===4?'Cuatro tangentes comunes: dos exteriores y dos interiores.':'Dos tangentes comunes exteriores.');}
 function porCoord(){const m=$('#c2cm').value,a=parseFloat(String($('#c2cx').value).replace(',','.')),b=parseFloat(String($('#c2cy').value).replace(',','.'));if(!isFinite(a)||!isFinite(b))return say('Escribe los dos valores.');
  const o=[+$('#c2ox').value||0,+$('#c2oy').value||0];let x,y;if(m==='pol'){x=o[0]+a*Math.cos(b*Math.PI/180);y=o[1]+a*Math.sin(b*Math.PI/180);}else{x=o[0]+a;y=o[1]+b;}
  add({t:'pt',p:[x*K,y*K],tool:'auto'});say('Punto colocado en ('+fm(x)+', '+fm(y)+') mm desde la esquina inferior izquierda de la lámina.');}
 const ret=[...document.querySelectorAll('#c2side details summary')].find(s=>/Retos/.test(s.textContent));
 const det=document.createElement('details');det.innerHTML=`<summary>Construcciones rápidas y coordenadas</summary><p style="color:#5b6274;font-size:12px;margin:4px 0">Selecciona con la flecha los trazos de partida y pulsa una construcción. El resultado sale con el color de trazo elegido.</p>
<div class="two"><button class="b" id="c2qMed">Mediatriz</button><button class="b" id="c2qBis">Bisectriz</button></div><div class="two"><button class="b" id="c2qTp">Tangentes desde un punto</button><button class="b" id="c2qTc">Tangentes comunes</button></div>
<p style="color:#5b6274;font-size:12px;margin:8px 0 4px">Punto por coordenadas, en milímetros reales</p><label>Tipo <select id="c2cm"><option value="car">Cartesianas x, y</option><option value="pol">Polares r, ángulo</option></select></label>
<div class="two"><label>x o r <input type="text" id="c2cx" inputmode="decimal" style="width:70px"></label><label>y o ° <input type="text" id="c2cy" inputmode="decimal" style="width:70px"></label></div>
<div class="two"><label>Origen x <input type="number" id="c2ox" value="0" style="width:70px"></label><label>Origen y <input type="number" id="c2oy" value="0" style="width:70px"></label></div><button class="b" id="c2cGo">Colocar el punto</button>`;
 if(ret)ret.parentElement.before(det);else $('#c2side').appendChild(det);
 $('#c2qMed').onclick=mediatriz;$('#c2qBis').onclick=bisectriz;$('#c2qTp').onclick=tangPunto;$('#c2qTc').onclick=tangComunes;$('#c2cGo').onclick=porCoord;
 const row=document.createElement('div');row.className='two';row.innerHTML='<button class="b" id="c2svgE">SVG</button><button class="b" id="c2dxfE">DXF</button><button class="b" id="c2pdfE">PDF</button>';
 $('#c2png').parentElement.after(row);$('#c2png').textContent='PNG';
 $('#c2svgE').onclick=()=>bajar(new Blob([svgTxt()],{type:'image/svg+xml'}),nombre()+'.svg');
 $('#c2dxfE').onclick=()=>{if(!E.length)return say('La lámina está vacía.');bajar(new Blob([dxf()],{type:'application/dxf'}),nombre()+'.dxf');say('DXF exportado en milímetros reales, con una capa por tipo de trazo. Se abre en LibreCAD, QCAD, FreeCAD o AutoCAD.');};
 $('#c2pdfE').onclick=()=>{say('Preparando el PDF…');pdf().then(b=>{bajar(b,nombre()+'.pdf');say('PDF listo, al tamaño de la lámina.');},()=>say('No se ha podido crear el PDF.'));};
 Object.assign(window.CP2D,{dxf,svgTxt,pdf,mediatriz,bisectriz,tangPunto,tangComunes,loops:()=>loops().map(L=>L.map(p=>[p[0]/K,p[1]/K]))});
 if(location.hash==='#2d')setTimeout(()=>window.CP2D.setMode('2d'),300);
})();

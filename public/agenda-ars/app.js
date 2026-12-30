const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],MC=MES.map(m=>m.slice(0,3)),SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const ENFASE=['Missão Calebe','10 Dias de Oração','Semana Santa','Fim de Semana de Reavivamento Espiritual','Sábado da Criança Adventista e Dia Mundial dos Aventureiros','Evangelismo Ministério da Mulher','Semana de Oração Jovem','OneVoice27: Jesus Faz Tudo Novo','Evangelismo Primavera','Classe Crescendo em Cristo','Sábado do Adolescente','Mutirão de Natal'];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],p2=n=>String(n).padStart(2,'0'),cap=s=>s[0].toUpperCase()+s.slice(1);
const dt=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d)},iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,HOJE=iso(new Date());
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),semAc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const reg=e=>e.r.length?(e.r.length>1?'Regiões ':'Região ')+e.r.join(', ').replace(/, (\d)$/,' e $1'):'',onde=e=>[e.l,reg(e)].filter(Boolean).join(', ');
const mes=s=>dt(s).getMonth(),dia=s=>dt(s).getDate(),dur=e=>Math.round((dt(e.f)-dt(e.i))/864e5)+1;
const quando=e=>e.i==e.f?`${SEM[dt(e.i).getDay()]}, ${dia(e.i)} de ${MES[mes(e.i)]}`:mes(e.i)==mes(e.f)?`${dia(e.i)} a ${dia(e.f)} de ${MES[mes(e.i)]}`:`${dia(e.i)} de ${MES[mes(e.i)]} a ${dia(e.f)} de ${MES[mes(e.f)]}`;
const curta=e=>e.i==e.f?`${dia(e.i)} ${MC[mes(e.i)]}`:mes(e.i)==mes(e.f)?`${dia(e.i)} a ${dia(e.f)} ${MC[mes(e.i)]}`:`${dia(e.i)} ${MC[mes(e.i)]} a ${dia(e.f)} ${MC[mes(e.f)]}`;

// Eventos criados aqui. No dashboard (?dash=1) ficam no serviço online; no computador (file:), só neste navegador.
const CHAVE='agenda-ars-2027-eventos',PAR=new URLSearchParams(location.search),ARQ=location.protocol=='file:';
let online=false,meus=[],todos=[];
// só quem tem permissão recebe ?editar=1; o serviço confere de novo ao salvar
const PODE=ARQ||PAR.has('editar');
function ler(){try{const v=JSON.parse(localStorage.getItem(CHAVE)||'[]');return Array.isArray(v)?v:[]}catch{return[]}}
function gravar(v){try{localStorage.setItem(CHAVE,JSON.stringify(v));return''}catch{return'Não foi possível salvar neste navegador.'}}
async function pedir(metodo,corpo,id){let token='';try{token=JSON.parse(localStorage.getItem('ars_auth_session')).token||''}catch{}
try{const r=await fetch('/api/ars/eventos'+(id?'?id='+encodeURIComponent(id):''),{method:metodo,headers:{'Content-Type':'application/json','X-Ars-Sessao':token},body:corpo&&JSON.stringify(corpo)});if(!(r.headers.get('content-type')||'').includes('json'))return{ausente:true};const d=await r.json();return r.ok?{d}:{erro:d.erro}}catch{return{erro:'Sem conexão. Confira a internet e tente de novo.'}}}
async function carregar(){if(!ARQ&&!PAR.has('dash'))return;const r=ARQ?{ausente:true}:await pedir('GET');online=!r.ausente;
if(online){if(r.erro)return avisar('Não foi possível carregar os eventos criados.');meus=r.d.map(e=>({...e,meu:true}))}else meus=ler();
$('.dica').textContent=online?'O evento aparece para todos que têm acesso ao calendário.':'Nesta versão de teste, o evento aparece só neste aparelho.';tela()}
// devolvem o texto do erro, ou vazio quando deu certo
async function guardar(e){const v=[...meus.filter(x=>x.id!=e.id),e],erro=online?(await pedir('PUT',e)).erro:gravar(v);if(!erro)meus=v;return erro||''}
async function apagar(id){const v=meus.filter(x=>x.id!=id),erro=online?(await pedir('DELETE',null,id)).erro:gravar(v);if(!erro)meus=v;return erro||''}
const juntar=()=>{todos=[...EVENTOS,...meus].sort((a,b)=>a.i<b.i?-1:a.i>b.i?1:a.f<b.f?-1:a.f>b.f?1:0)};
const achar=id=>todos.find(e=>String(e.id)==id);

let M=HOJE.startsWith('2027')?+HOJE.slice(5,7)-1:0,S=null,modo=location.hash=='#lista'?'lista':'mes';
const no=d=>todos.filter(e=>e.i<=d&&e.f>=d).sort((a,b)=>dur(a)-dur(b));
$('#m').innerHTML=MC.map((x,i)=>`<button data-m="${i}" aria-label="${MES[i]}">${cap(x)}</button>`).join('');
$('#pulo').innerHTML=MC.map((x,i)=>`<button data-p="${i}" aria-label="${MES[i]}">${cap(x)}</button>`).join('');
$('#r').innerHTML+=[1,2,3,4,5,6,7,8].map(n=>`<option value="${n}">Região ${n}</option>`).join('');
$('#regs').innerHTML=[1,2,3,4,5,6,7,8].map(n=>`<label><input type="checkbox" name="r" value="${n}" aria-label="Região ${n}">${n}</label>`).join('');

function telaMes(){const n=new Date(2027,M+1,0).getDate(),of=new Date(2027,M,1).getDay();$('#mes').textContent=MES[M];$('#enf').textContent='Ênfase do mês: '+ENFASE[M];
$$('#m button').forEach((b,i)=>b.setAttribute('aria-pressed',i==M));
$('#dias').innerHTML=Array.from({length:n},(_,i)=>{const d=`2027-${p2(M+1)}-${p2(i+1)}`,v=no(d),c=v.filter(e=>dur(e)<12||e.i==d);return`<button data-d="${d}" style="${i?'':'grid-column-start:'+(of+1)}" class="${c.length?'cheio':'vazio'} ${c.length>1?'n2':''} ${d==HOJE?'hoje':''}" aria-pressed="${d==S}" aria-label="${i+1} de ${MES[M]}, ${v.length==1?'1 evento':v.length+' eventos'}"><b>${i+1}</b>${c.length?`<span>${esc(c[0].t)}</span>${c.length>1?`<small>mais ${c.length-1}</small>`:''}<i></i>`:''}</button>`}).join('');lado()}
function lado(){const a=`2027-${p2(M+1)}-01`,z=`2027-${p2(M+1)}-31`,v=S?no(S):todos.filter(e=>e.i<=z&&e.f>=a);$('#tit').textContent=S?`${SEM[dt(S).getDay()]}, ${dia(S)} de ${MES[M]}`:`Eventos de ${MES[M]}`;$('#volta').hidden=!S;
$('#lin').innerHTML=v.length?v.map(e=>`<li><button data-ev="${e.id}"><b>${esc(e.t)}</b><small>${esc(quando(e)+(onde(e)?'. '+onde(e):''))}</small></button></li>`).join(''):'<li>Nenhum evento neste dia.</li>'}
function telaLista(){const fut=todos.filter(e=>e.i>=HOJE),L=(fut.length?fut:todos.slice(-6)),e=L[0];
$('#lead').innerHTML=`<span class="num ts-title">${dia(e.i)}${e.i!=e.f?'–'+dia(e.f):''}</span><p class="qdo">${cap(quando(e))}</p><h2 class="ts-title">${esc(e.t)}</h2>${onde(e)?`<p>${esc(onde(e))}</p>`:''}<button class="btn" data-ev="${e.id}">Salvar ou enviar</button>`;
$('#prox').innerHTML=L.slice(1,6).map(e=>`<li><button data-ev="${e.id}"><b>${curta(e)}</b><span>${esc(e.t)}</span></button></li>`).join('');}
function filtrar(){const q=semAc($('#q').value.trim()),r=+$('#r').value,v=todos.filter(e=>(!q||semAc(e.t+' '+onde(e)).includes(q))&&(!r||!e.r.length||e.r.includes(r)));
$('#ano').innerHTML=MES.map((m,i)=>{const x=v.filter(e=>mes(e.i)==i);return x.length?`<section class="mesb" id="m${i}"><div class="cab"><h2 class="ts-title">${m}</h2><p>Ênfase: ${ENFASE[i]}</p></div><ul class="ano">${x.map(e=>`<li><button data-ev="${e.id}"><b>${e.i==e.f?dia(e.i)+' '+SEM[dt(e.i).getDay()].slice(0,3):mes(e.i)==mes(e.f)?dia(e.i)+' a '+dia(e.f):curta(e)}</b><span>${esc(e.t)}${onde(e)?`<small>${esc(onde(e))}</small>`:''}</span></button></li>`).join('')}</ul></section>`:''}).join('');
$$('#pulo button').forEach((b,i)=>b.hidden=!$('#m'+i));$('#nada').textContent=v.length?(v.length==1?'1 evento encontrado':v.length+' eventos encontrados'):'Nenhum evento encontrado. Tente outra palavra ou escolha todas as regiões.';marcar()}
function marcar(){if($('#vLista').hidden)return;let k=-1;for(let i=0;i<12;i++){const s=$('#m'+i);if(s&&(k<0||s.getBoundingClientRect().top<140))k=i}$$('#pulo button').forEach((b,i)=>i==k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
const buscando=()=>!!($('#q').value.trim()||$('#r').value);
function tela(){juntar();const b=buscando(),l=modo=='lista'||b;$('#achados').hidden=!b;$('.capa').hidden=$('#pulo').hidden=b;$('#vLista').hidden=!l;$('#vMes').hidden=$('#topoMes').hidden=l;$$('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo==modo));if(l){if(!b)telaLista();filtrar()}else telaMes()}
let tempo;function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('on');clearTimeout(tempo);tempo=setTimeout(()=>a.classList.remove('on'),4000)}

const F=$('#ficha'),N=$('#form'),nf=$('#nf');let atual,editando=null;
function abrir(id){const e=atual=achar(id);if(!e)return;$('#fq').textContent=quando(e);$('#ft').textContent=e.t;$('#fo').textContent=onde(e);$('#fo').hidden=!onde(e);$('#meu').hidden=!e.meu||!PODE;$('#fx').textContent='Excluir';$('#fz').href='https://wa.me/?text='+encodeURIComponent([e.t,quando(e)+' de 2027',onde(e)].filter(Boolean).join('\n'));F.showModal()}
function formulario(e){editando=e?e.id:null;nf.reset();$('#erro').textContent='';$('#nt').textContent=e?'Editar evento':'Novo evento';const c=nf.elements;
c.t.value=e?e.t:'';c.l.value=e?e.l:'';c.i.value=e?e.i:(modo=='mes'&&S)||'';c.f.value=e&&e.f!=e.i?e.f:'';$$('#regs input').forEach(x=>x.checked=!!e&&e.r.includes(+x.value));N.showModal();c.t.focus()}
nf.onsubmit=async ev=>{ev.preventDefault();const c=nf.elements,t=c.t.value.trim(),i=c.i.value,f=c.f.value||i,erro=(m,x)=>{$('#erro').textContent=m;x.focus()};
if(!t)return erro('Escreva o nome do evento.',c.t);if(!i||!i.startsWith('2027'))return erro('Escolha um dia de 2027 para o começo.',c.i);if(!f.startsWith('2027'))return erro('Escolha um dia de 2027 para o fim.',c.f);if(f<i)return erro('O fim precisa ser no mesmo dia do começo ou depois.',c.f);
const e={id:editando||'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),t,i,f,l:c.l.value.trim(),r:$$('#regs input:checked').map(x=>+x.value),meu:true},novo=!editando,bt=nf.querySelector('.btn:not(.alt)');
bt.disabled=true;const falhou=await guardar(e);bt.disabled=false;if(falhou)return erro(falhou,c.t);M=mes(i);S=i;$('#q').value='';$('#r').value='';N.close();tela();avisar(novo?'Evento criado.':'Evento atualizado.')};
$('#criar').hidden=!PODE;$('#criar').onclick=()=>formulario();$('#nc').onclick=()=>N.close();$('#fe').onclick=()=>{F.close();formulario(atual)};
$('#fx').onclick=async()=>{const b=$('#fx');if(b.textContent=='Excluir'){b.textContent='Confirmar exclusão';return}b.disabled=true;const falhou=await apagar(atual.id);b.disabled=false;if(falhou){b.textContent=falhou;return}F.close();tela();avisar('Evento excluído.')};
$('#fc').onclick=()=>{const e=atual,x=dt(e.f);x.setDate(x.getDate()+1);const c=s=>s.replace(/-/g,''),t=s=>s.replace(/([,;\\])/g,'\\$1'),ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Agenda 2027//PT','BEGIN:VEVENT',`UID:agenda-2027-${e.id}`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART;VALUE=DATE:${c(e.i)}`,`DTEND;VALUE=DATE:${c(iso(x))}`,`SUMMARY:${t(e.t)}`,...(onde(e)?[`LOCATION:${t(onde(e))}`]:[]),'END:VEVENT','END:VCALENDAR'].join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='evento.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ev]');if(b)abrir(b.dataset.ev);if(ev.target==F)F.close()});
$('#m').onclick=e=>{const b=e.target.closest('button');if(b){M=+b.dataset.m;S=null;telaMes()}};
$('#dias').onclick=e=>{const b=e.target.closest('button');if(!b)return;S=S==b.dataset.d?null:b.dataset.d;$$('#dias button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.d==S));lado()};
$('#volta').onclick=()=>{S=null;telaMes()};$('.modos').onclick=e=>{const b=e.target.closest('button');if(b){$('#q').value=$('#r').value='';modo=b.dataset.modo;history.replaceState(null,'',modo=='lista'?'#lista':location.pathname+location.search);scrollTo({top:0,behavior:'instant'});tela()}};
$('#pulo').onclick=e=>{const b=e.target.closest('button');if(b)$('#m'+b.dataset.p).scrollIntoView()};
$('#q').oninput=$('#r').onchange=tela;$('#limpar').onclick=()=>{$('#q').value=$('#r').value='';tela();$('#q').focus()};addEventListener('scroll',marcar,{passive:true});tela();carregar();addEventListener('focus',()=>{if(online&&!N.open&&!F.open)carregar()});

/* THE PLAYABLE ROUND'S GOLFER: his poses, and the frames drawn from them (golf/golfer3d.js swing()).
   Every move is a list of keys in golfer3d's own pose numbers (phi: the arms round the swing plane, hinge: the wrists,
   turn: the shoulders, hip, head, heel), joined by a smooth curve, so a swing is as many frames as it needs.
   Frames are drawn in a worker built by the page (g3wBoot), or on the page in idle slices where there is none.
   Publishes RTT_PLAY_GOLFER. */
(function(){
  /* A key: when (0 to 1 inside its part), then arms round the plane, wrists, shoulders, hips, and the rest by name:
     head (the look goes up the line), heel (the back foot comes up), sway (weight, + toward the target), y (sinks, lifts),
     up (out of his posture), ht (how far the head travels with the chest: next to nothing until the ball has gone). */
  const P=['phi','hinge','turn','hip','head','heel','sway','y','up','ht'];
  const k=(t,phi,hinge,turn,hip,o)=>Object.assign({t,phi,hinge,turn,hip,head:0,heel:0,sway:0,y:0,up:0,ht:turn*.22},o||{});
  /* THE MOVES. Each part has its length in seconds (SECS), and the keys are placed in real time inside it.
     What makes it a golf swing: the club, hands and chest leave together; the wrists set on the way up; the hips start back
     while the arms are still going; the wrists hold their angle (the lag) until the hands are at the thigh; the head stays
     down past the strike; and the weight finishes on the front foot with the back heel up, held. */
  const MOVES={
    full:{ kind:'full',
      idle:[k(0,0,0,0,0),k(.10,3,7,1.5,.5,{sway:.25}),k(.18,.5,1,.4,0,{sway:-.2}),k(.27,3.4,8,1.6,.5,{sway:.3}),k(.36,0,0,0,0,{sway:-.1}),k(.50,0,0,0,0,{head:34,sway:.1}),k(.60,0,0,0,0,{head:36}),k(.72,0,0,0,0),k(1,0,0,0,0)],
      back:[k(0,0,0,0,0),k(.17,13,0,12,2,{sway:-.25}),k(.36,38,15,32,9,{sway:-.75,y:-.1}),k(.6,68,53,56,20,{sway:-1.15,y:-.2}),k(.84,92,83,75,30,{sway:-1.2,y:-.2}),k(1,101,91,81,33,{sway:-1.05,y:-.25})],
      down:[k(0,101,91,81,33,{sway:-1.05,y:-.25}),k(.24,98,96,73,14,{sway:-.2,y:-.6}),k(.47,77,94,51,-4,{sway:.75,y:-.85}),k(.69,44,76,23,-17,{sway:1.25,y:-.6}),k(.86,16,37,3,-25,{sway:1.45,y:-.2,heel:.1,ht:-1}),k(1,-4,0,-14,-32,{sway:1.55,y:.1,heel:.35,ht:-2})],
      thru:[k(0,-4,0,-14,-32,{sway:1.55,y:.1,heel:.35,ht:-2}),k(.045,-27,-3,-25,-38,{sway:1.65,y:.25,heel:.5,ht:-3}),k(.11,-57,-13,-43,-46,{sway:1.8,y:.35,heel:.68,head:2,up:2,ht:-7}),k(.20,-88,-36,-63,-54,{sway:1.95,y:.4,heel:.84,head:13,up:6,ht:-20}),k(.32,-115,-65,-81,-60,{sway:2.05,y:.45,heel:1,head:36,up:11,ht:-46}),k(.46,-131,-84,-94,-64,{sway:2.1,y:.5,heel:1.05,head:58,up:14.5,ht:-68}),k(.62,-136,-90,-98,-65,{sway:2.1,y:.5,heel:1.05,head:66,up:15.5,ht:-76}),k(.82,-129,-82,-93,-63,{sway:2.05,y:.4,heel:1,head:64,up:15,ht:-73}),k(1,-130,-83,-94,-63,{sway:2.05,y:.4,heel:1,head:64,up:15,ht:-73})] },
    pitch:{ kind:'full',
      idle:[k(0,0,0,0,0,{sway:.3}),k(.12,4,6,2,.4,{sway:.4}),k(.22,0,0,0,0,{sway:.25}),k(.32,4,6,2,.4,{sway:.4}),k(.42,0,0,0,0,{sway:.3}),k(.54,0,0,0,0,{head:32,sway:.3}),k(.66,0,0,0,0,{sway:.3}),k(1,0,0,0,0,{sway:.3})],
      back:[k(0,0,0,0,0,{sway:.3}),k(.22,15,3,13,2,{sway:.1}),k(.5,42,30,33,8,{sway:-.25,y:-.1}),k(.8,64,58,49,14,{sway:-.4,y:-.15}),k(1,70,64,53,15,{sway:-.35,y:-.2})],
      down:[k(0,70,64,53,15,{sway:-.35,y:-.2}),k(.3,64,68,44,3,{sway:.35,y:-.4}),k(.6,38,57,20,-9,{sway:.95,y:-.35}),k(.83,13,25,2,-17,{sway:1.2,y:-.1,ht:-1}),k(1,-4,0,-11,-22,{sway:1.3,y:.05,heel:.2,ht:-2})],
      thru:[k(0,-4,0,-11,-22,{sway:1.3,y:.05,heel:.2,ht:-2}),k(.07,-24,-2,-20,-28,{sway:1.4,heel:.35,ht:-3}),k(.18,-52,-8,-37,-36,{sway:1.55,y:.15,heel:.5,head:4,up:2,ht:-9}),k(.33,-78,-19,-54,-43,{sway:1.7,y:.25,heel:.65,head:20,up:6,ht:-26}),k(.52,-96,-31,-66,-48,{sway:1.75,y:.3,heel:.75,head:44,up:9,ht:-45}),k(.72,-99,-34,-68,-49,{sway:1.75,y:.3,heel:.75,head:50,up:9.5,ht:-49}),k(1,-95,-30,-66,-48,{sway:1.7,y:.3,heel:.75,head:50,up:9,ht:-48})] },
    bunker:{ kind:'full',   // dug in and open, the club set early and steep, thrown under the ball, and a full finish
      idle:[k(0,0,0,0,0,{sway:.3,y:-.9}),k(.10,0,0,0,3,{sway:.8,y:-1.1}),k(.20,0,0,0,-3,{sway:-.3,y:-1.2}),k(.30,0,0,0,2,{sway:.7,y:-1.1}),k(.40,0,0,0,0,{sway:.3,y:-.9}),k(.54,0,0,0,0,{head:34,sway:.3,y:-.9}),k(.66,0,0,0,0,{sway:.3,y:-.9}),k(1,0,0,0,0,{sway:.3,y:-.9})],
      back:[k(0,0,0,0,0,{sway:.3,y:-.9}),k(.2,16,13,11,1,{sway:.25,y:-.9}),k(.48,46,55,33,7,{sway:.15,y:-.95}),k(.78,74,86,55,14,{sway:.05,y:-1}),k(1,83,95,62,16,{sway:.1,y:-1})],
      down:[k(0,83,95,62,16,{sway:.1,y:-1}),k(.3,76,97,50,4,{sway:.6,y:-1.2}),k(.58,47,80,24,-9,{sway:1.05,y:-1.2}),k(.82,16,36,4,-18,{sway:1.25,y:-1,ht:-1}),k(1,-5,0,-11,-24,{sway:1.3,y:-.8,heel:.15,ht:-2})],
      thru:[k(0,-5,0,-11,-24,{sway:1.3,y:-.8,heel:.15,ht:-2}),k(.06,-26,-6,-21,-30,{sway:1.4,y:-.7,heel:.3,ht:-3}),k(.16,-56,-25,-39,-38,{sway:1.5,y:-.5,heel:.5,head:3,up:2,ht:-8}),k(.30,-86,-54,-60,-46,{sway:1.65,y:-.3,heel:.7,head:16,up:6,ht:-24}),k(.48,-108,-78,-76,-52,{sway:1.75,y:-.2,heel:.85,head:42,up:10,ht:-48}),k(.68,-114,-84,-80,-53,{sway:1.75,y:-.2,heel:.85,head:52,up:11,ht:-56}),k(1,-109,-78,-77,-52,{sway:1.7,y:-.2,heel:.85,head:52,up:11,ht:-55})] },
    chip:{ kind:'chip',   // the weight starts on the front foot and stays there, the wrists are quiet, the hands lead
      idle:[k(0,0,0,0,-3,{sway:.9}),k(.14,9,3,4,-2,{sway:.9}),k(.26,-5,0,-3,-4,{sway:.9}),k(.38,8,3,4,-2,{sway:.9}),k(.48,0,0,0,-3,{sway:.9}),k(.60,0,0,0,-3,{head:30,sway:.9}),k(.72,0,0,0,-3,{sway:.9}),k(1,0,0,0,-3,{sway:.9})],
      back:[k(0,0,0,0,-3,{sway:.9}),k(.3,14,2,8,-1,{sway:.85}),k(.7,36,13,19,2,{sway:.8}),k(1,43,18,23,3,{sway:.8})],
      down:[k(0,43,18,23,3,{sway:.8}),k(.35,34,19,17,-2,{sway:.95}),k(.72,12,11,3,-8,{sway:1.1}),k(1,-5,0,-7,-12,{sway:1.2,ht:-1})],
      thru:[k(0,-5,0,-7,-12,{sway:1.2,ht:-1}),k(.12,-20,0,-14,-15,{sway:1.25,ht:-2}),k(.34,-39,-3,-24,-19,{sway:1.3,heel:.1,head:2,ht:-4}),k(.58,-51,-6,-31,-22,{sway:1.35,heel:.18,head:12,ht:-9}),k(.78,-53,-7,-32,-22,{sway:1.35,heel:.2,head:26,ht:-13}),k(1,-51,-6,-31,-22,{sway:1.35,heel:.2,head:30,ht:-14})] },
    putt:{ kind:'putt',   // a rock of the shoulders. Nothing else moves until the ball has gone.
      idle:[k(0,0,0,0,0),k(.12,5,0,1.4,0),k(.24,-5,0,-1.4,0),k(.36,4,0,1.2,0),k(.46,0,0,0,0),k(.58,0,0,0,0,{head:26}),k(.70,0,0,0,0),k(1,0,0,0,0)],
      back:[k(0,0,0,0,0),k(.3,6,0,1.8,0),k(.75,19,0,5.4,0),k(1,22,0,6.2,0)],
      down:[k(0,22,0,6.2,0),k(.4,16,0,4.4,0),k(.75,5,0,1.2,0),k(1,-3,0,-1,0)],
      thru:[k(0,-3,0,-1,0),k(.16,-13,0,-3.8,0),k(.38,-22,0,-6.4,0,{head:1}),k(.56,-24,0,-7,0,{head:4}),k(.78,-23,0,-6.8,0,{head:15}),k(1,-22,0,-6.6,0,{head:20})] } };
  // a short putt is the same stroke at half the size
  MOVES.tap={kind:'putt'}; for(const q of ['idle','back','down','thru']) MOVES.tap[q]=MOVES.putt[q].map(a=>Object.assign({},a,{phi:a.phi*.5,turn:a.turn*.5,ht:a.ht*.5}));
  const SECS={ full:{idle:5.2,back:.74,down:.25,thru:1.02}, pitch:{idle:5.2,back:.66,down:.23,thru:.84}, bunker:{idle:5.2,back:.70,down:.24,thru:.90}, chip:{idle:5,back:.56,down:.23,thru:.70}, putt:{idle:4.8,back:.62,down:.27,thru:.80}, tap:{idle:4.8,back:.54,down:.25,thru:.74} };
  // how many frames each part is: one for every frame of the screen from the takeaway to the finish
  const COUNT={}; for(const m in SECS) COUNT[m]={idle:44,back:Math.round(SECS[m].back*60),down:Math.round(SECS[m].down*60)+1,thru:Math.round(SECS[m].thru*52)};
  /* REACTIONS, at the end of a hole. He stands three quarters on, by the flag. Hands are [forward, up, out] of the middle of him, and the
     three after say which side the elbow hangs on. The club hand first. HOLD: from there on the last of it sways to and fro, slowly. */
  const A=(t,o)=>Object.assign({t},o), REST=[2.2,15.2,8.4, -2.4,20.4,9.6], CARRY=[2.8,15.4,8.6, -2.0,20.6,9.8];
  const ACT={
    pump:[A(0,{arms:[CARRY,REST],turn:0,hip:0,look:-.10,y:0}),A(.14,{arms:[CARRY,[6.6,17.6,7.4, -1.0,17.6,11]],turn:9,hip:4,look:-.14,y:-.7}),
      A(.27,{arms:[CARRY,[8.4,27.2,8.8, 1.0,18.6,11.4]],turn:-10,hip:-6,look:.10,y:.7}),A(.40,{arms:[CARRY,[7.2,21.4,8.0, 0,17.4,11]],turn:-3,hip:-3,look:.02,y:-.4}),
      A(.54,{arms:[CARRY,[8.4,27.0,8.8, 1.0,18.6,11.4]],turn:-10,hip:-6,look:.12,y:.6}),A(.72,{arms:[CARRY,[7.8,24.2,8.4, .6,18.2,11.2]],turn:-6,hip:-3,look:.06,y:0}),
      A(1,{arms:[CARRY,[7.8,24.8,8.4, .6,18.4,11.2]],turn:-5,hip:-3,look:.08,y:.15})],
    raise:[A(0,{arms:[CARRY,REST],turn:0,hip:0,look:-.10,y:0}),A(.20,{arms:[[5.2,21,10.6, 0,20,12],[5.2,21,10.6, 0,20,12]],turn:0,hip:0,look:.02,y:-1,cd:[.3,-.6,.5]}),
      A(.38,{arms:[[2.4,39.4,12.8, 0,32,14.6],[2.4,39.4,12.8, 0,32,14.6]],turn:5,hip:2,look:.26,y:1.3,cd:[.1,.92,.3]}),A(.58,{arms:[[2.6,37.8,13.4, 0,31,15],[2.6,37.8,13.4, 0,31,15]],turn:-5,hip:-2,look:.24,y:0,cd:[.1,.9,.36]}),
      A(.78,{arms:[[2.4,39.2,12.9, 0,32,14.7],[2.4,39.2,12.9, 0,32,14.7]],turn:4,hip:2,look:.25,y:.8,cd:[.1,.92,.32]}),A(1,{arms:[[2.5,38.5,13.1, 0,31.6,14.8],[2.5,38.5,13.1, 0,31.6,14.8]],turn:-2,hip:0,look:.24,y:.2,cd:[.1,.91,.34]})],
    nod:[A(0,{arms:[CARRY,REST],turn:0,hip:0,look:-.10,y:0}),A(.22,{arms:[CARRY,[9.4,26,9.6, 3.0,20.4,12.4]],turn:3,hip:1,look:-.06,y:0}),A(.36,{arms:[CARRY,[13.0,33.4,6.0, 6.0,25,13]],turn:4,hip:2,look:-.12,y:.1}),
      A(.52,{arms:[CARRY,[13.6,30.6,6.0, 6.0,23.4,13]],turn:3,hip:2,look:-.40,y:-.4}),A(.66,{arms:[CARRY,[13.0,33.2,6.0, 6.0,25,13]],turn:3,hip:1,look:-.10,y:0}),A(.82,{arms:[CARRY,[8.0,23,9.4, 1.0,19.8,12]],turn:1,hip:0,look:-.05,y:0}),
      A(.93,{arms:[CARRY,REST],turn:0,hip:0,look:-.08,y:0}),A(1,{arms:[CARRY,REST],turn:0,hip:0,look:-.06,y:.12})],
    slump:[A(0,{arms:[CARRY,REST],turn:0,hip:0,look:-.10,y:0}),A(.20,{arms:[CARRY,[5.4,20.6,12.4, -1.4,17.8,10.6]],turn:3,hip:1,look:-.02,y:.6}),A(.34,{arms:[CARRY,[5.6,21,12.6, -1.4,18,10.6]],turn:4,hip:1,look:-.05,y:.7}),
      A(.52,{arms:[[3.4,14.8,8.0, -1.6,20,9.4],[3.0,14.2,7.8, -1.8,19.6,9.2]],turn:-6,hip:0,look:-.44,y:-.9}),A(.68,{arms:[[3.6,14.6,7.8, -1.4,19.8,9.2],[3.2,14,7.6, -1.6,19.4,9]],turn:6,hip:0,look:-.48,y:-1.1}),
      A(.84,{arms:[[3.6,14.6,7.8, -1.4,19.8,9.2],[3.2,14,7.6, -1.6,19.4,9]],turn:-3,hip:0,look:-.46,y:-1.1}),A(1,{arms:[[3.6,14.5,7.8, -1.4,19.7,9.2],[3.2,13.9,7.6, -1.6,19.3,9]],turn:0,hip:0,look:-.42,y:-1.2})] };
  const ACT_N=48, ACT_S=2.3, HOLD=.93, CD0=[.5,-.86,0];
  // how far through it he is at e seconds
  const actU=e=>{ const u=Math.max(0,e/ACT_S); return u<1?u:1-(1-HOLD)*(.5-.5*Math.cos((u-1)*ACT_S*1.5)); };
  // a smooth curve through keys (Catmull and Rom on uneven times), so nothing starts or stops dead inside a move
  const cr=(p0,p1,p2,p3,t0,t1,t2,t3,t)=>{ const u=(t-t1)/(t2-t1||1), m1=t2===t0?0:(p2-p0)/(t2-t0)*(t2-t1), m2=t3===t1?0:(p3-p1)/(t3-t1)*(t2-t1), a=u*u, b=a*u; return (2*b-3*a+1)*p1+(b-2*a+u)*m1+(-2*b+3*a)*p2+(b-a)*m2; };
  const seg=(L,t)=>{ let i=0; while(i<L.length-2&&t>L[i+1].t) i++; return [L[Math.max(0,i-1)],L[i],L[i+1],L[Math.min(L.length-1,i+2)]]; };
  const pose=(L,t)=>{ const q=seg(L,t), o={}; for(const n of P) o[n]=cr(q[0][n],q[1][n],q[2][n],q[3][n],q[0].t,q[1].t,q[2].t,q[3].t,t); return o; };
  const actPose=(L,t)=>{ const q=seg(L,t), g=f=>cr(f(q[0]),f(q[1]),f(q[2]),f(q[3]),q[0].t,q[1].t,q[2].t,q[3].t,t);
    return { stand:1, ph:0, phi:0, hinge:0, head:0, heel:0, turn:g(a=>a.turn), hip:g(a=>a.hip), look:g(a=>a.look), y:g(a=>a.y||0), cdir:[0,1,2].map(i=>g(a=>(a.cd||CD0)[i])), arms:[0,1].map(s=>[0,1,2,3,4,5].map(i=>g(a=>a.arms[s][i]))) }; };
  /* the list of frames a move needs: [part, index, golfer3d kind, pose] in the order they are wanted */
  function list(move,iron){ const M=MOVES[move], C=COUNT[move], out=[], ck=iron&&MOVES[move].kind!=='putt'?{ck:'chip'}:{}, one=(part,i)=>out.push([part,i,M.kind,Object.assign(pose(M[part],C[part]>1?i/(C[part]-1):0),ck)]);
    // coarse first, then between, so a slow phone always has a whole swing, only with fewer frames in it
    one('idle',0); for(const [st,of] of [[4,0],[4,2],[2,1]]) for(const part of ['back','down','thru','idle']) for(let i=of;i<C[part];i+=st) if(part!=='idle'||i) one(part,i);
    for(const part of ['down','thru','back']) if(!out.some(q=>q[0]===part&&q[1]===C[part]-1)) one(part,C[part]-1);
    return out; }
  function actList(name){ const out=[], one=i=>out.push([name,i,'walk',actPose(ACT[name],i/(ACT_N-1))]); for(const [st,of] of [[4,0],[4,2],[2,1]]) for(let i=of;i<ACT_N;i+=st) one(i); return out; }

  /* THE FRAMES. want(key, look, aim, move, iron) asks for a set; get(key) is the set so far. A set is {frames:{part:[]}, need, have, K}. */
  const sets=new Map(), Q=[]; let wk=null, wkState=0, fly=0, onReady=null;
  const setKey=(look,aim,move,iron)=>move+'|'+(iron?1:0)+'|'+aim+'|'+JSON.stringify(look);
  let pins=[]; const inUse=s=>pins.includes(s);   // the sets he is standing in right now. They are never given back, however many are asked for
  const KEEP=5;   // sets held at once (a set is about a hundred pictures): the oldest gives its memory back
  function want(look,aim,move,iron,o,front){ o=o||{K:3,EL:14}; const key=setKey(look,aim,move,iron); let s=sets.get(key); if(s){ sets.delete(key); sets.set(key,s); if(front) rush(s); return s; }
    if(ACT[move]) for(const [k2,q] of sets){ if([...sets.values()].filter(v=>v.act).length<3) break; if(!q.act||inUse(q)) continue; sets.delete(k2); q.gone=1; for(const p in q.frames) q.frames[p].forEach(f=>{ if(f&&f.img&&f.img.close) f.img.close(); }); for(let i=Q.length-1;i>=0;i--) if(Q[i].s===q) Q.splice(i,1); }
    if(!ACT[move]) for(const [k2,q] of sets){ if([...sets.values()].filter(v=>!v.act).length<KEEP) break; if(q.act||inUse(q)) continue; sets.delete(k2); q.gone=1; for(const p in q.frames) q.frames[p].forEach(f=>{ if(f&&f.img&&f.img.close) f.img.close(); }); for(let i=Q.length-1;i>=0;i--) if(Q[i].s===q) Q.splice(i,1); }
    const L=ACT[move]?actList(move):list(move,iron); s={key,frames:{},need:L.length,have:0,K:o.K,act:!!ACT[move]}; sets.set(key,s);
    const jobs=L.map((q,n)=>({s,n,part:q[0],i:q[1],args:[look,aim,q[2],q[3],o]}));
    // the address first, then the rest: he can stand there while his swing is still being drawn
    if(front) Q.unshift(...jobs); else Q.push(...jobs); pump(); return s; }
  /* HIM AT THE BALL, FROM ALL ROUND: a picture every STEP degrees at two heights, all asked for at once and drawn before the camera may
     turn (ready), so there is never an angle he is missing from and never one that changes after it is seen. */
  const STEP=10, HIGH=[14,36], rounds=new Map();
  function round(look,base,move,iron,o){ const key=setKey(look,base,move,iron); let s=rounds.get(key); if(s){ rounds.delete(key); rounds.set(key,s); return s; }
    for(const [k0,q] of [...rounds]){ if(rounds.size<3) break; if(inUse(q)) continue; rounds.delete(k0); q.gone=1; for(const p in q.frames) q.frames[p].forEach(f=>{ if(f&&f.img&&f.img.close) f.img.close(); }); for(let i=Q.length-1;i>=0;i--) if(Q[i].s===q) Q.splice(i,1); }
    const j=list(move,iron)[0], n=360/STEP; s={key,frames:{},need:n*HIGH.length,have:0,K:o.K,act:true,at(yaw,el){ const L=s.frames[el>25?1:0], i=((Math.round(yaw/STEP)%n)+n)%n; const f=L&&L[i]||null; if(f) f.still=1; return f; }}; rounds.set(key,s);
    const jobs=[]; HIGH.forEach((EL,h)=>{ for(let i=0;i<n;i++) jobs.push({s,n:h*n+i,part:h,i,args:[look,base+i*STEP,j[2],j[3],Object.assign({},o,{EL})]}); }); Q.splice(Q[0]&&Q[0].part==='idle'&&!Q[0].s.act?1:0,0,...jobs); pump(); return s; }
  const ready=s=>!!s&&s.have>=s.need;
  /* WHAT COMES FIRST. Him at the ball, then a swing with a quarter of its pictures, then him from all round at the height the camera starts
     at, then the rest of both. Whatever he has moved on from waits behind all of it, so changing his mind never keeps him waiting. */
  function first(s,t){ const rank=j=>j.s===s?(j.n===0?0:j.n<s.need/4?1:4):t&&j.s===t?(j.n<t.need/2?2:3):9; const a=Q.map((j,i)=>[rank(j),i,j]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]); Q.length=0; for(const q of a) Q.push(q[2]); pump(); }
  // it is wanted now: what is left of a set goes to the head of the line
  function rush(s){ if(!s||s.have>=s.need) return; const a=[], b=[]; for(const j of Q) (j.s===s?a:b).push(j); Q.length=0; Q.push(...a,...b); pump(); }
  function put(j,f){ if(j.s.gone){ if(f.img.close) f.img.close(); return; } (j.s.frames[j.part]=j.s.frames[j.part]||[])[j.i]=f; j.s.have++; if(onReady) onReady(j.s); }
  function pageDraw(j){ try{ const f=RTT_G3D.swing(...j.args); put(j,{img:f.cv,ball:f.ball,foot:f.foot,head:f.head,fig:f.fig,W:f.W,H:f.H}); }catch(e){ j.s.have++; j.s.bad=String(e&&e.message||e); } }
  const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:120}):f=>setTimeout(()=>f({timeRemaining:()=>9}),16);
  let busy=false, jid=0; const jobsOut=new Map();
  function pump(){
    if(wkState===2){ while(fly<3&&Q.length){ const j=Q.shift(), id=++jid; jobsOut.set(id,j); fly++; wk.postMessage({id,swing:j.args}); } return; }
    if(wkState===0) boot();
    if(wkState===1&&bootWait) return;
    if(busy||!Q.length) return; busy=true; idle(d=>{ busy=false; const t0=performance.now(); do{ const j=Q.shift(); if(!j) break; pageDraw(j); }while(performance.now()-t0<7); pump(); }); }
  let bootWait=true;
  function dead(){ wkState=-1; try{ wk&&wk.terminate(); }catch(e){} wk=null; jobsOut.forEach(j=>Q.unshift(j)); jobsOut.clear(); fly=0; pump(); }
  function boot(){ wkState=1; try{
      if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof g3wBoot!=='function') throw 0;
      const tag=[...document.scripts].find(x=>/golfer3d\.js/.test(x.src)), url=new URL(tag.src,location.href).href;
      setTimeout(()=>{ if(wkState===1){ bootWait=false; pump(); } },2500);   // a slow start draws on the page meanwhile
      fetch(url).then(r=>r.text()).then(src=>{ wk=g3wBoot(url,src); const giveUp=setTimeout(()=>{ if(wkState===1) dead(); },15000); wk.onerror=dead;
        wk.onmessage=ev=>{ const m=ev.data||{}; if('ready' in m){ clearTimeout(giveUp); if(!m.ready) return dead(); wkState=2; pump(); return; }
          const j=jobsOut.get(m.id); if(!j) return; jobsOut.delete(m.id); fly--; if(m.err||!m.bmp){ pageDraw(j); } else put(j,{img:m.bmp,ball:m.ball,foot:m.foot,head:m.head,fig:m.fig,W:m.W,H:m.H}); pump(); }; }).catch(dead);
    }catch(e){ dead(); } }
  // the frame for a part at t 0 to 1, or the nearest drawn one, never nothing once the address is drawn
  function at(s,part,t){ if(!s) return null; const L=s.frames[part]; if(L&&L.length){ const n=(ACT[part]?ACT_N:L.length)-1, i=Math.max(0,Math.min(n,Math.round(t*n))); for(let d=0;d<=n;d++){ if(L[i-d]) return L[i-d]; if(L[i+d]) return L[i+d]; } }
    const I=s.frames.idle; return I&&I.find(Boolean)||null; }
  window.RTT_PLAY_GOLFER={ want, round, first, pin:L=>{ pins=L.filter(Boolean); }, ready, actU, at, rush, MOVES, COUNT, SECS, ACT, list, actList, pose, state:()=>({wk:wkState,left:Q.length+jobsOut.size}), drop:()=>{ sets.clear(); Q.length=0; }, stop:()=>{ Q.length=0; try{ wk&&wk.terminate(); }catch(e){} wk=null; wkState=0; bootWait=true; fly=0; jobsOut.clear(); sets.clear(); rounds.clear(); pins=[]; } };
})();

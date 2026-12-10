/* SHADOW ARENA — Phase 3 runtime.
   Uses the shared character registry and asset cache. Missing art falls back
   to procedural silhouettes; combat never depends on image availability. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const canvas = $("arena");
  if (!canvas || !window.SHADOW_CHARACTERS || !window.SHADOW_ASSETS) return;
  const ctx = canvas.getContext("2d");
  const registry = window.SHADOW_CHARACTERS;
  const assets = window.SHADOW_ASSETS;
  const CONFIG = { gravity: 1480, comboWindow: .78, skillCost: 40, dodgeCost: 18, deadZone: .16 };
  const input = { left:false, right:false, jump:false, light:false, heavy:false, skill:false, slide:false, block:false, axis:0 };
  let W=0,H=0,dpr=1,raf=0,last=0,active=false,paused=false,training=false,wave=1;
  let hero=null,enemy=null,combo=0,comboTime=0,shake=0,flash=0,elapsed=0,selectedCharacterId="wraith",skillEffect=null,ending=null,introTimer=0,impactFreeze=0;
  const particles=[];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const floorY=()=>H*.79;
  const touch=matchMedia("(pointer:coarse)").matches||("ontouchstart" in window)||Number(navigator.maxTouchPoints||0)>0;

  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,2);
    W=canvas.clientWidth||innerWidth; H=canvas.clientHeight||innerHeight;
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  new ResizeObserver(resize).observe(canvas);

  // Extend the existing HUD without making the combat engine depend on markup edits.
  function addHud(){
    const ph=$("hpBar")?.parentElement?.parentElement;
    if(ph&&!$("sa-energy")) {
      const e=document.createElement("div"); e.className="energy"; e.id="sa-energy";
      e.style.cssText="height:4px;margin-top:5px;background:#ffffff1b;border:1px solid #ffffff20;overflow:hidden";
      e.innerHTML='<i id="sa-energy-fill" style="display:block;width:100%;height:100%;background:linear-gradient(90deg,#8d6df2,#d7b6ff)"></i>';
      ph.appendChild(e);
    }
    const round=$("roundText");
    if(round&&!$("sa-combo")){
      const c=document.createElement("div");c.id="sa-combo";c.style.cssText="position:absolute;z-index:3;top:calc(max(16px,env(safe-area-inset-top)) + 50px);left:50%;transform:translateX(-50%);color:#e5c17f;font:800 12px 'Barlow Condensed',sans-serif;letter-spacing:.18em;opacity:0;transition:opacity .15s;pointer-events:none;white-space:nowrap";
      c.textContent="";$("game").appendChild(c);
    }

    const menuInner=document.querySelector(".menu-inner");
    if(menuInner&&!$("sa-character-select")){
      const picker=document.createElement("section");picker.id="sa-character-select";
      const label=document.createElement("div");label.className="sa-select-label";label.textContent="PILIH PETARUNG";picker.appendChild(label);
      const list=document.createElement("div");list.className="sa-character-list";picker.appendChild(list);
      const menuActions=$("menu").querySelector(".menu-actions");menuInner.insertBefore(picker,menuActions);
      Object.values(registry).forEach(def=>{
        const b=document.createElement("button");b.type="button";b.className="sa-character-option";b.dataset.character=def.id;
        const mark=document.createElement("span");mark.className="sa-character-mark";mark.textContent=def.name.slice(0,1);
        if(def.assets?.portrait){assets.image(def.assets.portrait).then(img=>{mark.textContent="";const portrait=document.createElement("img");portrait.src=img.src;portrait.alt=def.name;portrait.style.cssText="width:100%;height:100%;object-fit:cover";mark.appendChild(portrait)}).catch(()=>{})}
        const copy=document.createElement("span");copy.className="sa-character-copy";
        const name=document.createElement("b");name.textContent=def.name;
        const detail=document.createElement("small");detail.textContent=def.faction+" · "+(def.skill?.name||"Special Skill");
        copy.append(name,detail);b.append(mark,copy);
        b.addEventListener("click",()=>{selectedCharacterId=def.id;renderCharacterPicker()});
        list.appendChild(b);
      });
      renderCharacterPicker();
    }
    const actions=document.querySelector(".action-controls");
    if(actions&&!$("sa-skill")){
      const make=(id,label,small,cls)=>{const b=document.createElement("button");b.id=id;b.className="control "+cls;b.type="button";b.innerHTML=label+'<small style="display:block;font:700 7px Inter;opacity:.7">'+small+'</small>';actions.insertBefore(b,actions.firstChild);return b};
      make("sa-skill","SKILL","U","heavy");
      $("sa-skill").style.borderColor="#b59af7";
      $("sa-skill").style.background="linear-gradient(145deg,#443276ed,#17132aed)";
    }
    if(actions){
      const oldJump=actions.querySelector("[data-key=jump]");
      if(oldJump){const slideButton=document.createElement("button");slideButton.type="button";slideButton.id="sa-slide";slideButton.className="control sa-slide-control";slideButton.innerHTML='<span class="sa-control-main">SLIDE</span><small class="sa-control-sub">STUN</small>';slideButton.setAttribute("aria-label","SLIDE - STUN");oldJump.replaceWith(slideButton)}
      const controlSpecs=[
        ["#sa-slide","SLIDE","STUN","sa-slide-control"],
        ["[data-key=block]","BERTAHAN","BLOCK","sa-block"],
        
        ["[data-key=heavy]","SENJATA","HEAVY","sa-weapon"],
        ["#sa-skill","SKILL","ENERGY","sa-skill-control"],
        ["[data-key=attack]","SERANG","LIGHT","sa-attack"]
      ];
      controlSpecs.forEach(([selector,label,sub,cls])=>{
        const b=actions.querySelector(selector);if(!b)return;
        b.classList.add(cls);b.setAttribute("aria-label",label+" - "+sub);
        b.innerHTML='<span class="sa-control-main">'+label+'</span><small class="sa-control-sub">'+sub+'</small>';
      });
      const order=["[data-key=slide]","[data-key=block]","[data-key=heavy]","#sa-skill","[data-key=attack]"];
      order.forEach(selector=>{const b=actions.querySelector(selector);if(b)actions.appendChild(b)});
    }
    if(touch&&!$("sa-stick")){
      const zone=document.createElement("div");zone.id="sa-stick";
      zone.style.cssText="position:absolute;left:clamp(14px,4vw,48px);bottom:calc(max(14px,env(safe-area-inset-bottom)) + 8px);width:clamp(112px,16vw,150px);height:clamp(112px,16vw,150px);border-radius:50%;border:1px solid #ffffff35;background:#c4e6f012;z-index:4;touch-action:none;display:none;pointer-events:auto";
      zone.innerHTML='<div style="position:absolute;inset:15%;border:1px solid #ffffff26;border-radius:50%;display:grid;place-items:center"><div id="sa-knob" style="width:42%;height:42%;border:1px solid #a8e9f2;background:linear-gradient(145deg,#284454,#111c2b);border-radius:50%;box-shadow:0 5px 20px #0008"></div></div><div id="sa-jump-cd" style="position:absolute;top:7px;left:0;right:0;text-align:center;color:#a8e9f2;font:800 8px Inter;letter-spacing:.14em">JUMP</div>';
      $("game").appendChild(zone);
      const moveControls=document.querySelector(".move-controls");if(moveControls)moveControls.style.display="none";
      const knob=$("sa-knob");let pointer=null;zone.setAttribute("role","application");zone.setAttribute("aria-label","Joystick kiri: kiri dan kanan untuk bergerak, arahkan ke atas untuk jump");
      let verticalActive=false;const set=e=>{const r=zone.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=r.width*.29,len=Math.hypot(dx,dy)||1,n=Math.min(1,max/len),x=dx*n,y=dy*n;knob.style.transform="translate("+x+"px,"+y+"px)";input.axis=Math.abs(x/max)<CONFIG.deadZone?0:x/max;const upNow=y/max<-.42;if(upNow&&!verticalActive)input.jump=true;verticalActive=upNow};
      const release=()=>{pointer=null;input.axis=0;verticalActive=false;knob.style.transform="translate(0,0)"};
      if(window.PointerEvent){
        zone.addEventListener("pointerdown",e=>{e.preventDefault();pointer=e.pointerId;try{zone.setPointerCapture(pointer)}catch(_){}set(e)});
        zone.addEventListener("pointermove",e=>{if(pointer===e.pointerId){e.preventDefault();set(e)}});
        zone.addEventListener("pointerup",e=>{if(pointer===e.pointerId)release()});zone.addEventListener("pointercancel",e=>{if(pointer===e.pointerId)release()});zone.addEventListener("lostpointercapture",release);
      }else{
        const touchPoint=e=>({clientX:e.touches[0].clientX,clientY:e.touches[0].clientY});
        zone.addEventListener("touchstart",e=>{e.preventDefault();if(e.touches.length)set(touchPoint(e))},{passive:false});
        zone.addEventListener("touchmove",e=>{e.preventDefault();if(e.touches.length)set(touchPoint(e))},{passive:false});
        zone.addEventListener("touchend",e=>{e.preventDefault();release()},{passive:false});zone.addEventListener("touchcancel",release,{passive:false});
      }
    }
  }

  function renderCharacterPicker(){document.querySelectorAll(".sa-character-option").forEach(b=>{const on=b.dataset.character===selectedCharacterId;b.classList.toggle("selected",on);b.setAttribute("aria-pressed",on?"true":"false")})}
  function setMessage(text){const m=$("message");if(!m)return;m.textContent=text;m.classList.add("show");clearTimeout(setMessage.timer);setMessage.timer=setTimeout(()=>m.classList.remove("show"),850)}
  function toast(text){const m=$("message");if(!m)return;m.textContent=text;m.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>m.classList.remove("show"),650)}
  function particleBurst(x,y,color,count=12,power=220){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=35+Math.random()*power;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.48,max:.75,size:1+Math.random()*3,color})}
  }
  function Fighter(def,x,player){
    this.def=def;this.x=x;this.y=floorY();this.vx=0;this.vy=0;this.hp=def.stats.health;this.maxHp=this.hp;
    this.energy=100;this.player=player;this.face=player?1:-1;this.onGround=true;this.state="idle";this.anim=0;
    this.attackTimer=0;this.attackKind="light";this.attackHit=false;this.hurt=0;this.block=false;
    this.cooldown=0;this.jumpCooldown=0;this.skillCooldown=0;this.heavyCooldown=0;this.slideCooldown=0;this.slideTimer=0;this.slideHit=false;this.stunTimer=0;this.dodgeTimer=0;this.invuln=0;this.dead=false;this.aiClock=0;this.skillGlow=0;
    this.speed=def.stats.speed;this.sprite=null;this.spriteFailed=false;this.frame=0;
    if(def.assets?.sprite){assets.image(def.assets.sprite).then(img=>{this.sprite=img}).catch(()=>{this.spriteFailed=true})}
  }
  function spawn(){
    const a=registry[selectedCharacterId]||registry.wraith;
    const rivalId=Object.keys(registry).find(id=>id!==a.id)||a.id;
    const b=registry[rivalId];
    hero=new Fighter(a,W*.27,true);enemy=new Fighter(b,W*.73,false);
    enemy.hp=training?100:Math.min(100+wave*7,165);enemy.maxHp=enemy.hp;
    enemy.speed=training?170:Math.min(115+wave*5,175);
    combo=0;comboTime=0;particles.length=0;updateHud();
  }
  function updateCooldownUI(){if(!hero)return;const map=[["sa-skill","skillCooldown","ENERGY"],["sa-slide","slideCooldown","STUN"],["[data-key=heavy]","heavyCooldown","HEAVY"]];const jumpLabel=$("sa-jump-cd");if(jumpLabel)jumpLabel.textContent=hero.jumpCooldown>0?"JUMP "+hero.jumpCooldown.toFixed(1)+"s":"JUMP";map.forEach(([selector,key,label])=>{const button=selector.startsWith("[")?document.querySelector(selector):$(selector);if(!button)return;const sub=button.querySelector(".sa-control-sub");if(!sub)return;const value=hero[key]||0;sub.textContent=value>0?"CD "+value.toFixed(1)+"s":label;button.classList.toggle("on-cooldown",value>0)})}
  function updateHud(){
    if(!hero||!enemy)return;
    const heroLabel=document.querySelector(".player-hud:not(.enemy-hud) .hud-top span:first-child");
    if(heroLabel)heroLabel.textContent=hero.def.name;
    if($("enemyName"))$("enemyName").textContent=enemy.def.name;
    $("hpText").textContent=Math.ceil(hero.hp);$("hpBar").style.width=clamp(hero.hp/hero.maxHp*100,0,100)+"%";
    $("enemyHpText").textContent=Math.ceil(enemy.hp);$("enemyHpBar").style.width=clamp(enemy.hp/enemy.maxHp*100,0,100)+"%";
    const energy=$("sa-energy-fill");if(energy)energy.style.width=clamp(hero.energy,0,100)+"%";
    $("roundText").innerHTML=(training?"TRAINING":"WAVE "+String(wave).padStart(2,"0"))+'<small>THE FORGOTTEN COURT</small>';
    const c=$("sa-combo");if(c){c.textContent=combo>1?combo+" HIT COMBO":"";c.style.opacity=combo>1?"1":"0"}updateCooldownUI();
  }
  function state(f,s){f.state=s;f.anim=0;f.frame=0}
  function jump(f){if(f.onGround&&!f.dead&&f.hurt<=0&&f.slideTimer<=0&&f.jumpCooldown<=0){f.jumpCooldown=.65;f.vy=-560;f.onGround=false;state(f,"jump");particleBurst(f.x,f.y-4,f.player?"#82e6f2":"#ef7180",7,105);shake=Math.max(shake,2);updateCooldownUI()}}
  function slide(f){if(f.dead||f.hurt>0||f.slideTimer>0||f.slideCooldown>0||!f.onGround)return;if(f.energy<12){if(f.player)toast("ENERGY BELUM CUKUP");return}f.energy-=12;f.slideTimer=.38;f.slideCooldown=3.5;f.slideHit=false;f.invuln=.12;f.vx=f.face*690;state(f,"slide");particleBurst(f.x-f.face*12,f.y-22,f.player?"#82e6f2":"#ef7180",18,190);shake=Math.max(shake,4);if(f.player)updateHud()}
  function attack(f,kind){
    if(kind==="skill"&&f.player){
      const skill=f.def.skill||{},cost=skill.cost??CONFIG.skillCost;
      if(f.energy<cost){toast("ENERGY BELUM CUKUP");return}
      if(f.skillCooldown>0){toast("SKILL COOLDOWN: "+f.skillCooldown.toFixed(1)+"s");return}
      if(f.attackTimer>0||f.hurt>0||f.slideTimer>0){toast("TUNGGU GERAKAN SELESAI");return}
    }
    if(kind==="heavy"&&f.heavyCooldown>0){if(f.player)toast("SENJATA COOLDOWN: "+f.heavyCooldown.toFixed(1)+"s");return}
    if(f.dead||f.hurt>0||f.attackTimer>0||f.dodgeTimer>0||f.slideTimer>0)return;
    if(kind==="skill"){
      const skill=f.def.skill||{},cost=skill.cost??CONFIG.skillCost;
      if(f.energy<cost){if(f.player)toast("ENERGY BELUM CUKUP");return}
      f.energy-=cost;f.skillGlow=.9;f.attackTimer=.62;f.skillCooldown=skill.cooldown??8;
      const skillColor=skill.color||(f.player?"#b59af7":"#ef7180");
      skillEffect={x:f.x,y:f.y-60,face:f.face,color:skillColor,life:1.35,max:1.35,label:skill.name||"SHADOW SKILL"};
      f.state="skill";f.anim=0;setMessage((skill.name||"SHADOW SKILL").toUpperCase());
      shake=Math.max(shake,9);flash=Math.max(flash,.16);
      particleBurst(f.x+f.face*24,f.y-58,skillColor,42,390);
      for(let i=0;i<16;i++){const a=(Math.PI*2*i)/16;particles.push({x:f.x,y:f.y-58,vx:Math.cos(a)*(90+Math.random()*120),vy:Math.sin(a)*(90+Math.random()*120),life:.55+Math.random()*.25,max:.8,size:2+Math.random()*3,color:skillColor})}
    }else if(kind==="heavy"){f.attackTimer=.43;f.heavyCooldown=1.25}
    else{f.attackTimer=.29}
    f.attackKind=kind;f.attackHit=false;state(f,kind);
    if(f.player&&kind==="light"){combo=comboTime>0?Math.min(combo+1,3):1;comboTime=CONFIG.comboWindow;updateHud()}
    updateCooldownUI();
  }
  function resolveHit(a,t){
    const kind=a.attackKind,active=kind==="skill"?.40:kind==="heavy"?.27:.17;
    if(a.attackHit||a.attackTimer>active)return;
    const reach=kind==="skill"?(a.def.skill?.reach||158):kind==="heavy"?108:84;
    if(Math.abs(t.x-a.x)>reach||Math.abs(t.y-a.y)>95)return;
    a.attackHit=true;
    if(t.invuln>0)return;
    let damage=kind==="skill"?(a.def.skill?.damage||28):kind==="heavy"?19:11;
    damage=Math.round(damage*(a.def.stats.power||1));
    if(kind==="light"&&a.player&&combo>=3)damage+=5;
    if(t.block&&t.face===-a.face)damage=Math.max(2,Math.round(damage*.22));
    t.hp=Math.max(0,t.hp-damage);t.hurt=t.block?.07:.2;t.vx=a.face*(kind==="skill"?430:kind==="heavy"?315:190);
    if(!t.block||damage>4){shake=kind==="skill"?14:kind==="heavy"?9:5;flash=.075;particleBurst((a.x+t.x)/2,t.y-58,kind==="skill"?(a.def.skill?.color||"#b59af7"):kind==="heavy"?"#e5bd79":"#8ce9f2",kind==="skill"?30:kind==="heavy"?21:13,300)}
    if(a.player){a.energy=Math.min(100,a.energy+(kind==="light"?7:kind==="heavy"?10:0));updateHud()}
    updateHud();
  }
  function updateFighter(f,dt,opponent){
    f.anim+=dt;f.hurt=Math.max(0,f.hurt-dt);f.cooldown=Math.max(0,f.cooldown-dt);
    f.jumpCooldown=Math.max(0,f.jumpCooldown-dt);f.skillCooldown=Math.max(0,f.skillCooldown-dt);f.heavyCooldown=Math.max(0,f.heavyCooldown-dt);f.slideCooldown=Math.max(0,f.slideCooldown-dt);
    f.slideTimer=Math.max(0,f.slideTimer-dt);f.stunTimer=Math.max(0,f.stunTimer-dt);f.dodgeTimer=Math.max(0,f.dodgeTimer-dt);f.invuln=Math.max(0,f.invuln-dt);f.skillGlow=Math.max(0,f.skillGlow-dt);
    if(f.attackTimer>0){f.attackTimer=Math.max(0,f.attackTimer-dt);resolveHit(f,opponent)}
    if(f.dead){f.vx*=Math.pow(.03,dt);f.state="dead";return}
    if(f.hurt>0){stateIfChanged(f,"hurt");f.vx*=Math.pow(.07,dt)}
    else if(f.slideTimer>0){f.state="slide";if(!f.slideHit&&Math.abs(opponent.x-f.x)<94&&Math.abs(opponent.y-f.y)<92){f.slideHit=true;opponent.hurt=Math.max(opponent.hurt,.82);opponent.stunTimer=.82;opponent.vx=f.face*390;opponent.block=false;impactFreeze=Math.max(impactFreeze,.075);particleBurst(opponent.x,opponent.y-55,f.player?"#82e6f2":"#ef7180",28,280);shake=Math.max(shake,10);flash=Math.max(flash,.06)}}
    else if(f.dodgeTimer>0){f.state="dodge"}
    else if(f.attackTimer>0){f.vx*=Math.pow(.12,dt)}
    else if(f.player){
      const axis=touch?input.axis:(Number(input.right)-Number(input.left));
      f.vx=axis*f.speed;if(axis)f.face=axis>0?1:-1;
      f.block=input.block;
      if(input.jump){jump(f);input.jump=false}
      if(input.slide){slide(f);input.slide=false}
      if(input.light){attack(f,"light");input.light=false}
      if(input.heavy){attack(f,"heavy");input.heavy=false}
      if(input.skill){attack(f,"skill");input.skill=false}
      if(f.attackTimer<=0&&f.slideTimer<=0&&f.state!=="jump")f.state=f.block?"block":axis?"run":"idle";
    }else{
      const dx=opponent.x-f.x,dist=Math.abs(dx);f.face=dx>=0?1:-1;f.aiClock-=dt;f.block=false;
      if(f.aiClock<=0){
        f.aiClock=.18+Math.random()*.24;
        if(dist<105&&f.cooldown<=0&&Math.random()<.2)f.block=true;
        else if(dist<115&&f.cooldown<=0)attack(f,Math.random()<.2?"heavy":"light");
        else if(dist>180&&Math.random()<.2&&f.onGround)jump(f);
      }
      f.vx=dist>82?f.face*f.speed:0;
      if(f.attackTimer<=0&&f.dodgeTimer<=0)f.state=f.block?"block":dist>82?"run":"idle";
    }
    f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=CONFIG.gravity*dt;
    if(f.y>=floorY()){f.y=floorY();f.vy=0;f.onGround=true;if(f.state==="jump")f.state="idle"}
    f.x=clamp(f.x,38,W-38);
  }
  function stateIfChanged(f,s){if(f.state!==s)state(f,s)}
  function drawBackground(t){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#101d2a");g.addColorStop(.55,"#101722");g.addColorStop(1,"#080b11");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const mx=W*.76,my=H*.24,r=Math.min(W,H)*.105,halo=ctx.createRadialGradient(mx,my,2,mx,my,r*2.8);halo.addColorStop(0,"#b8d6d833");halo.addColorStop(1,"#9ed6e000");ctx.fillStyle=halo;ctx.fillRect(mx-r*3,my-r*3,r*6,r*6);
    ctx.beginPath();ctx.arc(mx,my,r,0,Math.PI*2);ctx.fillStyle="#b7cbd0";ctx.globalAlpha=.52;ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle="#0a111b";ctx.beginPath();ctx.moveTo(0,H*.57);for(let x=0;x<=W+80;x+=80){ctx.lineTo(x,H*.57+Math.sin(x*.018)*12);ctx.lineTo(x+35,H*.47+Math.sin(x*.018)*12);ctx.lineTo(x+80,H*.57+Math.sin(x*.018)*12)}ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    for(let i=0;i<5;i++){const x=W*(.08+i*.21);ctx.fillStyle="#0b121b";ctx.fillRect(x,H*.43,12,H*.36);ctx.fillRect(x-12,H*.43,36,7);ctx.fillRect(x-7,H*.46,26,4)}
    ctx.fillStyle="#0a0e15";ctx.fillRect(0,floorY(),W,H-floorY());ctx.strokeStyle="#33455566";ctx.beginPath();ctx.moveTo(0,floorY());ctx.lineTo(W,floorY());ctx.stroke();
    for(let i=0;i<12;i++){const x=i/12*W;ctx.strokeStyle="#27374735";ctx.beginPath();ctx.moveTo(W/2,floorY());ctx.lineTo(x,H);ctx.stroke()}
    for(let i=0;i<4;i++){const x=((t*.012*(i%2?1:-1)+i*.31)%1)*W,y=H*(.66+i*.055),mg=ctx.createRadialGradient(x,y,2,x,y,W*.15);mg.addColorStop(0,"#93b5c51a");mg.addColorStop(1,"#93b5c500");ctx.fillStyle=mg;ctx.fillRect(x-W*.15,y-30,W*.3,60)}
  }
  function drawFighter(f){
    const x=f.x,y=f.y,face=f.face,walk=f.state==="run"?Math.sin(f.anim*13):0,accent=f.player?"#82e6f2":"#ef7180";
    ctx.save();ctx.translate(x,y);ctx.scale(face,1);
    ctx.fillStyle="#0009";ctx.beginPath();ctx.ellipse(0,0,35,7,0,0,Math.PI*2);ctx.fill();
    if(f.sprite&&!f.spriteFailed&&f.def.frameWidth&&f.def.frameHeight){
      const animKey=f.state==="light"?"attack":(f.state==="dodge"||f.state==="slide")?"run":f.state;
      const anim=f.def.animations?.[animKey]||f.def.animations?.idle;
      if(anim){const rawFrame=Math.floor(f.anim*anim.fps),frame=anim.loop?rawFrame%anim.frames:Math.min(anim.frames-1,rawFrame),sx=frame*f.def.frameWidth,sy=anim.row*f.def.frameHeight;
        if(sx+f.def.frameWidth<=f.sprite.width&&sy+f.def.frameHeight<=f.sprite.height){ctx.drawImage(f.sprite,sx,sy,f.def.frameWidth,f.def.frameHeight,-48,-122,96,122);ctx.restore();return}}
    }
    ctx.translate(0,f.onGround?0:Math.sin(f.anim*7)*3);
    const hurt=f.hurt>0,blocking=f.state==="block",attacking=["light","heavy","skill"].includes(f.state),cloak=f.player?"#080d14":"#170b12";
    ctx.shadowColor=accent;ctx.shadowBlur=f.skillGlow>0?25:hurt?16:4;
    ctx.strokeStyle=cloak;ctx.lineWidth=15;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-7,-38);ctx.lineTo(-13+walk*12,-17);ctx.lineTo(-21+walk*15,-5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(8,-38);ctx.lineTo(13-walk*12,-18);ctx.lineTo(23-walk*15,-5);ctx.stroke();
    ctx.fillStyle=cloak;ctx.beginPath();ctx.moveTo(-13,-91);ctx.quadraticCurveTo(0,-98,14,-90);ctx.lineTo(19,-48);ctx.lineTo(9,-36);ctx.lineTo(-12,-36);ctx.lineTo(-19,-51);ctx.closePath();ctx.fill();
    ctx.strokeStyle=accent;ctx.globalAlpha=.65;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,-76);ctx.lineTo(15,-68);ctx.lineTo(28,-55);ctx.stroke();ctx.globalAlpha=1;
    ctx.fillStyle="#070b11";ctx.beginPath();ctx.arc(0,-104,13,0,Math.PI*2);ctx.fill();ctx.fillRect(-13,-106,26,8);ctx.fillStyle=accent;ctx.fillRect(3,-105,7,2);
    ctx.fillStyle=cloak;ctx.beginPath();ctx.moveTo(-7,-96);ctx.quadraticCurveTo(-30,-99,-40+Math.sin(f.anim*5)*5,-86);ctx.lineTo(-18,-84);ctx.closePath();ctx.fill();
    ctx.strokeStyle=cloak;ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-12,-82);ctx.lineTo(-24,-64);ctx.lineTo(-18,-52);ctx.stroke();
    ctx.beginPath();ctx.moveTo(12,-82);if(blocking){ctx.lineTo(23,-100);ctx.lineTo(8,-111)}else if(attacking){ctx.lineTo(26,-75);ctx.lineTo(48,-78)}else{ctx.lineTo(22,-64);ctx.lineTo(27,-53)}ctx.stroke();
    if(f.state==="slide"){ctx.globalAlpha=.55;ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-45,-24);ctx.lineTo(-8,-18);ctx.stroke();ctx.globalAlpha=1}
    if(attacking){ctx.strokeStyle=f.attackKind==="skill"?"#b59af7":accent;ctx.lineWidth=f.attackKind==="heavy"||f.attackKind==="skill"?5:3;ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(35,-79);ctx.lineTo(f.attackKind==="skill"?100:f.attackKind==="heavy"?78:65,-91);ctx.stroke();ctx.globalAlpha=.2;ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(35,-79);ctx.lineTo(75,-88);ctx.stroke()}
    if(f.invuln>0){ctx.globalAlpha=.25;ctx.strokeStyle="#d7faff";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-58,39,60,0,0,Math.PI*2);ctx.stroke()}
    ctx.restore();
  }
  function drawStunCue(f){const pulse=.78+Math.sin(elapsed*18)*.12;ctx.save();ctx.globalAlpha=clamp(f.stunTimer/.18,0,1)*pulse;ctx.translate(f.x,f.y-142);ctx.fillStyle="#a8e9f2";ctx.strokeStyle="#07131c";ctx.lineWidth=3;ctx.font="900 12px Inter, sans-serif";ctx.textAlign="center";ctx.strokeText("STUN",0,0);ctx.fillText("STUN",0,0);ctx.restore()}
  function drawParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.12,dt);p.vy=p.vy*.98+240*dt;if(p.life<=0){particles.splice(i,1);continue}ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size)}ctx.globalAlpha=1}
  function drawSkillEffect(dt){
    if(!skillEffect)return;
    const e=skillEffect;e.life=Math.max(0,e.life-dt);const p=1-e.life/e.max;
    if(e.life<=0){skillEffect=null;return}
    const x=e.x+e.face*(p*72),y=e.y,alpha=Math.sin(Math.PI*Math.min(1,p*1.15))*.9;
    ctx.save();ctx.globalCompositeOperation="screen";ctx.translate(x,y);ctx.scale(e.face,1);
    for(let ring=0;ring<3;ring++){
      const radius=24+p*145+ring*13;
      ctx.globalAlpha=alpha*(1-ring*.2);ctx.strokeStyle=e.color;ctx.lineWidth=Math.max(1,5-p*3-ring);
      ctx.beginPath();ctx.ellipse(0,0,radius,radius*.42,0,-Math.PI*.78,Math.PI*.78);ctx.stroke();
    }
    const glow=ctx.createRadialGradient(0,0,2,0,0,48+p*42);glow.addColorStop(0,e.color+"bb");glow.addColorStop(1,e.color+"00");
    ctx.globalAlpha=alpha*.8;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,55+p*38,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=alpha;ctx.strokeStyle="#ffffff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-18,12);ctx.quadraticCurveTo(25,-72-p*34,112,-25-p*12);ctx.stroke();
    ctx.globalAlpha=alpha*.85;ctx.fillStyle=e.color;ctx.font="900 12px 'Barlow Condensed',sans-serif";ctx.textAlign="center";ctx.fillText(e.label.toUpperCase(),0,-88-p*20);
    ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
  }
  function drawEnding(){
    if(!ending)return;
    const win=ending.type==="win",p=clamp(ending.time/ending.duration,0,1),fade=Math.min(1,p*3,(1-p)*3+0.25);
    const cx=W*.5,cy=H*.43,r=Math.max(W,H)*.72;
    const wash=ctx.createRadialGradient(cx,cy,8,cx,cy,r);
    wash.addColorStop(0,win?"#e9bd6b25":"#c32d4828");wash.addColorStop(1,"#03050bdc");
    ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(cx,cy);ctx.rotate(p*(win?.16:-.12));
    for(let i=0;i<24;i++){
      const a=i*Math.PI*2/24,inner=win?55:30,outer=r;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a+.035)*outer,Math.sin(a+.035)*outer);ctx.lineTo(Math.cos(a-.035)*outer,Math.sin(a-.035)*outer);ctx.closePath();
      ctx.fillStyle=win?"#f4d28a":"#d84b62";ctx.globalAlpha=(win?.12:.09)*Math.sin(Math.PI*p);ctx.fill();
    }
    ctx.restore();ctx.globalAlpha=1;
    const pulse=1+Math.sin(p*Math.PI*5)*.018;
    ctx.save();ctx.translate(cx,H*.43);ctx.scale(pulse,pulse);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 "+Math.min(88,Math.max(42,W*.105))+"px 'Barlow Condensed',sans-serif";
    ctx.shadowColor=win?"#f2c879":"#e0445d";ctx.shadowBlur=34;
    ctx.fillStyle=win?"#ffe6ad":"#ffd0d6";ctx.globalAlpha=clamp(p*5,0,1);ctx.fillText(win?"VICTORY":"DEFEAT",0,0);
    ctx.shadowBlur=0;ctx.font="700 11px Inter,sans-serif";ctx.letterSpacing="4px";ctx.fillStyle=win?"#e8c98f":"#e99aa6";ctx.fillText(win?"WAVE "+String(wave).padStart(2,"0")+" CLEARED":"THE SHADOWS CLAIM THIS ROUND",0,48);
    ctx.restore();ctx.globalAlpha=1;
  }
  function drawRoundIntro(){if(introTimer<=0)return;const p=1-introTimer/1.45,fade=Math.min(1,p*5,introTimer*3);ctx.save();ctx.fillStyle="#050a12";ctx.globalAlpha=.24*Math.sin(Math.PI*p);ctx.fillRect(0,0,W,H);const y=H*.43;ctx.globalAlpha=fade;ctx.fillStyle="#d8b879";ctx.fillRect(W*.5-Math.min(W*.34,p*W*.34),y+34,Math.min(W*.68,p*W*.68),1);ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 "+Math.min(54,Math.max(28,W*.065))+"px 'Barlow Condensed',sans-serif";ctx.shadowColor="#d8b879";ctx.shadowBlur=24;ctx.fillStyle="#f3e0b7";ctx.fillText(training?"TRAINING":"WAVE "+String(wave).padStart(2,"0"),W*.5,y);ctx.shadowBlur=0;ctx.font="700 9px Inter,sans-serif";ctx.letterSpacing="3px";ctx.fillStyle="#9eacbd";ctx.fillText("THE FORGOTTEN COURT",W*.5,y+55);ctx.restore()}
  function render(t,dt){ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-dt*35)}drawBackground(t);if(hero&&enemy){drawFighter(hero);drawFighter(enemy);if(enemy.stunTimer>0)drawStunCue(enemy)}drawSkillEffect(dt);drawParticles(dt);if(flash>0){ctx.fillStyle="#b8f6ff";ctx.globalAlpha=flash*2;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;flash-=dt}drawEnding();drawRoundIntro();ctx.restore()}
  function showFinishOverlay(){
    const won=endingResult==="win";$("game").classList.remove("cinematic");
    $("overlay").style.display="flex";$("overlay").classList.toggle("sa-victory",won);$("overlay").classList.toggle("sa-defeat",!won);
    $("dialogEyebrow").textContent=won?"WAVE CLEARED":"DEFEAT";
    $("dialogTitle").textContent=won?"VICTORY":"RISE AGAIN";
    $("dialogText").textContent=won?"Gelombang "+wave+" berhasil dilewati. Siap menghadapi lawan berikutnya?":"Pertarungan selesai. Atur strategi dan coba lagi.";
    $("resume").textContent=won&&!training?"Wave berikutnya ↗":"Coba lagi ↗";
  }
  let endingResult="win";
  function finish(){
    if(ending)return;
    endingResult=hero.hp>0?"win":"loss";
    ending={type:endingResult,time:0,duration:2.45};
    $("overlay").style.display="none";$("game").classList.add("cinematic");
    input.left=input.right=input.jump=input.light=input.heavy=input.skill=input.slide=input.block=false;input.axis=0;
    skillEffect=null;shake=endingResult==="win"?13:18;flash=endingResult==="win"?.18:.1;
    const color=endingResult==="win"?"#f4cf83":"#e35b72";
    particleBurst(W*.5,H*.43,color,endingResult==="win"?85:58,endingResult==="win"?420:260);
    for(let i=0;i<36;i++){const a=Math.PI*2*i/36;particles.push({x:W*.5,y:H*.43,vx:Math.cos(a)*(100+Math.random()*250),vy:Math.sin(a)*(100+Math.random()*250),life:.9+Math.random()*.8,max:1.7,size:2+Math.random()*3,color})}
    active=true;paused=false;
  }
  function tick(ts){
    raf=requestAnimationFrame(tick);if(!active||paused)return;
    const dt=Math.min((ts-last)/1000,.033);last=ts;elapsed+=dt;
    if(!hero||!enemy)return;
    if(ending){
      ending.time+=dt;render(ts/1000,dt);
      if(ending.time>=ending.duration){active=false;paused=true;showFinishOverlay();ending=null}
      return;
    }
    if(introTimer>0){introTimer=Math.max(0,introTimer-dt);render(ts/1000,dt);return}
    updateFighter(hero,dt,enemy);updateFighter(enemy,dt,hero);updateCooldownUI();
    comboTime=Math.max(0,comboTime-dt);if(comboTime===0&&combo!==0){combo=0;updateHud()}
    if(enemy.hp<=0){enemy.dead=true;finish()}else if(hero.hp<=0){hero.dead=true;finish()}
    if(impactFreeze>0){impactFreeze=Math.max(0,impactFreeze-dt);render(ts/1000,dt);return}
    render(ts/1000,dt);
    if(Math.random()<dt*.7)particles.push({x:Math.random()*W,y:H*.6+Math.random()*H*.18,vx:-8+Math.random()*16,vy:-8,life:1.2,max:1.2,size:1,color:"#a9cbd0"});
  }
  function resetGame(isTraining){ending=null;skillEffect=null;introTimer=1.45;$("game").classList.remove("cinematic");$("overlay").classList.remove("sa-victory","sa-defeat");training=isTraining;wave=1;$("menu").style.display="none";$("game").style.display="block";$("overlay").style.display="none";resize();spawn();active=true;paused=false;last=performance.now();setMessage(training?"TRAINING":"WAVE 01");cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
  function nextWave(){ending=null;introTimer=1.3;$("game").classList.remove("cinematic");$("overlay").classList.remove("sa-victory","sa-defeat");wave++;spawn();$("overlay").style.display="none";paused=false;active=true;last=performance.now();setMessage("WAVE "+String(wave).padStart(2,"0"))}
  function pause(){if(!active)return;paused=true;$("overlay").style.display="flex";$("dialogEyebrow").textContent="PAUSED";$("dialogTitle").textContent="Take a breath.";$("dialogText").textContent="Pertandingan dijeda. Siap kembali ke arena?";$("resume").textContent="Lanjutkan ↗"}
  function bindHold(el,action,oneShot=false){
    if(!el)return;
    const down=e=>{e.preventDefault();input[action]=true;el.classList.add("active")};
    const up=e=>{e.preventDefault();if(!oneShot)input[action]=false;else setTimeout(()=>input[action]=false,90);el.classList.remove("active")};
    el.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(n=>el.addEventListener(n,up));
  }
  // Replace the earlier prototype handlers with the advanced combat runtime.
  $("start").onclick=()=>resetGame(false);$("training").onclick=()=>resetGame(true);
  $("how").onclick=()=>alert("Kontrol: A/D atau joystick untuk bergerak, W/↑ atau joystick ke atas untuk lompat, J untuk serangan ringan, K untuk serangan berat, U untuk skill, Space untuk slide (stun), L untuk block. Skill dan serangan berat memiliki cooldown.");
  $("pause").onclick=pause;
  $("resume").onclick=()=>{if(hero&&hero.hp>0&&enemy&&enemy.hp<=0){if(!training)nextWave();else resetGame(true);return}if(hero&&hero.hp<=0){resetGame(training);return}$("overlay").style.display="none";paused=false;active=true;last=performance.now()};
  $("restart").onclick=()=>resetGame(training);
  $("exit").onclick=()=>{active=false;paused=false;$("overlay").style.display="none";$("game").style.display="none";$("menu").style.display="flex";cancelAnimationFrame(raf)};
  document.querySelectorAll(".move-controls [data-key]").forEach(b=>bindHold(b,b.dataset.key));
  document.querySelectorAll(".action-controls [data-key]").forEach(b=>{if(b.dataset.key==="block")bindHold(b,"block");else if(b.dataset.key==="heavy")bindHold(b,"heavy",true);else if(b.dataset.key==="attack")bindHold(b,"light",true)});
  // Queue one-shot touch actions on click so the game loop cannot miss a brief pointer hold.
  const queueAction=(id,action)=>{const b=$(id);if(!b)return;b.addEventListener("click",e=>{e.preventDefault();if(!active||paused)return;input[action]=true;b.classList.add("active");setTimeout(()=>b.classList.remove("active"),130)})};
  queueAction("sa-slide","slide");queueAction("sa-skill","skill");
  const keyMap={a:"left",arrowleft:"left",d:"right",arrowright:"right",w:"jump",arrowup:"jump",j:"light",k:"heavy",u:"skill"," ":"slide",l:"block"};
  window.addEventListener("keydown",e=>{const k=e.key.toLowerCase(),a=keyMap[k];if(a){e.preventDefault();input[a]=true}if(k==="escape"&&active)pause()},{passive:false});
  window.addEventListener("keyup",e=>{const a=keyMap[e.key.toLowerCase()];if(a)input[a]=false});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&active&&!paused)pause()});
  // Prevent browser gestures from hijacking a touch fight; keep native pointer input on controls.
  ["gesturestart","gesturechange","gestureend"].forEach(n=>document.addEventListener(n,e=>e.preventDefault(),{passive:false}));
  document.addEventListener("contextmenu",e=>e.preventDefault());
  document.addEventListener("selectstart",e=>e.preventDefault());
  document.addEventListener("touchmove",e=>{if(active)e.preventDefault()},{passive:false});
  document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});
  addHud();resize();
  const style=document.createElement("style");style.textContent="html,body{overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#app{position:fixed;inset:0;overflow:hidden}button,canvas{touch-action:none;-webkit-tap-highlight-color:transparent}@media(hover:none) and (pointer:coarse){#sa-stick{display:block!important}.move-controls{display:none!important}}";
  style.textContent+="#bottom-hud{bottom:calc(env(safe-area-inset-bottom) + 22px);padding-bottom:6px;z-index:5}.action-controls .control{position:relative;overflow:hidden}.action-controls .control.on-cooldown{filter:saturate(.55);border-color:#ffffff22!important}.action-controls .control.on-cooldown:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#05080b9c,#05080b30);pointer-events:none}#sa-character-select{margin-top:18px;max-width:440px}.sa-select-label{font-size:9px;letter-spacing:.2em;color:#9aa8ba;margin-bottom:8px;font-weight:800}.sa-character-list{display:flex;gap:8px}.sa-character-option{flex:1;min-width:0;display:flex;align-items:center;gap:9px;padding:9px;border:1px solid #ffffff25;background:#ffffff08;text-align:left;color:#eef4fa}.sa-character-option.selected{border-color:#82e6f2;background:#82e6f218;box-shadow:inset 0 0 0 1px #82e6f233}.sa-character-mark{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;background:#172838;border:1px solid #ffffff25;color:#82e6f2;font:900 20px \"Barlow Condensed\",sans-serif}.sa-character-copy{min-width:0;display:flex;flex-direction:column;gap:3px}.sa-character-copy b{font:800 13px \"Barlow Condensed\",sans-serif;letter-spacing:.1em}.sa-character-copy small{font:500 8px Inter;color:#9aa8ba;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:650px){#sa-character-select{margin-top:12px}.sa-character-option{padding:7px;gap:6px}.sa-character-mark{width:28px;height:28px;flex-basis:28px}}";style.textContent+="#game.cinematic .hud,#game.cinematic #bottom-hud{opacity:0;transition:opacity .25s;pointer-events:none}#overlay.sa-victory .dialog{border-color:#e8c98f88;box-shadow:0 0 70px #c99c4b35,0 25px 90px #0009}#overlay.sa-defeat .dialog{border-color:#e35b7288;box-shadow:0 0 70px #c13b5035,0 25px 90px #0009}#overlay .dialog{animation:sa-result-in .55s cubic-bezier(.16,1,.3,1) both}@keyframes sa-result-in{from{opacity:0;transform:translateY(22px) scale(.94);filter:blur(8px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}"+".action-controls .control{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;line-height:1.05;padding:4px}.sa-control-main{font:900 10px 'Barlow Condensed',sans-serif;letter-spacing:.06em}.sa-control-sub{font:700 7px Inter,sans-serif;letter-spacing:.1em;opacity:.68}.sa-attack{border-color:#f08c9a!important;background:linear-gradient(145deg,#762b3c,#30131f)!important}.sa-weapon{border-color:#d8b879!important;background:linear-gradient(145deg,#514326,#211b12)!important}.sa-skill-control{border-color:#b59af7!important;background:linear-gradient(145deg,#443276,#17132a)!important}.sa-slide-control{border-color:#83e5f3!important;background:linear-gradient(145deg,#214454,#101c2b)!important}.sa-block{border-color:#9aa8b8!important}@media(hover:none) and (pointer:coarse){#bottom-hud{left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 22px);padding:0 max(14px,env(safe-area-inset-right)) 6px max(14px,env(safe-area-inset-left));justify-content:flex-end}.controls{width:100%;justify-content:flex-end;align-items:flex-end}.action-controls{display:grid;grid-template-columns:repeat(3,clamp(46px,7.2vw,58px));grid-template-rows:repeat(2,clamp(46px,7.2vw,58px));gap:6px;justify-content:end;align-items:stretch}.action-controls .control{width:100%;height:100%;min-width:0;border-radius:13px}.action-controls [data-key=slide]{grid-column:1;grid-row:1}.action-controls [data-key=block]{grid-column:2;grid-row:1}.action-controls [data-key=heavy]{grid-column:3;grid-row:1}.action-controls #sa-skill{grid-column:1;grid-row:2}.action-controls [data-key=attack]{grid-column:2;grid-row:2}#sa-stick{display:block!important;left:max(14px,env(safe-area-inset-left));bottom:calc(env(safe-area-inset-bottom) + 22px);width:clamp(104px,16vw,136px);height:clamp(104px,16vw,136px)}.move-controls{display:none!important}}@media(hover:none) and (pointer:coarse) and (max-height:430px){#bottom-hud{bottom:calc(env(safe-area-inset-bottom) + 14px)}.action-controls{grid-template-columns:repeat(3,46px);grid-template-rows:repeat(2,46px);gap:5px}#sa-stick{width:104px;height:104px;bottom:calc(env(safe-area-inset-bottom) + 14px)}}@media(hover:none) and (pointer:coarse) and (max-height:360px){#bottom-hud{bottom:calc(env(safe-area-inset-bottom) + 8px)}.action-controls{grid-template-columns:repeat(3,42px);grid-template-rows:repeat(2,42px);gap:4px}.action-controls .control{border-radius:10px}.sa-control-main{font-size:9px}#sa-stick{width:94px;height:94px;bottom:calc(env(safe-area-inset-bottom) + 10px)}}";document.head.appendChild(style);
  const title=document.querySelector(".eyebrow");if(title)title.textContent="Phase 04 · Cinematic combat";
  document.title="SHADOW ARENA — Phase 4";
})();

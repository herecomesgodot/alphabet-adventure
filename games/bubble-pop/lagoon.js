// The reef is drawn once per size. The small creatures and water run on their
// own clock so the touch targets never have to wait for a scenery repaint.
(function(root){
  'use strict';
  const AA=root.AA;
  const TAU=Math.PI*2, {cos,sin}=Math;
  const palettes=[
    ['#fff27a','#ff8911','#db4260','#ff6221','#d94626'],
    ['#92faff','#0aaae5','#4155b9','#ffde38','#e68411'],
    ['#ffdf98','#fc78ae','#a640b0','#fbc0d0','#d93e92']
  ];
  function oval(c,x,y,w,h,fill,angle=0) {
    c.beginPath();
    c.ellipse(x,y,w,h,angle,0,TAU);
    c.fillStyle=fill;
    c.fill();
  }
  function gradient(c,y,z,...colors) {
    const g=c.createLinearGradient(0,y,0,z);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function scenery(c,w,h,unit) {
    let seed=128;
    const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    c.fillStyle=gradient(c,0,h,'#61eae9','#17c4dc','#068eca','#0661ae','#044182');
    c.fillRect(0,0,w,h);
    const sun=c.createRadialGradient(w*.42,-h*.06,0,w*.42,-h*.06,h*.61);
    sun.addColorStop(0,'#faffdeec');sun.addColorStop(.32,'#9bfff446');sun.addColorStop(1,'#68ffe800');
    c.fillStyle=sun;c.fillRect(0,0,w,h);
    // Two layers of volcanic ledges and branching sea fans disappear into haze.
    for(let i=0;i<2;i++){
      c.fillStyle=gradient(c,h*.42,h,'#086bab2a',i?'#003c78a8':'#0d68a588');
      c.strokeStyle=i?'#06498565':'#1174a64a';
      c.lineCap='round';
      for(let j=0;j<26;j++){
        const t=j/25;
        const x=w*t,y=h*(.812+i*.09-.31*Math.pow(Math.abs(t-.5)*2,3)+.045*sin(t*15+i*2)+next()*.035);
        const r=(.04+next()*.12)*unit;
        const fan=(a,b,d,k,n)=>{
          const u=a+sin(k)*d,v=b-cos(k)*d;
          c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a,b-d*.55,u,v);
          c.lineWidth=d*.22;c.stroke();
          if(n){fan(u,v,d*.69,k-.47,n-1);fan(u,v,d*.65,k+.52,n-1);}
        };
        if(j%3===0)fan(x,y,r*.4,.21-next()*.47,3);
        c.beginPath();c.moveTo(x-r,h);c.lineTo(x-r,y+r);
        c.bezierCurveTo(x-r*.84,y-r*.56,x+r*.7,y-r*.23,x+r,y+r);
        c.lineTo(x+r,h);c.fill();
      }
    }
    for(let i=0;i<200;i++){
      const x=next()*w,y=next()*h;
      oval(c,x,y,next()*1.8+.45,next()*1.3+.35,'#dbffff38');
    }
    // Polished sand and caustic ripples.
    c.save();
    c.beginPath();c.moveTo(0,h*.848);
    c.bezierCurveTo(w*.21,h*.809,w*.21,h*.935,w*.57,h*.864);
    c.bezierCurveTo(w*.8,h*.823,w*.88,h*.934,w,h*.84);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();
    c.fillStyle=gradient(c,h*.842,h,'#51b9cb','#ebde99','#ffd383','#efaf69');
    c.fillRect(0,0,w,h);
    for(let i=0;i<410;i++){
      const x=next()*w,y=h*(.855+next()*.15),a=unit*(.001+next()*.005);
      oval(c,x,y,a,a*.58,i%2?'#a65c3d38':'#fff9b970');
    }
    for(let j=0;j<9;j++){
      c.lineWidth=2+next()*4;
      c.strokeStyle='#fff9c642';
      c.beginPath();
      for(let i=0;i<101;i++){
        c.lineTo(w*i/100,h*(.874+j*.017+.008*sin(.14*i+j)+.006*cos(.34*i+3*j)));
      }
      c.stroke();
    }
    c.restore();
  }

  function fish(c,fish,x,y,d,t,swish,tilt) {
    const [sun,body,shadow,fin,dark]=palettes[fish.kind];
    c.save();
    c.translate(x,y);
    c.scale(fish.dir*d,d);
    c.rotate(tilt);
    // The tail swings about a narrow peduncle. The near pectoral fin lags it.
    const tail=sin(swish);
    c.save();c.translate(-.54,0);c.rotate(tail*.34);
    c.scale(.79+.21*cos(2*swish),1);
    c.beginPath();c.moveTo(.02,0);
    c.bezierCurveTo(-.31,-.24,-.62,-.42,-.51,-.05);
    c.bezierCurveTo(-.64,.44,-.31,.32,.02,0);
    c.fillStyle=gradient(c,-.34,.25,sun,fin,dark);c.fill();c.restore();
    oval(c,-.09,-.326,.289,.127,fin,-.23);
    oval(c,-.149,.318,.182,.121,dark,.33);
    c.beginPath();c.moveTo(-.72,.011);
    c.bezierCurveTo(-.14,-.69,.62,-.361,.623,.007);
    c.bezierCurveTo(.53,.48,-.15,.59,-.72,.011);
    c.fillStyle=gradient(c,-.37,.42,sun,body,body,shadow);c.fill();
    c.save();c.clip();
    if(fish.kind===0){
      for(const k of [-.378,.074]){
        c.beginPath();c.moveTo(k+.05,-.42);c.quadraticCurveTo(k-.14,-.13,k+.026,.451);
        c.strokeStyle='#923922';c.lineWidth=.2;c.stroke();
        c.strokeStyle='#fff9e6';c.lineWidth=.154;c.stroke();
      }
    }else if(fish.kind===1){
      c.beginPath();c.moveTo(-.66,.02);c.quadraticCurveTo(-.27,-.38,.32,-.224);
      c.quadraticCurveTo(-.045,-.154,-.22,.063);c.closePath();c.fillStyle='#3845a2';c.fill();
    }else {
      for(let j=0;j<4;j++)oval(c,-.31+j*.13,-.13-.075*sin(j*.9),.042,.042,'#fff6b5');
    }
    oval(c,.16,.388,.43,.17,'#fff9df70');
    oval(c,.032,-.265,.185,.035,'#ffffff58',-.17);
    c.restore();
    oval(c,-.14,.12,.223,.093,gradient(c,.03,.28,sun,fin,dark),-.46+.36*sin(swish-.71));
    const blink=t%5.16<.104;
    if(!blink){
      oval(c,.324,-.06,.138,.152,'#fffef9');
      oval(c,.352,-.055,.1,.117,'#213454');
      oval(c,.377,-.101,.034,.035,'#fff');
    }else{
      oval(c,.338,-.04,.09,.018,'#193452');
    }
    oval(c,.238,.108,.069,.033,'#ff8972a1');
    c.beginPath();c.moveTo(.425,.10);c.quadraticCurveTo(.49,.17,.596,.095);
    c.lineWidth=.029;c.strokeStyle='#683042';c.lineCap='round';c.stroke();c.restore();
  }
  function turtle(c,x,y,d,t,tilt){
    c.save();c.translate(x,y);c.scale(d,d);c.rotate(tilt);
    const paddle=(x,y,a,depth)=>{
      c.save();c.translate(x,y);c.rotate(a);
      c.scale(depth,depth);
      oval(c,-.051,.206,.099,.285,gradient(c,0,.49,'#35a674','#a7e879'),.229);
      for(let i=0;i<3;i++)oval(c,-i*.034,.19+i*.085,.027,.03,'#099873');
      c.restore();
    };
    const beat=sin(t*3.08);
    paddle(.231,-.084,1.56+beat*.72,.74);
    paddle(-.35,.045,1.13+beat*.37,.69);
    oval(c,-.054,-.044,.474,.279,gradient(c,-.328,.26,'#b5e452','#41b468','#097263'));
    for(const j of [-1,0,1]){
      oval(c,-.063+j*.261,-.157+j*j*.079,.117,.117,'#147f60',.36*j);
      oval(c,-.055+j*.26,-.17+j*j*.08,.095,.094,'#4cbe65');
    }
    oval(c,-.042,.124,.456,.119,'#ffe793');
    const lift=.041*cos(t*2.23);
    oval(c,.448,-.006+lift,.252,.204,gradient(c,-.236,.174,'#eafa83','#7fdb70','#35ba85'));
    oval(c,.529,-.05+lift,.09,.101,'#fff');
    oval(c,.543,-.047+lift,.069,.08,'#15395a');
    oval(c,.558,-.071+lift,.025,.028,'#fff');oval(c,.433,.046+lift,.052,.026,'#ffac86');
    c.beginPath();c.moveTo(.554,.064+lift);c.quadraticCurveTo(.606,.105+lift,.663,.065+lift);
    c.lineWidth=.021;c.strokeStyle='#215044';c.stroke();
    paddle(.189,.12,.36+.99*beat,1);
    c.restore();
  }
  function water(c,w,h,d,t) {
    const light=gradient(c,-.03*h,h*.7,'#edfff721','#b2fff809','#aefeee00');
    c.fillStyle=light;
    for(let i=0;i<9;i++){
      const x=w*(.11+.074*i+.012*sin(t*.31+i));
      const shift=(x-.41*w)*.81-w*.18;
      const a=w*(.012+.028*cos(i*2)**2);
      // Feather the light shafts without blurring a full-size mobile canvas.
      for(let k=0;k<6;k++){
        const feather=k*.18*a;
        c.beginPath();c.moveTo(x-feather,0);c.lineTo(x+a+feather,0);
        c.lineTo(x+shift+2*a+feather*3,h*.7);
        c.lineTo(x+shift-feather*3,h*.7);c.fill();
      }
    }
    // Moving filaments trace the underside of the surface.
    for(let j=0;j<10;j++){
      c.beginPath();
      for(let i=-1;i<=82;i++){
        const k=i/80;
        const a=sin(k*9.6+j*.88+t*.77)+sin(k*24-j+t*.65)*.5+.28*sin(k*44+t);
        c.lineTo(k*w,(j*.012+.013*a)*h);
      }
      c.lineWidth=d*(j===0 ? .015 : .0035)+.85;
      c.strokeStyle='rgba(241,255,237,'+(.42-.038*j)+')';c.stroke();
    }
    // A distant school crosses in the opposite current.
    for(let j=0;j<13;j++){
      const x=(((.89-t*.019)%1+1)%1*1.53-.29)*w+.04*d*(j%5);
      const y=h*(.36+.042*sin(t*.58+j*.32))+.034*d*Math.floor(j/5);
      const l=d*(.009+.005*sin(j*35)**2);
      oval(c,x,y,l,l*.424,'#006a9c4a');
      c.beginPath();c.moveTo(x+l*.63,y);c.lineTo(x+l*1.76,y-.45*l);
      c.lineTo(x+l*1.8,y+.45*l);c.fill();
    }
  }
  function air(c,x,y,r,a){
    c.globalAlpha=a;
    c.lineWidth=Math.max(.8,r*.111);
    c.strokeStyle='#c1ffff';
    c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
    oval(c,x-.34*r,y-.53*r,r*.25,r*.138,'white',-.46);
    c.globalAlpha=1;
  }

  AA.lagoon=function(screen){
    const back=screen.querySelector('.reef-view'),live=screen.querySelector('.reef-life');
    const c=live.getContext('2d');
    let w=1,h=1,d=1,t=0,painted=-1;
    const swimmers=[
      {dir:1,kind:0,y:.262,x:.21,size:.096},
      {dir:-1,kind:1,y:.602,x:.32,size:.092},
      {dir:1,kind:2,y:.731,x:.55,size:.069},
      {dir:1,kind:3,y:.773,x:.33,size:.146}
    ].map((f,i)=>({...f,rate:[.048,.041,.057,.025][i],boost:0}));
    const rising=[];
    let school=null;
    function hatch(rect,count){
      school={start:t,span:rect.width/w,top:(rect.y+rect.height*.44)/h,count};
      react(w*.5,h*school.top,true);
    }
    // The last pearl releases one little swimmer for each answer. Move the
    // origin with the viewport so turning the device won't strand the school.
    function parade(){
      if(!school)return;
      const age=t-school.start;
      for(let i=0;i<school.count;i++){
        const u=age-Math.floor(i/2)*.16;
        if(u<0 || u>2.12)continue;
        const dir=i%2?1:-1;
        const x=w*(.5+dir*(school.span*(.061+.060*Math.floor(i/2))+.098*u+.114*u*u));
        const y=h*(school.top-.56*(1-Math.exp(-u*1.47))+.088*Math.floor(i/2)*Math.min(1,u)+.022*sin(7*u+i));
        fish(c,{dir,kind:(i+Math.floor(i/2))%3},x,y,d*.078*Math.min(1,u*3+.32),t,12*u+i,-1.18*Math.exp(-2*u)+.11*cos(7*u+i));
      }
      if(age>3)school=null;
    }
    function resize() {
      w=screen.clientWidth;h=screen.clientHeight;d=Math.min(w,h);
      const px=Math.min(devicePixelRatio||1,1.65,1500/Math.max(1,w,h));
      for(const layer of [back,live]){
        layer.width=Math.max(1,Math.round(w*px));
        layer.height=Math.max(1,Math.round(h*px));
        layer.getContext('2d').setTransform(px,0,0,px,0,0);
      }
      scenery(back.getContext('2d'),w,h,d);
      painted=-1;
    }
    function react(x,y,solved) {
      for(const f of swimmers){
        if(solved||Math.hypot(x-f.xpos,y-f.ypos)<d*.38)f.boost=1;
      }
      const n=solved?19:5;
      for(let i=0;i<n;i++){
        const a=TAU*i/n, v=(.08+Math.random()*.27)*d*(solved?1:.52);
        rising.push({x,y,r:2+Math.random()*d*.014,age:0,vx:v*cos(a),vy:v*sin(a)-d*.12});
      }
      if(rising.length>60)rising.splice(0,rising.length-60);
    }
    function tick(delta,still) {
      if(!still)t+=delta;
      if(painted>=0&&(still || t-painted<.032))return;
      const dt=painted<0?0:t-painted;
      painted=t;
      c.clearRect(0,0,w,h);
      water(c,w,h,d,t);
      for(let i=0;i<29;i++){
        const phase=(t*(.056+i%4*.012)+i*.618)%1;
        const side=i%2===0;
        const x=(side ? .113 : .897)*w+d*(.029*sin(i*12.36+t)+.073*sin(i*335));
        const y=(.94-.96*phase)*h;
        air(c,x,y,d*(.003+i%5*.0028),.16+.5*sin(phase*Math.PI));
      }
      for(let i=0;i<swimmers.length;i++){
        const f=swimmers[i];
        f.boost=Math.max(0,f.boost-dt*.89);
        f.x=(f.x+dt*f.rate*(1+1.54*f.boost))%1;
        const x=(f.dir===1?f.x:1-f.x)*(w+d*.44)-d*.22;
        const wave=t*(i===3 ? .69 : 1.24)+i*2.1;
        const y=h*f.y+d*(.032*sin(wave)+.014*cos(t*1.34+i)-.059*sin(f.boost*Math.PI));
        const tilt=.12*cos(wave)+.32*f.boost*cos(f.boost*Math.PI);
        f.xpos=x;f.ypos=y;
        if(i===3)turtle(c,x,y,d*f.size,t,tilt);
        else fish(c,f,x,y,d*f.size,t+i,t*7.6+i-f.boost*6,tilt);
      }
      parade();
      for(let i=rising.length-1;i>=0;i--){
        const b=rising[i];
        b.age+=dt;
        if(b.age>=1.18){rising.splice(i,1);continue;}
        b.x+=b.vx*dt;b.vx*=Math.exp(-dt*3.4);
        b.y+=b.vy*dt;b.vy-=(d*.26+b.vy)*dt*3.1;
        air(c,b.x,b.y,b.r,.91*(1-b.age/1.18));
      }
    }
    resize();
    return {tick,resize,react,hatch};
  };
})(self);

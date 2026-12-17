'use strict';
// The air layer. Folded leaves and petals projected from a small, rotating 3D mesh.
// Foreground and distant fragments have their own depth, wind response and specular light.
function airEngine(canvas) {
  const c=canvas.getContext('2d');
  let seed=1492;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const wrap=(x,n)=>(x%n+n)%n;
  const sparks=Array.from({length:690},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);
  const petals=Array.from({length:34},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]).sort((a,b)=>a[2]-b[2]);
  const trails=[],wind=[];
  const stars=Array.from({length:135},()=>[rnd(),rnd(),rnd()]);
  const curls=[
    [[.51,.19, .64,.09, .632,.383, .77,.257, .894,.14, .904,.34, 1.19,.149],
     [.56,.194, .70,.164, .614,.383, .81,.293, .93,.24, .96,.426,1.17,.16],
     [.602,.36, .701,.47, .721,.245, .862,.341, .976,.418, .997,.22,1.16,.295]],
    [[.56,.137,.681,.035,.651,.284,.814,.142,.908,.064,1.016,.210,1.11,.099],
     [.56,.23,.665,.35,.696,.065,.817,.184,.938,.298,1.03,.053,1.18,.14],
     [.57,.282,.712,.182,.77,.348,.895,.234,.957,.18,1.096,.25,1.168,.203]],
    [[.572,.22,.698,.117,.642,.32,.79,.198,.882,.119,1.05,.29,1.206,.15],
     [.578,.24,.682,.144,.64,.411,.806,.279,.93,.174,1.016,.38,1.19,.196],
     [.618,.27,.706,.435,.78,.294,.887,.352,1.04,.449,.954,.26,1.14,.27]]
  ];
  function glint(x,y,r,color,alpha=1,angle=0){
    if(r<.3||alpha<.025)return;
    c.save();c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(angle);
    const bloom=c.createRadialGradient(0,0,0,0,0,r*1.55);
    bloom.addColorStop(0,color);bloom.addColorStop(.19,color+'74');bloom.addColorStop(.55,color+'20');bloom.addColorStop(1,color+'00');
    c.fillStyle=bloom;c.fillRect(-1.6*r,-1.6*r,3.2*r,3.2*r);
    c.fillStyle='#fffbe8';c.beginPath();
    for(let i=0;i<4;i++){c.moveTo(0,0);c.lineTo(.079*r,.082*r);c.lineTo(0,r);c.lineTo(-.079*r,.082*r);c.rotate(pi/2)}
    c.fill();c.restore();
  }
  // Blade coordinates for laurel, rose and a long, narrow fleck of moon-silver.
  function model(k){
    const mesh=[];
    for(let i=0;i<=10;i++){
      const q=i/10, x=q*2-1, y=Math.pow(Math.sin(q*pi),k===1?.55:.86);
      const w=y*(k===1?.405+.38*q:k===0?.26:.13),z=k===1?.49*x*x-.1*x:.16*x*x+.08*x;
      const rib=k===1?.10+.22*q:.1;
      mesh.push([[x,-w,z+w*(rib-.55*x)],[x,0,z-rib*y*.23],[x,w,z+w*(.45+.46*x)]]);
    }
    return mesh;
  }
  const shapes=[0,1,2].map(model);
  const palettes=[
    [[105,59,18],[248,181,67],[255,245,169]],
    [[139,38,52],[251,135,143],[255,229,201]],
    [[58,108,130],[152,219,226],[246,253,252]]
  ];
  function flake(k,x,y,r,A,B,C,alpha) {
    if(alpha<.025||r<1)return;
    const ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B),cc=Math.cos(C),sc=Math.sin(C);
    function proj(v){
      const a=v[0]*cb-v[2]*sb, u=v[2]*cb+v[0]*sb, b=v[1]*cc-u*sc,z=v[1]*sc+u*cc;
      const p=1/(1-z*.093);
      return [(a*ca-b*sa)*p,(a*sa+b*ca)*p,z];
    }
    const mesh=shapes[k].map(row=>row.map(proj)), pal=palettes[k];
    c.save();c.translate(x,y);c.scale(r,r);c.globalAlpha=clamp(alpha);
    const side=mesh[5][0][2]<mesh[5][2][2]?0:2;
    for(let j of [side,2-side]){
      const grad=c.createLinearGradient(...mesh[0][1].slice(0,2),...mesh[10][1].slice(0,2));
      for(let l=0;l<5;l++){
        const m=[1,3,5,7,9][l],a=mesh[m-1][1],b=mesh[m+1][1],e=mesh[m][j];
        const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-a[0],vy=e[1]-a[1],vz=e[2]-a[2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);
        const diffuse=Math.abs((-.52*nx-.75*ny+.41*nz)/len);
        const sheen=Math.pow(Math.abs((-.31*nx-.454*ny+.835*nz)/len),14);
        let f=clamp(.08+.62*diffuse+.43*sheen+.14*l/4)*2;
        let rgb=pal[0].map((_,i)=>Math.round(mix(pal[f>=1?1:0][i],pal[f>=1?2:1][i],f%1||1)));
        grad.addColorStop(l/4,'rgb('+rgb.join(',')+')');
      }
      c.fillStyle=grad;c.beginPath();c.moveTo(...mesh[0][1].slice(0,2));
      for(let i=1;i<=10;i++)c.lineTo(mesh[i][j][0],mesh[i][j][1]);
      for(let i=10;i>=0;i--)c.lineTo(mesh[i][1][0],mesh[i][1][1]);
      c.closePath();c.fill();
    }
    if(k!==1){c.globalAlpha*=.79;c.strokeStyle='#ffeba7';c.lineWidth=.018;c.beginPath();mesh.forEach(p=>c.lineTo(p[1][0],p[1][1]));c.stroke()}
    c.restore();
  }
  function stir(x,y,intensity,t) {
    if(trails.length>140)return;
    for(let i=0;i<intensity;i++){
      let a=rnd()*tau,p=9+Math.pow(rnd(),2)*74;
      trails.push({x,y,dx:Math.cos(a)*p,dy:Math.sin(a)*p-16,t,r:1+rnd()*4,span:.44+rnd()*.59});
    }
  }
  function breeze(V,k,alpha){
    const {w,h,t,small,px,py,zoom,amount}=V;
    let s=Math.min(w*1.4,h)/840;
    const f=forms[k],R=region(k,V),[X,Y,L]=R.fig;
    const faceX=X+f.head[0]*L, faceY=Y+f.head[1]*L;
    const quiet=(x,y)=>{
      let safe=ease((Math.hypot((x-faceX)/.85,y-faceY)/L-.19)*9);
      let reading=small?(y>h*.55&&x<w*.78):(y>h*.21&&y<h*.67&&x<w*.39);
      return safe*(reading?.31:1)
    };
    c.save();
    if(k===2){
      for(let [a,b,z] of stars){
        let x=a*w,y=b*b*h*.62;
        const p=.36+.4*Math.sin(z*76+t*.9);
        if(z>.93&&x<faceX-.25*L)glint(x,y,(2+3*b)*s,f.glow,alpha*p);
      }
    }
    const siz=Math.min(L,1120);
    // Fine independent trailing hair filaments, in groups following the wind.
    c.lineCap='round';
    if(zoom<.98)for(let i=0;i<3;i++){
      for(let j=0;j<6;j++){
        let p=curls[k][i].map((v,r)=>{
          let phase=1.24*t-.66*r+i*1.72+.2*j;
          let wiggle=(Math.sin(phase)*.016+Math.cos(phase*.46)*.009+(j-2.5)*.0032+py*.009)*Math.min(r/6,1);
          return (r%2?Y:X)+L*(v+(r%2?wiggle:wiggle*.27));
        });
        if(p[0]>w)continue;
        const sheen=c.createLinearGradient(p[0],0,p[12],0);
        const hue=['#e8a45f','#ffcd8d','#6ba4bb'][k];
        sheen.addColorStop(0,hue+'00');sheen.addColorStop(.27,j%3===0?'#512719':hue);sheen.addColorStop(.6,hue);sheen.addColorStop(.97,hue+'00');
        c.globalAlpha=alpha*(.28+.16*Math.sin(t*.7+j))*(1-zoom);
        c.strokeStyle=sheen;c.lineWidth=(.7+.18*(j%3))*s;c.beginPath();c.moveTo(p[0],p[1]);
        c.bezierCurveTo(...p.slice(2,8));c.bezierCurveTo(...p.slice(8));c.stroke();
      }
    }
    // Gilded pinpricks of sunlight. A face-shaped clear area keeps the eyes in focus.
    c.globalCompositeOperation='lighter';
    for(let i=0;i<(small?83:158);i++){
      let [a,b,z,n,o]=sparks[i], p=t*(.45+o*.7)+o*27, depth=1+z*1.3;
      let x=wrap(a*w+(.014*w*t+Math.cos(p)*.017*h+px*13*s)*depth,w);
      let y=wrap(b*h-(5*t+Math.sin(p*1.3)*22-py*10)*depth*s,h);
      let q=alpha*quiet(x,y)*(.2+.42*n)*(.58+.42*Math.sin(p*2))*ease((1-y/h)*8);
      let r=(.54+1.05*n*n+.42*z)*s;
      if(q<.014)continue;
      if(n>.88)glint(x,y,r*2.76,f.glow,q,.41);
      else{c.globalAlpha=q;c.fillStyle=f.glow;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
    }
    c.globalCompositeOperation='source-over';
    for(let i=small?10:0;i<petals.length;i++){
      const [a,b,z,j,n]=petals[i], p=t*(.52+.49*n)+j*30, r=s*(4+Math.pow(z,3)*(k===2?15:27));
      const x=wrap((a*1.22+t*(.029+z*.036)+.041*Math.sin(p*1.21)+n*.12)*w+px*s*(n*43+8),w*1.2)-w*.10;
      const y=wrap((b*1.4+t*(.028+.027*j)+.072*Math.sin(p+1.52)+.038*Math.cos(1.25*p+.3))*h+py*23*s,h*1.16)-h*.08;
      const q=alpha*(.26+.69*z)*quiet(x,y)*ease((1-y/h)*7);
      if(q<.04)continue;
      flake(k,x,y,r,.65*Math.cos(p*1.6)+p*.84+n*7, Math.sin(p)*.9, n*8+p*1.31, q);
      if(k!==1)glint(x,y,r*.6,f.glow,q*Math.pow(Math.max(0,Math.sin(p*2.2)),10));
    }
    c.restore();
  }
  function transfigure(V) {
    const {small,amount:u,t,ox,oy,w,h,to}=V;
    const size=Math.min(h,w*1.6)/810;
    if(u<.005||u>.994)return;
    let far=Math.hypot(Math.max(ox,w-ox),Math.max(oy,h-oy)),ring=mix(-h*.115,far+h*.13,u);
    let f=forms[to],opacity=ease(u*9)*ease((1-u)*8);
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<(small?414:680);i++){
      const [a,b,z,n,y]=sparks[i];
      const angle=a*tau+.25*Math.sin(t*.7+a*10)+t*(.03+.03*b);
      const v=wrap(t*(.5+.23*n)+b,1);
      const r=ring+(v-.67)*(.15+z*.25)*h;
      if(r<0)continue;
      const x=ox+Math.cos(angle)*r,cy=oy+Math.sin(angle)*r;
      if(x<-10||x>w+10||cy<-10||cy>h+10)continue;
      const energy=opacity*Math.sin(v*pi)*(.35+.64*z);
      if(i%11===0)glint(x,cy,(2+7*n)*size,f.glow,energy,angle);
      else{
        c.globalAlpha=energy;c.strokeStyle=z>.55?f.glow:'#f8b458';c.lineWidth=size*(.6+z*1.4);
        const trail=(1+n*n*12)*size;
        c.beginPath();c.moveTo(x,cy);c.lineTo(x+Math.cos(angle+.24)*trail,cy+Math.sin(angle+.24)*trail);c.stroke();
      }
    }
    c.restore();
  }
  function draw(V) {
    const {t,w,h,still,dpr,small,from,to,amount:u,zoom}=V;
    const px=Math.round(w*dpr),py=Math.round(h*dpr);
    if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py}
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    let s=Math.min(w*1.45,h)/830;
    let k=u<.5?from:to, R=region(k,V),[X,Y,L]=R.fig;
    let f=forms[k],opacity=1-Math.sin(u*pi);
    c.globalCompositeOperation='lighter';
    for(let [a,b,z,p] of f.gleams){
      let q=wrap(t*.165+p+.49,1);let strength=clamp(Math.pow(Math.sin(q*pi),46)+.79*Math.exp(-Math.pow(Math.hypot(X+L*a-V.mx,Y+L*b-V.my)/55,2))*V.shine);
      glint(X+L*a,Y+L*b,(6+strength*11)*z*s,f.glow,opacity*strength,-.3+t*.32);
    }
    c.globalCompositeOperation='source-over';
    for(let i=trails.length-1;i>=0;i--){
      const p=trails[i],v=(V.time-p.t)/p.span;
      if(v>=1){trails.splice(i,1);continue}
      let x=p.x+p.dx*v*s, y=p.y+(p.dy*v+v*v*27)*s;
      glint(x,y,s*p.r*(1-.55*v),f.glow,(1-v)*.89,.7);
    }
    if(zoom<.995){
      if(u<.9)breeze(V,from,(1-ease(u*1.3))*(1-zoom));
      if(u>.1)breeze(V,to,ease((u-.16)*1.3)*(1-zoom));
    }
    if(!still)transfigure(V);
  }
  return {draw,stir};
}

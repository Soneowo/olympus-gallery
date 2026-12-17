'use strict';
// A separate camera for the painted ground, celestial dial and portrait.
// All coordinates passed between the renderer and the interactive layer are in CSS pixels.
function region(k,V) {
  const {w,h,t,small,still,px,py,zoom,look,travel}=V;
  const f=forms[k], a=w/h, drift=still?0:1;
  const d=(Math.sin(t*.33+k*.6)*.0028+px*.009)*drift, e=(Math.sin(t*.48+k)*.002+py*.005)*drift;
  const s0=small? Math.max(w*1.125,h*.769) : h*clamp(.955+(1.68-a)*.058,.941,1.012);
  const s=s0*(1+.005*Math.cos(t*.39)*drift+.045*travel);
  const u=small?clamp(.585+(a-.5)*.18,.56,.69):clamp(.683+(1.68-a)*.078,.67,.77);
  const x=Math.max(w-s+.009*w,w*u-s*f.head[0])+d*s*.53;
  const y=(small?.078*h:Math.max(h-s0+.012*h,.016*h))-s0*travel*.019+e*s*.6;
  const ls=(small?Math.min(h*.84,w*1.14):Math.min(h,w*.87))*look[2];
  const lx=Math.max(w-ls+.009*w,(small?.505:.682)*w-look[0]*ls) + d*s*.36;
  const ly=Math.max((small?.302:.472)*h-look[1]*ls, (small?.68:1.008)*h-ls) + e*s*.26;
  const size=mix(s,ls,zoom);
  const fig=[mix(x,lx,zoom),mix(y,ly,zoom),size,size];
  let B=Math.max(h*1.052,w/1.7769*1.045)*(1+zoom*.12+.025*travel);
  let A=B*1.7769;
  let X=clamp((small?.28:.398)*w-.39*A,w-A+.02*w,-.02*w)-d*w*1.4;
  let Y=(h-B)*(small?.47:.54)-e*h*1.6;
  return {fig,bg:[X,Y,A,B],ring:[x+s*(f.head[0]+.05)-d*s*.86,y+s*.365-e*s*.84,s*.419]};
}

// Draw an engraved, transparent astrolabe once. The shader moves it on its own plane.
function engraving(){
  let c=document.createElement('canvas'), ctx=c.getContext('2d');
  c.width=c.height=2048;ctx.translate(1024,1024);ctx.scale(2,2);
  ctx.fillStyle=ctx.strokeStyle='#fff';ctx.lineCap='round';
  function rule(r,a,width=.74,dash=[],s=0,end=tau){
    ctx.beginPath();ctx.arc(0,0,r,s,end);ctx.setLineDash(dash);ctx.lineWidth=width;ctx.globalAlpha=a;ctx.stroke();ctx.setLineDash([]);
  }
  function star(r,l,a) {
    ctx.save();ctx.translate(0,-r);ctx.globalAlpha=a;ctx.beginPath();
    for(let i=0;i<4;i++){ctx.moveTo(0,0);ctx.lineTo(l*.146,l*.15);ctx.lineTo(0,l);ctx.lineTo(-l*.146,l*.15);ctx.closePath();ctx.rotate(pi/2)}
    ctx.fill();ctx.restore();
  }
  rule(464,.62,1);rule(447,.46,.64);rule(442,.34,.76,[1,4.8]);rule(405,.52,.82);rule(397,.29,.6);
  for(let i=0;i<360;i++){
    ctx.save();ctx.rotate(tau*i/360);let n=i%30===0?14:i%6===0?8:i%3===0?5:2.6;
    ctx.globalAlpha=i%6===0?.55:.3;
    ctx.fillRect(-.45,-463,.9,n);
    if(i%30===0){
      star(464,16,.97);ctx.globalAlpha=.86;ctx.beginPath();ctx.arc(0,-464,6.3,0,tau);ctx.lineWidth=.67;ctx.stroke();
      ctx.globalAlpha=.86;ctx.beginPath();ctx.arc(0,-405,2.3,0,tau);ctx.fill();
      rule(480,.66,.76,[],.035,.483);
    }else if(i%15===0){star(464,7.4,.8);star(405,7,.84)}
    if(i%2===0){
      ctx.globalAlpha=.07+(i%10===0?.095:.015);
      ctx.beginPath();ctx.moveTo(-1,-395);ctx.lineTo(0,-(310+Math.sin(44*i)*48));ctx.lineTo(1,-395);ctx.fill();
    }
    ctx.restore();
  }
  return c;
}

const fragment = `#version 300 es
precision highp float;
uniform sampler2D b0, f0, b1, f1, wheel;
uniform vec4 gb0,gb1,fg0,fg1;
uniform vec3 h0,h1;
uniform vec2 res,origin,mouse;
uniform float t,blend,aspect,zoom,mobile,k0,k1,calm,shine;
out vec4 pixel;
const float PI=3.14159265;
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float cloud(vec2 p){return .57*noise(p)+.26*noise(p*2.37)+.12*noise(p*5.7)+.05*noise(p*12.83);}
mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
vec3 gold(float k){return k>1.5?vec3(.63,.91,1.):(k>.5?vec3(1.,.69,.49):vec3(1.,.776,.39));}
vec3 world(vec2 P,float k,sampler2D back,sampler2D person,vec4 bg, vec4 fg,vec3 halo){
  vec2 q=P/res;
  vec2 u=(P-bg.xy)/bg.zw;
  vec2 v=(P-fg.xy)/fg.zw;
  vec2 d=(P-halo.xy)/halo.z;
  float r=length(d);
  vec3 tint=gold(k);
  vec3 dark=k<.5?vec3(.018,.061,.159):k<1.5?vec3(.139,.04,.086):vec3(.009,.045,.079);
  vec3 sky=texture(back,u).rgb;
  // A moving veil of warm light over the distant stone and clouds.
  float ray=(u.x+(.59+.045*sin(t*.14))*u.y);
  float s=pow(noise(vec2(ray*19.+.19*t, .066*t)),3.);
  float light= smoothstep(.16,.60,u.x)*(1.-smoothstep(.57,.89,u.y));
  sky+=tint*light*(s*.091+.017);
  if(u.y>.71 && k>.5){
    float lake=smoothstep(.71,.82,u.y)*smoothstep(.24,.71,sky.r);
    float glint=noise(u*vec2(104.,478.)+vec2(1.2*t,t*.45));
    sky+=tint*lake*(smoothstep(.58,.94,glint)*.2-.021);
  }
  float side=1.-smoothstep(.08,.56,q.x);
  sky=mix(sky,dark,side*(k>1.5?.12:.29)+.033);
  sky+=tint*(.09+.024*sin(t*.7))*exp(-1.42*r*r);
  // Ancient astronomical instrument behind the portrait.
  vec2 h=turn(-.083+t*.018)*(d*.448)+.5;
  float art=texture(wheel,h).a;
  float edge=abs(r-1.011);
  sky+=(1.-zoom)*tint*(art*(.81-.2*sky.b)+.045*exp(-edge*63.))*smoothstep(.343,.466,q.x+mobile);
  vec4 figure=texture(person,v);
  // Bottom edge dissolves into a coat of deep blue on portrait displays.
  float valid=smoothstep(0.,.024,v.x)*smoothstep(.0,.002,v.y)*
              (1.-smoothstep(.887,1.,v.y)*mobile);
  figure*=valid;
  float spec=clamp((figure.r-.34)*1.85,0.,1.);
  vec2 hit=(P-mouse)/res.y;
  float kiss=shine*exp(-14.*dot(hit,hit));
  float silk=(.5+.5*cos((v.x+v.y*1.45)*9.-t*1.06));
  figure.rgb+=figure.rgb*spec*(.026*silk+.069*kiss)*vec3(1.,.94,.8);
  vec3 scene=figure.rgb+(1.-figure.a)*sky;
  // Text-safe lighting and the shadow under the controls.
  float foot=smoothstep(.775,1.035,q.y);
  float top=1.-smoothstep(-.014,.207,q.y);
  float shade=foot*(.52+.28*abs(q.x-.51)) + top*(.22+.54*smoothstep(.63,.88,q.x));
  if(mobile>.5){
    float shadeY=mix(.39,.45,zoom);
    float shadeX=mix(.45,.06,zoom)*(1.-smoothstep(.02,.9,q.x))*smoothstep(.20,.67,q.y);
    shade=top*.58+.9*smoothstep(shadeY,mix(.922,.75,zoom),q.y)+shadeX;
    shade=min(shade,.94);
  }else{
    shade+=zoom*.88*(1.-smoothstep(.245,.552,q.x));
    shade=min(shade,.94);
  }
  scene=mix(scene,dark*.66,shade);
  return scene;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  vec2 uv=p/res;
  vec3 old=world(p,k0,b0,f0,gb0,fg0,h0);
  vec3 color=old;
  if(blend>.00001) {
    vec3 fresh=world(p,k1,b1,f1,gb1,fg1,h1);
    vec2 o=origin/res;
    vec2 dp=(uv-o)*vec2(aspect,1.);
    vec2 cover=max(o,1.-o)*vec2(aspect,1.);
    float farthest=length(cover);
    float radius=mix(-.115,farthest+.13,blend);
    float a=atan(dp.y,dp.x);
    float dist=length(dp);
    float core=dist-radius;
    float amplitude=min(1.,radius*5.+.22);
    float n=0.;
    if(abs(core)<.21) n=cloud(dp*9.7+vec2(sin(t*2.1)*.22,t*.28))-.5;
    // Capillary-like branching gilding at the advancing painted boundary.
    float ripple=sin(17.*a+t*1.4)*.004+sin(a*8.-t*2.)*.005;
    float separation=core+amplitude*(n*.19+ripple);
    float reveal=1.-smoothstep(-.034,.034,separation);
    float edge=exp(-abs(separation)*62.)*.61+exp(-abs(separation)*420.)*.61;
    float thread1=abs(core-.042-ripple-.018*n);
    float thread2=abs(core+.037-.021*sin(7.*a-t)-n*.027);
    float threads=exp(-thread1*738.)*.44+exp(-thread2*980.)*.35;
    float sparks=pow(hash(floor((dp+vec2(.02*sin(t),.008*t))*515.)),16.)*exp(-abs(core)*23.);
    vec3 g=mix(gold(k1),vec3(1.,.865,.55),.55);
    color=mix(old,fresh,mix(reveal,blend,calm));
    float flare=exp(-abs(core)*11.)*.25+edge+threads+sparks;
    color+=g*flare*smoothstep(.0,.067,blend)*(1.-smoothstep(.92,1.,blend))*(1.-calm);
  }
  color+=(hash(p)-.5)/255.;
  pixel=vec4(color,1.);
}
`;

function paintingEngine(canvas){
  const wheel=engraving(), bitmaps=[];
  let gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  let program,uniforms={},textures;
  let ready=false;
  function compile(){
    const g=gl;
    program=g.createProgram();
    for (const [type,code] of [[g.VERTEX_SHADER,`#version 300 es
      void main(){
      vec2 co=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(co*2.-1.,0.,1.);}`],[g.FRAGMENT_SHADER,fragment]]){
      let sh=g.createShader(type);g.shaderSource(sh,code);g.compileShader(sh);
      if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(sh));
      g.attachShader(program,sh);g.deleteShader(sh);
    }
    g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(program));
    g.useProgram(program);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    for(let j=0;j<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);j++){
      const n=g.getActiveUniform(program,j).name;uniforms[n]=g.getUniformLocation(program,n);
    }
    textures=[...bitmaps,wheel].map(im=>{
      const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);return tex;
    });
    ['b0','f0','b1','f1','wheel'].forEach((n,i)=>g.uniform1i(uniforms[n],i));
  }
  async function load() {
    const files=forms.flatMap((f,i)=>['assets/'+f.sky+'.webp',$$('.cameo img')[i]]);
    const images=await Promise.all(files.map(async v=>{
      let im=v;if(typeof v==='string'){im=new Image();im.src=window.PLATES?.[v]||v}
      await im.decode();return im;
    }));
    bitmaps.push(...images);
    if(gl){
      try{compile()}
      catch(error){
        console.warn('Canvas 2D mode', error);
        const other=canvas.cloneNode(false);canvas.replaceWith(other);canvas=other;gl=null;
      }
    }
    if(!gl)ctx=canvas.getContext('2d',{alpha:false});
    canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();ready=false});
    canvas.addEventListener('webglcontextrestored',()=>{compile();ready=true});
    ready=true;
  }
  let ctx;
  function paint2d(V,k,R){
    const {w,h,small,zoom}=V,c=ctx;
    c.drawImage(bitmaps[k*2],...R.bg);c.fillStyle='#07143338';c.fillRect(0,0,w,h);
    c.save();c.translate(R.ring[0],R.ring[1]);c.rotate(-V.t*.018);
    let s=R.ring[2]*1.116;c.globalAlpha=.62*(1-zoom);c.drawImage(wheel,-s,-s,s*2,s*2);c.restore();
    c.drawImage(bitmaps[k*2+1],...R.fig);
    let sh=c.createLinearGradient(0,0,0,h);
    sh.addColorStop(0,'#06112988');sh.addColorStop(.15,'#06112900');sh.addColorStop(small?.41:.78,'#06112900');sh.addColorStop(small?.85:1,small?'#08132de6':'#050b1bad');
    c.fillStyle=sh;c.fillRect(0,0,w,h);
    if(zoom>0&&!small){sh=c.createLinearGradient(0,0,w*.56,0);sh.addColorStop(.27,'rgba(3,11,21,'+zoom*.85+')');sh.addColorStop(1,'#030b1500');c.fillStyle=sh;c.fillRect(0,0,w,h)}
  }
  function draw(V){
    if(!ready)return;
    const {w,h,dpr,t,small,from,to,amount,ox,oy,mx,my,zoom,still}=V;
    const U=uniforms, a=region(from,V),b=region(to,V),g=gl;
    const px=Math.round(w*dpr),py=Math.round(h*dpr);
    if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py}
    if(!gl){
      ctx.setTransform(dpr,0,0,dpr,0,0);paint2d(V,from,a);
      if(amount>0){
        ctx.save();ctx.beginPath();ctx.arc(ox,oy,Math.hypot(Math.max(ox,w-ox),Math.max(oy,h-oy))*amount,0,tau);ctx.clip();
        paint2d(V,to,b);ctx.lineWidth=4;ctx.strokeStyle='#fff2ac';ctx.stroke();ctx.restore();
      }
      return;
    }
    g.viewport(0,0,px,py);
    [from*2,from*2+1,to*2,to*2+1,6].forEach((i,j)=>{g.activeTexture(g.TEXTURE0+j);g.bindTexture(g.TEXTURE_2D,textures[i])});
    g.uniform2f(U.res,px,py);g.uniform2f(U.origin,ox*dpr,oy*dpr);g.uniform2f(U.mouse,mx*dpr,my*dpr);
    g.uniform1f(U.t,t);g.uniform1f(U.blend,amount);g.uniform1f(U.aspect,w/h);
    g.uniform1f(U.k0,from);g.uniform1f(U.k1,to);g.uniform1f(U.mobile,+small);g.uniform1f(U.zoom,zoom);
    g.uniform1f(U.calm,+still);g.uniform1f(U.shine,V.shine);
    let scale=x=>x*dpr;
    g.uniform4fv(U.gb0,a.bg.map(scale));g.uniform4fv(U.gb1,b.bg.map(scale));g.uniform4fv(U.fg0,a.fig.map(scale));g.uniform4fv(U.fg1,b.fig.map(scale));
    g.uniform3fv(U.h0,a.ring.map(scale));g.uniform3fv(U.h1,b.ring.map(scale));g.drawArrays(g.TRIANGLES,0,3);
  }
  return {load,draw};
}

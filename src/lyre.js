'use strict';
// A small original modal score. All sources, including the hall's impulse
// response, are synthesized locally. One eight-bar circuit lasts 40 seconds.
function makeLyre(ctx) {
  const master=ctx.createGain(),room=ctx.createConvolver(),send=ctx.createGain(),bus=ctx.createGain();
  const filter=ctx.createBiquadFilter();
  master.gain.value=.65;send.gain.value=.34;bus.gain.value=.68;
  bus.connect(filter);filter.type='lowpass';filter.frequency.value=3540;
  filter.connect(master);filter.connect(send);send.connect(room);room.connect(master);master.connect(ctx.destination);
  let seed=91;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ir=ctx.createBuffer(2,ctx.sampleRate*3.2,ctx.sampleRate);
  for(let c=0;c<2;c++){
    let data=ir.getChannelData(c);
    for(let j=0;j<data.length;j++)data[j]=(rand()*2-1)*(1-j/data.length)**3*(j<.015*ctx.sampleRate?0:1);
  }
  room.buffer=ir;
  const hz=n=>440*2**((n-69)/12);
  const voices=new Set();
  function tone(start,n,dur,vol,pan=0,type=0){
    const channel=ctx.createStereoPanner(),gain=ctx.createGain();
    channel.pan.value=pan;gain.connect(channel);channel.connect(bus);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(vol,start+(type===0?.012:1.36));
    if(type===1)gain.gain.linearRampToValueAtTime(vol*.8,start+dur*.53);
    if(type===0)gain.gain.exponentialRampToValueAtTime(vol*.32,start+dur*.18);
    gain.gain.exponentialRampToValueAtTime(.0001,start+dur);
    let harmonics=type===0?[[1,1],[2.002,.31],[3.012,.1],[4.01,.046],[6.031,.011]]:[[1,.7],[.997,.42],[2.003,.095]];
    for(let [r,v] of harmonics){
      const voice=ctx.createOscillator(),part=ctx.createGain();
      voice.frequency.value=hz(n)*r;
      if(type===0){
        part.gain.setValueAtTime(v,start);
        if(r>1)part.gain.exponentialRampToValueAtTime(.0001,start+dur*2/r);
      }else part.gain.value=v;
      voice.connect(part);part.connect(gain);voice.start(start);voice.stop(start+dur+.025);
      voices.add(voice);voice.onended=()=>{voices.delete(voice);voice.disconnect();part.disconnect()};
    }
  }
  const a=[
    [[38,45,53],[50,57,62,65,69,,67,64]],
    [[34,41,53],[46,,65,69,72,,69,65]],
    [[41,48,57],[53,60,65,69,67,65,64]],
    [[36,43,52],[48,,55,60,62,,64]],
    [[38,45,53],[50,57,62,69,74,,72,69]],
    [[43,50,58],[55,,62,65,70,69,67]],
    [[34,41,50],[46,53,58,62,65,69,65]],
    [[36,43,52],[48,,55,64,62,,57]]
  ];
  function bar(t,i) {
    const [strings,lyre]=a[i%8];
    strings.forEach((n,k)=>tone(t+k*.085,n,7.85-k*.37,.069-k*.013,k*.39-.36,1));
    lyre.forEach((n,k)=>tone(t+.625*k+.026*(k%2),n,3.65,.112-.012*(k%3),Math.sin(.9*i+.53*k)*.53));
    if(i%2===0)tone(t+2.58,lyre[4]+12,3.72,.022,.6);
  }
  function chime(t,form,soft=false){
    [[62,69,74,77,81],[65,69,72,79,81],[60,67,74,76,79]][form].forEach((n,i)=>{
      if(!soft||i===1||i===3)tone(t+.087*i,n,soft?1.6:3.4,(soft?.018:.058)*(1-i*.09),-.6+i*.27)
    });
  }
  return {bar,chime,master};
}
function musicController(){
  let ctx,lyre,next,idx=0,enabled=false,timer,suspendTimer;
  function schedule(){
    if(!enabled)return;
    if(next<ctx.currentTime-.3)next=ctx.currentTime+.05;
    while(next<ctx.currentTime+.39){lyre.bar(next,idx++);next+=5}
  }
  async function toggle(){
    if(!ctx){
      ctx=new AudioContext({latencyHint:'playback'});
      lyre=makeLyre(ctx);lyre.master.gain.value=0;next=ctx.currentTime+.05;
    }
    clearTimeout(suspendTimer);clearInterval(timer);
    if(!enabled){
      await ctx.resume();enabled=true;
      lyre.master.gain.setTargetAtTime(2.3,ctx.currentTime,.25);schedule();timer=setInterval(schedule,310);
    }else{
      enabled=false;lyre.master.gain.setTargetAtTime(.0001,ctx.currentTime,.062);
      suspendTimer=setTimeout(()=>{if(!enabled)ctx.suspend()},430);
    }
    return enabled;
  }
  return {toggle,hit(k,soft){if(enabled)lyre.chime(ctx.currentTime+.03,k,soft)}};
}

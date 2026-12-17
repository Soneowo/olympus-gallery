# Captures frames from the actual exhibition and renders its own score at fixed intervals.
from pathlib import Path
import base64,sys,subprocess,time
from playwright.sync_api import sync_playwright
Path('work').mkdir(exist_ok=True)
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
src=next(Path.cwd().glob('神*.html')).as_uri()
W,H=1920,1080
fps=30
duration=40
song=Path('work/lyre.raw')
def score(page):
    audio=page.evaluate('''async ()=>{
      const hz=48000, ctx=new OfflineAudioContext(2,40*hz,hz), music=makeLyre(ctx);
      for(let i=0;i<8;i++)music.bar(i*5+.06,i);
      for(let [t,i] of [[3.04,1],[14.80,2],[27.72,0]])music.chime(t,i);
      for(let [t,i] of [[6.85,1],[10.05,1],[19.2,2],[22.33,2],[30.4,0],[33.67,0]])music.chime(t,i,true);
      music.master.gain.setValueAtTime(.65,38);
      music.master.gain.exponentialRampToValueAtTime(.001,39.99);
      const sound=await ctx.startRendering(),l=sound.getChannelData(0),r=sound.getChannelData(1),pcm=new Int16Array(2*l.length);
      for(let i=0;i<l.length;i++){pcm[i*2]=Math.round(32767*Math.tanh(l[i]*1.85));pcm[i*2+1]=Math.round(32767*Math.tanh(r[i]*1.85))}
      const bytes=new Uint8Array(pcm.buffer);let q=[];
      for(let i=0;i<bytes.length;i+=24576)q.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
      return q;
    }''')
    song.write_bytes(b''.join(map(base64.b64decode,audio)))
hook='''(()=>{
  const pending=new Map(),times=new WeakMap();
  let id=0;window.requestAnimationFrame=cb=>{pending.set(++id,cb);return id};
  window.cancelAnimationFrame=i=>pending.delete(i);
  window.frameAt=async now=>{
    const queue=Array.from(pending.values());pending.clear();
    for(let callback of queue)callback(now+500);
    for(let anim of document.getAnimations()){
      if(!times.has(anim)){
        times.set(anim,now);anim.pause();
      }
      let local=now-times.get(anim);
      if(anim instanceof CSSTransition&&local>anim.effect.getComputedTiming().endTime)anim.finish();
      else anim.currentTime=local;
    }
    await document.fonts.ready;
  }
})();'''
def render(trial=False):
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',headless=True,args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--force-color-profile=srgb'])
        page=b.new_page(viewport=dict(width=W,height=H),device_scale_factor=1)
        page.on('pageerror',lambda e:print('ERROR',ascii(e.message)))
        page.add_init_script(hook)
        page.goto(src)
        page.wait_for_function("document.querySelector('#hall').classList.contains('ready')",polling=50)
        score(page)
        print('Sound rendered',song.stat().st_size,flush=True)
        # Tap and hold in the scene, click the third portrait, move between selected details.
        def button(sel):page.evaluate('sel=>document.querySelector(sel).click()',sel)
        def hold():page.mouse.down()
        def lift():page.mouse.up()
        def study():button('#inspect')
        def leave():button('#leave')
        def cloth():button('.tabs>button:nth-child(4)')
        def pin():button('.tabs>button:nth-child(3)')
        def moon():button('.cameo[data-to="2"]')
        actions={81:hold,133:lift,205:study,302:cloth,386:leave,444:moon,576:study,670:pin,758:leave,817:hold,870:lift,912:study,1010:pin,1100:leave}
        starts=[(40,81,.36,.68,.637,.488),(392,443,.614,.47,.204,.906),(780,817,.322,.76,.656,.544)]
        sample={0,80,100,136,199,217,270,329,358,424,462,509,595,644,703,795,836,877,956,1055,1190}
        # Warm up CSS, the star wheel and the render pipeline.
        for n in range(40):page.evaluate('t=>window.frameAt(t)',1000*n/fps)
        if not trial:
            proc=subprocess.Popen([ff,'-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-vcodec','mjpeg','-i','-','-ar','48000','-ac','2','-f','s16le','-i',str(song),'-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-af','volume=8.5dB','-c:a','aac','-b:a','224k','-movflags','+faststart','-shortest','Olympus.mp4'],stdin=subprocess.PIPE)
        start=time.time()
        for idx in range(fps*duration):
            for a,j,x,y,u,v in starts:
                if a<=idx<=j:
                    q=(idx-a)/(j-a);q=q*q*(3-2*q)
                    page.mouse.move((x+(u-x)*q)*W,(y+(v-y)*q-.065*(1-(2*q-1)**2))*H)
            if idx in actions:actions[idx]()
            page.evaluate('t=>window.frameAt(t)',1000*(40+idx)/fps)
            if trial and idx not in sample:continue
            shot=page.screenshot(type='jpeg',quality=96,timeout=10000)
            if idx in sample:
                Path('work',('trial' if trial else 'take')+str(idx)+'.jpg').write_bytes(shot)
                print('frame',idx, round(time.time()-start,1),ascii(page.locator('#name').inner_text()),page.locator('#hall').get_attribute('class'),flush=True)
            if not trial:proc.stdin.write(shot)
        if not trial:
            proc.stdin.close();assert proc.wait()==0
        b.close()
if __name__=='__main__':render('--trial' in sys.argv)

"""以同一份离线交付件记录近景和实际送往设备的合成声，证据单独输出。"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('dest', type=Path)
parser.add_argument('--html', type=Path, default=Path(__file__).with_name('长夏州.html'))
parser.add_argument('--sites', type=int, nargs='+', default=[4, 7, 12, 17, 18])
parser.add_argument('--seconds', type=float, default=18)
args = parser.parse_args()
args.dest.mkdir(parents=True, exist_ok=True)
errors = []
report = {'sha256':hashlib.sha256(args.html.read_bytes()).hexdigest(), 'scenes':[]}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('chromium'),
                           args=['--disable-webgl', '--autoplay-policy=no-user-gesture-required'])
    p = b.new_page(viewport={'width': 540, 'height': 328})
    p.context.set_offline(True)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.evaluate("""() => {
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(dest,...args){
        if(dest===this.context.destination){
          if(!window.mix){
            window.mix=this.context.createMediaStreamDestination()
            window.audioClock=this.context
          }
          connect.call(this,mix)
        }
        return connect.call(this,dest,...args)
      }
    }""")
    p.set_content(args.html.read_text(), wait_until='domcontentloaded')
    p.keyboard.press('m')
    p.keyboard.press('h')
    for i in args.sites:
        item = p.locator('#list button').nth(i)
        title = item.evaluate('b=>{b.click();return b.firstChild.textContent}')
        p.wait_for_timeout(480)
        p.evaluate("""()=>{
          const view=document.querySelector('canvas').captureStream(12)
          window.rec=new MediaRecorder(new MediaStream([...view.getVideoTracks(),...mix.stream.getAudioTracks()]),
              {mimeType:'video/webm;codecs=vp8,opus'})
          window.chunks=[]
          rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
          window.zero=[performance.now(),audioClock.currentTime]
          rec.start(900)
        }""")
        p.wait_for_timeout(args.seconds*1000)
        frames = p.evaluate("""()=>new Promise(resolve=>{
          const duration=[(performance.now()-zero[0])/1000,audioClock.currentTime-zero[1]]
          rec.onstop=()=>{
            rec.stream.getVideoTracks().forEach(t=>t.stop())
            const reader=new FileReader()
            reader.onload=()=>resolve([duration,reader.result.split(',')[1]])
            reader.readAsDataURL(new Blob(chunks))
          }
          rec.stop()
        })""")
        path = args.dest / f'{i:02d}.webm'
        path.write_bytes(base64.b64decode(frames[1]))
        record = dict(site=i, name=title, wall=frames[0][0], audioClock=frames[0][1])
        if shutil.which('ffprobe'):
            import subprocess
            meta = subprocess.check_output(['ffprobe','-v','error','-of','json','-show_entries',
                                            'stream=codec_type,start_time',str(path)])
            record['streams'] = json.loads(meta)['streams']
            assert {s['codec_type'] for s in record['streams']} == {'audio','video'}
        print(record, flush=True)
        report['scenes'].append(record)
        (args.dest/'记录.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    b.close()
assert not errors, errors

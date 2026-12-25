import subprocess,base64,json,os,sys
S=sys.argv[1]+'/sfx/';o={}
cfg={'riffel':('gun_shot_3',0,1.1,.9),'mg':('gun_shot_1',0,.42,.9),'finskud':('gun_shot_3',0,2.2,1),'eksplosion':('explosion',0,3.6,1),'skridt':('footsteps_gravel',0,2.4,1),'plask':('water_splash_2',0,1.4,.8),'radio':('static_1',0,2.4,.9),'klokke':('temple_bell_2',0,2.6,1),'fugle':('birds_1',0,7,.6),'aa':('river_1',0,9.6,.7),'vind':('wind_1',0,8,.7),'ild':('fire_2',0,8,.7),'kast':('whoosh_1',0,.5,1),'laas':('keys_2',0,.9,1),'fald':('impact_3',0,.6,.5),'jubel':('crowd_cheer',0,5,.9),'klik':('mouse_click_3',0,.4,.9),'regn':('rain',.2,7.5,.8),'torden':('thunder',0,6,.9),'tromme':('drum_roll_1',0,1.75,.9)}
os.makedirs('lyde',exist_ok=True)
for k,(f,a,d,v) in cfg.items():
    out=f'lyde/{k}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',str(d),'-i',S+f+'.mp3','-af',f"afade=t=out:st={max(0,d-.25):.2f}:d=0.25,volume={v}",'-ac','1','-ar','32000','-b:a','56k',out],check=True)
    o[k]=base64.b64encode(open(out,'rb').read()).decode()
json.dump(o,open('src/lyde.json','w'));print(sum(map(len,o.values()))//1000,'KB')

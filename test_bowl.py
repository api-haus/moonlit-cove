"""Every gesture in the bowl, by mouse and by finger, on the real page."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

target=sys.argv[1] if len(sys.argv)>1 else 'Moonlit Cove.html'
url=target if target.startswith(('http://','https://')) else Path(target).resolve().as_uri()
bad=[]
def check(name,ok,info=''):
    print('ok  ' if ok else 'FAIL',name,info)
    if not ok:bad.append(name)

def resizing(b,url):
    """The pool carries over to a window of another size, and the shore is there at once."""
    p=b.new_page(viewport=dict(width=1200,height=800))
    p.goto(url);p.click('#action');p.wait_for_function("document.body.classList.contains('lagoon')",timeout=30000)
    # Birds burn, and one broken pixel of fire would glow all over them.
    p.evaluate("()=>{toys.add([-.5,.1,.6].map((x,i)=>({kind:birdKind,x,y:.25*i-.2,r:.2,ice:-2})))}");p.wait_for_timeout(2500)
    p.evaluate("""()=>{
      const small=document.createElement('canvas');small.width=48;small.height=32;
      const c=small.getContext('2d',{willReadFrequently:true}),next=requestAnimationFrame;
      window.film=[];
      window.requestAnimationFrame=draw=>next(t=>{
       const shot=(...from)=>{c.drawImage(lagoon,...from,0,0,48,32);return c.getImageData(0,0,48,32).data.filter((_,i)=>i%4<3)};
       draw(t);
       const w=lagoon.width,h=lagoon.height,pool=shot(.2*w,.2*h,.6*w,.6*h),all=shot(0,0,w,h);
       if(all.some(v=>v))film.push([innerWidth,pool,all])
      })}""")
    # Light in broad patches: a pixel's shift of every edge is no loss.
    patch=lambda f,k:[sum(f[k][3*(48*(y+v)+x+u)+c] for v in range(8) for u in range(8))/64 for y in range(0,32,8) for x in range(0,48,8) for c in range(3)]
    fell=lambda x,y,k:max(abs(a-b) for a,b in zip(patch(x,k),patch(y,k)))
    step=lambda x,y,k:sum(abs(a-b) for a,b in zip(x[k],y[k]))/len(x[k])
    mean=lambda v:sum(v)/len(v)
    jumps=[];after=[]
    for width in (1180,1200,1180,1200):
        p.wait_for_timeout(400);p.wait_for_function('film.length>12');p.evaluate('()=>{film.splice(0,film.length-12)}')
        p.set_viewport_size(dict(width=width,height=800));p.wait_for_function('w=>{const i=film.findIndex(f=>f[0]===w);return i>0&&film.length>i+2}',arg=width)
        film=p.evaluate('film');new=next(i for i,seen in enumerate(film) if seen[0]==width)
        jumps.append(fell(film[new-1],film[new],1))
        after.append(step(film[new],film[new+1],2)/max(.02,mean([step(x,y,2) for x,y in zip(film,film[1:new])])))
    check('resizing keeps the picture',sorted(jumps)[1]<35,[round(j,1) for j in jumps])
    check('the shore is whole at once',sorted(after)[1]<2.6,[round(j,1) for j in after])
    p.close()

def desktop(b,url):
    c=b.new_context(viewport=dict(width=1280,height=800));p=c.new_page();e=[]
    p.set_default_timeout(8000)
    p.on('pageerror',lambda x:e.append(x.stack or str(x)))
    def go():
        p.goto(url);p.click('#action')
        p.wait_for_function("document.body.classList.contains('lagoon')",timeout=30000);p.wait_for_timeout(700)
    go();size=lambda:p.evaluate('toys.size');live=lambda:p.evaluate('toys.frame().ids.length')
    p.evaluate('toys.deal({count:58})');p.wait_for_timeout(500);n=size()
    # tap adds one
    p.click('[aria-label="Add Jade"]');p.mouse.move(500,300);p.mouse.down();p.mouse.up();p.wait_for_timeout(300)
    check('tap adds one',size()==n+1==live(),(n,size(),live()))
    # hold grows
    p.mouse.move(700,330);p.mouse.down();p.wait_for_timeout(1300);r=p.evaluate('toys.get(toys.all().at(-1)).r');p.mouse.up();check('hold grows',r>.3,round(r,2))
    # pour
    # pause and resume with a ball right under the button
    p.keyboard.press('Escape');a=p.locator('#action').bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2
    p.evaluate("([x,y])=>{window.realPick=water.pick;water.pick=(...at)=>{const s=water.point({clientX:x,clientY:y});return Math.hypot(at[0]-s[0],at[1]-s[1])<.05?toys.all()[0]:realPick(...at)}}",[x,y])
    p.mouse.click(x,y);p.wait_for_function("document.querySelector('#action').ariaLabel==='Resume'")
    check('pause leaves the ball under it alone',not p.is_visible('#card'))
    p.evaluate("()=>{water.pick=realPick}");p.is_visible('#card') and p.keyboard.press('Escape');p.locator('#action').click();p.wait_for_function("document.body.classList.contains('playing')")
    k=size();p.click('[aria-label="Add Diamond"]');p.mouse.move(200,200);p.mouse.down()
    for i in range(24):p.mouse.move(200+38*i,200+8*i);p.wait_for_timeout(12)
    p.mouse.up();p.wait_for_timeout(300);check('drag pours',size()>k+3,(k,size()))
    k2=size();p.click('[aria-label="Undo"]');p.wait_for_timeout(200);check('undo takes the whole pour back',size()==k==live(),(k2,size(),live()))
    # scoop
    p.click('[aria-label="Scoop out"]');p.mouse.move(150,250);p.mouse.down()
    for i in range(20):p.mouse.move(150+45*i,250+10*i);p.wait_for_timeout(12)
    p.mouse.up();p.wait_for_timeout(300);m=size();check('scoop removes a swathe',m<k-4 and live()==m,(k,m))
    p.keyboard.press('Control+z');p.wait_for_timeout(300);check('ctrl z refills',size()==k==live(),size())
    # Only what lies under the stroke goes, though the kernel renumbers the rest.
    p.evaluate("""()=>{window.taken=[];window.path=[];const drop=toys.drop;toys.drop=(gone,key)=>{for(const id of gone)taken.push(water.locate(id));drop(gone,key)};
     addEventListener('pointermove',e=>path.push([e.clientX,e.clientY]),true);
     const near=(x,y)=>Math.min(...path.map(([a,b])=>Math.hypot(a-x,b-y)));window.near=near}""")
    for y in (150,300,450):
        p.mouse.move(300,y);p.mouse.down()
        for i in range(60):p.mouse.move(300+12*i,y+(i%7));p.wait_for_timeout(6)
        p.mouse.up();p.wait_for_timeout(150);p.keyboard.press('Control+z');p.wait_for_timeout(500)
    off=p.evaluate("taken.filter(Boolean).map(([x,y,r])=>near(x,y)-r)")
    check('scoop takes only what it crosses',len(off)>9 and max(off)<4,[len(off),[round(v) for v in sorted(off)[-4:]]])
    # A ball just taken out leaves its number to the last one, before the next picture.
    wrong=p.evaluate("""async()=>{const soon=()=>new Promise(go=>{const c=new MessageChannel;c.port1.onmessage=go;c.port2.postMessage(0)});let wrong=0;
     for(let n=0;n<8;n++){const ids=toys.frame().ids,out=ids[n],last=ids.at(-1),at=toys.where(out);const [x,y]=toys.where(last),there=Math.hypot(x-at[0],y-at[1])<1.6*toys.get(last).r;toys.drop([out]);while(toys.frame().ids.includes(out))await soon();wrong+=!there&&water.pick(...at)===last}
     return wrong}""")
    check('a gap is not mistaken for the last ball',wrong==0,wrong);p.evaluate('for(let n=0;n<8;n++)toys.undo()');p.wait_for_timeout(300)
    # pull out of the tray
    p.keyboard.press('Escape');q=p.locator('[aria-label="Add Ivory"]').bounding_box();p.mouse.move(q['x']+30,q['y']+30);p.mouse.down()
    for i in range(15):p.mouse.move(q['x']-10*i,q['y']-26*i);p.wait_for_timeout(16)
    # Its neighbours jostle it on the way, so give it time to settle.
    at="(()=>{const l=water.locate(toys.all().at(-1));return [l[0],l[1]]})()"
    for i in range(80):
        p.wait_for_timeout(100);d=p.evaluate(at)
        if i>3 and abs(d[0]-(q['x']-140))<40 and abs(d[1]-(q['y']-364))<40:break
    p.mouse.up()
    check('pulled ball follows the hand',size()==k+1 and abs(d[0]-(q['x']-140))<40 and abs(d[1]-(q['y']-364))<40,[round(v) for v in d]+[round(q['x']-140),round(q['y']-364)])
    check('tool stays the hand',p.evaluate("document.body.dataset.tool")=='hand')
    # card edits
    pick=lambda x,y:p.evaluate("([x,y])=>{let b;for(const id of toys.all()){const l=water.locate(id);if(l&&(!b||Math.hypot(l[0]-x,l[1]-y)<Math.hypot(b[0]-x,b[1]-y)))b=[...l,id]}return b}",[x,y])
    a=pick(420,360);p.mouse.click(a[0],a[1]);p.wait_for_timeout(200);check('tap opens the card',p.is_visible('#card'))
    p.click('#card [aria-label="Obsidian"]');p.click('#card .dots [aria-label="#ff3b3b"]');p.click('#card [aria-label="Moon"]');p.click('#card [aria-label="Green"]')
    p.get_by_role('slider',name='Size').fill('40');p.get_by_role('slider',name='Weight').fill('2');p.get_by_role('slider',name='Pitch').fill('-7');p.click('#card [aria-label="Hold still"]');p.click('#card [aria-label="Red pole"]')
    s=p.evaluate("id=>toys.get(id)",a[3]);check('card changes the ball',(s['kind'],s['tint'],s['mark'],round(s['r'],2),s['weight'],s['pitch'],s['still'],s['charge'])==(8,0xff3b3b,2,.4,4,-7,1,2),json.dumps(s))
    p.wait_for_timeout(700)
    g=p.locator('#ring button').bounding_box();gx,gy=g['x']+22,g['y']+22;p.mouse.move(gx,gy);p.mouse.down();p.mouse.move(gx-50,gy-50,steps=6);p.mouse.up();check('ring pulls the size',p.evaluate("id=>toys.get(id).r",a[3])<.36)
    p.click('#card >> text=Every ball');p.click('#card .dots [aria-label="#ffd21f"]');check('every ball at once',p.evaluate("toys.all().every(id=>toys.get(id).tint===0xffd21f)"));p.wait_for_timeout(300)
    p.keyboard.press('Control+z');check('undo restores each colour',p.evaluate("new Set(toys.all().map(id=>toys.get(id).tint)).size")==2)
    k=size();p.click('#card >> text=This ball');p.click('#card [aria-label="Copy"]');p.wait_for_timeout(200);check('copy',size()==k+1);p.click('#card [aria-label="Take out"]');p.wait_for_timeout(200);check('take out',size()==k and not p.is_visible('#card'))
    # Layers: hair and body coloured apart, a sticker on top, and a name of its own.
    p.evaluate("()=>{const [x,y]=[0,0];toys.drop(toys.all().slice(-3));window.dressed=toys.add([{kind:11,x,y,r:.3,hair:8,hat:1,still:1,layers:[]}])[0]}");p.wait_for_timeout(500)
    q=p.evaluate("water.locate(dressed)");p.mouse.click(q[0],q[1]);p.wait_for_timeout(200)
    p.click('#card .mixes [aria-label="Diamond"]');s=p.evaluate("toys.get(dressed)");check('the card mixes in another kind',s['mix']['kind']==9 and p.is_visible('#ball-much'),s['mix']);p.click('#card .sweets [aria-label="Mint chip ice cream"]');s=p.evaluate("toys.get(dressed)");check('and in ice cream',s['mix']['kind']>=64 and p.is_visible('#ball-much'),s['mix']);p.click('#card .mixes [aria-label="Nothing else"]')
    p.click('#card [aria-label="Add a layer"]');p.click('#card [aria-label="All of it"]');p.click('#card [aria-label="Ink #7dff3a"]');p.click('#layer-part [value="2"]');p.click('#layer-finish [value="0"]')
    p.click('#card [aria-label="Add a layer"]');p.click('#card [aria-label="Strawberry"]')
    p.fill('#card .called','Mr Papaya');k=size();p.keyboard.press('Backspace');p.keyboard.press('Delete');s=p.evaluate("toys.get(dressed)")
    check('layers stack and typing a name deletes nothing',size()==k and s['name']=='Mr Papay' and [(l['part'],l['stuck']) for l in s['layers']]==[(2,0),(0,1)] and s['layers'][0]['colours'][0]=='#7dff3a',json.dumps(s))
    p.click('#card .shut')
    # A plain wheel turns the row of balls.
    q=p.locator('#tray .toys').bounding_box();p.mouse.move(q['x']+200,q['y']+20);p.mouse.wheel(0,300);p.wait_for_timeout(200);check('the wheel turns the tray',p.evaluate("document.querySelector('#tray .toys').scrollLeft")>99)
    # What was changed by hand is kept, and comes back.
    kept=p.evaluate("shelf.get('touched').map(one=>[one.piece.tint,one.picture.length>99])");check('changed pieces are kept with a picture',len(kept)>=2 and all(seen for _,seen in kept),kept)
    q=p.evaluate("water.locate(dressed)");p.mouse.click(q[0],q[1]);p.wait_for_timeout(300);p.click('#card .heart');p.wait_for_timeout(300);red=p.evaluate("document.querySelector('.heart').ariaPressed");p.click('#card .shut');p.wait_for_timeout(300)
    kept=p.evaluate("shelf.get('touched').map(one=>[!!one.piece.loved,one.picture.length>99])");check('a loved one is kept first, and once',red=='true' and kept[0]==[True,True] and sum(v for v,_ in kept)==1,kept)
    k=size();p.click('#rail [data-topic=Yours]');p.click('.album button >> nth=0');p.wait_for_timeout(200)
    check('a kept piece comes back',size()==k+1 and p.evaluate("essence(toys.get(toys.all().at(-1)))===essence(shelf.get('touched')[0].piece)"));p.keyboard.press('Control+z');p.wait_for_timeout(200)
    # Tools: each is held over two pieces, and one hold is one step back.
    p.click('#tray .pull');p.wait_for_timeout(500)
    p.evaluate("()=>{window.pair=toys.add([{kind:7,x:-.13,y:0,r:.13,ice:-1},{kind:11,x:.13,y:0,r:.13,ice:-1}])}");p.wait_for_timeout(400)
    look="[toys.size,...pair.map(id=>{const q=toys.get(id);return q&&[+q.r.toFixed(3),q.ice,q.look]})]";plain=p.evaluate(look)
    def hold(name,ms,worked):
        p.click(f'.kit [data-tool={name}]');x,y=p.evaluate("water.locate(pair[0]).slice(0,2)");p.mouse.move(x+12,y);p.mouse.down();p.wait_for_timeout(ms)
        for _ in range(30):
            if worked(p.evaluate(look)):break
            p.wait_for_timeout(100)
        p.mouse.up();p.wait_for_timeout(120);did=p.evaluate(look);p.keyboard.press('Control+z');p.wait_for_timeout(250);return did,p.evaluate(look)==plain
    for name,ms,worked in [('freeze',300,lambda v:v[1][1]==1),('grow',500,lambda v:v[1][0]>.135),('shrink',500,lambda v:v[1][0]<.125),('mutate',300,lambda v:v[1][2]!=plain[1][2]),('split',250,lambda v:v[0]>plain[0]),('dry',250,lambda v:v[1][1]==-2),('suck',900,lambda v:v[0]<plain[0])]:
        did,undone=hold(name,ms,worked);check(name+' ray works and is one step back',worked(did) and undone,(did,undone))
    # Where a small one lies over an older, larger one, a ray takes the one it points at.
    took=p.evaluate("""async()=>{const two=[{id:1,kind:0,r:.4,x:.2},{id:2,kind:0,r:.1,x:0}],took=[],own={...toys,all:()=>[1,2],get:id=>two[id-1],where:id=>[two[id-1].x,0],change:ids=>took.push(...ids)};
     const {grow}=createGadgets({toys:own,water:{...water,beam(){},stir(){}},tell(){},anyKind:()=>0,widen(){},fire:sandbox.fire,upgrades:{work(){}}});grow.down({x:.02,y:0});await new Promise(r=>setTimeout(r,200));grow.stop();return [...new Set(took)]}""");check('a ray takes what it points at',took==[2],took)
    # Grown as large as can be, it goes on by zooming out and shrinking the rest.
    p.evaluate("()=>{controls.set('scale',0);window.vast=toys.add([{kind:7,x:-.3,y:0,r:.47,ice:-1},{kind:11,x:.6,y:.2,r:.13,ice:-1}])}");p.wait_for_timeout(500)
    sizes="[world.scale,...vast.map(id=>toys.get(id).r)]";before=p.evaluate(sizes);p.click('.kit [data-tool=grow]');x,y=p.evaluate("water.locate(vast[0]).slice(0,2)")
    p.mouse.move(x,y);p.mouse.down();p.wait_for_timeout(1800);p.mouse.up();p.wait_for_timeout(120);after=p.evaluate(sizes);p.keyboard.press('Control+z');p.wait_for_timeout(250);undone=p.evaluate(sizes)
    check('the grow ray goes on past the largest size',after[0]>8 and after[1]>.479 and after[2]<.115 and abs(undone[2]-.13)<.001 and abs(undone[1]-.47)<.001,(before,after,undone))
    # Where the way out ends it grows itself, till it reaches from wall to wall.
    p.evaluate("()=>{controls.set('scale',210)}");p.wait_for_timeout(300);x,y=p.evaluate("water.locate(vast[0]).slice(0,2)");wide="(()=>{const f=toys.frame(),i=f.ids.indexOf(vast[0]),r=f.poses[5*i+2];return [r,Math.max(...f.bounds??water.size()),Math.abs(f.poses[5*i]),Math.abs(f.poses[5*i+1]),toys.get(vast[0]).r]})()"
    p.mouse.move(x,y);p.mouse.down();p.wait_for_function("(([r,far])=>r*r/.98>.95*far)("+wide+")",timeout=25000);full=p.evaluate(wide);p.mouse.up();p.wait_for_timeout(120);p.keyboard.press('Control+z');p.wait_for_timeout(300);back=p.evaluate("toys.get(vast[0]).r")
    check('at the end of the way out it fills the pond, and one step undoes it',full[0]**2/.98>.95*full[1] and full[2]+full[0]**2/.98<full[1]+.003 and full[3]+.98<1.003 and abs(back-.47)<.001,(full,back))
    p.evaluate("()=>{controls.set('scale',0);toys.drop(vast)}");p.wait_for_timeout(200)
    p.click('.kit [data-tool=dry]');out=p.evaluate("[document.body.dataset.tool,document.querySelector('.kit').getBoundingClientRect().bottom-document.querySelector('#tray').getBoundingClientRect().top]")
    p.click('#tray .pull');p.wait_for_timeout(600);back=p.evaluate("[document.body.dataset.tool,document.querySelector('.kit').inert,getComputedStyle(document.querySelector('.kit')).visibility]")
    check('the drawer joins the tray, and pushing it in puts the tool back',out[0]=='gadget' and abs(out[1])<2 and back==['hand',True,'hidden'],(out,back))
    p.evaluate("toys.drop(pair)");p.wait_for_timeout(200)
    # panels
    p.click('#rail [data-topic=Bowl]')
    for name,count in [('Pebbles',96),('A handful',12)]:
        p.click(f'[aria-label="New bowl: {name}"]');p.wait_for_timeout(700);check(name,size()==count==live(),(size(),live()))
    p.get_by_role('slider',name='Balls').fill('40');p.wait_for_timeout(300);check('ball count live',live()==40,live())
    p.get_by_role('slider',name='Magnets').fill('100');check('magnets live',p.evaluate("toys.all().every(id=>toys.get(id).charge)"))
    p.click('text=Empty the bowl');p.wait_for_timeout(300);check('empty',live()==0);p.keyboard.press('Control+z');p.wait_for_timeout(300);check('undo empty',live()==40,live())
    p.click('#rail [data-topic=Water]');p.get_by_role('slider',name='Colour').fill('120');p.wait_for_timeout(400);p.get_by_role('slider',name='Colour').dblclick();check('double click resets',p.evaluate('world.hue')==0)
    p.click('#rail [data-topic=Light]');p.click('#sky [value=day]');p.wait_for_timeout(500);p.click('#sky [value=night]')
    p.click('#close');p.wait_for_timeout(1700)
    # A bath bomb would go on dissolving meanwhile.
    p.evaluate("toys.drop(toys.all().filter(id=>toys.get(id).kind===bombKind))")
    before=p.evaluate("[toys.size,session.seed,toys.all().map(id=>toys.get(id).kind).sort().join()]");go();after=p.evaluate("[toys.size,session.seed,toys.all().map(id=>toys.get(id).kind).sort().join()]");check('your bowl comes back',before==after,(before[0],after[0]))
    # A shake may throw balls over the rim, so it comes after the count.
    p.click('[aria-label="Shake"]');p.wait_for_timeout(1700)
    p.click('#rail [data-topic=Rest]');p.click('text=Put everything back');p.wait_for_timeout(1900);go();check('fresh after putting back',28<=size()<=48 and p.evaluate('session.seed')!=before[1],size())
    # Soap piles its foam up while it is there, and the foam goes once it is not.
    k=size();p.click('[aria-label="Add Soap"]');p.mouse.click(620,380);p.wait_for_timeout(1500);p.keyboard.press('Escape')
    check('soap goes in',size()==k+1 and p.evaluate("toys.all().some(id=>toys.get(id).kind===soapKind)"),size())
    k=size();bomb=p.evaluate("toys.add([{kind:bombKind,x:.3,y:.3,r:.2}])[0]");p.wait_for_timeout(2500);r=p.evaluate("id=>toys.get(id).r",bomb)
    p.evaluate("id=>toys.change([id],{r:.057})",bomb);p.wait_for_timeout(3000);left=size();p.evaluate("()=>{toys.undo();toys.undo()}");p.wait_for_timeout(400)
    check('a bath bomb dissolves and is gone',.18<r<.2 and left==k and size()==k,(r,left-k,size()-k))
    high=p.evaluate("""()=>{const f=createBowlFlow([1.6,1],96),s=createSuds([1.6,1],96),p=new Float32Array([0,0,.13,0,.1]),last=p.slice();
     const run=(t,soaps)=>{for(let i=0;i<30*t;i++){f.step(p,last,1/30,1);s.step(p,soaps,f,1/30);s.wander(f,1/30)}return s.tallest()};
     const outside=()=>Math.max(...[-1.6,0,1.6].flatMap(x=>[s.depth(x,1.2),s.depth(x,-1.2)]),s.depth(1.85,0),s.depth(-1.85,0));
     const out=[run(3,[]),run(20,[[0,1]]),outside()];p.set([0,.8],0);last.set(p);run(25,[[0,1]]);out.push(outside(),s.bubbles.length);
     let burst=0;for(let k=0;k<9&&s.tallest();k++)burst=run(30,[]);out.push(burst,outside());run(30,[]);return [...out,s.bubbles.length]}""")
    check('foam stacks up, washes over the rim and dissolves',high[0]==0 and .4<high[1]<=1.4 and high[2]==0 and high[3]>.02 and high[4]>0 and high[5]==0 and high[6]==0 and high[7]==0,[round(v,3) for v in high])
    p.evaluate("()=>{window.jelly=toys.add([{kind:slimeKind,x:0,y:0,r:.3,weight:1,charge:0}])[0]}")
    sizes=[p.evaluate("r=>{toys.change([jelly],{r});return toys.get(jelly).r}",r) for r in (.06,.45)];check('slimes take any size',[round(r,2) for r in sizes]==[.06,.45],sizes)
    check('desktop picture',p.evaluate("lagoon.getContext('webgl2').getError()")==0 and not e,e[:3])
    c.close()

def phone(b,url):
    c=b.new_context(viewport=dict(width=390,height=844),has_touch=True,device_scale_factor=2);p=c.new_page();e=[]
    p.set_default_timeout(8000)
    p.on('pageerror',lambda x:e.append(x.stack or str(x)))
    p.goto(url);p.tap('#action')
    p.wait_for_function("document.body.classList.contains('lagoon')",timeout=30000);p.wait_for_timeout(1500)
    cl=c.new_cdp_session(p)
    def touch(kind,*pt):cl.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=pt[0],y=pt[1])] if pt else []))
    n=p.evaluate('toys.size');q=p.locator('[aria-label="Add Cocobolo"]').bounding_box();x,y=q['x']+30,q['y']+30
    touch('Start',x,y)
    for i in range(16):touch('Move',x+2*i,y-24*i);p.wait_for_timeout(20)
    p.wait_for_timeout(300);touch('End');check('pulled out of the tray by finger',p.evaluate('toys.size')==n+1,n)
    a=p.evaluate("(()=>{let b;for(const id of toys.all()){const l=water.locate(id);if(l&&(!b||Math.hypot(l[0]-190,l[1]-280)<Math.hypot(b[0]-190,b[1]-280)))b=l}return b})()")
    p.touchscreen.tap(a[0],a[1]);p.wait_for_timeout(500);check('a tap opens the card',p.is_visible('#card'))
    p.tap('#card .shut');p.tap('#rail [data-topic=Water]');p.wait_for_timeout(300)
    check('phone page fits',p.evaluate('document.documentElement.scrollWidth')<=390 and not e,e[:3])
    c.close()

def stickers(b,url):
    c=b.new_context(viewport=dict(width=1280,height=800));p=c.new_page();e=[]
    p.set_default_timeout(8000);p.on('pageerror',lambda x:e.append(x.stack or str(x)))
    def go():
        p.goto(url);p.click('#action');p.wait_for_function("document.body.classList.contains('lagoon')",timeout=30000);p.wait_for_timeout(900)
    go();p.evaluate("()=>{toys.drop(toys.all());window.two=toys.add([{kind:7,x:-.4,y:0,r:.24,ice:-1,layers:[]},{kind:11,x:.4,y:0,r:.24,ice:-1,layers:[],hat:-2,hair:-2}])}");p.wait_for_timeout(900)
    p.click('#tray [title=Stickers]');p.wait_for_timeout(500)
    shown=lambda:p.locator('.sheet button').all_inner_texts()
    everything=len(shown())
    p.fill('[aria-label="Search stickers"]','cat');found=shown();p.fill('[aria-label="Search stickers"]','');p.click('.labels >> text=animals');sorted1=shown();p.click('.labels >> text=animals')
    check('stickers are found by name and by label','Cat' in found and len(found)<6 and 'Paw' in sorted1 and 'Cupcake' not in sorted1 and len(shown())==everything>30,(found,sorted1))
    # At hand: named, labelled, stuck by a tap.
    p.click('.sheet [title=Heart]');p.fill('[aria-label="Sticker name"]','Big love');p.fill('[aria-label="Sticker labels"]','Love, mine too');p.wait_for_timeout(100)
    spot=lambda i,dx=0,dy=0:p.evaluate("([i,dx,dy])=>{const [x,y,r]=water.locate(two[i]);return [x+dx*r,y+dy*r]}",[i,dx,dy])
    layers=lambda i:p.evaluate("i=>toys.get(two[i]).layers??[]",i)
    p.mouse.click(*spot(0));p.wait_for_function("(toys.get(two[0]).layers??[]).length===1");check('a tap sticks the one at hand',len(layers(0))==1,layers(0))
    p.click('.stickers [title=Done]');p.fill('[aria-label="Search stickers"]','mine too');check('its new name and labels find it',shown()==['Big love'],shown());p.fill('[aria-label="Search stickers"]','')
    # Pulled onto a slime, sized by the wheel on the way.
    q=p.locator('.sheet [title=Cat]').bounding_box();p.mouse.move(q['x']+30,q['y']+30);p.mouse.down();p.mouse.move(q['x']+30,q['y']-10,steps=3);x,y=spot(1,.3,.45);p.mouse.move(x,y,steps=4);p.mouse.wheel(0,-300);p.wait_for_timeout(500)
    trying=layers(1);p.mouse.up();p.wait_for_function("(toys.get(two[1]).layers??[]).length===1");l=layers(1)[0]
    check('a sticker pulled from the drawer stays where it is let go',trying==[] and l['size']>.45 and l['across']>0 and l['up']<0,l)
    p.keyboard.press('Control+z');p.wait_for_timeout(300);check('and is one step back',layers(1)==[] and len(layers(0))==1)
    # One of the player's own, from the card of a piece.
    x,y=spot(0,.0,.8);p.mouse.click(x,y);p.wait_for_timeout(300);p.click('#card .layers button >> nth=0');p.click('#card [title="Keep in the sticker drawer"]');check('a card puts the drawer away',p.evaluate("!document.body.dataset.drawer"));own=p.evaluate("shelf.get('stickers').own.length")
    go();p.click('#tray [title=Stickers]');p.wait_for_timeout(500);kept=shown()
    check('names and own stickers are kept',own==1 and 'Big love' in kept and len(kept)==everything+1 and not e,(own,len(kept),e[:2]))
    p.click('.sheet button >> nth=0');p.click('.stickers [title="Throw this sticker away"]');check('an own sticker can go',len(shown())==everything)
    # Merged into halves, the living one goes on, however small, and takes on the other's surface.
    p.click('#tray [title=Tools]');p.wait_for_timeout(400);p.evaluate("()=>{toys.drop(toys.all());window.pair=toys.add([{kind:0,x:-.17,y:0,r:.24,ice:-2,mix:0},{kind:11,x:.17,y:0,r:.09,ice:-2,mix:0,name:'Pip',hair:-2,hat:-2}])}");p.wait_for_timeout(400);p.click('.kit [data-tool=merge]')
    x,y=p.evaluate("(()=>{const [a,b]=pair.map(id=>water.locate(id));return [(a[0]+b[0])/2,(a[1]+b[1])/2]})()");p.evaluate("window.dice=Math.random;Math.random=()=>.2;window.sums=[];window.summing=setInterval(()=>{if(unions.size)sums.push(toys.all().reduce((s,i)=>s+toys.get(i).r**3,0))},20)");p.mouse.move(x,y);p.mouse.down();p.wait_for_function("!toys.get(pair[0])||!toys.get(pair[1])",timeout=6000);p.mouse.up();p.wait_for_timeout(2300)
    sums=p.evaluate('Math.random=dice;clearInterval(summing);sums');check('while they merge nothing is lost',len(sums)>9 and max(sums)-min(sums)<.02*max(sums),[len(sums),min(sums,default=0),max(sums,default=0)])
    left=p.evaluate("(()=>{const p=toys.get(pair[1]);return p&&[p.kind,p.name,p.mix.kind,p.r>.24,materialName(p)]})()");check('a small slime merged with a big maple stays itself',left==[11,'Pip',0,True,'Maple slime'],left)
    run=p.evaluate("(()=>{const m=toys.get(pair[1]).mix,size=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);return [m.way,m.came].map(w=>[size(w.slice(0,3)),size(w.slice(3)),Math.abs(dot(w.slice(0,3),w.slice(3)))]).flat()})()");check('a merge keeps how both lay',all(abs(v-(k%3<2))<.02 for k,v in enumerate(run)),run)
    p.keyboard.press('Control+z');p.wait_for_timeout(300);check('and one step back parts them',p.evaluate("pair.map(id=>toys.get(id)?.mix)")==[0,0])
    ends=p.evaluate("(()=>{const own={...plainPiece,mix:0,layers:[],scheme:-2},a={...own,id:-1,kind:11,tint:0x2040ff,r:.2},b={...own,id:-2,kind:0,tint:0xff3030,r:.2},n={split:0,one:0,swirl:0};for(let i=0;i<400;i++){const [m,dyed]=outcome(a,b,{way:[0,0,1,1,0,0],came:[0,0,1,1,0,0]});n[m.mix?.how==='split'?'split':dyed||coated1(m.mix)?'one':'swirl']++}const flag=[...Array(40)].every(()=>outcome({...a,scheme:0},b,{})[0].mix.how==='split');return [n.split,n.one,n.swirl,flag,blended('#2040ff','#ff3030',.5)]})()")
    mid=[int(ends[4][i:i+2],16) for i in (1,3,5)];check('two become halves or one colour, seldom a swirl',150<ends[0]<250 and 120<ends[1]<230 and ends[2]<60 and ends[3] and mid[1]<min(mid[0],mid[2]),ends)
    dip=p.evaluate("(()=>{const slime={...plainPiece,kind:slimeKind,name:'Pip',r:.2,mix:0},ball={...plainPiece,...sweetBall(sweetTool+1),r:.16},m=married(slime,ball),names=sweets.map((s,n)=>materialName({...plainPiece,kind:sweetBody,mix:sweetMix(n)}));return [m.mix.kind>=sweetFrom,m.mix.much<1,materialName({...slime,...m}).endsWith('chocolate slime'),names.every((n,i)=>n===sweets[i].name)]})()");check('a slime merged with chocolate is dipped in it, and a sweet has its own name',dip==[True]*4,dip)
    pairs=p.evaluate("(()=>{let bad=0;for(let a=0;a<26;a++)for(let b=0;b<26;b++){const [x,y]=[a,b].map((kind,i)=>({...plainPiece,id:i,kind,look:7*a+b,r:.1+.1*i,mix:0})),[who,other]=leading(x,y),m=married(who,other);if((alive(x)||alive(y))&&!alive(who)||a!==b&&m.mix.kind!==other.kind||!(m.r>=.2))bad++}return bad})()");check('any two kinds merge, and the living lead',pairs==0,pairs)
    grown=p.evaluate("(()=>{let p={...plainPiece,kind:11,r:.1,look:4,mix:0};for(let i=0;i<9;i++)p={...p,...married(p,{...plainPiece,kind:i,look:i,r:.12,mix:0,layers:[{...plainLayer}]})};const deep=m=>m?1+Math.max(deep(m.under),deep(m.within)):0;return [deep(p.mix),p.layers.length<=mostLayers,Math.max(...p.layers.map(l=>l.past)),p.mix.under.kind,JSON.stringify(p.mix).length<4200]})()");check('merges lie on each other, six deep',grown==[6,True,6,7,True],grown)
    parts=p.evaluate("(()=>{const pose={way:[0,0,1,1,0,0],came:[0,0,1,1,0,0]},of=(kind,r)=>({...plainPiece,id:kind,kind,r,look:3,mix:0,scheme:-2}),big=of(11,.3),run=r=>Array.from({length:60},()=>outcome(big,of(0,r),pose)[0].mix);return [[.02,.08,.15,.3].map(r=>+married(big,of(0,r),{...pose,how:'split'}).mix.much.toFixed(3)),run(.1).every(m=>m?.how==='split'&&m.much<.05),new Set(run(.3).map(m=>m?.how??'whole')).size>1,leading(of(11,.1),of(0,.4))[0].r,outcome(of(11,.1),of(0,.4),pose)[0].mix.much>.9]})()");check('a merge shows as much as was brought: a speck a speck, equals a half each',parts[0][0]<parts[0][1]<parts[0][2]<parts[0][3]==.5 and parts[0][1]<.03 and parts[1:]==[True,True,.1,True],parts)
    shown=p.evaluate("(()=>{const real=performance.now.bind(performance);let later=0;performance.now=()=>real()+later;const runs=[-2,3].map(scheme=>{let p={...plainPiece,kind:slimeKind,r:.2,look:3,mix:0,scheme},top=0,deep=0;for(let i=0;i<14;i++){const [both]=outcome(p,{...plainPiece,id:9,kind:i%9,look:i,r:.12,mix:0},{way:[0,0,1,1,0,0],came:[0,0,1,1,0,0]}),was=mixOf(p);p={...p,...both};top+=+(mixOf(p)!==was||both.kind!=null);later+=2000;p={...p,...tidied(p)};deep=Math.max(deep,levelsOf(mixOf(p)).length)}return [top,deep<mostMerges,scheme<0||schemeOf(p)===scheme]});performance.now=real;return runs})()");check('fourteen merges on one body: each shows, there is always room, its flag stays',all(r[1] and r[2] for r in shown) and shown[1][0]==14,shown)
    faced=p.evaluate("(async()=>{const [id]=toys.add([{...plainPiece,kind:slimeKind,x:0,y:0,r:.2,mix:0,look:3,still:1}]);await new Promise(d=>setTimeout(d,700));const ways=[[1,0,0],[0,-1,0]].map(w=>water.turned(id,w));toys.drop([id]);return [ways[0][0]>.9,ways[1][1]>.6]})()");check('a slime does not roll: right is right on it, and up is up',faced==[True,True],faced)
    p.evaluate("()=>{toys.drop(toys.all());window.pair=toys.add([{kind:0,x:-.45,y:0,r:.44,ice:-2,mix:0},{kind:1,x:.45,y:0,r:.4,ice:-2,mix:0},{kind:2,x:0,y:.85,r:.1,ice:-2,mix:0}]);window.wide=controls.way.far}");p.wait_for_timeout(500)
    p.mouse.move(*p.evaluate("(()=>{const [a,b]=pair.map(id=>water.locate(id));return [(a[0]+b[0])/2,(a[1]+b[1])/2]})()"));p.mouse.down();p.wait_for_function("toys.size===2",timeout=6000);p.mouse.up();p.wait_for_timeout(2300)
    all1=p.evaluate("[toys.get(pair[0]).r,toys.get(pair[0]).r/toys.get(pair[2]).r,controls.way.far-wide]");both=(.44**3+.4**3)**(1/3)/.1;check('two large ones keep all they were, and the world shrinks about them',all1[0]>.47 and abs(all1[1]/both-1)<.03 and all1[2]>0,(all1,both))
    kept=p.evaluate("(()=>{const wear=n=>Array.from({length:n},()=>({...plainLayer})),of=(kind,n)=>({...plainPiece,kind,r:.2,look:3,mix:0,layers:wear(n)});let q=of(0,3);for(const n of [2,4,1])q={...q,...married(q,of(1,n))};return q.layers.filter(l=>!l.borne).map(l=>l.own)})()");check('a pattern keeps its number, and so its place, whatever is merged on top',kept==[0,1,2],kept)
    # Any number run into each other at once, and every one stays in sight until it is in.
    five="()=>{toys.drop(toys.all());window.pair=toys.add([[0,0,.16],[-.24,.02,.12],[.25,0,.13],[.02,.25,.12],[0,-.25,.11]].map(([x,y,r],i)=>({kind:i%5,x,y,r,ice:-2,mix:0,layers:[]})))}"
    watch="window.runs1={most:0,sums:[],leaps:[],on:1};(()=>{let last={},then=0;const look=now=>{if(!runs1.on)return;const s=runs1,at={};s.most=Math.max(s.most,[...unions.values()].filter(m=>m.done<1).length);s.sums.push(toys.all().reduce((n,i)=>n+toys.get(i).r**3,0));for(const id of toys.all()){const p=water.locate(id);if(!p)continue;at[id]=p;const q=last[id],far=q&&Math.hypot(p[0]-q[0],p[1]-q[1]);if(q&&now-then<40&&far>.4*Math.max(12,q[2])&&far/(now-then)>1.6)s.leaps.push([id,far,q[2],now-then])}last=at;then=now;requestAnimationFrame(look)};requestAnimationFrame(look)})()"
    p.evaluate(five);p.wait_for_timeout(600);p.mouse.move(*p.evaluate("water.locate(pair[0]).slice(0,2)"));p.evaluate(watch);p.mouse.down();p.wait_for_function("toys.size===1",timeout=12000);p.mouse.up();p.wait_for_timeout(400)
    ran=p.evaluate("(()=>{const s=runs1;s.on=0;return [s.most,Math.min(...s.sums)/Math.max(...s.sums),s.leaps]})()");check('several merge at once, with nothing lost and no leaps',ran[0]>1 and ran[1]>.98 and not ran[2],ran)
    p.evaluate(five);p.wait_for_timeout(600);p.mouse.down();p.wait_for_function("[...unions.values()].some(m=>m.done>.3)",timeout=6000);p.mouse.up();p.keyboard.press('Control+z');p.wait_for_timeout(900)
    check('one step back in the middle of it parts them all',p.evaluate("[unions.size,pair.map(id=>+toys.get(id)?.r.toFixed(3)),pair.every(id=>toys.get(id)?.mix===0)]")==[0,[.16,.12,.13,.12,.11],True],p.evaluate("[unions.size,pair.map(id=>toys.get(id)?.r)]"))
    # All the way out a bird may ascend, but no loved one.
    p.evaluate("()=>{toys.drop(toys.all());window.pair=toys.add([1,0].map(loved=>({kind:26,x:.4-.8*loved,y:0,r:.4,name:loved?'Bao':'Pip',loved})));window.dice=Math.random;Math.random=()=>.5;controls.way.know(210);controls.set('scale',210)}")
    p.wait_for_function("ascent.state",timeout=9000);said=p.evaluate("[document.querySelector('#ascent p').innerText.replace(/\\s+/g,' ').toLowerCase(),ascent.state.id===pair[1]]")
    p.evaluate("()=>{Math.random=dice;const real=performance.now.bind(performance);performance.now=()=>real()+13500}");p.wait_for_function("!toys.get(pair[1])",timeout=6000)
    check('a bird ascends for good, a loved one stays',said==['attention! 67 bird pip has decided to be ascending!',True] and p.evaluate("[!!toys.get(pair[0]),shelf.get('ascended').at(-1),document.querySelector('#ascent').hidden]")==[True,'Pip',True],said)
    p.evaluate("()=>{controls.set('scale',0)}");p.mouse.move(500,300);p.mouse.move(520,310);p.wait_for_timeout(600)
    p.click('#tray [title=Stickers]')
    for size in [(390,844),(844,390),(640,900)]:
        p.set_viewport_size(dict(width=size[0],height=size[1]));p.wait_for_timeout(500)
        box=p.evaluate("(()=>{const d=document.querySelector('.stickers').getBoundingClientRect(),s=document.querySelector('.sheet button').getBoundingClientRect();return [d.left>=0,d.right<=innerWidth,d.top>=0,s.bottom<=d.bottom+1,document.documentElement.scrollWidth<=innerWidth]})()");check('the drawer fits %d x %d'%size,all(box),box)
        if os.environ.get('LOOK'):p.screenshot(path=os.environ['LOOK']+'%d.png'%size[0])
    c.close()

with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'),None)
    b=pw.chromium.launch(executable_path=str(exe) if exe else None,args=['--mute-audio']+(['--enable-gpu','--use-angle=metal'] if sys.platform=='darwin' else []))
    resizing(b,url)
    desktop(b,url)
    phone(b,url)
    stickers(b,url)
    b.close()
assert not bad,bad
print('Every gesture passed')

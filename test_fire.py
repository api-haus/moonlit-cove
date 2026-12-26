"""The burn ray and who runs from it: what it lights, how that spreads, how water
puts it out, and that the living leave in time and come back."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1] if len(sys.argv)>1 else 'Moonlit Cove.html').resolve().as_uri()
with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell'),None)
    b=pw.chromium.launch(executable_path=str(exe) if exe else None,args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal'])
    p=b.new_page(viewport=dict(width=1000,height=640));p.set_default_timeout(40000)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    def until(what):
        try:p.wait_for_function(what)
        except Exception:raise AssertionError((what,p.evaluate("[one,two,slime].map(i=>[toys.get(i)?.char,toys.where(i)]).concat([sandbox.fire.out,sandbox.fire.burning,toys.frame().bounds])")))
    p.goto(target);p.click('#action');p.wait_for_function("document.body.classList.contains('playing')")
    # Two of wood that touch, one of steel, one in ice, and a slime between the wood and the rim.
    p.evaluate("""()=>{controls.set('season','none',true);controls.set('screen','1');toys.drop(toys.all());
     const own={...plainPiece,scheme:-2,mix:0,layers:[],still:1,look:7};
     [window.one,window.two,window.steel,window.iced,window.slime]=toys.add([{...own,kind:0,x:.95,y:0,r:.16},{...own,kind:4,x:.68,y:0,r:.13},{...own,kind:10,x:-.8,y:.4,r:.16},{...own,kind:1,x:-.8,y:-.4,r:.16,ice:1},{...own,kind:11,still:0,x:1.36,y:0,r:.2}]);
     window.least=9;setInterval(()=>{if(!sandbox.fire.burning||!toys.get(one))return;const [x,y]=toys.where(one),[u,v]=toys.where(slime);least=Math.min(least,Math.hypot(x-u,y-v)-.36)},50)}""")
    p.wait_for_timeout(900)
    p.evaluate("""()=>{const tools=createGadgets({toys,water:{...water,beam(){}},tell(){},anyKind:()=>0,widen(){},fire:sandbox.fire,upgrades:sandbox.upgrades});
     window.use=(name,id)=>{const [x,y]=toys.where(id);tools[name].down({x,y})};window.rest=()=>Object.values(tools).forEach(t=>t.stop())}""")
    use=lambda tool,on,ms:(p.evaluate(f"use('{tool}',{on})"),p.wait_for_timeout(ms),p.evaluate('rest()'))
    lit=lambda i:p.evaluate(f"sandbox.fire.of(toys.get({i}))")
    use('burn','steel',900)
    assert lit('steel')[2]<0,'steel only glows'
    use('burn','iced',500)
    assert p.evaluate("toys.get(iced).ice")==-2 and p.evaluate("toys.get(iced).char")is None,'ice melts first'
    use('burn','one',1500)
    assert lit('one')[1]>0 and lit('two')is None
    # It creeps on to what it touches, and the slime goes over the rim.
    until("sandbox.fire.of(toys.get(two))?.[3]>.2")
    until("sandbox.fire.out.includes(slime)")
    until("toys.where(slime)[0]>toys.frame().bounds[0]+.15")
    use('hose','one',1300);use('hose','two',1300)
    until("!sandbox.fire.burning")
    char=p.evaluate("toys.get(one)?.char");assert char and 0<char[3]<=1.2 and 0<=char[4]<1,char
    assert p.evaluate('least')>-.12,('the slime was too slow',p.evaluate('least'))
    until("!sandbox.fire.out.length&&toys.where(slime)[0]<toys.frame().bounds[0]-.1")
    # Left alone it burns through, and all of it is one step to take back.
    many=p.evaluate("(window.gone=toys.add([{...plainPiece,kind:15,scheme:-2,mix:0,layers:[],still:1,x:-.1,y:.6,r:.05}])[0],toys.size)")
    p.wait_for_timeout(400);use('burn','gone',900)
    until("!toys.get(gone)");assert p.evaluate('toys.size')==many-1
    p.evaluate('toys.undo()');assert p.evaluate('toys.get(gone)&&!toys.get(gone).char&&toys.size')==many
    # What is worked on turns into something else, in one step to take back.
    p.evaluate("shelf.set('found',[]);window.icy=toys.add([{...plainPiece,kind:5,ice:1,scheme:-2,mix:0,layers:[],still:1,x:-.1,y:-.6,r:.14}])[0]");p.wait_for_timeout(500)
    use('spark','icy',900);assert p.evaluate('toys.get(icy).kind')==5,'too soon'
    p.wait_for_timeout(300);use('spark','icy',2200)
    assert p.evaluate('[toys.get(icy).kind,toys.get(icy).r]')==[9,.14] and 'Geode' in p.evaluate("shelf.get('found')")
    p.evaluate('toys.undo()');assert p.evaluate('toys.get(icy).kind')==5
    # A slime under it stays who it is.
    p.evaluate("window.kept=toys.get(slime).name;toys.change([slime],{hair:-2})");use('spark','slime',300)
    assert p.evaluate('[toys.get(slime).kind,toys.get(slime).hair,toys.get(slime).name===kept]')==[11,10,True]
    # Sprinkles fall on the slime, and once it has taken them in it has grown.
    before=p.evaluate('toys.get(slime).r')
    p.evaluate("water.beam([...toys.where(slime),9])");p.wait_for_timeout(1500);p.evaluate('water.beam()')
    until(f'toys.get(slime).r>{before}')
    assert p.evaluate("lagoon.getContext('webgl2').getError()")==0
    assert not errors,errors
    b.close()
print('PASS fire')

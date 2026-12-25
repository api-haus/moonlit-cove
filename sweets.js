// Milk, chocolate and ice cream: stuff any piece may be made of, or dipped in.
// A mix names one by sweetFrom plus its place here, so new kinds never move them.
// sort: 0 milk, 1 chocolate, 2 ice cream. chips and ripple: how much, and what colour.
const sweetFrom=64,sweetBody=6;
const sweetSorts=['Milk','Chocolate','Ice cream'];
const sweets=[
 ['Milk',0,'#fff6ea'],
 ['Strawberry milk',0,'#ffc2d2',0,'',.2,'#ff86a8'],
 ['Banana milk',0,'#ffe9a0',0,'',.15,'#ffd24f'],
 ['Milk chocolate',1,'#90501f'],
 ['Dark chocolate',1,'#4a220f'],
 ['White chocolate',1,'#fbe6bd'],
 ['Pink chocolate',1,'#f58fae'],
 ['Matcha chocolate',1,'#9dbb45'],
 ['Teal matcha chocolate',1,'#2fae9d'],
 ['Blue matcha chocolate',1,'#4d8fe0'],
 ['Cookie chocolate',1,'#90501f',.6,'#f3dcb0'],
 ['Marbled chocolate',1,'#74401a',0,'',.55,'#fbe6bd'],
 ['Vanilla ice cream',2,'#ffeec2',.25,'#6a4428'],
 ['Chocolate chip ice cream',2,'#fff0d2',.85,'#4c200f'],
 ['Chocolate ice cream',2,'#a0592f',.7,'#401a0c'],
 ['Strawberry ice cream',2,'#ff9db4',.5,'#e0315a',.2,'#ffe3e6'],
 ['Mint chip ice cream',2,'#9fecc8',.85,'#4c200f'],
 ['Pistachio ice cream',2,'#c5d98a',.6,'#7d8f3a'],
 ['Matcha ice cream',2,'#9cbc58',.5,'#fff0d2'],
 ['Blueberry ripple ice cream',2,'#e6d9ff',.35,'#3c3f9e',.4,'#6a4fd0'],
 ['Salted caramel ice cream',2,'#ffdba0',.3,'#8a4b2a',.4,'#d9802a'],
 ['Cookie ice cream',2,'#fdf5ea',.9,'#3d2218'],
 ['Mango ice cream',2,'#ffb93d',.3,'#ff8126',.25,'#ffe08a'],
 ['Taro ice cream',2,'#b99af0',.4,'#fff0f8'],
 ['Bubblegum ice cream',2,'#7fd0ff',.8,'#ff6fae',.3,'#ffb0dc'],
 ['Rainbow sherbet',2,'#ff8fc0',.35,'#fff6c8',.85,'#ffb84a'],
].map(([name,sort,colour,chips=0,chip='',ripple=0,rippled=''])=>({name,sort,colour,chips,chip:chip||colour,ripple,rippled:rippled||colour}));
// What the tray drops: one of a sort, as a ball.
const sweetTool=200,sweetBall=tool=>tool<sweetTool?{kind:tool}:{kind:sweetBody,mix:sweetMix(anySweet(tool-sweetTool))};
// Where a stuff's picture lies in faces.avif.
const faceAt=kind=>kind>=sweetFrom?beadKinds.length+kind-sweetFrom:kind,facesDrawn=beadKinds.length+sweets.length;
const sweetMix=(n,much=1)=>({kind:sweetFrom+n,stone:0,ink:sweets[n].colour,much});
const anySweet=(sort,chance=Math.random())=>{const list=sweets.flatMap((s,n)=>sort==null||s.sort===sort?[n]:[]);return list[Math.floor(chance*list.length)]};

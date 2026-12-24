"""Fetch the public holidays of every country from Nager.Date into days/, one
small file each, and which country each time zone is in. Run once a year:
 python3 days.py [first year] [years]"""
import json,sys,time,datetime
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request,urlopen
first=int(sys.argv[1]) if len(sys.argv)>1 else datetime.date.today().year
years=range(first,first+(int(sys.argv[2]) if len(sys.argv)>2 else 4))
out=Path(__file__).parent/'days';out.mkdir(exist_ok=True)
def ask(path):
    for wait in (1,4,15,0):
        try:
            with urlopen(Request('https://date.nager.at/api/v3/'+path,headers={'User-Agent':'holiday-fetch/1'}),timeout=30) as r:return json.load(r)
        except Exception as e:
            if not wait:raise
            time.sleep(wait)
def country(code):
    made={}
    for year in years:
        days={}
        for d in ask(f'PublicHolidays/{year}/{code}'):
            if 'Public' not in d['types']:continue
            # Month and day, its own name, its English one if that differs, and 1
            # if only some regions keep it.
            row=days.setdefault((d['date'][5:],d['name']),[d['date'][5:],d['localName'],'' if d['name']==d['localName'] else d['name'],1])
            if d['global']:row[3]=0
        made[year]=sorted(days.values())
    (out/f'{code}.json').write_text(json.dumps(made,ensure_ascii=False,separators=(',',':')))
    return code,[len(v) for v in made.values()]
codes=[c['countryCode'] for c in ask('AvailableCountries')]
with ThreadPoolExecutor(4) as pool:found=dict(pool.map(country,codes))
zone=Path('/usr/share/zoneinfo');zone=zone if (zone/'zone.tab').exists() else Path('/etc/zoneinfo')
at={}
for line in (zone/'zone.tab').read_text().splitlines():
    if not line.startswith('#'):
        code,_,name=line.split('\t')[:3];at[name]=code
links=[line.split()[1:3] for line in (zone/'tzdata.zi').read_text().splitlines() if line.startswith('L ')]
# Old names: a browser may still say Europe/Kiev.
for _ in range(3):
    for target,name in links:
        if name not in at and target in at and '/' in name and not name.startswith('Etc/'):at[name]=at[target]
zones={}
for name,code in sorted(at.items()):zones.setdefault(code,[]).append(name)
(out/'zones.json').write_text(json.dumps({'countries':codes,'zones':zones},separators=(',',':')))
print(len(found),'countries',len(at),'zones; none in',[c for c,n in found.items() if not all(n)])

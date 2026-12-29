"""Convert OSM API map.json extracts to an offline, north-up local survey.
Run from repo root: python3 scripts/import-ums-osm.py campus.json edutorium.json
Source URLs are in docs/OSM-UMS.md. Data © OpenStreetMap contributors, ODbL.
"""
import json
import sys
from pathlib import Path

origin = [110.77173655, -7.55797405]  # bbox centre of way 839533953
selected = {
    549903411: 'campus', 343160443: 'field', 1150499897: 'water',
    332095140: 'venue', 104305362: 'river', 332233207: 'main',
    329248408: 'main', 329248415: 'main',
}
buildings = {343158330,343158331,343158709,343159829,343159912,343160264,
             375650292,579797734,590942097,590942098,665270903,665270905,
             665270906,665270907,665270908,665270910,665270964,839533953,
             1082261855,1082261856,1544803407,1544803408}
features = {}
for filename in sys.argv[1:]:
    data=json.loads(Path(filename).read_text())['elements']
    nodes={v['id']:[round((v['lon']-origin[0])*110359,1),round((origin[1]-v['lat'])*110594,1)]
           for v in data if v['type']=='node'}
    for v in data:
        if v['type']!='way': continue
        key=v['id']
        tags=v.get('tags',{})
        points=[nodes[i] for i in v['nodes']]
        kind=selected.get(key,'building' if key in buildings else None)
        if not kind:
            if not tags.get('highway') or tags['highway'] in ('steps','construction'):continue
            kind='street'
        if kind in ('main','street','river'):
            # Retain one extra vertex on each side of the visible area.
            visible=[i for i,(x,y) in enumerate(points)
                     if -560<x<160 and -350<y<176 or -210<x<210 and -1460<y<-1100]
            if not visible:continue
            points=points[max(0,min(visible)-1):max(visible)+2]
        features[key]=dict(id=key,kind=kind,name=tags.get('name',''),points=points)
assert (set(selected)|buildings)<=features.keys()
out=dict(origin=origin,units='m',axes=['east','south'],attribution='© OpenStreetMap contributors · ODbL 1.0',
         features=sorted(features.values(),key=lambda f:f['id']))
Path('src/data/ums-osm.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(features),'ways')

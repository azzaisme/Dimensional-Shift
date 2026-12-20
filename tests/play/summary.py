from pathlib import Path
from statistics import median
import json
results=Path(__file__).parent/'results'
def load(name):
 return [json.loads(line) for line in (results/(name+'.jsonl')).read_text().splitlines()]
def summarize(name,attempts):
 wins=[r for r in attempts if r['outcome']=='win']
 mins=[r['withSlowMo'] for r in wins]
 print(name, len(wins),'of',len(attempts),'wins, in range',sum(25<=m<=40 for m in mins),'median minutes',round(median(mins),2),'range',min(mins),max(mins),'medians for empty and boss time (s)',median(r['emptySec'] for r in wins),median(r['bossSec'] for r in wins),'decisions',median(r['decisions'] for r in wins))
original,matched,more,advanced=map(load,['original','balanced','chapters','progression'])
for title,group in [('Original',original),('Matched',matched),('Starter',matched+more),('Upgraded',advanced),('All final',matched+more+advanced)]:
 summarize(title,group)
for pilot in ('rookie','casual','regular','adept','veteran','expert'):
 summarize(pilot,[r for r in matched+more if r['name']==pilot])

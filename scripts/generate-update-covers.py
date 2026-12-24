"""Generate compact, versioned editorial cover PNGs from public evidence.
Run from the repository root with Node.js, Python 3, Pillow and DejaVu Sans installed.
The output is committed; normal builds do not need Python.
"""
import json
import subprocess
from pathlib import Path
from statistics import median
from PIL import Image, ImageDraw, ImageFont

DATA = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", """
import fs from 'node:fs';
import {selectModelLead,selectDecisionLead} from './src/lib/research-lead-evidence.mjs';
import {selectPrivacyEvidence} from './src/lib/privacy-evidence.mjs';
const read=p=>JSON.parse(fs.readFileSync('public/evidence/'+p));
const o=read('model-capability/v1/overview.json');
const p=selectPrivacyEvidence(read('privacy-anonymization/v1/portfolio-summary.json')).row;
const i=read('inference-efficiency/v1/native-evidence.json');
console.log(JSON.stringify({model:selectModelLead(o).rows.map(r=>[r.overall_quality_score,r.latency_p50_ms/1000]),decision:selectDecisionLead(o).rows.map(r=>r.primary_value),privacy:p.system_leakage_rate,inference:i.comparisons[0].pairs.map(r=>r.slice(0,2))}));
"""], text=True))
OUT=Path("public/images/updates")
OUT.mkdir(parents=True,exist_ok=True)
NAVY="#111e38"; WHITE="#f3f6fc"; MUTED="#a9b9d1"; GRID="#344763"; BLUE="#84aaff"; TEAL="#66d8c6"; ORANGE="#ffc08a"
def font(size,bold=False):
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",size)
def create(title=None):
    im=Image.new("RGB",(640,360),NAVY); d=ImageDraw.Draw(im)
    if title: d.text((32,25),title,font=font(27,True),fill=WHITE)
    return im,d
def write(im,name): im.save(OUT/(name+".png"),optimize=True)
def bar(d,x,y,w,c): d.rounded_rectangle((x,y,x+w,y+15),radius=7,fill=c)

# Matched cohort: use both zero-based axes and actual model measurements.
im,d=create("Quality vs latency")
x0,y0=76,294; x1,y1=602,83
for q in [0,50,100]:
    y=y0-(y0-y1)*q/100
    d.line((x0,y,x1,y),fill=GRID,width=2)
    d.text((30,y-10),str(q),font=font(17),fill=MUTED)
d.line((x0,y0,x0,y1),fill=MUTED,width=2)
d.line((x0,y0,x1,y0),fill=MUTED,width=2)
for t in [0,2,4,6,8]:
    x=x0+(x1-x0)*t/8; d.text((x,307),str(t),anchor="mt",font=font(17),fill=MUTED)
for (q,t),color in zip(DATA["model"],[TEAL,BLUE,BLUE]):
    x=x0+(x1-x0)*t/8;y=y0-(y0-y1)*q/100
    d.ellipse((x-10,y-10,x+10,y+10),fill=color,outline=WHITE,width=2)
d.text((600,333),"Latency (s)",anchor="rd",font=font(18),fill=MUTED)
write(im,"model-capability")

# Run-level system leakage, not a document disclosure rate.
im,d=create("Anonymization benchmark")
d.text((34,97),f'{DATA["privacy"]:.1%}',font=font(92,True),fill=WHITE)
d.text((38,217),"System leakage rate",font=font(26,True),fill=TEAL)
# Redaction-like abstract marks, not example documents or raw PII.
for x,y,w in [(388,107,180),(388,148,142),(388,189,190),(388,230,121)]:
    d.rounded_rectangle((x,y,x+w,y+18),radius=5,fill=GRID)
d.rounded_rectangle((388,189,492,207),radius=5,fill=ORANGE)
d.text((38,305),"Ambiguous PII · measured run",font=font(21),fill=MUTED)
write(im,"privacy-anonymization")

im,d=create("Intent classification")
for idx,(label,v) in enumerate(zip(["Decisio 4B","Korgis 4B","Korgis 9B"],DATA["decision"])):
    y=93+idx*78
    d.text((32,y),label,font=font(24,True),fill=WHITE)
    d.text((606,y),f'{v:.1%}',anchor="ra",font=font(25,True),fill=WHITE)
    bar(d,32,y+35,574,GRID);bar(d,32,y+35,int(574*v),TEAL)
d.text((32,328),"Accuracy · matched configuration samples",font=font(17),fill=MUTED)
write(im,"decision-benchmarks")

im,d=create("Qwen4 decode speed")
# The six P0-1 trial pairs; no extrapolation beyond measured points.
for i,(a,b) in enumerate(DATA["inference"]):
    y=102+i*31
    xa=45+a/25*548; xb=45+b/25*548
    d.line((xa,y,xb,y),fill=GRID,width=4)
    d.ellipse((xa-7,y-7,xa+7,y+7),fill=BLUE)
    d.ellipse((xb-7,y-7,xb+7,y+7),fill=TEAL)
for t in [0,5,10,15,20,25]:
    x=45+t/25*548;d.text((x,290),str(t),anchor="mt",font=font(17),fill=MUTED)
d.ellipse((35,326,47,338),fill=BLUE); d.text((55,323),"Reference",font=font(18),fill=MUTED)
d.ellipse((218,326,230,338),fill=TEAL); d.text((238,323),"Tuned",font=font(18),fill=MUTED)
d.text((604,339),"tok/s",anchor="rd",font=font(18),fill=MUTED)
write(im,"inference-efficiency")

# A conceptual cover for the short note, rather than inventing measurements.
im,d=create("Reversible decisions")
nodes=[(104,180),(318,180),(530,106),(530,254)]
d.line((104,180,318,180,530,106),fill=BLUE,width=9,joint="curve")
d.line((318,180,530,254),fill=TEAL,width=9)
d.arc((120,90,314,271),20,250,fill=MUTED,width=5)
d.polygon([(123,163),(145,151),(145,174)],fill=MUTED)
for x,y in nodes: d.ellipse((x-23,y-23,x+23,y+23),fill=NAVY,outline=WHITE,width=5)
write(im,"reversible-decisions")

# Neutral editorial fallback for new articles until a topic-specific cover is assigned.
im,d=create()
for i,c in enumerate([GRID,BLUE,TEAL]):
    x=162+i*116;y=180-i*44
    d.rounded_rectangle((x-50,y-50,x+50,y+50),radius=15,outline=c,width=6)
    if i<2:d.line((x+50,y,x+66,y-44),fill=MUTED,width=4)
write(im,"editorial-default")

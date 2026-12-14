import html
P={
 'light':dict(bg='#FAFAF7',ink='#1F2430',muted='#5B6270',brick='#E8EEF9',brickS='#3B5BA9',gov='#FDF1DC',govS='#B7791F',rt='#E7F6EE',rtS='#2F855A',conn='#F1EAFB',connS='#6B46C1',port='#C53030',panel='#FFFFFF',line='#C9CED8',amb='#E3F5F6',ambS='#0E7C86'),
 'dark':dict(bg='#14171F',ink='#ECEFF4',muted='#A3ABB9',brick='#1F2A44',brickS='#7FA2F0',gov='#3A2E17',govS='#F0B95A',rt='#17352A',rtS='#68D39C',conn='#2C2142',connS='#B794F4',port='#FC8181',panel='#1B1F29',line='#3A4150',amb='#123238',ambS='#5FD3DC'),
}
F="font-family='Inter, Segoe UI, Helvetica, Arial, sans-serif'"
def t(x,y,s,size,fill,w=400,anchor='middle'):
    return f"<text x='{x}' y='{y}' {F} font-size='{size}' font-weight='{w}' fill='{fill}' text-anchor='{anchor}'>{html.escape(s)}</text>"
def brick(x,y,w,h,label,sub,fill,stroke,c):
    o=f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='10' fill='{fill}' stroke='{stroke}' stroke-width='2.5'/>"
    # studs
    for i in range(2):
        sx=x+w*(0.3+0.4*i)-14
        o+=f"<rect x='{sx}' y='{y-9}' width='28' height='10' rx='3' fill='{fill}' stroke='{stroke}' stroke-width='2.5'/>"
    o+=t(x+w/2,y+h/2-2 if sub else y+h/2+7,label,19,c['ink'],700)
    if sub: o+=t(x+w/2,y+h/2+20,sub,13.5,c['muted'])
    return o
def band(o,c,x,y,w,label,color):
    o.append(f"<rect x='{x}' y='{y}' width='{w}' height='34' rx='17' fill='{c['bg']}' stroke='{color}' stroke-width='2'/>")
    o.append(t(x+w/2,y+23,label,17,color,800))
def diagram(m):
    c=P[m]; W=1200
    K={'brick':(c['brick'],c['brickS']),'gov':(c['gov'],c['govS']),'conn':(c['conn'],c['connS']),'amb':(c['amb'],c['ambS']),'rt':(c['rt'],c['rtS'])}
    o=[]
    o.append(t(W/2,50,"One ambient worker from bricks, in four layers",30,c['ink'],800))
    o.append(t(W/2,82,"Build the bricks once. Swap only the runtime. Connect through contracts.",18,c['muted']))
    bw,bh,gap=208,78,20; x0=(W-(5*bw+4*gap))/2
    def row(r,y):
        xr=x0+(5-len(r))*(bw+gap)/2
        for i,(a,b,k) in enumerate(r):
            fill,st=K[k]; o.append(brick(xr+i*(bw+gap),y,bw,bh,a,b,fill,st,c))
    y=112; band(o,c,W/2-300,y,600,"Connection bricks · how it meets the world · steps 15 to 21",c['connS']); y+=62
    row([("Factory","another industry · 15",'conn'),("Handoff","other workers · 16",'conn'),("Partner","other companies' agents · 17",'conn'),("Autonomy ledger","earned rungs · 18",'conn')],y); y+=bh+26
    row([("Commerce","money · 19",'conn'),("Stop and handover","the client · 20",'conn'),("Outcome contract","the field · 21",'conn')],y); y+=bh+34
    band(o,c,W/2-300,y,600,"Ambient bricks · what Part II added · steps 8 and 9",c['ambS']); y+=62
    row([("Duty registry","standing duties · 8",'amb'),("Event intake","one task per event · 8",'amb'),("Business record","tasks, revisions · 7, 8",'amb'),("Identity","address, keys, budget · 8",'amb'),("Inbox and contact","when, whom, how · 8",'amb')],y); y+=bh+26
    row([("Browser","its own, by contract · 9",'amb'),("Computer","its own sandbox · 9",'amb')],y); y+=bh+34
    band(o,c,W/2-300,y,600,"Core bricks · what the worker is · steps 1 to 7 and 10",c['brickS']); y+=62
    for r in [
     [("Role Contract","and manifest · step 4",'brick'),("Tenant envelope","trusted context · step 4",'brick'),("Output contract","one result shape · step 5",'brick'),("Tools","one registry · step 6",'brick'),("Skills","SKILL.md · step 6",'brick')],
     [("KSoR knows","approved rules · step 7",'gov'),("SSoR tracks","the case file · step 7",'gov'),("DSoR acts","the only door · step 7",'gov'),("authorize()","before every action",'gov'),("Memory","you own it · step 10",'brick')],
     [("Evals and traces","a suite per brick · 2, 11",'brick'),("Observability","every run seen · step 3",'brick')]]:
        row(r,y); y+=bh+26
    yp=y+14
    o.append(f"<line x1='{x0-10}' y1='{yp}' x2='{W-x0+10}' y2='{yp}' stroke='{c['port']}' stroke-width='4' stroke-dasharray='14 8'/>")
    band(o,c,W/2-300,yp-17,600,"The runtime port · swap only the adapter · steps 12 to 14",c['port'])
    y2=yp+46
    row([("Model port","policy, capability, cost · 12",'gov'),("Pi Durable","Durable Objects · any model",'rt'),("Claude Agent SDK","your runtime · Claude",'rt'),("Managed Agents","Claude · hosted",'rt'),("OpenAI Agents SDK","your runtime · any model",'rt')],y2)
    y3=y2+bh+38
    o.append(t(W/2,y3,"Each adapter sleeps and is woken by alarms, schedules and queues kept outside it.",16,c['muted']))
    o.append(t(W/2,y3+26,"The studs are the contract: a versioned Zod schema, a contract test and an eval suite that passes on every adapter.",16,c['muted']))
    ly=y3+66
    items=[(c['conn'],c['connS'],"Connection"),(c['amb'],c['ambS'],"Ambient"),(c['brick'],c['brickS'],"Core"),(c['gov'],c['govS'],"Governs: lives outside the runtime"),(c['rt'],c['rtS'],"Runtime adapter")]
    tw=sum(60+len(l)*8.6 for _,_,l in items)-28; lx=W/2-tw/2
    for f,st,l in items:
        o.append(f"<rect x='{lx}' y='{ly-15}' width='22' height='18' rx='4' fill='{f}' stroke='{st}' stroke-width='2'/>")
        o.append(t(lx+32,ly,l,16,c['ink'],500,'start')); lx+= 60+len(l)*8.6
    H=int(ly+34)
    head=[f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' viewBox='0 0 {W} {H}'>",f"<rect width='100%' height='100%' fill='{c['bg']}'/>"]
    return "\n".join(head+o+["</svg>"])
def hero(m):
    c=P[m]; W,H=1280,640
    o=[f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' viewBox='0 0 {W} {H}'>",f"<rect width='100%' height='100%' fill='{c['bg']}'/>"]
    o.append(t(70,92,"PANAVERSITY · AI-NATIVE FOUNDERS ACADEMY · PART III",17,c['port'],800,'start'))
    o.append(t(70,152,"Build",54,c['ink'],800,'start'))
    o.append(t(70,212,"Composable",54,c['ink'],800,'start'))
    o.append(t(70,272,"AI Workers",54,c['ink'],800,'start'))
    o.append(t(70,318,"Run Anywhere, Connect to Anyone",28,c['muted'],600,'start'))
    tag=["Give every ambient brick a contract you own.","Build the bricks once. Swap only the runtime.","Use it in Claude, ChatGPT and any MCP client.","Connect to workers, partners, people and money.","Prove it with the same reference day."]
    for i,s in enumerate(tag): o.append(t(70,364+i*34,s,21,c['ink'],500,'start'))
    o.append(t(70,560,"For graduates of the Academy Part II · prepares you for PCSF-P",17,c['muted'],400,'start'))
    o.append(t(70,588,"Claude or open runtimes · one Role Contract · one reference day · KSoR knows · SSoR tracks · DSoR acts",15,c['muted'],400,'start'))
    # wall of bricks right side
    bw,bh=160,56; x0=690
    # where people use the worker: AI apps, through one MCP server (messages to people are the Contact brick)
    cl=["Claude","ChatGPT","Any MCP client"]; cw=171
    for i,n in enumerate(cl):
        o.append(f"<rect x='{x0+i*(cw+14)}' y='40' width='{cw}' height='44' rx='22' fill='{c['bg']}' stroke='{c['connS']}' stroke-width='2.5'/>")
        o.append(t(x0+i*(cw+14)+cw/2,68,n,16,c['ink'],700))
    o.append(f"<line x1='{x0-10}' y1='104' x2='{x0+3*bw+70}' y2='104' stroke='{c['connS']}' stroke-width='4' stroke-dasharray='14 8'/>")
    o.append(t(x0+(3*bw+60)/2,126,"universal AI app: MCP, MCP Apps, Agent Skills, Skills over MCP",14,c['connS'],800))
    y=148
    names=[["Partner","Commerce","Autonomy"],["Duties","Identity","Browser"],["Role Contract","Tools","Skills"],["KSoR","SSoR","DSoR door"]]
    for r,row in enumerate(names):
        off=0 if r%2==0 else 30
        for i,n in enumerate(row):
            k='gov' if n in("KSoR","SSoR","DSoR door") else ('conn' if n in("Partner","Commerce","Autonomy") else ('amb' if n in("Duties","Identity","Browser") else 'brick'))
            f,s={'brick':(c['brick'],c['brickS']),'gov':(c['gov'],c['govS']),'conn':(c['conn'],c['connS']),'amb':(c['amb'],c['ambS'])}[k]
            o.append(brick(x0+off+i*(bw+14),y,bw,bh,n,None,f,s,c))
        y+=bh+18
    yp=y+16
    o.append(f"<line x1='{x0-10}' y1='{yp}' x2='{x0+3*bw+70}' y2='{yp}' stroke='{c['port']}' stroke-width='4' stroke-dasharray='14 8'/>")
    o.append(t(x0+ (3*bw+60)/2,yp-10,"runtime port",15,c['port'],800))
    y2=yp+30
    rts=[("Claude","Managed Agents"),("Claude","Agent SDK"),("Pi Durable","on Cloudflare"),("OpenAI","Agents SDK")]
    rw=128
    for i,(n1,n2) in enumerate(rts):
        o.append(f"<rect x='{x0+i*(rw+10)}' y='{y2}' width='{rw}' height='58' rx='10' fill='{c['rt']}' stroke='{c['rtS']}' stroke-width='2.5'/>")
        o.append(t(x0+i*(rw+10)+rw/2,y2+25,n1,15,c['ink'],800))
        o.append(t(x0+i*(rw+10)+rw/2,y2+45,n2,13,c['ink'],600))
    o.append(t(x0+ (4*rw+30)/2,y2+86,"swap one, keep the rest",15,c['muted'],500))
    o.append("</svg>"); return "\n".join(o)
import sys
out=sys.argv[1]
for m in ('light','dark'):
    open(f"{out}/diagram-worker-bricks-{m}.svg","w").write(diagram(m))
    open(f"{out}/hero-{m}.svg","w").write(hero(m))

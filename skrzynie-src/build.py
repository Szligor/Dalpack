import base64,json,re,os,sys
H=os.path.dirname(os.path.abspath(__file__))
def rd(n): return open(os.path.join(H,n),encoding='utf-8').read()
fonts=json.load(open(os.path.join(H,'fonts','fonts.json')))
ff=[]
for fam,w,sub,fn,ur,size in fonts:
    b=base64.b64encode(open(os.path.join(H,'fonts',fn),'rb').read()).decode()
    ff.append("@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}"%(fam,w,b,ur))
fontcss='\n'.join(ff)
base=rd('base.css'); app=rd('app.css')
# --- capture CSS: light only, :root -> .cap
def blocks(css):
    out=[];i=0;n=len(css)
    while i<n:
        j=css.find('{',i)
        if j<0: out.append(('',css[i:],None)); break
        sel=css[i:j]; depth=1;k=j+1
        while depth and k<n:
            if css[k]=='{': depth+=1
            elif css[k]=='}': depth-=1
            k+=1
        out.append((sel,css[j+1:k-1],css[i:k])); i=k
    return out
def light(css):
    res=[]
    for sel,body,whole in blocks(css):
        if whole is None: continue
        s=sel.strip()
        if s.startswith('@media') and ('prefers-color-scheme' in s or 'print' in s or 'min-width' in s): continue
        if 'data-theme="dark"' in s: continue
        if s.startswith('/*'):
            # comment glued in front of the selector
            s=re.sub(r'/\*.*?\*/','',s,flags=re.S).strip()
            if 'data-theme="dark"' in s: continue
            if s.startswith('@media') and ('prefers-color-scheme' in s or 'print' in s or 'min-width' in s): continue
        res.append(s+'{'+body+'}')
    out='\n'.join(res)
    out=re.sub(r':root\[data-theme="light"\]','.cap',out)
    out=out.replace(':root','.cap')
    return out
cap=light(base+'\n'+app)+"\n.cap{font-family:var(--f-body);color:var(--ink);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;background:#fff}\n.cap .ck-tabs,.cap .bar,.cap .toast{display:none}"
assert 'data-theme="dark"' not in cap and 'prefers-color-scheme' not in cap
engA=rd('engA.js'); engB=rd('engB.js'); js=rd('app.js')
for nm,code in (('engA',engA),('engB',engB),('app',js)):
    assert '</script' not in code, nm
VERSION=sys.argv[1] if len(sys.argv)>1 else 'dev'
html='''<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Skrzynie DAL-PACK</title>
<meta name="description" content="Plany budowy skrzyń DAL-PACK: wymiary, ramy, rozkrój płyt, cięcie desek i krawędziaków.">
<meta name="theme-color" content="#F1F3F0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121412" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Skrzynie">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<style id="fonts">
'''+fontcss+'''
</style>
<style>
'''+base+'\n'+app+'''
</style>
<script type="text/plain" id="capcss">'''+cap+'''</script>
</head>
<body>
<main class="wrap"><div id="app"></div></main>
<nav class="bar" id="bar" hidden></nav>
<div id="print"></div>
<script>
'''+engA+'''
</script>
<script>
'''+engB+'''
</script>
<script>
window.APP_VERSION='''+json.dumps(VERSION)+''';
'''+js+'''
</script>
</body>
</html>
'''
OUT=os.path.join(H,'..','skrzynie','index.html')
open(OUT,'w',encoding='utf-8').write(html)
print('index.html',len(html.encode()),'bytes; cap css',len(cap))

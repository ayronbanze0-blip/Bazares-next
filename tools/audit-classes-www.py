import re,os,glob
N='/home/claude/next/sokofy-next'; W='/home/claude/www/www'
rd=lambda p: open(p,encoding='utf-8',errors='ignore').read() if os.path.exists(p) else ''
css_n=re.sub(r'/\*.*?\*/','',''.join(rd(f) for f in glob.glob(N+'/app/**/*.css',recursive=True)),flags=re.S)
n_def=set(re.findall(r'\.([a-zA-Z_][\w-]*)',css_n))
src=''.join(rd(f) for f in glob.glob(N+'/app/**/*.js*',recursive=True)+glob.glob(N+'/components/**/*.jsx',recursive=True))
base=set(re.findall(r'\.([a-zA-Z_][\w-]*)',re.sub(r'/\*.*?\*/','',rd(W+'/css/style.css')+rd(W+'/css/home-identity.css')+rd(W+'/css/hero-landing.css'),flags=re.S)))
print('pagina | classes-so-na-pagina | sem CSS no Next | dessas, usadas no JSX do Next')
for f in sorted(glob.glob(W+'/*.html')):
    s=rd(f); st=''.join(re.findall(r'<style[^>]*>(.*?)</style>',s,flags=re.S))
    if not st: continue
    cls=set(re.findall(r'\.([a-zA-Z_][\w-]*)',re.sub(r'/\*.*?\*/','',st,flags=re.S)))-base
    miss=[c for c in cls if c not in n_def]
    used=[c for c in miss if re.search(r'(?<![\w-])'+re.escape(c)+r'(?![\w-])',src)]
    if miss: print(os.path.basename(f),len(cls),len(miss),len(used),used[:6])

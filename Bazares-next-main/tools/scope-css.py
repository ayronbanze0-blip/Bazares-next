import re,sys
def scope(css,pref):
    css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
    out=[];i=0;n=len(css)
    def block(i):  # devolve (conteudo, novo_i) até ao } correspondente
        d=1;j=i
        while j<n and d:
            d+= (css[j]=='{') - (css[j]=='}'); j+=1
        return css[i:j-1],j
    while i<n:
        k=css.find('{',i)
        if k<0: break
        head=css[i:k].strip(); body,j=block(k+1)
        if head.startswith('@media') or head.startswith('@supports'):
            out.append(head+'{'+scope(body,pref)+'}')
        elif head.startswith('@'):
            out.append(head+'{'+body+'}')
        else:
            sels=[]
            for s in head.split(','):
                s=s.strip()
                m=re.match(r'^((?:html|body|:root)(?:\[[^\]]*\]|\.[\w-]+|:[\w-]+(?:\([^)]*\))?)*)\s*(.*)$',s)
                if s=='*' or s.startswith('*,'): sels.append(pref+' *')
                elif m and m.group(1):
                    lead,rest=m.group(1),m.group(2)
                    if lead in('html','body',':root') and not rest: sels.append(pref)
                    else: sels.append((lead+' ' if lead not in('html','body',':root') or rest else '')+pref+((' '+rest) if rest else ''))
                else: sels.append(pref+' '+s)
            out.append(','.join(sels)+'{'+body+'}')
        i=j
    return '\n'.join(out)
if __name__=='__main__':
    print(scope(open(sys.argv[1]).read(),sys.argv[2]))

import re,html,sys
def main_links(s):
    a=s.find("class=\"page-content\""); b=s.find("</main>",a)
    s=s[a:b]
    out=[]
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>',s,re.S):
        h=html.unescape(m.group(1)).strip(); t=re.sub(r'<[^>]+>','',m.group(2))
        t=re.sub(r'\s+',' ',html.unescape(t)).strip()
        out.append((t,h))
    return out
if __name__=='__main__':
    for f in sys.argv[1:]:
        print('==',f)
        for t,h in main_links(open(f,encoding='utf-8',errors='ignore').read()):
            print('  ',t[:90],'|',h)

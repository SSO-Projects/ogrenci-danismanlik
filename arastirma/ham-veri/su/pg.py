import re,html,sys,subprocess
url=sys.argv[1]; kw=sys.argv[2:] 
s=subprocess.run(['curl','-sL','-m','40','-A','Mozilla/5.0',url],capture_output=True).stdout.decode('utf-8','ignore')
t=re.search(r'<title>(.*?)</title>',s,re.S); print('TITLE:',html.unescape(t.group(1)).strip() if t else None)
# main content area: try to cut from 'Dosyalar' or page heading
seen=set()
for m in re.finditer(r'href="([^"]+)"[^>]*>(.*?)</a>',s,re.S):
    h,txt=html.unescape(m.group(1)),html.unescape(re.sub('<[^>]+>','',m.group(2))).strip()
    if any(k in h.lower() for k in ['upload','.pdf','.doc','drive.google','docs.google','/sayfa/','/icerik/']) and (h not in seen):
        seen.add(h)
        if not kw or any(k.lower() in (txt+h).lower() for k in kw): print(' -',txt[:100],'|',h)
txt=re.sub(r'<script.*?</script>|<style.*?</style>','',s,flags=re.S)
txt=re.sub('<[^>]+>','\n',txt); txt=re.sub(r'\n\s*\n+','\n',html.unescape(txt))
open('/private/tmp/claude-501/-Users-yerdekalmazer/ed2d89e6-368f-4894-a31d-2734e2080a2a/scratchpad/su/last.txt','w').write(txt)

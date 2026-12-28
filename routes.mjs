// Regenerate static entry points after editing index.html or the route lists.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const js=readFileSync('js/main.js','utf8');
const html=readFileSync('index.html','utf8');
const countries=[...js.split('const countries = {')[1].split('};')[0].matchAll(/'?([a-z-]+)'?:'/g)].map(m=>m[1]);
const topics=js.split('const slugs = [')[1].split(']')[0].replaceAll("'","").split(',');
for(const code of ['',...countries]){
  for(const topic of ['','countries',...topics]){
    const dir=[code,topic].filter(Boolean).join('/');
    if(!dir)continue;
    mkdirSync(dir,{recursive:true});
    writeFileSync(dir+'/index.html',html);
  }
}

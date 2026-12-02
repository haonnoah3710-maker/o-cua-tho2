import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {existsSync} from 'node:fs';
import {mkdtemp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'docs');
// The ready-to-upload archive keeps audio once, in docs/. A rebuild preserves it.
const mediaSource=existsSync(path.join(root,'pages/media'))?path.join(root,'pages/media'):path.join(output,'assets/music');
const mediaStaging=await mkdtemp(path.join(os.tmpdir(),'burrow-pages-media-'));
await cp(mediaSource,path.join(mediaStaging,'music'),{recursive:true});
await rm(output, {recursive: true, force: true});
await cp(path.join(root, 'public'), output, {recursive: true});

function replaceOnce(text, before, after) {
  if (!text.includes(before)) throw Error('Source changed; cannot apply Pages conversion: ' + before.slice(0, 80));
  return text.replace(before, after);
}
const baseScript = relative => `<script data-pages-base>const pagesBase=document.createElement('base');pagesBase.href=new URL(${JSON.stringify(relative)},location.href);document.head.append(pagesBase);</script>`;
const fallbackScript = `<script data-pages-base>const parts=location.pathname.split('/'),at=parts.findIndex(x=>['char','world','characters','worlds','gallery','share','feedback','requests','favorites','studio'].includes(x));const pagesBase=document.createElement('base');pagesBase.href=at>=0?parts.slice(0,at).join('/')+'/':new URL('./',location.href).href;document.head.append(pagesBase);</script>`;
function relativeAttributes(text) {
  return text.replace(/\b(href|src|poster|data-film-src)=(["'])\/\2/g, '$1=$2./$2')
    .replace(/\b(href|src|poster|data-film-src)=(["'])\/(?!\/)/g, '$1=$2');
}
function html(text, relative) {
  text = relativeAttributes(text);
  text = text.replace('<head>', '<head>\n  ' + (relative === null ? fallbackScript : baseScript(relative)));
  text = text.replace(/(<script defer src="assets\/catalog\.js)/, '<script defer src="assets/pages.js?v=20261202-pages1"></script>$1');
  return text;
}
async function visit(directory) {
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    const file=path.join(directory,entry.name);
    if (entry.isDirectory()) { await visit(file); continue; }
    if (entry.name.endsWith('.html')) {
      const depth=path.relative(output,path.dirname(file)).split(path.sep).filter(Boolean).length;
      await writeFile(file,html(await readFile(file,'utf8'),depth?'../'.repeat(depth):'./'));
    } else if (entry.name.endsWith('.js') && entry.name !== 'catalog.js') {
      let text=relativeAttributes(await readFile(file,'utf8')).replace(/(["'`])\/assets\//g,'$1assets/');
      if (entry.name==='core.js') {
        const from=text.indexOf('  const mediaUrl='),to=text.indexOf('  const imageSource=',from);
        if (from<0||to<0) throw Error('Cannot locate media URL function');
        text=text.slice(0,from)+`  const mediaUrl=(v,assets={})=>{\n    const mapped=assets[v];if(mapped){const safe=safeUrl(mapped,true);return /^\\/?assets\\//.test(safe)?root.BurrowPages.url(safe):safe}\n    const id=driveId(v);if(id)return root.BurrowPages.driveImage(id);\n    const safe=safeUrl(v,true);return /^\\/?assets\\//.test(safe)?root.BurrowPages.url(safe):safe;\n  };\n`+text.slice(to);
      }
      if (entry.name==='app.js') {
        text=replaceOnce(text,'const B=window.BURROW_BOOT,C=window.BurrowCore,','const P=window.BurrowPages;\nconst B=window.BURROW_BOOT,C=window.BurrowCore,');
        text=replaceOnce(text,"function driveImage(s){const id=C.driveId(s);return id?(location.protocol==='file:'||window.BURROW_PREVIEW?B.originalSite:'')+'/image/'+encodeURIComponent(id):''}","function driveImage(s){const id=C.driveId(s);return id?P.driveImage(id):''}");
        text=replaceOnce(text,"new URL(a.href,location.href).pathname===current","P.path(new URL(a.href,location.href).pathname)===P.path(current)");
        text=text.replace(/const ROUTES=({[^;\n]+});/, 'const ROUTES=Object.fromEntries(Object.entries($1).map(([key,value])=>[key,P.url(value)]));');
        text=replaceOnce(text,"p.replace(/\\/+$/,'')","P.path(p).replace(/\\/+$/,'')");
        text=replaceOnce(text,"ROUTES[k].replace(/\\/+$/,'')","P.path(ROUTES[k]).replace(/\\/+$/,'')");
        text=replaceOnce(text,"function entityHref(k,r){return '/'+(k==='worlds'?'world':'char')+'/'+encodeURIComponent(entitySlug(r))+'/'}","function entityHref(k,r){return P.url('/'+(k==='worlds'?'world':'char')+'/'+encodeURIComponent(entitySlug(r))+'/')}");
        // Only browser route parsing changes; Firebase paths remain byte-for-byte intact.
        text=text.replaceAll('new URL(href,location.href)','new URL(P.url(href),document.baseURI)');
        text=text.replaceAll('href="${href}"','href="${P.url(href)}"');
        text=replaceOnce(text,"const path=url.pathname.replace(","const path=P.path(url.pathname).replace(");
        text=replaceOnce(text,"const studioPath=url.pathname.replace(","const studioPath=P.path(url.pathname).replace(");
        text=replaceOnce(text,"const match=url.pathname.match(","const match=P.path(url.pathname).match(");
        text=replaceOnce(text,":location.pathname).replace(/\\/index\\.html$/,'/');",":P.path(location.pathname)).replace(/\\/index\\.html$/,'/');");
        text=replaceOnce(text,"location.href=href;return Promise.resolve(false)","location.href=P.url(href);return Promise.resolve(false)");
        text=replaceOnce(text,'function navigate(options={}){',"function navigate(options={}){\n const skip=document.querySelector('.skip-link');if(skip)skip.href=location.pathname+location.search+'#main';");
        // Use the packaged music, including music added after the original ZIP.
        const from=text.indexOf('function musicSource(r){'),to=text.indexOf('function musicStartChoice()',from);
        if(from<0||to<0)throw Error('Cannot locate music source function');
        text=text.slice(0,from)+'function musicSource(r){return P.musicSource(r)}\n'+text.slice(to);
      }
      await writeFile(file,text);
    }
  }
}
await visit(output);
let musicMap={};try{musicMap=JSON.parse(await readFile(path.join(root,'pages/music-map.json'),'utf8'))}catch{}
const runtime=(await readFile(path.join(root,'pages/pages-runtime.js'),'utf8')).replace('__MUSIC_FILES__',JSON.stringify(musicMap));
await writeFile(path.join(output,'assets/pages.js'),runtime);
await mkdir(path.join(output,'assets/music'),{recursive:true});
await cp(path.join(mediaStaging,'music'),path.join(output,'assets/music'),{recursive:true});
await cp(path.join(root,'licenses'),path.join(output,'licenses'),{recursive:true});
await writeFile(path.join(output,'.nojekyll'),'');
await writeFile(path.join(output,'404.html'),html(await readFile(path.join(root,'public/index.html'),'utf8'),null));
await rm(mediaStaging,{recursive:true,force:true});
console.log('GitHub Pages ready in docs/. Firebase configuration and both CMS sources are preserved.');

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const serverDirectory=path.dirname(fileURLToPath(import.meta.url));
function indexFile(folder){
 try{
  const names=['index.html',...fs.readdirSync(folder).filter(name=>/^index(?:-\d+|\s?\(\d+\))\.html$/i.test(name)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))];
  return names.map(name=>path.join(folder,name)).find(file=>fs.existsSync(file)&&fs.statSync(file).isFile());
 }catch{return undefined}
}
export function webRoot(directory=serverDirectory){
 const candidates=['public','.','dist'].map(name=>path.resolve(directory,name));
 return candidates.find(folder=>indexFile(folder))||candidates[0];
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp4':'video/mp4'};
// Only public Google Drive media IDs are accepted. This is not an arbitrary URL proxy.
export function createHandler(directory=serverDirectory){
 const root=webRoot(directory),flat=root===path.resolve(directory);
 return async function handle(req,res){
 try{
  const u=new URL(req.url,'http://localhost');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  const media=u.pathname.match(/^\/(image|audio)\/([A-Za-z0-9_-]{10,150})$/);
  if(media){
   const [,kind,id]=media;
   const width=u.searchParams.get('mobile')==='1'&&u.searchParams.get('w')==='640'?640:1600;
   const dest=kind==='image'?`https://drive.google.com/thumbnail?id=${id}&sz=w${width}`:`https://drive.google.com/uc?export=download&id=${id}`;
   const headers={};if(req.headers.range)headers.Range=req.headers.range;
   const upstream=await fetch(dest,{headers,redirect:'follow',signal:AbortSignal.timeout(25000)});
   const type=upstream.headers.get('content-type')||'';
   if(!upstream.ok||!(kind==='image'?type.startsWith('image/'):type.startsWith('audio/')||type.startsWith('video/')||type.includes('octet-stream'))){res.writeHead(502,{'Content-Type':'text/plain; charset=utf-8'});res.end('Media chưa mở được. Kiểm tra quyền chia sẻ hoặc dùng link âm thanh/ảnh trực tiếp.');return;}
   const out={'Content-Type':type,'Cache-Control':'public,max-age=3600','X-Content-Type-Options':'nosniff'};
   for(const key of ['content-length','content-range','accept-ranges'])if(upstream.headers.has(key))out[key]=upstream.headers.get(key);
   res.writeHead(upstream.status,out);if(req.method==='HEAD'){res.end();return;}
   const reader=upstream.body.getReader();res.on('close',()=>reader.cancel().catch(()=>{}));
   while(true){const {done,value}=await reader.read();if(done)break;if(!res.write(Buffer.from(value)))await new Promise(resolve=>res.once('drain',resolve));}res.end();return;
  }
  let decoded;try{decoded=decodeURIComponent(u.pathname)}catch{res.writeHead(400);res.end();return;}
  // A flat GGAI project also contains server/config files: only expose web paths.
  if(flat&&!/^\/(?:$|index(?:-\d+|\s?\(\d+\))?\.html$|assets\/|(?:characters|worlds|gallery|favorites|share|feedback|requests|studio)(?:\/|$)|(?:char|world)\/)/.test(decoded)){res.writeHead(404);res.end('Not found');return;}
  let file=path.resolve(root,'.'+decoded);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  if(!fs.existsSync(file)&&decoded.startsWith('/assets/'))for(const folder of ['public','dist','.']){const candidate=path.resolve(directory,folder,'.'+decoded),base=path.resolve(directory,folder);if(candidate.startsWith(base+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){file=candidate;break}}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=indexFile(file)||path.join(file,'index.html');
  else if(!path.extname(file))file=indexFile(root)||path.join(root,'index.html');
  else if(!fs.existsSync(file)&&path.basename(file)==='index.html')file=indexFile(path.dirname(file))||file;
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
  const type=mime[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(file).size,'Cache-Control':file.endsWith('.html')?'no-cache':file.includes('/img/')||file.includes('/fonts/')?'public,max-age=31536000,immutable':'public,max-age=300','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
  if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch(err){if(!res.headersSent)res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});res.end('Không mở được trang này.');}
 };
}
export const handle=createHandler();
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const pi=process.argv.indexOf('--port'),port=Number(process.env.PORT||(pi>=0?process.argv[pi+1]:5173));
 http.createServer(handle).listen(port,'0.0.0.0',()=>console.log(`Ổ của Thỏ ready on port ${port}`));
}

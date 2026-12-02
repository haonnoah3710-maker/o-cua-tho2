import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'docs');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg','.woff2':'font/woff2','.ttf':'font/ttf'};
export function pagesHandler(req,res){
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
    const u=new URL(req.url,'http://localhost');
    const route=u.pathname.replace(/^\/preview-repo(?=\/|$)/,'');
    let file=path.resolve(root,'.'+decodeURIComponent(route));
    if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory()){
      if(!u.pathname.endsWith('/')){res.writeHead(301,{Location:u.pathname+'/'+u.search});return res.end()}
      file=path.join(file,'index.html');
    }
    let status=200;
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()){file=path.join(root,'404.html');status=404}
    const size=fs.statSync(file).size,headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Accept-Ranges':'bytes'};
    let start=0,end=size-1;const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if(range&&status===200){start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),size-1):size-1;if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`}
    headers['Content-Length']=end-start+1;res.writeHead(status,headers);
    if(req.method==='HEAD')res.end();else fs.createReadStream(file,{start,end}).pipe(res);
  }catch{res.writeHead(500);res.end('Preview error')}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const pi=process.argv.indexOf('--port'),port=Number(process.env.PORT||(pi<0?5173:process.argv[pi+1]));
  http.createServer(pagesHandler).listen(port,'0.0.0.0',()=>console.log('Pages preview on '+port));
}

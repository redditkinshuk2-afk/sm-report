import { get, put } from '@vercel/blob'
import { timingSafeEqual, createHash } from 'node:crypto'
const digest = s => createHash('sha256').update(s).digest()
const path = 'groweasy/reports.json'
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const send=(code,obj)=>res.status(code).json(obj)
  if(!['POST','GET'].includes(req.method))return send(405,{})
  const {VIEW_PASSWORD:view,SYNC_TOKEN:sync,BLOB_READ_WRITE_TOKEN:blob}=process.env
  if(!blob||!view||view.length<16||!sync||sync.length<32||sync===view)return send(503,{})
  const writing=req.method==='POST'
  if(!timingSafeEqual(digest(req.headers.authorization||''),digest('Bearer '+(writing?sync:view))))return send(401,{})
  try {
    if(writing){
      const data=req.body
      if(!Array.isArray(data)||!data.length||!data.every(d=>/^\d{4}-\d\d-\d\d$/.test(d.date)&&Array.isArray(d.statuses)&&d.statuses.length===8&&Array.isArray(d.rows)&&d.rows.every(r=>Array.isArray(r)&&r.length===12)))return send(400,{})
      await put(path,JSON.stringify(data),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'})
      return send(200,{saved:data[0].date})
    }
    const file=await get(path,{access:'private',useCache:false})
    if(!file)return send(200,[])
    return send(200,await new Response(file.stream).json())
  }catch{return send(502,{})}
}
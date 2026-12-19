export default {
 async fetch(req, env) {
   const url = new URL(req.url);
   if (/^\/(christian|proof|private-consultation|index)(\.html)?\/?$/.test(url.pathname))
     return Response.redirect(url.origin+'/',302);
   if (url.pathname !== '/contact') return env.ASSETS.fetch(req);
   const result = status => Response.json({sent:status===200},{status,headers:{'Cache-Control':'no-store'}});
   if(req.method!=='POST') return result(405);
   if(req.headers.get('origin')!==url.origin || !req.headers.get('content-type')?.startsWith('application/json'))return result(403);
   if(!req.headers.has('content-length') || Number(req.headers.get('content-length'))>24000)return result(413);
   try {
     if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return result(429);
     const data=await req.json().catch(()=>null);
     if(!data||data.website||!['name','email','message'].every(k=>typeof data[k]==='string'&&data[k].trim()))return result(400);
     const [name,email,message]=[data.name,data.email,data.message].map(x=>x.trim());
     if(name.length>100||email.length>254||message.length>3000||/[\r\n]/.test(name)||! /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(email))return result(400);
     const response=await env.EMAIL.send({
       from:'contact@forms.acousticorange.com',to:'christian@acousticorange.com',replyTo:email,
       subject:'Acoustic Orange website inquiry',text:name+' <'+email+'>\n\n'+message
     });
     return result(response?.messageId?200:502);
   } catch {return result(503)}
 }
};

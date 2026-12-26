import mongoose from "mongoose";
if (process.env.VERCEL_ENV === "production") {
 try {
 const env=process.env;
 if(!env.GROQ_API_KEY || !env.CLOUDFLARE_AI_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID || !(env.CRON_SECRET?.length>=32)) throw Error("missing configuration");
 await mongoose.connect(env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
 const db=mongoose.connection.db;
 const settings=db.collection("editor_config");
 const cfg=await settings.findOne({_id:"blog"});
 if(!cfg?.freeConfirmed || !cfg.times?.length || !cfg.feeds?.length) throw Error("check settings");
 if(!cfg.enabled || cfg.automatic){
 const change=await settings.updateOne({_id:"blog",revision:cfg.revision,freeConfirmed:true},{$set:{enabled:true,automatic:false,since:cfg.since||Date.now()},$inc:{revision:1}});
 if(!change.matchedCount)throw Error("settings changed");
 }
 const current=await settings.findOne({_id:"blog"});
 console.log("Editor activation",JSON.stringify({enabled:current.enabled,automatic:current.automatic,times:current.times,feeds:current.feeds.length,drafts:await db.collection("blogposts").countDocuments({published:false}),today:await db.collection("blogposts").countDocuments({autoSlot:/^2026-12-26@/})}));
 } catch(e){console.error("Activation failed",e.name,e.code);process.exitCode=1}finally{await mongoose.disconnect()}
}

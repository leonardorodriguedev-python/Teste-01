import { db } from "@/db/client";
import { decide } from "@/integrations/openai/conversation";
import { sendApiMessage } from "@/integrations/instagram/api";
import { finishJob, claimJob, recoverJobs } from "./jobs";
import { optOut } from "@/features/leads/service";
recoverJobs(); console.log(JSON.stringify({level:"info",event:"worker_started"}));
async function tick(){const paused=db().prepare("SELECT value FROM settings WHERE key='paused'").get();if(paused)return;const job=claimJob();if(!job)return;try{const payload=JSON.parse(job.payload_json) as {leadId:number};if(job.type==='decide_reply'){const decision=await decide(payload.leadId);if(decision.intent==='opt_out'){optOut(payload.leadId);}else if(decision.action!=="wait"&&decision.action!=="escalate")await sendApiMessage(payload.leadId,decision.reply,`job:${job.id}`);}finishJob(job.id);}catch(error){finishJob(job.id,error);}}
const timer=setInterval(()=>void tick(),1000);process.on("SIGTERM",()=>{clearInterval(timer);process.exit(0);});

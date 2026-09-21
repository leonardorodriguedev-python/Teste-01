import { db } from "@/db/client";
import { getEnv } from "@/lib/config";
export async function sendApiMessage(leadId:number,text:string,key:string,fetcher:typeof fetch=fetch):Promise<void>{
 const lead=db().prepare("SELECT meta_user_id,channel_state,do_not_contact FROM leads WHERE id=?").get(leadId) as {meta_user_id:string|null,channel_state:string,do_not_contact:number}|undefined;
 if(!lead||lead.do_not_contact||!['api_eligible','api_active'].includes(lead.channel_state)||!lead.meta_user_id)throw new Error("Recipient is not API eligible");
 const last=db().prepare("SELECT created_at FROM messages WHERE lead_id=? AND direction='inbound' ORDER BY id DESC LIMIT 1").get(leadId) as {created_at:string}|undefined; if(!last||Date.now()-Date.parse(last.created_at)>24*3600_000){db().prepare("UPDATE leads SET channel_state='api_window_closed' WHERE id=?").run(leadId);throw new Error("Messaging window expired");}
 const env=getEnv(); if(!env.INSTAGRAM_PAGE_ACCESS_TOKEN||!env.INSTAGRAM_BUSINESS_ACCOUNT_ID)throw new Error("Meta API credentials missing");
 const response=await fetcher(`https://graph.instagram.com/v23.0/${env.INSTAGRAM_BUSINESS_ACCOUNT_ID}/messages`,{method:'POST',headers:{Authorization:`Bearer ${env.INSTAGRAM_PAGE_ACCESS_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({recipient:{id:lead.meta_user_id},message:{text}})}); if(!response.ok)throw new Error(`Meta API error ${response.status}`);
 db().transaction(()=>{db().prepare("INSERT OR IGNORE INTO messages(lead_id,direction,channel,body,idempotency_key,status,created_at) VALUES(?,'outbound','instagram_api',?,?,'sent',?)").run(leadId,text,key,new Date().toISOString());db().prepare("UPDATE leads SET channel_state='api_active' WHERE id=?").run(leadId);})();
}

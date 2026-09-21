import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/db/client";
import { enqueue } from "@/worker/jobs";

export function verifyMetaSignature(raw:Buffer,signature:string|null,secret:string):boolean { if(!signature?.startsWith("sha256=")) return false; const expected=`sha256=${createHmac("sha256",secret).update(raw).digest("hex")}`; return expected.length===signature.length&&timingSafeEqual(Buffer.from(expected),Buffer.from(signature)); }
type Inbound={externalId:string;senderId:string;text:string;timestamp?:number};
export function processInbound(input:Inbound):"processed"|"duplicate"|"unmatched" {
  const now=new Date().toISOString(); const inserted=db().prepare("INSERT OR IGNORE INTO webhook_events(external_id,payload_json,processed_at) VALUES(?,?,?)").run(input.externalId,JSON.stringify(input),now); if(!inserted.changes)return "duplicate";
  const lead=db().prepare("SELECT id,do_not_contact FROM leads WHERE meta_user_id=?").get(input.senderId) as {id:number,do_not_contact:number}|undefined; if(!lead)return "unmatched";
  if(lead.do_not_contact)return "processed";
  db().transaction(()=>{ db().prepare("INSERT OR IGNORE INTO messages(lead_id,external_id,direction,channel,body,idempotency_key,status,created_at) VALUES(?,?,'inbound','instagram_api',?,?,'received',?)").run(lead.id,input.externalId,input.text,`webhook:${input.externalId}`,now); db().prepare("UPDATE leads SET pipeline_state='replied',channel_state='api_eligible',updated_at=? WHERE id=?").run(now,lead.id); enqueue("decide_reply",{leadId:lead.id},`decide:${input.externalId}`); })(); return "processed";
}

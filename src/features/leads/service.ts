import { db } from "@/db/client";
export type Funnel = "customer" | "affiliate";
export const customerStates = ["discovered","qualified","contacted","replied","interested","whatsapp_handoff","registered","active_customer","closed"] as const;
export const affiliateStates = ["discovered","qualified","contacted","replied","interested","joined_affiliate_group","active_affiliate","generated_customer","closed"] as const;
export const channelStates = ["browser_contact_pending","browser_contact_sent","waiting_inbound_reply","api_eligible","api_active","api_window_closed","human_review_required","do_not_contact","blocked","completed"] as const;

const nextStates: Record<string, readonly string[]> = {
  discovered:["qualified","closed"], qualified:["contacted","closed"], contacted:["replied","closed"], replied:["interested","closed"],
  interested:["whatsapp_handoff","joined_affiliate_group","closed"], whatsapp_handoff:["registered","closed"], registered:["active_customer","closed"],
  joined_affiliate_group:["active_affiliate","closed"], active_affiliate:["generated_customer","closed"], active_customer:["closed"], generated_customer:["closed"]
};
export function createLead(username: string, funnel: Funnel, profile: object = {}): number {
  const normalized = username.replace(/^@/, "").trim().toLowerCase(); if (!normalized) throw new Error("Invalid username");
  const now = new Date().toISOString();
  db().prepare("INSERT OR IGNORE INTO leads(instagram_username,funnel,pipeline_state,channel_state,profile_json,created_at,updated_at) VALUES(?,?,'discovered','browser_contact_pending',?,?,?)").run(normalized,funnel,JSON.stringify(profile),now,now);
  return (db().prepare("SELECT id FROM leads WHERE instagram_username=?").get(normalized) as {id:number}).id;
}
export function transitionPipeline(leadId: number, target: string): void {
  const lead = db().prepare("SELECT funnel,pipeline_state FROM leads WHERE id=?").get(leadId) as {funnel:Funnel,pipeline_state:string}|undefined;
  if (!lead || !nextStates[lead.pipeline_state]?.includes(target)) throw new Error("Invalid pipeline transition");
  const valid = lead.funnel === "customer" ? customerStates : affiliateStates; if (!(valid as readonly string[]).includes(target)) throw new Error("State belongs to another funnel");
  atomicUpdate(leadId,"pipeline_state",target,"pipeline_transition");
}
export function transitionChannel(leadId: number, target: typeof channelStates[number]): void {
  if (!channelStates.includes(target)) throw new Error("Invalid channel state"); atomicUpdate(leadId,"channel_state",target,"channel_transition");
}
function atomicUpdate(leadId:number, field:"pipeline_state"|"channel_state", target:string, action:string):void {
  db().transaction(()=>{ const now=new Date().toISOString(); db().prepare(`UPDATE leads SET ${field}=?,updated_at=? WHERE id=?`).run(target,now,leadId); db().prepare("INSERT INTO audit_log(actor,action,entity_type,entity_id,data_json,created_at) VALUES('system',?,'lead',?,?,?)").run(action,String(leadId),JSON.stringify({target}),now); })();
}
export function optOut(leadId:number):void { db().transaction(()=>{ db().prepare("UPDATE leads SET do_not_contact=1,channel_state='do_not_contact',next_action_at=NULL,updated_at=? WHERE id=?").run(new Date().toISOString(),leadId); db().prepare("UPDATE jobs SET status='cancelled' WHERE status='pending' AND json_extract(payload_json,'$.leadId')=?").run(leadId); })(); }

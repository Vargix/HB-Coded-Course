// Turns the made-up data in lib/seed.ts into supabase/seed.sql.
// Run: npm run seed:sql
import { writeFileSync } from "node:fs";
import { createSeed } from "../lib/seed.ts";

const { users, requests } = createSeed();
const uuid = (id?: string) => (id ? `'00000000-0000-4000-8000-${id.slice(1).padStart(12, "0")}'` : "null");
const text = (v?: string) => (v ? `'${v.replaceAll("'", "''")}'` : "null");
const json = (v: unknown) => (v === undefined ? "null" : `'${JSON.stringify(v).replaceAll("'", "''")}'`);
const insert = (table: string, columns: string, rows: string[][]) =>
  `insert into public.${table} (${columns}) values\n  ${rows.map((r) => `(${r.join(", ")})`).join(",\n  ")};\n`;

// Supervisors first, because requesters point to them.
const ordered = users.toSorted((a, b) => Number(!!a.supervisorId) - Number(!!b.supervisorId));

const sql = [
  "-- Made-up people and requests. Written by scripts/make-seed.ts, do not edit by hand.\n",
  insert("app_users", "id, name, email, type, supervisor_id, active, is_sample",
    ordered.map((u) => [uuid(u.id), json(u.name), text(u.email), text(u.type), uuid(u.supervisorId), String(u.active), "true"])),
  insert("requests", "id, requester_id, requester_name, requester_email, department, requested_at, link_type, start_date, end_date, justification, status, engineer_id, assessment",
    requests.map((r) => [text(r.id), uuid(r.requesterId), json(r.requesterName), text(r.requesterEmail), json(r.department), text(r.date), text(r.linkType), text(r.startDate), text(r.endDate), json(r.justification), text(r.status), uuid(r.engineerId), json(r.assessment)])),
  insert("request_links", "request_id, position, source, destination, bandwidth",
    requests.flatMap((r) => r.links.map((l, i) => [text(r.id), String(i + 1), json(l.source), json(l.destination), text(l.bandwidth)]))),
  insert("activity", "request_id, at, user_id, action, comment, target_id",
    requests.flatMap((r) => r.activity.map((a) => [text(r.id), text(a.at), uuid(a.userId), text(a.action), json(a.comment), uuid(a.targetId)]))),
  `select setval('app.request_serial', ${requests.length});\n`,
].join("\n");

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);

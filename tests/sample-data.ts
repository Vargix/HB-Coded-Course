import { applyAction, type Action } from "../lib/workflow.ts";
import type { Db, FoRequest, LText, User } from "../lib/types";

// Every person, place and request below is made up.
const users: User[] = [
  { id: "u1", name: { en: "Requester A", ar: "مقدم الطلب أ" }, email: "requester.a@example.com", type: "requester", supervisorId: "u4", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u2", name: { en: "Requester B", ar: "مقدم الطلب ب" }, email: "requester.b@example.com", type: "requester", supervisorId: "u5", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u3", name: { en: "Requester C", ar: "مقدم الطلب ج" }, email: "requester.c@example.com", type: "requester", supervisorId: "u4", department: "", active: false, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u4", name: { en: "Supervisor A", ar: "المشرف أ" }, email: "supervisor.a@example.com", type: "supervisor", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u5", name: { en: "Supervisor B", ar: "المشرف ب" }, email: "supervisor.b@example.com", type: "supervisor", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u6", name: { en: "FO Supervisor A", ar: "مشرف الألياف أ" }, email: "fo.supervisor@example.com", type: "fo_supervisor", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u7", name: { en: "Engineer A", ar: "المهندس أ" }, email: "engineer.a@example.com", type: "fo_engineer", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
  { id: "u8", name: { en: "Engineer B", ar: "المهندس ب" }, email: "engineer.b@example.com", type: "fo_engineer", department: "", active: true, joinedAt: "2026-12-01T00:00:00Z" },
];

const dept = {
  finance: { en: "Finance", ar: "المالية" },
  operations: { en: "Operations", ar: "العمليات" },
  it: { en: "IT", ar: "تقنية المعلومات" },
  hr: { en: "HR", ar: "الموارد البشرية" },
};

const site = (en: string, ar: string): LText => ({ en, ar });
const sites = [
  site("Site 1, Room 101", "الموقع 1، غرفة 101"),
  site("Site 2, Room 204", "الموقع 2، غرفة 204"),
  site("Site 3, Data hall", "الموقع 3، قاعة البيانات"),
  site("Site 4, Floor 2", "الموقع 4، الطابق 2"),
  site("Site 5, Reception", "الموقع 5، الاستقبال"),
];
const speeds = ["1 Gbps", "10 Gbps", "100 Mbps"];

const reasons: LText[] = [
  { en: "The current link is at full capacity during working hours.", ar: "الوصلة الحالية تعمل بكامل سعتها خلال ساعات العمل." },
  { en: "A second path is needed in case the main link fails.", ar: "نحتاج إلى مسار ثانٍ في حال تعطل الوصلة الرئيسية." },
  { en: "The team is moving to a new floor and needs a connection.", ar: "ينتقل الفريق إلى طابق جديد ويحتاج إلى وصلة." },
];

const assessed: LText = {
  en: "Spare fiber is available on this route. Two patch panels need new connectors.",
  ar: "تتوفر ألياف احتياطية على هذا المسار. تحتاج لوحتا توصيل إلى موصلات جديدة.",
};

type Step = [userId: string, action: Action];
const submit = (id: string): Step => [id, { type: "submit" }];
const approve = (id: string, comment?: LText): Step => [id, { type: "approve", comment }];
const reject = (id: string, comment: LText): Step => [id, { type: "reject", comment }];
const assign = (engineerId: string): Step => ["u6", { type: "assign", engineerId }];
const close = (id: string): Step => [id, { type: "close" }];

function build(n: number, requesterId: string, department: LText, linkCount: number, day: number, steps: Step[], temporary = false): FoRequest {
  const owner = users.find((u) => u.id === requesterId)!;
  const start = Date.UTC(2026, 11, day, 6, 10);
  let r: FoRequest = {
    id: `FO-${String(n).padStart(5, "0")}`,
    requesterId,
    requesterName: owner.name,
    requesterEmail: owner.email,
    supervisorId: owner.supervisorId,
    department,
    date: new Date(start).toISOString(),
    links: Array.from({ length: linkCount }, (_, i) => ({
      source: sites[(n + i) % sites.length],
      destination: sites[(n + i + 2) % sites.length],
      bandwidth: speeds[(n + i) % speeds.length],
    })),
    linkType: temporary ? "temporary" : "permanent",
    startDate: temporary ? "2027-01-10" : "",
    endDate: temporary ? "2027-03-10" : "",
    justification: reasons[n % reasons.length],
    attachments: [],
    status: "draft",
    activity: [],
  };
  steps.forEach(([userId, action], i) => {
    const at = new Date(start + i * 5.25 * 3600_000).toISOString();
    const next = applyAction(r, action, users.find((u) => u.id === userId)!, users, at);
    if (!next) throw new Error(`Sample request ${r.id}: step ${i + 1} is not allowed`);
    r = next;
  });
  return r;
}

export function createSeed(): Db {
  const toAssignment = (req: string, sup: string) => [submit(req), approve(sup)];
  return {
    users,
    requests: [
      build(1, "u1", dept.hr, 1, 1, [...toAssignment("u1", "u4"), assign("u7"), approve("u7", assessed), approve("u6"), close("u7")]),
      build(2, "u1", dept.it, 2, 6, [
        submit("u1"),
        reject("u4", { en: "Please add the room number for the second link.", ar: "يرجى إضافة رقم الغرفة للوصلة الثانية." }),
      ]),
      build(3, "u2", dept.operations, 1, 7, [...toAssignment("u2", "u5"), assign("u7")]),
      build(4, "u1", dept.finance, 2, 20, [submit("u1")], true),
      build(5, "u2", dept.finance, 2, 14, toAssignment("u2", "u5")),
      build(6, "u1", dept.operations, 1, 15, toAssignment("u1", "u4")),
      build(7, "u2", dept.it, 4, 16, toAssignment("u2", "u5"), true),
      build(8, "u1", dept.it, 1, 9, [...toAssignment("u1", "u4"), assign("u7"), approve("u7", assessed)]),
      build(9, "u2", dept.operations, 3, 10, [...toAssignment("u2", "u5"), assign("u8"), approve("u8", assessed)]),
      build(10, "u1", dept.hr, 2, 8, [
        ...toAssignment("u1", "u4"),
        assign("u7"),
        approve("u7", assessed),
        reject("u6", { en: "Please confirm the cable length for the second link.", ar: "يرجى تأكيد طول الكابل للوصلة الثانية." }),
      ]),
      build(11, "u2", dept.finance, 1, 5, [...toAssignment("u2", "u5"), assign("u7"), approve("u7", assessed), approve("u6")]),
      build(12, "u1", dept.finance, 1, 22, []),
    ],
  };
}

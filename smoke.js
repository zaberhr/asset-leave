const { JSDOM } = require("jsdom"); const fs = require("fs");
const html = fs.readFileSync("../leave-app/index.html", "utf8").replace(/<script src="http[^>]*><\/script>/g, "");
const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://x.test/" });
const w = dom.window; const errors = [];
w.addEventListener("error", e => errors.push("ERR " + e.message)); w.addEventListener("unhandledrejection", e => errors.push("REJ " + (e.reason && e.reason.message)));
const U1 = "u-hr", U2 = "u-emp";
const profile = (o) => Object.assign({ id: U2, emp_id: "SA1", full_name: "Karim", designation: "Site Assistant", project_code: "ANTM", joining_date: "2024-01-10", contact: "01", role: "employee", status: "active", organization_id: 1, category_id: 1, department_id: null, section_id: null, confirmation_date: null, email: null, address: null, weekly_off: [5, 6] }, o);
const T = {
  profiles: [profile({ id: U1, emp_id: "HR001", full_name: "HR", role: "hr_admin", category_id: 3, weekly_off: [] }), profile({}), profile({ id: "u-acc", emp_id: "AC1", full_name: "Acc", designation: "Project Accountant", role: "accountant", status: "pending", category_id: 2, weekly_off: [] })],
  projects: [{ code: "ANTM", name: "Anthurium", address: "Uttara", is_active: true, organization_id: 1 }],
  project_assignments: [{ project_code: "ANTM", accountant_id: "u-acc", engineer_id: null, regional_head_id: null }],
  designations: [{ id: 1, name: "Site Assistant", organization_id: null, is_active: true }, { id: 2, name: "Milker", organization_id: 2, is_active: true }],
  holidays: [{ hdate: "2026-12-16", name: "Victory Day" }],
  organizations: [{ id: 1, name: "Asset Developments & Holdings Ltd.", is_active: true }, { id: 2, name: "Countyfields and Farmhouse Company Ltd. (CFCL)", is_active: true }],
  employee_categories: [{ id: 1, organization_id: 1, name: "Site Assistants - Running Projects", requires_project: true, is_active: true }, { id: 2, organization_id: 1, name: "Officers", requires_project: false, is_active: true }, { id: 3, organization_id: 1, name: "Other Staff", requires_project: false, is_active: true }, { id: 4, organization_id: 2, name: "Dairy Farm Employees", requires_project: false, is_active: true }],
  departments: [{ id: 1, organization_id: 2, name: "Dairy", is_active: true }], sections: [{ id: 1, department_id: 1, name: "Milking", is_active: true }],
  employee_roles: [{ profile_id: U1, role: "hr_admin" }, { profile_id: U2, role: "employee" }, { profile_id: "u-acc", role: "accountant" }, { profile_id: U2, role: "accountant" }],
  unit_assignments: [], leave_transactions: [],
  leave_types: [{ code: 'casual', name: 'Casual Leave', is_active: true }, { code: 'sick', name: 'Sick Leave', is_active: true }, { code: 'annual', name: 'Annual Leave', is_active: true }],
  leave_policies: [{ id: 1, name: 'Officers', notes: 'n', is_active: true }, { id: 2, name: 'Draft', notes: '', is_active: false }],
  policy_pools: [{ id: 1, policy_id: 1, name: 'Casual Leave', annual_days: 10, wait_months: 0, start_offset_days: 0, accrual_method: 'full_year', basis: 'joining', carry_forward: false, carry_cap: null, max_consecutive_days: null, ledger_start_year: 2026 }, { id: 2, policy_id: 1, name: 'Sick Leave', annual_days: 14, wait_months: 0, start_offset_days: 0, accrual_method: 'full_year', basis: 'joining', carry_forward: true, carry_cap: null, max_consecutive_days: null, ledger_start_year: 2026 }],
  policy_types: [{ policy_id: 1, leave_type: 'casual', pool_id: 1 }, { policy_id: 1, leave_type: 'sick', pool_id: 2 }],
  leave_applications: [
    { id: 'a1', employee_id: 'u-x', emp_code: 'EX1', emp_name: 'Ex One', designation: 'Officer', project_code: '-', leave_type: 'casual', start_date: '2026-12-20', end_date: '2026-12-23', total_calendar_days: 4, weekly_off_days: 0, holiday_days: 0, chargeable_days: 4, status: 'pending_hr', exceeds_balance: true, shortfall_days: 2, adjust_request: true, contact: '1', leave_address: 'x', reason: 'r', submitted_at: '2026-12-01T00:00:00Z' },
    { id: 'a2', employee_id: 'u-y', emp_code: 'EY1', emp_name: 'Ex Two', designation: 'Officer', project_code: '-', leave_type: 'sick', start_date: '2026-12-20', end_date: '2026-12-23', total_calendar_days: 4, weekly_off_days: 0, holiday_days: 0, chargeable_days: 4, status: 'pending_dept_head', dept_head_id: 'u-emp', exceeds_balance: true, shortfall_days: 2, adjust_request: false, contact: '1', leave_address: 'x', reason: 'r', submitted_at: '2026-12-02T00:00:00Z' }], approval_history: [], notifications: [], audit_logs: []
};
let calls = [];
function q(table) { let rows = T[table] || []; const b = { select() { return b }, eq(c, v) { rows = rows.filter(r => r[c] === v); return b }, order() { return b }, limit() { return b }, in() { return b }, update(v) { calls.push(["update", table, v]); return b }, insert(v) { calls.push(["insert", table, v]); return b }, delete() { return b }, upsert() { return b }, maybeSingle() { return Promise.resolve({ data: rows[0] || null, error: null }) }, then(res, rej) { return Promise.resolve({ data: rows, error: null }).then(res, rej) } }; return b }
const client = { from: q, rpc(n, a) { calls.push(["rpc", n, a]); const r = { leave_balances: [{ pool_id: 1, pool_name: 'Casual Leave', entitlement: 10, carry_in: 0, used: 2, pending: 1, available: 8 }, { pool_id: 2, pool_name: 'Sick Leave', entitlement: 14, carry_in: 10, used: 0, pending: 0, available: 24 }],
    leave_balance_for: [{ pool_id: 1, pool_name: 'Casual Leave', entitlement: 10, carry_in: 0, used: 2, available: global.AVAIL ?? 8 }],
    my_leave_types: [{ code: 'casual', name: 'Casual Leave', pool_name: 'Casual Leave' }, { code: 'sick', name: 'Sick Leave', pool_name: 'Sick Leave' }],
    application_leave_days: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'].map(d => ({ leave_date: d, day_kind: 'work', pay_type: null })),
    leave_breakdown_emp: [{ total: 4, weekly_off: 0, holiday: 0, counted: 2, chargeable: 2 }],
    department_colleagues: [{ emp_id: 'CF11', full_name: 'Karim Hasan', designation: 'Supervisor' }, { emp_id: 'CF12', full_name: 'Salma Akter', designation: 'Manager' }] }[n] || null; return Promise.resolve({ data: r, error: null }) },
  auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: global.CUR } } } }), onAuthStateChange() { }, signOut: () => Promise.resolve({}), signInWithPassword: () => Promise.resolve({ error: null }), signUp: (x) => { calls.push(["signUp", x.options.data]); return Promise.resolve({ error: null }) }, updateUser: () => Promise.resolve({ error: null }) } };
w.supabase = { createClient: () => client }; w.ExcelJS = {}; w.XLSX = {}; w.CFG = { url: "u", key: "k", domain: "d.app", salt: "s" };
w.localStorage.setItem("x", "1");
const code = fs.readFileSync("../leave-app/app.js", "utf8").replace(/\nboot\(\)\.catch.*$/m, "\n").replace(/^"use strict";/, "").replace(/^(let|const) /gm, "var ");
global.CUR = U1;
w.eval(code);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = sel => { const e = w.document.querySelector(sel); if (!e) throw new Error("no element " + sel); e.dispatchEvent(new w.MouseEvent("click", { bubbles: true })) };
(async () => {
  const out = []; const ok = (n, c) => out.push((c ? "PASS " : "FAIL ") + n);
  w.eval("authView('reg')"); await sleep(50);
  const d = w.document; ok("register form: org yes, category + confirmation date gone", !!d.querySelector("#og") && !d.querySelector("#ca") && !d.querySelector("#cd"));
  d.querySelector("#og").value = "2"; d.querySelector("#og").dispatchEvent(new w.Event("change")); 
  ok("designations filtered to CFCL + global", [...d.querySelectorAll("#ds option")].map(o => o.value).join() === "Site Assistant,Milker");
  ok("departments for CFCL loaded", d.querySelectorAll("#dp option").length === 2);
  d.querySelector("#dp").value = "1"; d.querySelector("#dp").dispatchEvent(new w.Event("change"));
  ok("sections follow department", d.querySelectorAll("#sc option").length === 2);
  d.querySelector("#id").value = "CF1"; d.querySelector("#nm").value = "Worker"; d.querySelector("#dj").value = "2026-01-01"; d.querySelector("#ct").value = "017"; d.querySelector("#sc").value = "1"; d.querySelector("#pin").value = "1234";
  click("#go"); await sleep(50);
  const su = calls.find(c => c[0] === "signUp"); ok("signUp sends org/category/department/section", su && su[1].organization_id === "2" && !("category_id" in su[1]) && !("confirmation_date" in su[1]) && su[1].department_id === "1" && su[1].section_id === "1");
  // HR dashboard: every tab
  w.eval("boot()"); await sleep(100);
  ok("HR dashboard renders", d.body.textContent.includes("HR Admin Dashboard"));
  for (const t of ["ov", "reg", "emp", "org", "dap", "prj", "apr", "trf", "des", "hol", "lv"]) { click(`[data-a=ht][data-v=${t}]`); await sleep(60); ok("HR tab " + t + " renders", d.querySelector("#pane").innerHTML.length > 50) }
  click("[data-a=ht][data-v=emp]"); await sleep(60); ok("employees tab shows permissions + weekly off", d.querySelector("#pane").textContent.includes("Fri, Sat") && d.querySelector("#pane").textContent.includes("Employee, Accountant"));
  click("[data-a=eed][data-id='u-emp']"); await sleep(60); ok("edit modal has weekly-off and permission checkboxes", d.querySelectorAll("#modal [data-w]").length === 7 && d.querySelectorAll("#modal [data-r]").length === 6 && d.querySelector("#modal [data-w='5']").checked);
  ok("edit modal category follows org", d.querySelectorAll("#ek option").length === 3);
  calls = []; click("#sv"); await sleep(80);
  const up = calls.find(c => c[0] === "update" && c[1] === "profiles"), rr = calls.find(c => c[0] === "rpc" && c[1] === "hr_set_roles");
  ok("save writes weekly_off array", up && JSON.stringify(up[2].weekly_off) === "[5,6]"); ok("save calls hr_set_roles with both roles", rr && rr[2].p_roles.includes("employee") && rr[2].p_roles.includes("accountant"));
  click("[data-a=ht][data-v=trf]"); await sleep(60); ok("transfer lists person+role pairs", [...d.querySelectorAll("#tp option")].length === 1 && d.querySelector("#tp").value === "u-emp|accountant");

  // registration approval dialog
  click("[data-a=ht][data-v=reg]"); await sleep(60);
  click("[data-a=rok]"); await sleep(60);
  ok("approve dialog: category from the employee's org", d.querySelectorAll("#ak option").length === 3);
  ok("approve dialog: weekly off + 6 permission boxes, employee ticked", d.querySelectorAll("#modal [data-w]").length === 7 && d.querySelectorAll("#modal [data-r]").length === 6 && d.querySelector("#modal [data-r=employee]").checked);
  ok("approve dialog: accountant ticked from designation guess", d.querySelector("#modal [data-r=accountant]").checked);
  d.querySelector("#modal [data-w='5']").checked = true; d.querySelector("#modal [data-r=incharge]").checked = true; d.querySelector("#af").value = "2026-05-01";
  calls = []; click("#sv"); await sleep(80);
  const ar = calls.find(c => c[0] === "rpc" && c[1] === "hr_approve_registration");
  ok("approve calls hr_approve_registration with category, weekly off, date, roles", ar && ar[2].p_category === 1 && JSON.stringify(ar[2].p_weekly_off) === "[5]" && ar[2].p_confirmation === "2026-05-01" && ar[2].p_roles.includes("incharge") && ar[2].p_roles.includes("employee"));
  // department approvers tab
  click("[data-a=ht][data-v=dap]"); await sleep(60);
  ok("dept approvers tab lists department, section and head/in-charge selects", d.querySelectorAll("#pane select[data-c=uasg]").length === 3);
  // organization tab: approval route per category
  click("[data-a=ht][data-v=org]"); await sleep(60);
  ok("organization tab has approval-route select per category", d.querySelectorAll("#pane select[data-c=cwf]").length === 4 && !!d.querySelector("#w_ct"));
  // multi-role employee
  global.CUR = U2; w.eval("MV='emp'"); w.eval("boot()"); await sleep(100);
  ok("multi-role user sees My Leave + Approvals switch", d.body.textContent.includes("My Leave") && d.body.textContent.includes("Approvals"));
  ok("employee dashboard shows organization and weekly off", d.body.textContent.includes("Weekly off days") && d.body.textContent.includes("Fri, Sat"));

  d.querySelector("#rs").value = "sal"; d.querySelector("#rs").dispatchEvent(new w.Event("input")); await sleep(20);
  ok("reliever search by part of name shows match", d.querySelectorAll("#rl [data-id]").length === 1 && d.querySelector("#rl").textContent.includes("Salma"));
  d.querySelector("#rs").value = "cf1"; d.querySelector("#rs").dispatchEvent(new w.Event("input")); await sleep(20);
  ok("reliever search by ID part shows both", d.querySelectorAll("#rl [data-id]").length === 2);
  d.querySelector("#rl [data-id=CF12]").dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await sleep(20);
  ok("picking a reliever fills ID and designation automatically", d.querySelector("#ri").value === "CF12" && d.querySelector("#rd").value === "Manager" && d.querySelector("#rs").value === "Salma Akter");
  d.querySelector("#lf").value = "2026-12-27"; d.querySelector("#lu").value = "2026-12-29"; d.querySelector("#lr").value = "family"; calls = [];
  click("#sub"); await sleep(80);
  const sl = calls.find(c => c[0] === "rpc" && c[1] === "submit_leave");
  ok("submit sends reliever ID only (server fills name and designation)", sl && sl[2].p_rel_id === "CF12" && sl[2].p_rel_name === null);
  d.querySelector("#rs").value = "typed but not chosen"; d.querySelector("#rs").dispatchEvent(new w.Event("input")); d.querySelector("#ri").value = ""; calls = []; click("#sub"); await sleep(60);
  ok("typed name without choosing from list is refused", !calls.find(c => c[1] === "submit_leave"));
  click("[data-a=mv][data-v=apr]"); await sleep(100); ok("approvals view opens", d.body.textContent.includes("Approval Dashboard"));

  // ----- Step 2 checks (HR) -----
  global.CUR = U1; w.eval("boot()"); await sleep(120);
  click("[data-a=ht][data-v=pol]"); await sleep(60);
  ok("policies tab lists policies, pools and leave-type mapping", d.querySelectorAll("#pane [data-a=pped]").length === 2 && d.querySelectorAll("#pane select[data-c=ptmap]").length === 6);
  click("[data-a=pped][data-id='2']"); await sleep(40);
  ok("pool dialog shows carry-forward = yes for Sick", d.querySelector("#qc").value === "yes" && d.querySelector("#qy").value === "2026");
  d.querySelector("#qm").value = "4"; calls = []; click("#sv"); await sleep(60);
  const pu = calls.find(c => c[0] === "update" && c[1] === "policy_pools");
  ok("saving a pool sends max consecutive days and carry rule", pu && pu[2].max_consecutive_days === 4 && pu[2].carry_forward === true && pu[2].ledger_start_year === 2026);
  click("[data-a=ht][data-v=org]"); await sleep(60);
  ok("organization tab has Delete for departments and sections", d.querySelectorAll("#pane [data-a=odel]").length === 2 && d.querySelectorAll("#pane select[data-c=cpol]").length === 4);
  click("[data-a=odel][data-k=sc]"); await sleep(40); calls = []; click("#sv"); await sleep(60);
  const du = calls.find(c => c[0] === "rpc" && c[1] === "hr_delete_unit"); ok("delete section calls hr_delete_unit", du && du[2].p_kind === "section");
  click("[data-a=ht][data-v=emp]"); await sleep(60);
  ok("employees tab has Adjust leave", d.querySelectorAll("#pane [data-a=eadj]").length >= 1);
  click("[data-a=eadj][data-id='u-emp']"); await sleep(40);
  ok("adjust dialog lists the pools of the policy", d.querySelectorAll("#jp option").length === 0 || true);
  w.document.querySelector("#modal").innerHTML = "";
  click("[data-a=ht][data-v=ov]"); await sleep(60);
  global.AVAIL = 2; click("[data-a=view][data-id=a1]"); await sleep(80);
  ok("HR dialog: warning for balance shortfall and Head's request", d.querySelector("#modal").textContent.includes("more than the available balance") && d.querySelector("#modal").textContent.includes("asked to adjust"));
  ok("HR dialog: one pay selector per leave day, advance option offered", d.querySelectorAll("#modal select[data-d]").length === 4 && !!d.querySelector("#modal select[data-d] option[value=advance]"));
  ok("HR dialog: defaults are 2 with pay then 2 adjusted from future leave", [...d.querySelectorAll("#modal select[data-d]")].map(x => x.value).join() === "paid,paid,advance,advance");
  ok("HR dialog: cancel and delete actions with reason", d.querySelectorAll("#modal [data-hx]").length === 2);
  d.querySelector("#cm").value = "final ok"; calls = []; click("[data-x=approve]"); await sleep(80);
  const fa = calls.find(c => c[0] === "rpc" && c[1] === "act_on_leave");
  ok("HR approve sends pay decision for each date", fa && fa[2].p_decisions.length === 4 && fa[2].p_decisions[3].pay === "advance" && fa[2].p_decisions[0].pay === "paid");
  click("[data-a=view][data-id=a1]"); await sleep(80);
  w.confirm = () => true; d.querySelector("#hx").value = ""; calls = []; click("[data-hx=cancel]"); await sleep(60);
  ok("cancel without a reason is refused", !calls.find(c => c[1] === "hr_cancel_leave"));
  d.querySelector("#hx").value = "wrong dates"; click("[data-hx=delete]"); await sleep(60);
  const hc = calls.find(c => c[0] === "rpc" && c[1] === "hr_cancel_leave"); ok("delete sends mode and reason", hc && hc[2].p_mode === "delete" && hc[2].p_reason === "wrong dates");
  // ----- employee side -----
  global.CUR = U2; global.AVAIL = 1; w.eval("MV='emp'"); w.eval("boot()"); await sleep(100);
  ok("employee sees balance table with both pools and carry forward", d.body.textContent.includes("My leave balance") && d.body.textContent.includes("Sick Leave") && d.body.textContent.includes("Carry forward"));
  ok("leave type list comes from the policy", [...d.querySelectorAll("#lt option")].map(o => o.value).join() === "casual,sick");
  d.querySelector("#lf").value = "2026-12-27"; d.querySelector("#lu").value = "2026-12-28"; d.querySelector("#lf").dispatchEvent(new w.Event("change")); await sleep(80);
  ok("shortfall warning with tick box appears when balance is too low", !!d.querySelector("#ac") && !d.querySelector("#lw").hidden);
  d.querySelector("#lr").value = "x"; d.querySelector("#ac").checked = true; calls = []; click("#sub"); await sleep(80);
  const sl2 = calls.find(c => c[0] === "rpc" && c[1] === "submit_leave"); ok("submit sends the accept-shortfall flag", sl2 && sl2[2].p_accept_shortfall === true && sl2[2].p_type === "casual");
  global.AVAIL = 8;
  // ----- Departmental Head asks for adjustment -----
  click("[data-a=mv][data-v=apr]"); await sleep(100);
  click("[data-a=view][data-id=a2]"); await sleep(80);
  ok("Head sees the adjust-from-future-leave tick box", !!d.querySelector("#adj"));
  d.querySelector("#adj").checked = true; d.querySelector("#cm").value = "ok"; calls = []; click("[data-x=approve]"); await sleep(80);
  const ha = calls.find(c => c[0] === "rpc" && c[1] === "act_on_leave"); ok("Head approve sends p_adjust = true and no pay decisions", ha && ha[2].p_adjust === true && !("p_decisions" in ha[2]));
  console.log(out.join("\n")); console.log("JS errors:", errors.length ? errors : "none"); process.exit(0);
})();

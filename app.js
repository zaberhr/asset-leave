"use strict";
const sb = supabase.createClient(CFG.url, CFG.key);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fd = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";
const n2 = x => Number(x || 0).toFixed(2).replace(/\.00$/, "");
const mail = id => id.trim().toLowerCase().replace(/\s+/g, "") + "@" + CFG.domain, pw = p => p + CFG.salt;
const ST = { pending_accountant: ["Pending Accountant", "y"], pending_engineer: ["Pending Engineer", "y"], pending_regional_head: ["Pending Area Incharge", "y"], pending_route: ["Pending approval", "y"], pending_incharge: ["Pending In-Charge", "y"], pending_dept_head: ["Pending Dept./Div. Head", "y"], pending_hr: ["Pending HR", "b"], approved: ["Approved", "g"], rejected: ["Rejected", "r"], returned: ["Returned", "o"], cancelled: ["Cancelled", "x"] };
const ROLE = { employee: "Employee", accountant: "Accountant", engineer: "Project Engineer", regional_head: "Area Incharge", wing_incharge: "Wing In-Charge", incharge: "Section In-Charge", dept_head: "Departmental Head", div_head: "Divisional Head", hr_admin: "HR Admin" };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], APR = ["accountant", "engineer", "regional_head", "wing_incharge", "incharge", "dept_head", "div_head"];
const LT = { casual: "Casual", sick: "Sick", annual: "Annual" };
const STG = { accountant: "pending_accountant", engineer: "pending_engineer", regional_head: "pending_regional_head" };
const badge = s => `<span class="b ${ST[s][1]}">${ST[s][0]}</span>`;
const badgeA = a => a.status === "pending_route" && a.route && a.route[a.stage_idx] ? `<span class="b y">Pending ${esc(a.route[a.stage_idx].label)}</span>` : badge(a.status);
const guess = d => /Regional Head|Area Incharge/i.test(d) ? "regional_head" : /Accountant/i.test(d) ? "accountant" : /Engineer/i.test(d) ? "engineer" : "employee";
const PERM = [["Employee", ["employee"]], ["Department approvals", ["wing_incharge", "incharge", "dept_head", "div_head"]], ["Project approvals", ["accountant", "engineer", "regional_head"]]];
const ckb = (a, v, label, on) => `<label style="display:flex;gap:6px;align-items:center;font-weight:500;margin:0"><input type="checkbox" data-${a}="${v}"${on ? " checked" : ""}> ${label}</label>`;
const permBoxes = sel => PERM.map(([g, rs]) => `<div style="margin-top:6px"><small style="color:var(--mute)">${g}</small><div class="chk">${rs.map(r => ckb("r", r, ROLE[r], sel.includes(r))).join("")}</div></div>`).join("");
const wdBoxes = sel => `<div class="chk">${WD.map((n, i) => ckb("w", i, n, sel.includes(i))).join("")}</div>`;
document.addEventListener("click", e => { if (!e.target.closest("#rs,#rl")) { const l = $("#rl"); if (l) l.hidden = true } });
document.addEventListener("click", e => { if (!e.target.closest("#te,#tl")) { const l = $("#tl"); if (l) l.hidden = true } });
let me = null, D = {}, HT = "ov", H = {}, CH = {};
const ok = async p => { const r = await p; if (r.error) throw r.error; return r.data };
function toast(m, bad) { const t = document.createElement("div"); t.className = "toast" + (bad ? " bad" : ""); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 4500) }
const guard = f => async (...a) => { try { return await f(...a) } catch (e) { toast(e.message || String(e), true) } };
const modal = h => { $("#modal").innerHTML = `<div class="ov"><div class="mb">${h}</div></div>`; $("#modal .ov").onclick = e => { if (e.target.classList.contains("ov")) closeM() } };
const closeM = () => $("#modal").innerHTML = "";
const pl = p => `${p.code} | ${p.name} | ${p.address || ""}`;
const pcode = (v, list) => { const c = v.split("|")[0].trim().toUpperCase(); return list.some(p => p.code === c) ? c : "" };
const pdl = list => `<datalist id="pl">${list.map(p => `<option value="${esc(pl(p))}"></option>`).join("")}</datalist>`;
const pname = c => { const p = (D.pj || []).find(x => x.code === c); return p ? `${c} · ${p.name}` : (c || "-") };

/* ---------- Login / Registration ---------- */
let PRJ = [], DSG = [], ORG = [], CAT = [], DEP = [], SEC = [], WNG = [];
async function authView(mode = "login") {
  const reg = mode === "reg";
  if (reg) {
    const g = t => ok(sb.from(t).select("*").eq("is_active", true).order("id"));
    [ORG, CAT, DEP, SEC, DSG, WNG] = await Promise.all([g("organizations"), g("employee_categories"), g("departments"), g("sections"), g("designations"), g("wings")]);
    PRJ = await ok(sb.from("projects").select("*").eq("is_active", true).order("code"));
  }
  $("#app").innerHTML = `<div class="card auth"><img src="logo.png" alt="Asset Developments Leave">
  <h2>${reg ? "New employee registration" : "Employee Leave Management"}</h2>
  <p class="sub">${reg ? "HR will check your details and activate your account." : "Apply for leave, follow approvals and see your balance in one place."}</p>
  <div class="f"><div class="full"><label for="id">Employee ID</label><input id="id" autocomplete="username"></div>
  ${reg ? `<div class="full"><label for="nm">Employee Name</label><input id="nm"></div>
  <div class="full"><label for="og">Organization</label><select id="og">${ORG.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join("")}</select></div>
  <div class="full"><label for="ds">Designation</label><select id="ds"></select></div>
  <div><label for="dp">Department</label><select id="dp"></select></div><div><label for="sc">Section</label><select id="sc"></select></div><div class="full"><label for="wg">Wing (if any)</label><select id="wg"></select></div>
  <div class="full"><label for="pj">Project (optional)</label><input id="pj" list="pl" placeholder="Type project code or name">${pdl(PRJ)}</div>
  <div><label for="dj">Date of Joining</label><input id="dj" type="date"></div><div><label for="ct">Contact Number</label><input id="ct" type="tel"></div>
  <div><label for="em">Email (optional)</label><input id="em" type="email"></div><div><label for="ad">Address (optional)</label><input id="ad"></div>` : ""}
  <div class="full"><label for="pin">4-digit PIN</label><div class="pin"><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"><button type="button" id="sh">Show</button></div></div></div>
  <button class="btn w" id="go">${reg ? "Register" : "Login"}</button><div class="msg" id="m" role="alert"></div>
  <p class="alt">${reg ? "Already registered?" : "New employee?"} <button class="lnk" id="sw">${reg ? "Login" : "Register now"}</button></p></div>
  <footer>© Asset Developments &amp; Holdings Ltd · 91, Gulshan Avenue, Gulshan, Dhaka-1212</footer>`;
  if (reg) {
    const fill = (id, list, key, blank) => $(id).innerHTML = (blank ? `<option value="">- none -</option>` : "") + list.map(x => `<option value="${esc(x[key])}">${esc(x.name)}</option>`).join("");
    const fillWg = () => fill("#wg", WNG.filter(x => x.section_id === +$("#sc").value), "id", 1);
    const fillSec = () => { fill("#sc", SEC.filter(x => x.department_id === +$("#dp").value), "id", 1); fillWg() };
    const fillOrg = () => { const o = +$("#og").value; fill("#ds", DSG.filter(d => !d.organization_id || d.organization_id === o), "name"); fill("#dp", DEP.filter(d => d.organization_id === o), "id", 1); fillSec() };
    $("#og").onchange = fillOrg; $("#dp").onchange = fillSec; $("#sc").onchange = fillWg; fillOrg();
  }
  $("#sh").onclick = () => { const p = $("#pin"); p.type = p.type === "password" ? "text" : "password"; $("#sh").textContent = p.type === "password" ? "Show" : "Hide" };
  $("#sw").onclick = guard(() => authView(reg ? "login" : "reg"));
  $("#go").onclick = guard(async () => {
    const m = $("#m"), id = $("#id").value.trim(), pin = $("#pin").value; m.className = "msg";
    if (!/^[A-Za-z0-9._-]+$/.test(id)) throw new Error("Employee ID may contain only letters, numbers, dot, dash and underscore.");
    if (!/^\d{4}$/.test(pin)) throw new Error("PIN must be exactly 4 digits.");
    if (reg) {
      const pjv = $("#pj").value.trim(), pc = pjv ? pcode(pjv, PRJ) : "";
      if (!$("#nm").value.trim() || !$("#dj").value || !$("#ct").value.trim() || !$("#ds").value) throw new Error("Please fill in all required fields.");
      if (pjv && !pc) throw new Error("Choose a project from the list.");
      if ($("#dj").value > new Date().toISOString().slice(0, 10)) throw new Error("Joining date cannot be in the future.");
      const tmp = supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "reg-tmp" } });
      const { error } = await tmp.auth.signUp({ email: mail(id), password: pw(pin), options: { data: { emp_id: id, full_name: $("#nm").value.trim(), designation: $("#ds").value, project_code: pc, joining_date: $("#dj").value, contact: $("#ct").value.trim(), organization_id: $("#og").value, department_id: $("#dp").value, section_id: $("#sc").value, wing_id: $("#wg").value, email: $("#em").value.trim(), address: $("#ad").value.trim() } } });
      if (error) throw new Error(/registered|already|Database error/i.test(error.message) ? "This Employee ID is already registered." : error.message);
      m.className = "msg ok"; m.textContent = "Registration sent. You can log in after HR approval.";
    } else {
      const L = JSON.parse(localStorage.getItem("lk") || "{}");
      if (L.until && Date.now() < L.until) throw new Error("Too many wrong attempts. Try again after a few minutes.");
      const { error } = await sb.auth.signInWithPassword({ email: mail(id), password: pw(pin) });
      if (error) { const c = (L.n || 0) + 1; localStorage.setItem("lk", JSON.stringify(c >= 5 ? { n: 0, until: Date.now() + 300000 } : { n: c })); throw new Error("Wrong Employee ID or PIN.") }
      localStorage.removeItem("lk"); await boot();
    }
  });
}

/* ---------- Boot and layout ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return authView("login");
  const { data: p } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  if (!p || p.status !== "active") { await sb.auth.signOut(); await authView("login"); toast(p?.status === "pending" ? "Your registration is waiting for HR approval." : "This account is not active.", true); return }
  let roles = []; try { roles = (await ok(sb.from("employee_roles").select("role").eq("profile_id", p.id))).map(x => x.role) } catch (e) { }
  me = { ...p, roles: roles.length ? roles : [p.role] }; route();
}
let MV = "emp";
const route = () => {
  if (me.role === "hr_admin") return hrView();
  const e = me.roles.includes("employee"), a = me.roles.some(r => APR.includes(r));
  if (a && (!e || MV === "apr")) return apprView();
  if (e) return empView();
  shell("Dashboard", `<div class="card"><p>No permission is assigned to your account yet. Please contact HR.</p></div>`);
};
const switchTabs = () => me.role !== "hr_admin" && me.roles.includes("employee") && me.roles.some(r => APR.includes(r))
  ? `<div class="tabs"><button class="tab" data-a="mv" data-v="emp" aria-selected="${MV === "emp"}">My Leave</button><button class="tab" data-a="mv" data-v="apr" aria-selected="${MV === "apr"}">Approvals</button></div>` : "";
H.mv = d => { MV = d.v; route() };
function shell(title, inner) {
  $("#app").innerHTML = `<header class="bar"><img src="logo.png" alt="Logo"><div class="t"><b>${title}</b><small>${esc(me.full_name)} · ${esc(me.roles.map(r => ROLE[r]).join(", "))} · ${esc(me.emp_id)}</small></div>
  <div class="bell"><button class="btn s" id="bl" aria-label="Notifications">🔔 <span id="bc"></span></button><div id="bd" class="dd" hidden></div></div><button class="btn s" id="cp">Change PIN</button><button class="btn s r" id="lo">Logout</button></header><main id="main">${switchTabs()}${inner}</main>
  <footer>© Asset Developments &amp; Holdings Ltd</footer>`;
  $("#lo").onclick = async () => { me = null; await sb.auth.signOut(); authView("login") };
  $("#cp").onclick = changePin;
  $("#bd").onclick = e => { const n = e.target.closest(".nt[data-t]"); if (n) goNote(n.dataset.t, n.dataset.r, n.textContent) };
  $("#bl").onclick = guard(async () => { const d = $("#bd"); d.hidden = !d.hidden; if (!d.hidden) { await sb.from("notifications").update({ is_read: true }).eq("user_id", me.id).eq("is_read", false); $("#bc").textContent = "" } });
  notes();
  $("#main").onclick = e => { const b = e.target.closest("[data-a]"); if (b && H[b.dataset.a]) guard(H[b.dataset.a])(b.dataset, b) };
  $("#main").onchange = e => { const b = e.target.closest("[data-c]"); if (b && CH[b.dataset.c]) guard(CH[b.dataset.c])(b.dataset, b) };
}
function changePin() {
  const inp = (id, l) => `<div><label for="${id}">${l}</label><input id="${id}" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>`;
  modal(`<h3>Change PIN</h3><div class="f"><div class="full">${inp("op", "Current PIN")}</div>${inp("n1", "New PIN")}${inp("n2", "Confirm new PIN")}</div>
  <div class="row"><button class="btn" id="sv">Change PIN</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => {
    const o = $("#op").value, a = $("#n1").value, b = $("#n2").value;
    if (!/^\d{4}$/.test(o) || !/^\d{4}$/.test(a)) throw new Error("PINs must be exactly 4 digits.");
    if (a !== b) throw new Error("New PIN and confirmation do not match.");
    if (a === o) throw new Error("New PIN must be different from the current PIN.");
    const tmp = supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "pin-tmp" } });
    const { error: e1 } = await tmp.auth.signInWithPassword({ email: mail(me.emp_id), password: pw(o) });
    if (e1) throw new Error("Current PIN is wrong.");
    const { error: e2 } = await sb.auth.updateUser({ password: pw(a) });
    if (e2) throw new Error(e2.message);
    closeM(); toast("PIN changed. Use the new PIN next time you log in.");
  });
}
const goNote = guard(async (t, r, msg) => {
  $("#bd").hidden = true; const hr_ = me.role === "hr_admin", ap = me.roles.some(r => APR.includes(r));
  if (t === "app" && r) return openApp(r);
  if (t === "registration" && hr_) return hrView("reg");
  if (/registration/i.test(msg) && hr_) return hrView("reg");          // older notifications without a saved link
  if (/waiting for your approval/i.test(msg)) { if (ap) { AT = "p"; return apprView() } if (hr_) return hrView("ov") }
  route();
});
const notes = guard(async () => {
  const L = await ok(sb.from("notifications").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(15));
  const u = L.filter(x => !x.is_read).length; if ($("#bc")) $("#bc").textContent = u ? u : "";
  if ($("#bd")) $("#bd").innerHTML = L.length ? L.map(x => `<div class="nt${x.is_read ? "" : " un"}" role="button" tabindex="0" data-t="${esc(x.ref_type || "")}" data-r="${esc(x.ref_id || "")}">${esc(x.message)}<small>${fd(x.created_at)}</small></div>`).join("") : `<div class="nt">No notifications</div>`;
});
setInterval(() => { if (me) notes() }, 30000);
const card = (v, l, c = "") => `<div class="sc ${c}"><strong>${v}</strong><span>${l}</span></div>`;
const tw = (heads, rows) => `<div class="tw"><table><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr>${rows || `<tr><td colspan="${heads.length}" class="empty">No records</td></tr>`}</table></div>`;

/* ---------- Leave detail + approval modal ---------- */
const canAct = a => (a.status === "pending_route" && a.route && a.route[a.stage_idx] && a.route[a.stage_idx].user === me.id) || (a.status === "pending_incharge" && a.incharge_id === me.id) || (a.status === "pending_dept_head" && a.dept_head_id === me.id) || (a.status === "pending_accountant" && a.accountant_id === me.id) || (a.status === "pending_engineer" && a.engineer_id === me.id) || (a.status === "pending_regional_head" && a.regional_head_id === me.id) || (a.status === "pending_hr" && me.role === "hr_admin");
async function openApp(id) {
  const a = (await ok(sb.from("leave_applications").select("*").eq("id", id)))[0];
  if (!a) throw new Error("This application is not available to you.");
  const yr = new Date(a.start_date).getFullYear(), isHR = me.role === "hr_admin";
  const [hist, bal, days] = await Promise.all([ok(sb.from("approval_history").select("*").eq("application_id", id).order("created_at")), ok(sb.rpc("leave_balance_for", { p_emp: a.employee_id, p_type: a.leave_type, p_year: yr })), ok(sb.rpc("application_leave_days", { p_app: id }))]);
  const b = (bal || [])[0] || {}, act = canAct(a), work = (days || []).filter(d => d.day_kind === "work"), cnt = k => work.filter(d => d.pay_type === k).length, hrPay = isHR && a.status === "pending_hr", avail = Math.max(Number(b.available || 0), 0);
  const payTable = hrPay ? `<h4>Pay type for each day</h4><p class="sub">Available with pay: <b>${n2(avail)}</b> day(s).${a.adjust_request ? " The Departmental/Divisional Head asked to adjust the extra days from future leave." : ""}</p>
    <div class="tw"><table style="min-width:0"><tr><th>Date</th><th>Pay type</th></tr>${work.map((d, i) => `<tr><td>${fd(d.leave_date)} <small>${new Date(d.leave_date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short" })}</small></td><td><select data-d="${d.leave_date}"><option value="paid"${i < avail ? " selected" : ""}>With pay</option><option value="unpaid"${i >= avail && !a.adjust_request ? " selected" : ""}>Without pay</option>${a.adjust_request ? `<option value="advance"${i >= avail ? " selected" : ""}>Adjust from future leave</option>` : ""}</select></td></tr>`).join("")}</table></div>` : "";
  modal(`<h3>Leave application · ${esc(a.emp_name)} (${esc(a.emp_code)})</h3><p>${badgeA(a)}</p>
  ${a.exceeds_balance ? `<div class="hint" style="background:var(--ysoft)">⚠ This request is ${n2(a.shortfall_days)} day(s) more than the available balance.${a.adjust_request ? " The Departmental/Divisional Head asked to adjust the extra days from future leave." : ""}</div>` : ""}
  <div class="kv"><div><small>Designation</small>${esc(a.designation)}</div><div><small>Project</small>${esc(pname(a.project_code))}</div><div><small>Leave type</small>${(LT[a.leave_type] || a.leave_type)} Leave</div>
  <div><small>Period</small>${fd(a.start_date)} to ${fd(a.end_date)}</div><div><small>Chargeable days</small><b>${n2(a.chargeable_days)}</b> (calendar ${a.total_calendar_days}, weekly off ${a.weekly_off_days}, holidays ${a.holiday_days})</div>
  <div><small>Balance ${yr} · ${esc(b.pool_name || "-")}</small>Entitled ${n2(b.entitlement)} + carry ${n2(b.carry_in)} · Used ${n2(b.used)} · Available ${n2(b.available)}</div>
  ${work.some(d => d.pay_type) ? `<div class="full"><small>Pay</small>With pay ${cnt("paid")} · Without pay ${cnt("unpaid")} · Adjusted from future leave ${cnt("advance")}</div>` : ""}
  <div><small>Contact</small>${esc(a.contact)}</div><div><small>Leave address</small>${esc(a.leave_address)}</div><div class="full"><small>Reason</small>${esc(a.reason)}</div>
  <div class="full"><small>Reliever</small>${esc(a.reliver_name || "-")} ${esc(a.reliver_designation || "")} ${esc(a.reliver_id || "")}</div></div>
  ${a.route ? `<h4>Approval route</h4><div style="display:flex;flex-wrap:wrap;gap:6px">${a.route.map((x, i) => { const m = a.status === "pending_route" ? (i < a.stage_idx ? "✓ " : i === a.stage_idx ? "⏳ " : "") : (["pending_hr", "approved"].includes(a.status) ? "✓ " : ""); return `<span class="b ${m === "✓ " ? "g" : m ? "y" : "x"}" style="font-size:12px;padding:5px 10px">${m}${esc(x.label)}: ${esc(x.name)}</span>` }).join("")}<span class="b b" style="font-size:12px;padding:5px 10px">HR Admin</span></div>` : ""}
  <h4>Approval history</h4>${hist.length ? hist.map(h => `<div class="hs"><b>${esc(h.stage)}</b> · ${esc(h.action)} · ${esc(h.actor_name)} (${esc(h.actor_emp_id)}) · ${new Date(h.created_at).toLocaleString("en-GB")}<br>${esc(h.comments)}</div>`).join("") : "<p class='empty'>None yet</p>"}
  ${payTable}
  ${act ? `<h4>Your decision</h4>${a.status === "pending_dept_head" && Number(a.shortfall_days) > 0 ? `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:500"><input type="checkbox" id="adj"> Request HR to adjust the extra ${n2(a.shortfall_days)} day(s) from future leave</label>` : ""}<label for="cm" style="margin-top:8px">Comment (required)</label><textarea id="cm"></textarea><div class="row"><button class="btn g" data-x="approve">Approve</button><button class="btn r" data-x="reject">Reject</button><button class="btn y" data-x="return">Return for correction</button></div>` : ""}
  ${isHR && a.status !== "cancelled" ? `<h4>HR actions</h4><label for="hx">Reason (required)</label><input id="hx"><div class="row"><button class="btn s y" data-hx="cancel">Cancel this leave</button><button class="btn s r" data-hx="delete">Delete permanently</button></div><p class="sub" style="margin-top:8px">Cancel keeps a "Cancelled" record for the employee and HR. Delete removes it completely (a copy stays in the audit log). Both give the days back, remove the application from the In-Charge and Head, and let the employee apply again for the same dates.</p>` : ""}
  <div class="row"><button class="btn s" id="cl">Close</button></div>`);
  $("#cl").onclick = closeM;
  $$("[data-x]", $("#modal")).forEach(b => b.onclick = guard(async () => {
    const c = $("#cm").value.trim(); if (!c) throw new Error("Comment is required.");
    const body = { p_app: id, p_action: b.dataset.x, p_comment: c };
    if (b.dataset.x === "approve") { body.p_adjust = !!($("#adj") && $("#adj").checked); if (hrPay) body.p_decisions = $$("select[data-d]", $("#modal")).map(s => ({ date: s.dataset.d, pay: s.value })) }
    await ok(sb.rpc("act_on_leave", body)); closeM(); toast("Done."); route();
  }));
  $$("[data-hx]", $("#modal")).forEach(b => b.onclick = guard(async () => {
    const r = $("#hx").value.trim(); if (!r) throw new Error("Please write the reason.");
    if (!confirm(b.dataset.hx === "delete" ? "Delete this leave permanently?" : "Cancel this leave?")) return;
    await ok(sb.rpc("hr_cancel_leave", { p_app: id, p_mode: b.dataset.hx, p_reason: r })); closeM(); toast(b.dataset.hx === "delete" ? "Leave deleted." : "Leave cancelled."); route();
  }));
}
H.view = d => openApp(d.id);
const appRows = (L, emp, unit) => L.map(a => `<tr><td>${fd(a.submitted_at)}</td>${emp ? `<td>${esc(a.emp_code)}</td><td>${esc(a.emp_name)}</td><td>${esc(a.designation)}</td>${unit ? `<td>${esc(onm(D.dp, a.department_id))}<br><small>${esc([a.section_id ? onm(D.sc, a.section_id) : "", a.wing_id ? onm(D.wg, a.wing_id) : ""].filter(Boolean).join(" · "))}</small></td>` : ""}<td>${esc(a.project_code)}</td>` : ""}<td>${(LT[a.leave_type] || a.leave_type)}</td><td>${fd(a.start_date)} – ${fd(a.end_date)}</td><td>${n2(a.chargeable_days)}</td><td>${badgeA(a)}</td>
  <td class="nw"><button class="btn s" data-a="view" data-id="${a.id}">View</button>${!emp && a.status === "returned" ? ` <button class="btn s g" data-a="edit" data-id="${a.id}">Edit</button>` : ""}${!emp && ["pending_accountant", "returned"].includes(a.status) ? ` <button class="btn s r" data-a="cancel" data-id="${a.id}">Cancel</button>` : ""}</td></tr>`).join("");

/* ---------- Employee ---------- */
let EDIT = null;
async function empView() {
  const fresh = (await ok(sb.from("profiles").select("*").eq("id", me.id)))[0]; if (fresh) me = { ...fresh, roles: me.roles };
  const yr = new Date().getFullYear();
  const [apps, bal] = await Promise.all([ok(sb.from("leave_applications").select("*").eq("employee_id", me.id).order("submitted_at", { ascending: false })), ok(sb.rpc("leave_balances", { p_emp: me.id, p_year: yr }))]);
  D.apps = apps; const cnt = s => apps.filter(a => s.some(x => a.status.startsWith(x))).length;
  const el = new Date(me.joining_date); el.setFullYear(el.getFullYear() + 1);
  D.pj = await ok(sb.from("projects").select("code,name").eq("code", me.project_code));
  const nmOf = async (t, id) => id ? ((await ok(sb.from(t).select("name").eq("id", id)))[0] || {}).name || "-" : "-";
  const [mOrg, mCat, mDep, mSec, mWng] = await Promise.all([nmOf("organizations", me.organization_id), nmOf("employee_categories", me.category_id), nmOf("departments", me.department_id), nmOf("sections", me.section_id), nmOf("wings", me.wing_id)]);
  const wo = (me.weekly_off || []).length ? me.weekly_off.map(d => WD[d]).join(", ") : "None";
  const e = EDIT || {};
  let TY = []; try { TY = (await ok(sb.rpc("my_leave_types"))) || [] } catch (x) { }
  let COL = []; try { COL = (await ok(sb.rpc("department_colleagues"))) || [] } catch (x) { }
  shell("Employee Dashboard", `<div class="card"><h3>My information</h3><div class="kv"><div><small>Employee ID</small>${esc(me.emp_id)}</div><div><small>Name</small>${esc(me.full_name)}</div><div><small>Designation</small>${esc(me.designation)}</div><div><small>Project</small>${esc(pname(me.project_code))}</div><div><small>Date of joining</small>${fd(me.joining_date)}</div><div><small>Contact</small>${esc(me.contact)}</div><div><small>Organization</small>${esc(mOrg)}</div><div><small>Category</small>${esc(mCat)}</div><div><small>Department</small>${esc(mDep)}</div><div><small>Section</small>${esc(mSec)}</div><div><small>Wing</small>${esc(mWng)}</div><div><small>Confirmation date</small>${fd(me.confirmation_date)}</div><div><small>Weekly off days</small>${esc(wo)}</div><div><small>Leave eligibility from</small>${fd(el)}</div></div></div>
  <div class="cards">${bal.map(x => card(n2(x.available), x.pool_name + " · available", "g")).join("")}${card(cnt(["pending"]), "Pending applications", "y")}${card(cnt(["rejected"]), "Rejected", "r")}</div>
  <div class="card"><h3>My leave balance ${yr}</h3>${bal.length ? tw(["Leave", "Entitlement", "Carry forward", "Used", "Pending", "Available"], bal.map(x => `<tr><td><b>${esc(x.pool_name)}</b></td><td>${n2(x.entitlement)}</td><td>${n2(x.carry_in)}</td><td>${n2(x.used)}</td><td>${n2(x.pending)}</td><td><b>${n2(x.available)}</b></td></tr>`).join("")) : `<p class="empty">No leave policy is active for your category yet. Please contact HR.</p>`}</div>
  <div class="card"><h3>${EDIT ? "Correct and resubmit leave" : "Apply for leave"}</h3><p class="sub">Your weekly off days and the holidays entered by HR are not counted.</p>
  <div class="f"><div><label for="lt">Type of Leave</label><select id="lt">${TY.length ? TY.map(t => `<option value="${esc(t.code)}">${esc(t.name)}</option>`).join("") : `<option value="">No leave type available</option>`}</select></div><div><label for="lc">Contact No during leave</label><input id="lc" type="tel" value="${esc(e.contact || me.contact)}"></div>
  <div><label for="lf">From Date</label><input id="lf" type="date" value="${e.start_date || ""}"></div><div><label for="lu">Till Date</label><input id="lu" type="date" value="${e.end_date || ""}"></div>
  <div class="full total"><div><small>Total chargeable days</small><strong id="ld">0 Days</strong></div><small id="lb"></small></div><div class="full hint" id="lw" hidden></div>
  <div class="full"><label for="lr">Reason of Leave</label><textarea id="lr">${esc(e.reason || "")}</textarea></div><div class="full"><label for="la">Leave Address</label><input id="la" value="${esc(e.leave_address || "")}"></div>
  <div class="full" style="position:relative"><label for="rs">Reliever (type part of a name or ID)</label><input id="rs" autocomplete="off" placeholder="Search a colleague of your department" value="${esc(e.reliver_name || "")}"><div id="rl" class="rl" hidden></div></div>
  <div><label for="ri">Reliever ID</label><input id="ri" readonly value="${esc(e.reliver_id || "")}"></div><div><label for="rd">Reliever Designation</label><input id="rd" readonly value="${esc(e.reliver_designation || "")}"></div></div>
  <div class="actions"><button class="btn" id="sub">${EDIT ? "Resubmit" : "Submit your Leave"}</button></div></div>
  <div class="card"><h3>My applications</h3>${tw(["Submitted", "Type", "Period", "Days", "Status", ""], appRows(apps, false))}</div>`);
  if (EDIT) $("#lt").value = e.leave_type;
  const calc = guard(async () => {
    const s = $("#lf").value, u = $("#lu").value, t = $("#lt").value, w = $("#lw"); w.hidden = true; w.innerHTML = "";
    if (!s || !u || u < s) { $("#ld").textContent = "0 Days"; $("#lb").textContent = u && u < s ? "End date is before start date" : ""; return }
    const r = (await ok(sb.rpc("leave_breakdown_emp", { p_emp: me.id, s, e: u })))[0];
    $("#ld").textContent = r.chargeable + (r.chargeable === 1 ? " Day" : " Days"); $("#lb").textContent = `${r.total} calendar days · ${r.weekly_off} weekly off · ${r.holiday} holiday`;
    if (!t) return;
    const bl = (await ok(sb.rpc("leave_balance_for", { p_emp: me.id, p_type: t, p_year: +s.slice(0, 4) })))[0];
    if (bl && r.chargeable > Number(bl.available)) {
      const x = r.chargeable - Math.max(Number(bl.available), 0); w.hidden = false;
      w.innerHTML = `Your available balance is <b>${n2(Math.max(Number(bl.available), 0))}</b> day(s) but you are asking for <b>${r.chargeable}</b>. <label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin-top:8px"><input type="checkbox" id="ac"> I understand that the extra ${n2(x)} day(s) will be decided by HR (without pay, or adjusted from my future leave if my Head requests it).</label>`;
    }
  });
  $("#lf").onchange = $("#lu").onchange = $("#lt").onchange = calc; calc();
  const showRl = () => { const q = $("#rs").value.trim().toLowerCase(), L = COL.filter(c => !q || (c.full_name + " " + c.emp_id).toLowerCase().includes(q)).slice(0, 8);
    $("#rl").innerHTML = L.length ? L.map(c => `<div class="ri" data-id="${esc(c.emp_id)}">${esc(c.full_name)} <small>${esc(c.emp_id)} · ${esc(c.designation)}</small></div>`).join("") : `<div class="ri">${COL.length ? "No match" : "No colleague found in your department"}</div>`; $("#rl").hidden = false };
  $("#rs").oninput = () => { $("#ri").value = ""; $("#rd").value = ""; showRl() }; $("#rs").onfocus = showRl;
  $("#rl").onclick = ev => { const r = ev.target.closest("[data-id]"); if (!r) return; const c = COL.find(x => x.emp_id === r.dataset.id); $("#rs").value = c.full_name; $("#ri").value = c.emp_id; $("#rd").value = c.designation; $("#rl").hidden = true };
  $("#sub").onclick = guard(async () => {
    if ($("#rs").value.trim() && !$("#ri").value) throw new Error("Choose the reliever from the list.");
    await ok(sb.rpc("submit_leave", { p_type: $("#lt").value, p_start: $("#lf").value, p_end: $("#lu").value, p_reason: $("#lr").value, p_address: $("#la").value, p_contact: $("#lc").value, p_rel_name: null, p_rel_des: null, p_rel_id: $("#ri").value, p_resubmit: EDIT ? EDIT.id : null, p_accept_shortfall: !!($("#ac") && $("#ac").checked) }));
    EDIT = null; toast("Leave application submitted."); empView();
  });
}
H.edit = d => { EDIT = D.apps.find(a => a.id === d.id); empView() };
H.cancel = async d => { await ok(sb.rpc("cancel_leave", { p_app: d.id })); toast("Application cancelled."); empView() };

/* ---------- Approval authorities ---------- */
let AT = "p";
async function apprView() {
  const all = (await ok(sb.from("leave_applications").select("*").order("submitted_at", { ascending: false }))).filter(a => a.employee_id !== me.id);
  const P = all.filter(canAct), n = s => all.filter(a => a.status === s).length, list = AT === "p" ? P : all;
  shell("Approval Dashboard", `<div class="cards">${card(P.length, "Pending for me", "y")}${card(n("approved"), "Approved", "g")}${card(n("rejected"), "Rejected", "r")}${card(n("returned"), "Returned", "y")}${card(all.length, "Total assigned")}</div>
  <div class="tabs"><button class="tab" data-a="at" data-v="p" aria-selected="${AT === "p"}">Pending</button><button class="tab" data-a="at" data-v="a" aria-selected="${AT === "a"}">All assigned</button></div>
  <div class="card">${tw(["Submitted", "Emp ID", "Name", "Designation", "Project", "Type", "Period", "Days", "Status", ""], appRows(list, true))}</div>`);
}
H.at = d => { AT = d.v; apprView() };

/* ---------- HR Admin ---------- */
const loadD = async () => {
  const T = ["profiles", "projects", "project_assignments", "designations", "holidays", "organizations", "employee_categories", "departments", "sections", "employee_roles", "unit_assignments", "leave_policies", "policy_pools", "policy_types", "leave_types", "divisions", "zones", "wings", "approval_rules"];
  const R = await Promise.all(T.map(t => sb.from(t).select("*")).concat([sb.from("leave_applications").select("*").order("submitted_at", { ascending: false })]));
  R.forEach(r => { if (r.error) throw r.error });
  const byId = (a, b) => a.id - b.id;
  D = { pf: R[0].data.sort((a, b) => a.emp_id.localeCompare(b.emp_id)), pj: R[1].data.sort((a, b) => a.code.localeCompare(b.code)), as: R[2].data, ds: R[3].data.sort(byId), ho: R[4].data.sort((a, b) => a.hdate.localeCompare(b.hdate)), og: R[5].data.sort(byId), ct: R[6].data.sort(byId), dp: R[7].data.sort(byId), sc: R[8].data.sort(byId), er: R[9].data, ua: R[10].data, lp: R[11].data.sort(byId), pp: R[12].data.sort(byId), ptp: R[13].data, lt: R[14].data, dv: R[15].data.sort(byId), zn: R[16].data.sort(byId), wg: R[17].data.sort(byId), ar: R[18].data.sort(byId), ap: R[19].data };
};
const has = (p, r) => p.role === "hr_admin" ? r === "hr_admin" : D.er.some(x => x.profile_id === p.id && x.role === r);
const onm = (list, id) => (list.find(x => x.id === id) || {}).name || "-";
const TBL = { og: "organizations", ct: "employee_categories", dp: "departments", sc: "sections", dv: "divisions", zn: "zones", wg: "wings" };
const nm = id => (D.pf.find(p => p.id === id) || {}).full_name || "-";
const srch = ph => `<input class="sq" placeholder="${ph}" style="margin-bottom:12px">`;
const hideRows = () => $$(".sq").forEach(i => i.oninput = () => { const q = i.value.toLowerCase(); $$("tr[data-s]").forEach(r => r.hidden = !r.dataset.s.includes(q)) });
async function hrView(tab) {
  if (tab) HT = tab; await loadD();
  const T = [["ov", "Overview"], ["reg", "Registrations"], ["emp", "Employees"], ["org", "Organization"], ["pol", "Leave policies"], ["dap", "Dept approvers"], ["rt", "Approval routes"], ["prj", "Projects"], ["apr", "Approvers"], ["trf", "Transfer"], ["des", "Designations"], ["hol", "Holidays"], ["lv", "Leave records"]];
  shell("HR Admin Dashboard", `<div class="tabs">${T.map(t => `<button class="tab" data-a="ht" data-v="${t[0]}" aria-selected="${HT === t[0]}">${t[1]}</button>`).join("")}</div><div class="card" id="pane"></div>`);
  $("#pane").innerHTML = await TABS[HT](); hideRows(); if (HT === "lv") lvBind(); if (HT === "trf") trfBind(); if (HT === "rt") rtDraw();
}
H.ht = d => hrView(d.v);
const act = (a, t, i = "id", x = "") => `<button class="btn s ${x}" data-a="${a}" data-${i}="${t}">`;
const TABS = {
  ov() {
    const ap = D.ap, c = s => ap.filter(a => a.status === s).length, emp = D.pf.filter(p => p.role !== "hr_admin");
    const W = ap.filter(a => a.status === "pending_hr");
    return `<div class="cards">${card(emp.length, "Total employees")}${card(emp.filter(p => p.status === "active").length, "Active", "g")}${card(emp.filter(p => p.status === "inactive").length, "Inactive")}${card(emp.filter(p => p.status === "pending").length, "Pending registrations", "y")}${card(D.pj.length, "Projects")}${card(ap.length, "Total applications")}
    ${card(c("pending_accountant"), "Pending Accountant", "y")}${card(c("pending_engineer"), "Pending Engineer", "y")}${card(c("pending_route"), "Pending (department route)", "y")}${card(c("pending_incharge"), "Pending In-Charge", "y")}${card(c("pending_dept_head"), "Pending Dept./Div. Head", "y")}${card(c("pending_regional_head"), "Pending Area Incharge", "y")}${card(W.length, "Pending HR", "y")}${card(c("approved"), "Approved", "g")}${card(c("rejected"), "Rejected", "r")}</div>
    <h3>Waiting for your final approval</h3>${tw(["Submitted", "Emp ID", "Name", "Designation", "Project", "Type", "Period", "Days", "Status", ""], appRows(W, true))}`;
  },
  reg() {
    const L = D.pf.filter(p => p.status === "pending");
    return tw(["ID", "Name", "Organization / Department", "Designation", "Project", "Contact", ""], L.map(u => `<tr><td>${esc(u.emp_id)}</td><td>${esc(u.full_name)}</td><td>${esc(onm(D.og, u.organization_id))}<br><small>${esc(onm(D.dp, u.department_id))}${u.section_id ? " · " + esc(onm(D.sc, u.section_id)) : ""}</small></td><td><span class="b y">${esc(u.designation)}</span></td><td>${esc(pname(u.project_code))}</td><td>${esc(u.contact)}</td>
    <td class="nw">${act("rok", u.id, "id", "g")}Review and approve</button> ${act("rno", u.id, "id", "r")}Reject</button></td></tr>`).join(""));
  },
  emp() {
    return srch("Search by ID, name, designation, organization, category or project") + tw(["ID", "Name", "Designation", "Organization / Category", "Project", "Permissions", "Weekly off", "Status", ""], D.pf.filter(p => p.role !== "hr_admin").map(u => `<tr data-s="${esc([u.emp_id, u.full_name, u.designation, onm(D.og, u.organization_id), onm(D.ct, u.category_id), u.project_code].join(" ").toLowerCase())}"><td>${esc(u.emp_id)}</td><td>${esc(u.full_name)}</td><td>${esc(u.designation)}</td><td>${esc(onm(D.og, u.organization_id))}<br><small>${esc(onm(D.ct, u.category_id))}</small></td><td>${esc(u.project_code || "-")}</td>
    <td>${esc(D.er.filter(x => x.profile_id === u.id).map(x => ROLE[x.role]).join(", "))}</td><td>${esc((u.weekly_off || []).map(d => WD[d]).join(", ") || "-")}</td><td><span class="b ${u.status === "active" ? "g" : u.status === "pending" ? "y" : "x"}">${u.status}</span></td>
    <td class="nw">${act("eed", u.id)}Edit</button> ${act("eadj", u.id)}Adjust leave</button> ${u.status === "active" || u.status === "inactive" ? act("etg", u.id, "id", "y") + (u.status === "active" ? "Deactivate" : "Activate") + "</button> " : ""}${act("epn", u.id)}Reset PIN</button> ${act("edl", u.id, "id", "r")}Delete</button></td></tr>`).join(""));
  },
  org() {
    const bt = (k, x) => `<button class="btn s" data-a="oren" data-k="${k}" data-id="${x.id}">Rename</button> <button class="btn s ${x.is_active ? "y" : "g"}" data-a="otg" data-k="${k}" data-id="${x.id}">${x.is_active ? "Deactivate" : "Activate"}</button>${k === "dp" || k === "sc" || k === "dv" || k === "zn" || k === "wg" ? ` <button class="btn s r" data-a="odel" data-k="${k}" data-id="${x.id}">Delete</button>` : ""}`;
    const st = x => `<span class="b ${x.is_active ? "g" : "x"}">${x.is_active ? "Active" : "Inactive"}</span>`;
    const ogo = D.og.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join(""), dpo = D.dp.map(d => `<option value="${d.id}">${esc(onm(D.og, d.organization_id))} · ${esc(d.name)}</option>`).join("");
    const add = (k, inner) => `<div class="f" style="grid-template-columns:2fr 2fr auto;align-items:end;margin-bottom:14px">${inner}<button class="btn s" data-a="oadd" data-k="${k}">Add</button></div>`;
    return `<p class="sub" style="text-align:left">Set up organizations, categories, departments and sections here. Deactivated items disappear from the registration form but old records stay.</p>
    <h3>Organizations</h3>${add("og", `<div><label for="n_og">New organization</label><input id="n_og"></div><div></div>`)}${tw(["Name", "Status", ""], D.og.map(o => `<tr><td>${esc(o.name)}</td><td>${st(o)}</td><td class="nw">${bt("og", o)}</td></tr>`).join(""))}
    <h3 style="margin-top:24px">Employee categories</h3>${add("ct", `<div><label for="p_ct">Organization</label><select id="p_ct">${ogo}</select></div><div><label for="n_ct">New category</label><input id="n_ct"></div>`)}
    <div class="f" style="grid-template-columns:2fr 2fr;margin:-4px 0 12px;align-items:center"><label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:0"><input type="checkbox" id="r_ct"> Project is required</label><select id="w_ct"><option value="department">Approval route: Department (In-Charge, Head, HR)</option><option value="project">Approval route: Project (Accountant, Engineer, Area Incharge, HR)</option></select></div>${tw(["Organization", "Category", "Project required", "Approval route", "Leave policy", "Status", ""], D.ct.map(c => `<tr><td>${esc(onm(D.og, c.organization_id))}</td><td>${esc(c.name)}</td><td>${c.requires_project ? "Yes" : "No"}</td><td><select data-c="cwf" data-id="${c.id}"><option value="department"${c.workflow === "department" ? " selected" : ""}>Department route</option><option value="project"${c.workflow === "project" ? " selected" : ""}>Project route</option></select></td><td><select data-c="cpol" data-id="${c.id}"><option value="">- none -</option>${D.lp.map(p => `<option value="${p.id}"${c.policy_id === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></td><td>${st(c)}</td><td class="nw">${bt("ct", c)}</td></tr>`).join(""))}
    <h3 style="margin-top:24px">Divisions</h3><p class="sub" style="text-align:left">A division groups several departments, so you can make one report for all of them. Choose each department's division in the Departments table below.</p>${add("dv", `<div><label for="p_dv">Organization</label><select id="p_dv">${ogo}</select></div><div><label for="n_dv">New division</label><input id="n_dv"></div>`)}${tw(["Organization", "Division", "Departments", "Status", ""], D.dv.map(v => `<tr><td>${esc(onm(D.og, v.organization_id))}</td><td>${esc(v.name)}</td><td>${D.dp.filter(d => d.division_id === v.id).length}</td><td>${st(v)}</td><td class="nw">${bt("dv", v)}</td></tr>`).join(""))}
    <h3 style="margin-top:24px">Zones</h3><p class="sub" style="text-align:left">A zone groups several projects for reports. Choose each project's zone in the Projects tab.</p>${add("zn", `<div><label for="p_zn">Organization</label><select id="p_zn">${ogo}</select></div><div><label for="n_zn">New zone</label><input id="n_zn"></div>`)}${tw(["Organization", "Zone", "Projects", "Status", ""], D.zn.map(z => `<tr><td>${esc(onm(D.og, z.organization_id))}</td><td>${esc(z.name)}</td><td>${D.pj.filter(p => p.zone_id === z.id).length}</td><td>${st(z)}</td><td class="nw">${bt("zn", z)}</td></tr>`).join(""))}
    <h3 style="margin-top:24px">Departments</h3>${add("dp", `<div><label for="p_dp">Organization</label><select id="p_dp">${ogo}</select></div><div><label for="n_dp">New department</label><input id="n_dp"></div>`)}${tw(["Organization", "Department", "Division", "Status", ""], D.dp.map(d => `<tr><td>${esc(onm(D.og, d.organization_id))}</td><td>${esc(d.name)}</td><td><select data-c="ddiv" data-id="${d.id}"><option value="">- none -</option>${D.dv.filter(v => v.organization_id === d.organization_id).map(v => `<option value="${v.id}"${d.division_id === v.id ? " selected" : ""}>${esc(v.name)}</option>`).join("")}</select></td><td>${st(d)}</td><td class="nw">${bt("dp", d)}</td></tr>`).join(""))}
    <h3 style="margin-top:24px">Sections</h3>${add("sc", `<div><label for="p_sc">Department</label><select id="p_sc">${dpo}</select></div><div><label for="n_sc">New section</label><input id="n_sc"></div>`)}${tw(["Department", "Section", "Wings", "Status", ""], D.sc.map(x => { const d = D.dp.find(y => y.id === x.department_id) || {}; return `<tr><td>${esc(onm(D.og, d.organization_id))} · ${esc(d.name)}</td><td>${esc(x.name)}</td><td>${D.wg.filter(w => w.section_id === x.id).length}</td><td>${st(x)}</td><td class="nw">${bt("sc", x)}</td></tr>` }).join(""))}
    <h3 style="margin-top:24px">Wings</h3><p class="sub" style="text-align:left">A wing is a part of a section. Employees and an In-Charge can belong to a wing.</p>${add("wg", `<div><label for="p_wg">Section</label><select id="p_wg">${D.sc.map(x => `<option value="${x.id}">${esc(onm(D.dp, x.department_id))} · ${esc(x.name)}</option>`).join("")}</select></div><div><label for="n_wg">New wing</label><input id="n_wg"></div>`)}${tw(["Section", "Wing", "Status", ""], D.wg.map(w => { const x = D.sc.find(y => y.id === w.section_id) || {}; return `<tr><td>${esc(onm(D.dp, x.department_id))} · ${esc(x.name)}</td><td>${esc(w.name)}</td><td>${st(w)}</td><td class="nw">${bt("wg", w)}</td></tr>` }).join(""))}`;
  },
  pol() {
    const acc = { full_year: "Full amount each year", monthly: "By month (first year)", daily: "Daily pro-rata (first year)" }, types = D.lt.filter(t => t.is_active);
    return `<p class="sub" style="text-align:left">A policy decides how many days an employee gets, when leave starts, carry-forward and the longest leave in one application. Give a policy to a category (Organization tab) or to one employee (Edit). A policy stays unused until it is <b>Active</b>.</p>
    <div class="f" style="grid-template-columns:3fr auto;align-items:end;margin-bottom:16px"><div><label for="np_n">New policy name</label><input id="np_n"></div><button class="btn s" data-a="padd2">Add policy</button></div>`
      + D.lp.map(p => { const pools = D.pp.filter(x => x.policy_id === p.id);
        return `<div class="card" style="box-shadow:none;border:1.5px solid var(--line);margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><b>${esc(p.name)}</b> <span class="b ${p.is_active ? "g" : "y"}">${p.is_active ? "Active" : "Inactive"}</span><br><small style="color:var(--mute)">${esc(p.notes || "")}</small></div><button class="btn s ${p.is_active ? "y" : "g"}" data-a="ptog" data-id="${p.id}">${p.is_active ? "Deactivate" : "Activate"}</button></div>
        ${tw(["Pool", "Days / year", "Starts after", "Counted", "Based on", "Carry forward", "Max consecutive", "Balance counted from", ""], pools.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${n2(x.annual_days)}</td><td>${x.wait_months} months${x.start_offset_days ? " + " + x.start_offset_days + " day" : ""}</td><td>${acc[x.accrual_method]}</td><td>${x.basis === "confirmation" ? "Confirmation date" : "Joining date"}</td><td>${x.carry_forward ? "Yes" + (x.carry_cap ? " (max " + n2(x.carry_cap) + ")" : "") : "No"}</td><td>${x.max_consecutive_days ? x.max_consecutive_days + " days" : "No limit"}</td><td>${x.ledger_start_year}</td><td><button class="btn s" data-a="pped" data-id="${x.id}">Edit</button></td></tr>`).join(""))}
        <div class="f" style="grid-template-columns:2fr 1fr auto;align-items:end;margin:12px 0"><div><label>Add a pool to this policy</label><input id="pn_${p.id}" placeholder="e.g. Annual Leave"></div><div><label>Days / year</label><input id="pd_${p.id}" type="number" step="0.5"></div><button class="btn s" data-a="pool_add" data-id="${p.id}">Add pool</button></div>
        <label>Which pool each leave type uses</label><div class="f">${types.map(t => { const cur = D.ptp.find(x => x.policy_id === p.id && x.leave_type === t.code); return `<div><small>${esc(t.name)}</small><select data-c="ptmap" data-p="${p.id}" data-t="${t.code}"><option value="">Not allowed</option>${pools.map(x => `<option value="${x.id}"${cur && cur.pool_id === x.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>` }).join("")}</div></div>` }).join("");
  },
  dap() {
    const op = (r, sel) => `<option value="">Not assigned</option>` + D.pf.filter(p => p.status === "active" && has(p, r)).map(p => `<option value="${p.id}"${p.id === sel ? " selected" : ""}>${esc(p.full_name)} (${esc(p.emp_id)})</option>`).join("");
    const ua = (k, id) => D.ua.find(x => x.kind === k && x.unit_id === id) || {};
    const sel = (k, id, slot, r) => `<select data-c="uasg" data-k="${k}" data-id="${id}" data-s="${slot}">${op(r, ua(k, id)[slot === "head" ? "head_id" : "incharge_id"])}</select>`;
    const LV = [["wing", "Wing In-Charge"], ["section", "Section In-Charge"], ["department", "Departmental Head"], ["division", "Divisional Head"]];
    const dept = d => `<tr><td style="padding-left:18px"><b>${esc(d.name)}</b><br><small style="color:var(--mute)">Default approvers for this department (tick at least two). For a wing, a section or one type of employee, use the Approval routes tab:</small><div class="chk" style="margin-top:2px">${LV.map(([k, l]) => `<label style="display:flex;gap:6px;align-items:center;font-weight:500;margin:0"><input type="checkbox" data-c="lvl" data-id="${d.id}" data-l="${k}"${(d.approval_levels || []).includes(k) ? " checked" : ""}> ${l}</label>`).join("")}</div></td>
      <td>${sel("department", d.id, "head", "dept_head")}</td><td>${sel("department", d.id, "incharge", "incharge")}<br><small style="color:var(--mute)">for employees without a section</small></td></tr>`
      + D.sc.filter(x => x.department_id === d.id).map(x => `<tr><td style="padding-left:40px">↳ Section: ${esc(x.name)}</td><td></td><td>${sel("section", x.id, "incharge", "incharge")}</td></tr>`
        + D.wg.filter(w => w.section_id === x.id).map(w => `<tr><td style="padding-left:62px">↳ Wing: ${esc(w.name)}</td><td></td><td>${sel("wing", w.id, "incharge", "wing_incharge")}</td></tr>`).join("")).join("");
    const rows = D.dv.map(v => `<tr style="background:var(--field)"><td><b>Division: ${esc(v.name)}</b></td><td>${sel("division", v.id, "head", "div_head")}</td><td></td></tr>` + D.dp.filter(d => d.division_id === v.id).map(dept).join("")).join("")
      + (D.dp.some(d => !d.division_id) ? `<tr style="background:var(--field)"><td colspan="3"><b>No division</b></td></tr>` + D.dp.filter(d => !d.division_id).map(dept).join("") : "");
    return `<p class="sub" style="text-align:left">Leave of employees on the <b>Department route</b> goes to the approvers you tick for their department, from the lowest level up (Wing In-Charge, Section In-Charge, Departmental Head, Divisional Head), and reaches HR only after <b>at least two different people</b> approved. A level is skipped when nobody is assigned, when it does not apply (for example no wing), or when the approver is the applicant. If fewer than two remain, the next levels are added automatically. One person may hold many places (for example a director in charge of several departments). Applications already submitted keep their route.</p>`
      + tw(["Place", "Head", "In-Charge"], rows);
  },
  rt() {
    const opts = `<datalist id="el">${D.pf.filter(p => p.status === "active" && p.role !== "hr_admin").map(p => `<option value="${esc(p.emp_id + " | " + p.full_name)}"></option>`).join("")}</datalist>`;
    const rows = D.ar.map(r => `<tr><td>${esc(ruleWhere(r))}</td><td>${r.category_id ? esc(onm(D.ct, r.category_id)) : "Everyone"}</td><td>${r.levels.map(l => `<span class="b b">${LVL[l]}</span>`).join(" → ")} → <span class="b g">HR</span></td><td>${r.topup ? "Add higher levels" : "Only who remains"}</td><td class="nw"><button class="btn s" data-a="redit" data-id="${r.id}">Edit</button> <button class="btn s r" data-a="rdel" data-id="${r.id}">Delete</button></td></tr>`).join("");
    return `<p class="sub" style="text-align:left">Choose who approves leave, and in which order, for a wing, a section, a department or one employee, and (if you like) only for one type of employee such as Officers or Other Staff. HR Admin always approves last. When several rules fit an employee, the most specific one is used: <b>the employee's own rule, then the wing, then the section, then the department</b>, and at each place a rule for the employee's own type comes before a rule for everyone. With no rule, the department's default levels (Dept approvers tab) are used. Applications already submitted keep their route.</p>${opts}
    <div class="card" style="box-shadow:none;border:1.5px solid var(--line)"><h3>Add or change a rule</h3><div id="rtf"></div></div>
    <h3>Rules</h3>${tw(["Applies to", "Employee type", "Approval order", "If fewer than two remain", ""], rows)}
    <h3 style="margin-top:22px">Check a route</h3><p class="sub" style="text-align:left">Pick an employee to see who will approve his or her leave, and which rule is used.</p>
    <div class="f" style="grid-template-columns:3fr auto;align-items:end"><div><label for="ck">Employee</label><input id="ck" list="el" placeholder="Type ID or name"></div><button class="btn s" data-a="rchk">Show route</button></div><div id="ckr" style="margin-top:12px"></div>`;
  },
  prj() {
    return `<div class="f" style="grid-template-columns:1fr 2fr 3fr auto;align-items:end"><div><label for="nc">Code</label><input id="nc" placeholder="ANTM"></div><div><label for="nn">Project Name</label><input id="nn"></div><div><label for="na">Address</label><input id="na"></div><button class="btn s" data-a="padd">Add</button></div>
    <div class="hint">Add many projects from Excel (.xlsx) or CSV. Row 1 headings: <b>Code</b>, <b>Name</b>, <b>Address</b>. Existing codes are updated. To change codes, add an optional <b>Old Code</b> column.<br><input type="file" id="fx" accept=".xlsx,.xls,.csv" style="margin-top:8px"></div><p class="sub">${D.pj.length} projects, sorted by code</p>` + srch("Search by code, name or address") +
      tw(["Code", "Name", "Address", "Zone", "Status", ""], D.pj.map(x => `<tr data-s="${esc((x.code + " " + x.name + " " + x.address).toLowerCase())}"><td><b>${esc(x.code)}</b></td><td>${esc(x.name)}</td><td>${esc(x.address)}</td><td><select data-c="pzone" data-id="${esc(x.code)}"><option value="">- none -</option>${D.zn.filter(z => !x.organization_id || z.organization_id === x.organization_id).map(z => `<option value="${z.id}"${x.zone_id === z.id ? " selected" : ""}>${esc(z.name)}</option>`).join("")}</select></td><td><span class="b ${x.is_active ? "g" : "x"}">${x.is_active ? "Active" : "Inactive"}</span></td><td class="nw">${act("ped", x.code, "c")}Edit</button> ${act("ptg", x.code, "c")}${x.is_active ? "Deactivate" : "Activate"}</button> ${act("pdl", x.code, "c", "r")}Delete</button></td></tr>`).join(""));
  },
  apr() {
    const op = (r, sel) => `<option value="">Not assigned</option>` + D.pf.filter(p => p.status === "active" && has(p, r)).map(p => `<option value="${p.id}"${p.id === sel ? " selected" : ""}>${esc(p.full_name)} (${esc(p.emp_id)})</option>`).join("");
    return `<p class="sub" style="text-align:left">One Accountant, one Project Engineer and one Area Incharge per project. Only people you gave that permission appear. Applications already submitted keep their original route.</p>` + srch("Search project") +
      tw(["Project", "Accountant", "Project Engineer", "Area Incharge"], D.pj.map(x => { const a = D.as.find(y => y.project_code === x.code) || {}; return `<tr data-s="${esc((x.code + " " + x.name + " " + x.address).toLowerCase())}"><td><b>${esc(x.code)}</b><br><small>${esc(x.name)}</small></td>${[["accountant", "accountant_id"], ["engineer", "engineer_id"], ["regional_head", "regional_head_id"]].map(k => `<td><select data-c="asg" data-p="${esc(x.code)}" data-k="${k[0]}">${op(k[0], a[k[1]])}</select></td>`).join("")}</tr>` }).join(""));
  },
  async trf() {
    const L = await ok(sb.from("audit_logs").select("*").eq("action", "transfer").order("created_at", { ascending: false }).limit(20));
    const E = await ok(sb.from("employee_transfers").select("*").order("created_at", { ascending: false }).limit(30));
    const ppl = []; D.pf.filter(p => p.status === "active").forEach(u => ["accountant", "engineer"].forEach(s => { if (has(u, s)) ppl.push([u, s]) }));
    const today = new Date().toISOString().slice(0, 10);
    return `<h3>Transfer an employee</h3><p class="sub" style="text-align:left">Move any employee between projects, head-office departments and sections, in any direction (project to head office, head office to project, department to department, section to section). After you pick the employee, the form shows the present place: change only what moves. Leave applications already submitted keep their original approvers.</p>${pdl(D.pj)}
    <div class="f"><div class="full" style="position:relative"><label for="te">Employee (type part of a name or ID)</label><input id="te" autocomplete="off" placeholder="Search an employee"><div id="tl" class="rl" hidden></div><input type="hidden" id="tid"></div>
    <div class="full hint" id="tcur" hidden></div>
    <div><label for="tpj">Project (empty = head office, no project)</label><input id="tpj" list="pl" placeholder="e.g. ANTM"></div><div><label for="tdp">Department</label><select id="tdp"></select></div>
    <div><label for="tsc">Section</label><select id="tsc"></select></div><div><label for="twg">Wing</label><select id="twg"></select></div><div><label for="tct">Category</label><select id="tct"></select></div>
    <div><label for="tds">Designation</label><select id="tds"></select></div><div><label for="tod">Transfer order date</label><input id="tod" type="date" value="${today}"></div>
    <div class="full"><label for="trs">Reason (required)</label><input id="trs"></div></div>
    <div class="actions"><button class="btn" data-a="etr">Transfer employee</button></div>
    <h3 style="margin-top:22px">Employee transfer history</h3>${tw(["Order date", "Employee", "From", "To", "Reason", "Duties removed"], E.map(t => `<tr><td>${fd(t.order_date || t.created_at)}</td><td>${esc(nm(t.employee_id))}</td><td>${esc(t.from_place)}<br><small>${esc(t.from_category || "")} · ${esc(t.from_designation || "")}</small></td><td>${esc(t.to_place)}<br><small>${esc(t.to_category || "")} · ${esc(t.to_designation || "")}</small></td><td>${esc(t.reason)}</td><td>${esc(t.cleared || "-")}</td></tr>`).join(""))}
    <h3 style="margin-top:26px">Move an Accountant or Project Engineer to another project</h3><p class="sub" style="text-align:left">This also puts them in that project's Accountant or Engineer place. Old applications keep their original approvers.</p>
    <div class="f"><div><label for="tp">Person</label><select id="tp">${ppl.map(([u, s]) => `<option value="${u.id}|${s}">${esc(u.full_name)} · ${ROLE[s]} · ${esc(u.project_code || "-")}</option>`).join("")}</select></div><div><label for="tc">New project</label><input id="tc" list="pl" placeholder="e.g. EDNB"></div></div>
    <div class="actions"><button class="btn" data-a="trf">Move</button></div>
    ${L.length ? "<ul>" + L.map(l => `<li>${fd(l.created_at)}: ${esc(nm(l.details.user))} moved ${esc(l.details.from || "-")} → ${esc(l.details.to)}</li>`).join("") + "</ul>" : ""}`;
  },
  des() {
    const ogo = `<option value="">All organizations</option>` + D.og.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join("");
    return `<p class="sub" style="text-align:left">These designations appear in the registration form. Choose an organization to show a designation only for that organization.</p><div class="f" style="grid-template-columns:2fr 2fr auto;align-items:end"><div><label for="nd">New designation</label><input id="nd"></div><div><label for="dorg">Organization</label><select id="dorg">${ogo}</select></div><button class="btn s" data-a="dadd">Add</button></div>
    <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px">${D.ds.map(d => `<span class="b b" style="font-size:13px;padding:6px 12px">${esc(d.name)}${d.organization_id ? " · " + esc(onm(D.og, d.organization_id).split(" ")[0]) : ""} <button class="lnk" data-a="ddel" data-id="${d.id}" style="color:var(--red)" aria-label="Remove">×</button></span>`).join("")}</div>`;
  },
  hol() {
    const y = HY, L = D.ho.filter(h => h.hdate.startsWith(y));
    return `<div class="f" style="grid-template-columns:1fr 1fr 1fr 2fr auto;align-items:end"><div><label for="hy">Year</label><input id="hy" type="number" value="${y}" data-c="hy"></div><div><label for="hd">Date</label><input id="hd" type="date"></div><div><label for="h2">To date (optional)</label><input id="h2" type="date"></div><div><label for="hn">Holiday name</label><input id="hn"></div><button class="btn s" data-a="hsave">Save</button></div><input type="hidden" id="ho">
    <p class="sub" style="text-align:left">${L.length} government holidays in ${y}. Every date listed here is excluded from leave days. Nothing else is excluded automatically.</p>` + tw(["Date", "Day", "Name", ""], L.map(h => `<tr><td>${fd(h.hdate)}</td><td>${new Date(h.hdate + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long" })}</td><td>${esc(h.name)}</td><td class="nw">${act("hed", h.hdate, "d")}Edit</button> ${act("hdl", h.hdate, "d", "r")}Delete</button></td></tr>`).join(""));
  },
  lv() {
    const yrs = [...new Set(D.ap.map(a => a.start_date.slice(0, 4)))].sort();
    return `<div class="f fl"><div style="grid-column:1/-1"><label>Places: a report for any mix of divisions, departments, sections, zones and projects</label><div id="plc" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div><button class="btn s" data-a="pick">Choose places</button> <button class="btn s r" data-a="pclr">Clear places</button></div><div><label>Search</label><input data-f="q" placeholder="ID, name, designation, project, approver" value="${esc(F.q)}"></div><div><label>Status</label><select data-f="st"><option value="">All</option>${Object.keys(ST).map(s => `<option value="${s}"${F.st === s ? " selected" : ""}>${ST[s][0]}</option>`).join("")}</select></div>
    <div><label>Year</label><select data-f="yr"><option value="">All</option>${yrs.map(y => `<option${F.yr === y ? " selected" : ""}>${y}</option>`).join("")}</select></div><div><label>Project</label><select data-f="pj"><option value="">All</option>${D.pj.map(p => `<option value="${esc(p.code)}"${F.pj === p.code ? " selected" : ""}>${esc(p.code)}</option>`).join("")}</select></div>
    <div><label>Leave starts from</label><input type="date" data-f="from" value="${F.from}"></div><div><label>Leave starts until</label><input type="date" data-f="to" value="${F.to}"></div>
    <div><label>Sort by</label><select data-f="sort"><option value="sub"${F.sort === "sub" ? " selected" : ""}>Submitted date (new first)</option><option value="start"${F.sort === "start" ? " selected" : ""}>Leave start date</option><option value="end"${F.sort === "end" ? " selected" : ""}>Leave end date</option><option value="id"${F.sort === "id" ? " selected" : ""}>Employee ID</option><option value="dept"${F.sort === "dept" ? " selected" : ""}>Department, section, employee</option><option value="proj"${F.sort === "proj" ? " selected" : ""}>Project, employee</option></select></div><div style="align-self:end"><button class="btn g" data-a="xl">Export to Excel</button></div></div><div id="lvt"></div>`;
  }
};
let HY = new Date().getFullYear(), F = { q: "", st: "", yr: "", pj: "", from: "", to: "", sort: "sub", pl: [] };
const wngName = id => { const w = D.wg.find(y => y.id === id); return w ? secName(w.section_id) + " · " + w.name : "-" };
const secName = id => { const x = D.sc.find(y => y.id === id); return x ? onm(D.dp, x.department_id) + " · " + x.name : "-" };
const PLN = k => { const [t, v] = k.split(":"); return t === "dv" ? "Division " + onm(D.dv, +v) : t === "dp" ? "Dept " + onm(D.dp, +v) : t === "sc" ? "Section " + secName(+v) : t === "wg" ? "Wing " + wngName(+v) : t === "zn" ? "Zone " + onm(D.zn, +v) : "Project " + v };
const divOf = a => (D.dp.find(x => x.id === a.department_id) || {}).division_id;
const zoneOf = a => (D.pj.find(x => x.code === a.project_code) || {}).zone_id;
const placeOK = a => !F.pl.length || F.pl.some(k => { const [t, v] = k.split(":"); return t === "dp" ? a.department_id === +v : t === "sc" ? a.section_id === +v : t === "wg" ? a.wing_id === +v : t === "dv" ? divOf(a) === +v : t === "zn" ? zoneOf(a) === +v : a.project_code === v });
const plcDraw = () => { const e = $("#plc"); if (e) e.innerHTML = F.pl.length ? F.pl.map(k => `<span class="b b" style="font-size:12px;padding:5px 10px">${esc(PLN(k))}</span>`).join("") : `<small style="color:var(--mute)">All places</small>` };
const filtered = () => {
  const q = F.q.toLowerCase(); let L = D.ap.filter(a => placeOK(a) && (!F.st || a.status === F.st) && (!F.yr || a.start_date.startsWith(F.yr)) && (!F.pj || a.project_code === F.pj) && (!F.from || a.start_date >= F.from) && (!F.to || a.start_date <= F.to) &&
    (!q || [a.emp_code, a.emp_name, a.designation, a.project_code, nm(a.accountant_id), nm(a.engineer_id), nm(a.regional_head_id), nm(a.incharge_id), nm(a.dept_head_id), onm(D.dp, a.department_id), onm(D.sc, a.section_id), onm(D.wg, a.wing_id)].join(" ").toLowerCase().includes(q)));
  const k = { sub: a => a.submitted_at, start: a => a.start_date, end: a => a.end_date, id: a => a.emp_code, dept: a => onm(D.dp, a.department_id) + "|" + onm(D.sc, a.section_id) + "|" + a.emp_code, proj: a => a.project_code + "|" + a.emp_code }[F.sort];
  return L.sort((a, b) => F.sort === "sub" ? (k(b) > k(a) ? 1 : -1) : (k(a) > k(b) ? 1 : -1));
};
const lvDraw = () => {
  const L = filtered(), days = L.reduce((t, a) => t + Number(a.chargeable_days), 0), ap = L.filter(a => a.status === "approved").reduce((t, a) => t + Number(a.chargeable_days), 0);
  $("#lvt").innerHTML = `<p class="sub" style="text-align:left"><b>${L.length}</b> applications · <b>${n2(days)}</b> leave days in total · <b>${n2(ap)}</b> days approved</p>` + tw(["Submitted", "Emp ID", "Name", "Designation", "Department / Section", "Project", "Type", "Period", "Days", "Status", ""], appRows(L, true, true));
};
const lvBind = () => { plcDraw(); lvDraw(); $$("[data-f]").forEach(i => i.oninput = i.onchange = () => { F[i.dataset.f] = i.value; lvDraw() }) };
H.pick = () => {
  const sel = new Set(F.pl), grp = (title, items) => items.length ? `<div style="margin-top:12px"><b>${title}</b>${items.map(([k, l]) => `<label class="pk" data-l="${esc(l.toLowerCase())}" style="display:flex;gap:8px;align-items:center;font-weight:500;margin:4px 0"><input type="checkbox" data-k="${esc(k)}"${sel.has(k) ? " checked" : ""}> ${esc(l)}</label>`).join("")}</div>` : "";
  modal(`<h3>Choose the places for the report</h3><p class="sub">Tick any mix. The report shows leave of employees who belonged to <b>any</b> ticked place when they applied. Example: a whole division, plus two sections of another department, plus a zone.</p><input id="pks" placeholder="Search" autocomplete="off">
  <div style="max-height:52vh;overflow:auto;margin-top:6px">${grp("Divisions (all their departments)", D.dv.map(v => ["dv:" + v.id, v.name]))}${grp("Zones (all their projects)", D.zn.map(z => ["zn:" + z.id, z.name]))}${grp("Departments", D.dp.map(d => ["dp:" + d.id, d.name]))}${grp("Sections", D.sc.map(x => ["sc:" + x.id, secName(x.id)]))}${grp("Wings", D.wg.map(w => ["wg:" + w.id, wngName(w.id)]))}${grp("Projects", D.pj.map(p => ["pj:" + p.code, p.code + " · " + p.name]))}</div>
  <div class="row"><button class="btn" id="sv">Show report</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#pks").oninput = e => { const q = e.target.value.trim().toLowerCase(); $$(".pk", $("#modal")).forEach(l => l.style.display = !q || l.dataset.l.includes(q) ? "flex" : "none") };
  $("#sv").onclick = () => { F.pl = $$("input[data-k]", $("#modal")).filter(c => c.checked).map(c => c.dataset.k); closeM(); plcDraw(); lvDraw() };
};
H.pclr = () => { F.pl = []; plcDraw(); lvDraw() };
H.xl = async () => {
  const list = filtered(); if (!list.length) throw new Error("No records to export.");
  const ids = list.map(a => a.id), hist = [];
  for (let i = 0; i < ids.length; i += 80) hist.push(...await ok(sb.from("approval_history").select("*").in("application_id", ids.slice(i, i + 80))));
  const keys = [...new Set(list.map(a => [a.employee_id, a.start_date.slice(0, 4), a.leave_type].join("|")))], bal = {}, tx = [];
  for (let i = 0; i < ids.length; i += 80) tx.push(...await ok(sb.from("leave_transactions").select("application_id,kind,days").in("application_id", ids.slice(i, i + 80))));
  await Promise.all(keys.map(async k => { const [e, y, t] = k.split("|"); bal[k] = (await ok(sb.rpc("leave_balance_for", { p_emp: e, p_type: t, p_year: +y })))[0] || {} }));
  const cm = (a, st, alt) => { const h = hist.filter(x => x.application_id === a.id && (x.stage === st || x.stage === alt)).sort((p, q) => p.created_at.localeCompare(q.created_at)).pop(); return h ? `${h.actor_name} (${h.action}): ${h.comments}` : "" };
  const dt = d => d ? new Date(d.length === 10 ? d + "T00:00:00" : d) : null;
  const C = [["Serial No", 8], ["Employee ID", 13], ["Employee Name", 24], ["Designation", 24], ["Project Name", 22], ["Organization", 24], ["Division", 18], ["Department", 20], ["Section", 18], ["Wing", 16], ["Zone", 14], ["Date of Joining", 15], ["Leave Type", 13], ["Leave Start Date", 15], ["Leave End Date", 15], ["Total Calendar Days", 12], ["Excluded Weekly Holidays", 13], ["Excluded Holidays (from Holiday tab)", 14], ["Total Chargeable Leave Days", 14], ["Days With Pay", 12], ["Days Without Pay", 12], ["Days Adjusted From Future Leave", 14], ["Accumulated Leave Entitlement (incl. carry forward)", 16], ["Approved Leave Days", 12], ["Available Leave Balance", 13], ["Submitted Date", 15], ["Application Status", 22], ["Accountant Name and Comments", 40], ["Project Engineer Name and Comments", 40], ["Area Incharge Name and Comments", 40], ["Wing In-Charge Name and Comments", 40], ["Section In-Charge Name and Comments", 40], ["Departmental Head Name and Comments", 40], ["Divisional Head Name and Comments", 40], ["HR Admin Comments", 40], ["Final Approval Date", 15]];
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Leave Records");
  C.forEach((c, i) => ws.getColumn(i + 1).width = c[1]);
  const fl = [F.pl.length ? "Places: " + F.pl.map(PLN).join(", ") : "All places", F.st && "Status: " + ST[F.st][0], F.yr && "Year: " + F.yr, F.pj && "Project: " + F.pj, F.from && "Leave starts from " + F.from, F.to && "Leave starts until " + F.to, F.q && "Search: " + F.q].filter(Boolean).join(" | ");
  ws.addRow(["Leave Records Report"]); ws.addRow(["Selected: " + fl]); ws.addRow(["Generated on " + new Date().toLocaleString("en-GB") + " | " + list.length + " applications"]); ws.addRow([]); ws.addRow(C.map(c => c[0]));
  ws.getCell("A1").font = { bold: true, size: 16 }; ws.getCell("A2").font = { italic: true }; ws.getCell("A3").font = { color: { argb: "FF6B7690" } };
  list.forEach((a, i) => { const b = bal[[a.employee_id, a.start_date.slice(0, 4), a.leave_type].join("|")] || {}, pay = k => tx.filter(x => x.application_id === a.id && x.kind === k).reduce((t, x) => t + Number(x.days), 0), p = D.pj.find(x => x.code === a.project_code);
    ws.addRow([i + 1, a.emp_code, a.emp_name, a.designation, p ? p.name : a.project_code, onm(D.og, a.organization_id), onm(D.dv, divOf(a)), onm(D.dp, a.department_id), a.section_id ? onm(D.sc, a.section_id) : "-", a.wing_id ? onm(D.wg, a.wing_id) : "-", onm(D.zn, zoneOf(a)), dt(a.joining_date), (LT[a.leave_type] || a.leave_type), dt(a.start_date), dt(a.end_date), a.total_calendar_days, a.weekly_off_days, a.holiday_days, Number(a.chargeable_days), pay("paid"), pay("unpaid"), pay("advance"), Number(b.entitlement || 0) + Number(b.carry_in || 0), Number(b.used || 0), Number(b.available || 0), dt(a.submitted_at), ST[a.status][0], cm(a, "Accountant"), cm(a, "Project Engineer"), cm(a, "Area Incharge"), cm(a, "Wing In-Charge"), cm(a, "Section In-Charge", "In-Charge"), cm(a, "Departmental Head", "Departmental/Divisional Head"), cm(a, "Divisional Head"), cm(a, "HR Admin"), dt(a.final_date)]) });
  const hr = ws.getRow(5); hr.height = 36; hr.eachCell(c => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF307DEF" } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true } });
  C.forEach((c, i) => { if (["Date of Joining", "Leave Start Date", "Leave End Date", "Submitted Date", "Final Approval Date"].includes(c[0])) ws.getColumn(i + 1).numFmt = "dd-mmm-yyyy"; else if (/^(Days With|Days Without|Days Adjusted|Total Chargeable|Accumulated|Approved Leave|Available)/.test(c[0])) ws.getColumn(i + 1).numFmt = "0.00" });
  ws.views = [{ state: "frozen", ySplit: 5 }]; ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: C.length } };
  const buf = await wb.xlsx.writeBuffer(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.download = "Leave_Records_" + new Date().toISOString().slice(0, 10) + ".xlsx"; a.click(); toast("Excel file created.");
};
/* HR handlers */
H.rok = d => {
  const u = D.pf.find(p => p.id === d.id), cats = D.ct.filter(c => c.organization_id === u.organization_id && c.is_active), g = guess(u.designation);
  modal(`<h3>Approve ${esc(u.full_name)} (${esc(u.emp_id)})</h3><p class="sub">${esc(u.designation)} · ${esc(onm(D.og, u.organization_id))}</p>${pdl(D.pj)}<div class="f">
  <div><label for="ak">Category</label><select id="ak">${cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></div><div><label for="af">Confirmation date (optional)</label><input id="af" type="date"></div>
  <div class="full"><label for="ap">Project (optional for some categories)</label><input id="ap" list="pl" value="${esc(u.project_code || "")}"></div>
  <div class="full"><label>Weekly off days</label>${wdBoxes([])}</div><div class="full"><label>Permissions</label>${permBoxes(g === "employee" ? ["employee"] : ["employee", g])}</div></div>
  <div class="row"><button class="btn g" id="sv">Approve</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => {
    const pv = $("#ap").value.trim(), pj = pv ? pcode(pv, D.pj) : null; if (pv && !pj) throw new Error("Choose a valid project.");
    const roles = $$("[data-r]", $("#modal")).filter(c => c.checked).map(c => c.dataset.r); if (!roles.length) throw new Error("Select at least one permission.");
    if (!$("#ak").value) throw new Error("Choose a category.");
    await ok(sb.rpc("hr_approve_registration", { p_user: u.id, p_category: +$("#ak").value, p_confirmation: $("#af").value || null, p_weekly_off: $$("[data-w]", $("#modal")).filter(c => c.checked).map(c => +c.dataset.w), p_roles: roles, p_project: pj }));
    closeM(); toast("Approved."); hrView();
  });
};
H.rno = async d => { await ok(sb.rpc("hr_review_registration", { p_user: d.id, p_approve: false, p_role: "employee" })); toast("Rejected."); hrView() };
H.etg = async d => { const u = D.pf.find(p => p.id === d.id); await ok(sb.from("profiles").update({ status: u.status === "active" ? "inactive" : "active" }).eq("id", d.id)); hrView() };
H.eed = d => {
  const u = D.pf.find(p => p.id === d.id), mine = D.er.filter(x => x.profile_id === u.id).map(x => x.role);
  const so = (list, sel, key = "id") => list.map(x => `<option value="${esc(x[key])}"${String(x[key]) === String(sel) ? " selected" : ""}>${esc(x.name)}</option>`).join("");
  const chk = (n, v, label, on) => `<label style="display:flex;gap:6px;align-items:center;font-weight:500;margin:0"><input type="checkbox" data-${n}="${v}"${on ? " checked" : ""}> ${label}</label>`;
  modal(`<h3>Edit ${esc(u.emp_id)}</h3>${pdl(D.pj)}<div class="f"><div class="full"><label for="en">Name</label><input id="en" value="${esc(u.full_name)}"></div>
  <div><label for="eo">Organization</label><select id="eo">${so(D.og, u.organization_id)}</select></div><div><label for="ek">Category</label><select id="ek"></select></div>
  <div><label for="ed">Designation</label><select id="ed">${so(D.ds, u.designation, "name")}</select></div><div><label for="ep">Project</label><input id="ep" list="pl" value="${esc(u.project_code || "")}"></div>
  <div><label for="eg">Department</label><select id="eg"></select></div><div><label for="es">Section</label><select id="es"></select></div><div class="full"><label for="ew">Wing</label><select id="ew"></select></div>
  <div><label for="ej">Date of joining</label><input id="ej" type="date" value="${u.joining_date || ""}"></div><div><label for="ef">Confirmation date</label><input id="ef" type="date" value="${u.confirmation_date || ""}"></div>
  <div><label for="ec">Contact</label><input id="ec" value="${esc(u.contact)}"></div><div><label for="em">Email</label><input id="em" value="${esc(u.email || "")}"></div>
  <div class="full"><label for="ea">Address</label><input id="ea" value="${esc(u.address || "")}"></div>
  <div class="full"><label for="epl">Leave policy for this employee</label><select id="epl"><option value="">Use the category's policy</option>${D.lp.map(p => `<option value="${p.id}"${u.policy_id === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
  <div class="full"><label>Weekly off days</label>${wdBoxes(u.weekly_off || [])}</div>
  <div class="full"><label>Permissions</label>${permBoxes(mine)}</div></div>
  <div class="row"><button class="btn" id="sv">Save</button><button class="btn s" id="cl">Cancel</button></div>`);
  const none = `<option value="">- none -</option>`;
  const fillW = first => $("#ew").innerHTML = none + so(D.wg.filter(x => x.section_id === +$("#es").value), first ? u.wing_id : "");
  const fillS = first => { $("#es").innerHTML = none + so(D.sc.filter(x => x.department_id === +$("#eg").value), first ? u.section_id : ""); fillW(first) };
  const fill = first => { const o = +$("#eo").value; $("#ek").innerHTML = so(D.ct.filter(c => c.organization_id === o), first ? u.category_id : ""); $("#eg").innerHTML = none + so(D.dp.filter(x => x.organization_id === o), first ? u.department_id : ""); fillS(first) };
  $("#eo").onchange = () => fill(false); $("#eg").onchange = () => fillS(false); $("#es").onchange = () => fillW(false); fill(true);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => {
    const pv = $("#ep").value.trim(), pj = pv ? pcode(pv, D.pj) : null; if (pv && !pj) throw new Error("Choose a valid project.");
    const n = x => $(x).value ? +$(x).value : null, roles = $$("[data-r]", $("#modal")).filter(c => c.checked).map(c => c.dataset.r);
    if (!roles.length) throw new Error("Select at least one permission.");
    await ok(sb.from("profiles").update({ full_name: $("#en").value.trim(), designation: $("#ed").value, project_code: pj, contact: $("#ec").value.trim(), email: $("#em").value.trim() || null, address: $("#ea").value.trim() || null, organization_id: n("#eo"), category_id: n("#ek"), department_id: n("#eg"), section_id: n("#es"), wing_id: n("#ew"), policy_id: n("#epl"), joining_date: $("#ej").value || u.joining_date, confirmation_date: $("#ef").value || null, weekly_off: $$("[data-w]", $("#modal")).filter(c => c.checked).map(c => +c.dataset.w) }).eq("id", u.id));
    await ok(sb.rpc("hr_set_roles", { p_user: u.id, p_roles: roles }));
    closeM(); toast("Saved."); hrView();
  });
};
H.oadd = async d => {
  const k = d.k, v = $("#n_" + k).value.trim(); if (!v) throw new Error("Name is required.");
  if (k !== "og" && !$("#p_" + k).value) throw new Error("Add the parent item first.");
  const row = k === "og" ? { name: v } : k === "ct" ? { name: v, organization_id: +$("#p_ct").value, requires_project: $("#r_ct").checked, workflow: $("#w_ct").value } : k === "dp" ? { name: v, organization_id: +$("#p_dp").value } : k === "dv" || k === "zn" ? { name: v, organization_id: +$("#p_" + k).value } : k === "wg" ? { name: v, section_id: +$("#p_wg").value } : { name: v, department_id: +$("#p_sc").value };
  await ok(sb.from(TBL[k]).insert(row)); toast("Added."); hrView();
};
H.otg = async d => { const x = D[d.k].find(r => r.id === +d.id); await ok(sb.from(TBL[d.k]).update({ is_active: !x.is_active }).eq("id", x.id)); hrView() };
H.oren = d => {
  const x = D[d.k].find(r => r.id === +d.id);
  modal(`<h3>Rename</h3><label for="rn">Name</label><input id="rn" value="${esc(x.name)}"><div class="row"><button class="btn" id="sv">Save</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => { const v = $("#rn").value.trim(); if (!v) throw new Error("Name is required."); await ok(sb.from(TBL[d.k]).update({ name: v }).eq("id", x.id)); closeM(); hrView() });
};
H.epn = d => { modal(`<h3>Reset PIN</h3><label for="np">New 4-digit PIN</label><input id="np" maxlength="4" inputmode="numeric"><div class="row"><button class="btn" id="sv">Reset</button><button class="btn s" id="cl">Cancel</button></div>`); $("#cl").onclick = closeM; $("#sv").onclick = guard(async () => { const p = $("#np").value; if (!/^\d{4}$/.test(p)) throw new Error("PIN must be 4 digits."); await ok(sb.rpc("hr_reset_pin", { p_user: d.id, p_password: pw(p) })); closeM(); toast("PIN changed.") }) };
H.edl = d => { const u = D.pf.find(p => p.id === d.id); modal(`<h3>Delete ${esc(u.full_name)}?</h3><p>This cannot be undone. Employees with leave history cannot be deleted. Deactivate them instead.</p><div class="row"><button class="btn r" id="sv">Yes, delete</button><button class="btn s" id="cl">Cancel</button></div>`); $("#cl").onclick = closeM; $("#sv").onclick = guard(async () => { await ok(sb.rpc("hr_delete_employee", { p_user: d.id })); closeM(); toast("Deleted."); hrView() }) };
H.padd = async () => { const c = $("#nc").value.trim().toUpperCase(), n = $("#nn").value.trim(); if (!c || !n) throw new Error("Code and name are required."); await ok(sb.from("projects").insert({ code: c, name: n, address: $("#na").value.trim() })); toast("Project added."); hrView() };
H.ped = d => {
  const p = D.pj.find(x => x.code === d.c);
  modal(`<h3>Edit project ${esc(p.code)}</h3><div class="f"><div class="full"><label for="pc">Project Code</label><input id="pc" value="${esc(p.code)}"></div><div class="full"><label for="pn">Project Name</label><input id="pn" value="${esc(p.name)}"></div><div class="full"><label for="pa">Address</label><input id="pa" value="${esc(p.address)}"></div></div>
  <p class="hint">If you change the code, it is replaced everywhere at once: employees, approvers, old and new leave records, reports. No data is lost.</p>
  <div class="row"><button class="btn" id="sv">Save</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => { const n = $("#pn").value.trim(); if (!n) throw new Error("Project name is required."); const nc = $("#pc").value.trim().toUpperCase(); if (!nc) throw new Error("Project code is required."); if (nc !== p.code) await ok(sb.rpc("hr_change_project_code", { p_old: p.code, p_new: nc })); await ok(sb.from("projects").update({ name: n, address: $("#pa").value.trim() }).eq("code", nc)); closeM(); toast("Project updated."); hrView() });
};
H.ptg = async d => { const p = D.pj.find(x => x.code === d.c); await ok(sb.from("projects").update({ is_active: !p.is_active }).eq("code", d.c)); hrView() };
H.pdl = async d => { await ok(sb.from("projects").delete().eq("code", d.c)); toast("Deleted."); hrView() };
CH.cwf = async (d, el) => { await ok(sb.from("employee_categories").update({ workflow: el.value }).eq("id", +d.id)); toast("Approval route saved."); hrView() };
const LVL = { wing: "Wing In-Charge", section: "Section In-Charge", department: "Departmental Head", division: "Divisional Head" }, LVO = ["wing", "section", "department", "division"];
const RF0 = sc => ({ id: null, scope: sc || "wing", unit: "", emp: "", category: "", order: [...LVO], on: ["wing", "section"], topup: true });
let RF = RF0();
const unitList = sc => sc === "department" ? D.dp.map(d => [d.id, onm(D.og, d.organization_id) + " · " + d.name]) : sc === "section" ? D.sc.map(x => [x.id, secName(x.id)]) : sc === "wing" ? D.wg.map(w => [w.id, wngName(w.id)]) : [];
const ruleWhere = r => r.scope === "employee" ? "Employee: " + nm(r.employee_id) : r.scope === "department" ? "Department: " + onm(D.dp, r.unit_id) : r.scope === "section" ? "Section: " + secName(r.unit_id) : "Wing: " + wngName(r.unit_id);
function rtDraw() {
  const e = $("#rtf"); if (!e) return;
  const sc = RF.scope, cats = D.ct.filter(c => c.is_active);
  e.innerHTML = `<div class="f"><div><label for="rf_sc">This rule is for</label><select id="rf_sc" data-c="rf" data-f="scope">${[["wing", "A wing"], ["section", "A section"], ["department", "A department"], ["employee", "One employee only"]].map(([v, l]) => `<option value="${v}"${sc === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    ${sc === "employee" ? `<div><label for="rf_em">Employee (ID or name)</label><input id="rf_em" list="el" data-c="rf" data-f="emp" value="${esc(RF.emp)}" placeholder="Type to search"></div>` : `<div><label for="rf_un">${sc === "wing" ? "Wing" : sc === "section" ? "Section" : "Department"}</label><select id="rf_un" data-c="rf" data-f="unit"><option value="">- choose -</option>${unitList(sc).map(([v, l]) => `<option value="${v}"${String(RF.unit) === String(v) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`}
    ${sc === "employee" ? "" : `<div class="full"><label for="rf_ct">Employee type (category)</label><select id="rf_ct" data-c="rf" data-f="category"><option value="">Everyone in this place</option>${cats.map(c => `<option value="${c.id}"${String(RF.category) === String(c.id) ? " selected" : ""}>${esc(c.name)} only</option>`).join("")}</select></div>`}
    <div class="full"><label>Who approves, in this order (tick, and move with the arrows). HR Admin always approves last.</label>
    ${RF.order.map((l, i) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)"><label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:0;flex:1"><input type="checkbox" data-c="rlv" data-l="${l}"${RF.on.includes(l) ? " checked" : ""}> ${LVL[l]}</label><button class="btn s" data-a="lvup" data-l="${l}"${i === 0 ? " disabled" : ""} aria-label="Move up">↑</button><button class="btn s" data-a="lvdn" data-l="${l}"${i === 3 ? " disabled" : ""} aria-label="Move down">↓</button></div>`).join("")}</div>
    <div class="full"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" data-c="rtp"${RF.topup ? " checked" : ""}> If fewer than two approvers remain (for example the applicant is one of them), add the next higher levels. Untick to go with the remaining approvers only.</label></div></div>
    <div class="row"><button class="btn" data-a="rsave">${RF.id ? "Save changes" : "Save rule"}</button>${RF.id ? `<button class="btn s" data-a="rclr">Cancel editing</button>` : ""}</div>`;
}
CH.rf = (d, el) => { RF[d.f] = el.value; if (d.f === "scope") { RF.unit = ""; rtDraw() } };
CH.rlv = (d, el) => { RF.on = el.checked ? [...RF.on, d.l] : RF.on.filter(x => x !== d.l) };
CH.rtp = (d, el) => { RF.topup = el.checked };
H.lvup = d => { const i = RF.order.indexOf(d.l); if (i > 0) { [RF.order[i - 1], RF.order[i]] = [RF.order[i], RF.order[i - 1]]; rtDraw() } };
H.lvdn = d => { const i = RF.order.indexOf(d.l); if (i >= 0 && i < RF.order.length - 1) { [RF.order[i + 1], RF.order[i]] = [RF.order[i], RF.order[i + 1]]; rtDraw() } };
H.redit = d => {
  const r = D.ar.find(x => x.id === +d.id), u = D.pf.find(p => p.id === r.employee_id);
  RF = { id: r.id, scope: r.scope, unit: r.unit_id ?? "", emp: u ? u.emp_id : "", category: r.category_id ?? "", order: [...r.levels, ...LVO.filter(l => !r.levels.includes(l))], on: [...r.levels], topup: r.topup };
  rtDraw(); const f = $("#rtf"); if (f && f.scrollIntoView) f.scrollIntoView({ behavior: "smooth" });
};
H.rclr = () => { RF = RF0(RF.scope); rtDraw() };
H.rdel = async d => { if (!confirm("Delete this rule?")) return; await ok(sb.rpc("hr_delete_rule", { p_id: +d.id })); toast("Rule deleted."); hrView() };
H.rsave = async () => {
  const levels = RF.order.filter(l => RF.on.includes(l)); if (levels.length < 2) throw new Error("Tick at least two approval levels.");
  let emp = null;
  if (RF.scope === "employee") { const u = D.pf.find(p => p.emp_id === RF.emp.split("|")[0].trim().toUpperCase()); if (!u) throw new Error("Choose the employee from the list."); emp = u.id }
  else if (!RF.unit) throw new Error("Choose the " + RF.scope + ".");
  await ok(sb.rpc("hr_save_rule", { p_id: RF.id, p_scope: RF.scope, p_unit: RF.scope === "employee" ? null : +RF.unit, p_employee: emp, p_category: RF.scope === "employee" || !RF.category ? null : +RF.category, p_levels: levels, p_topup: RF.topup }));
  toast("Rule saved."); RF = RF0(RF.scope); hrView();
};
H.rchk = async () => {
  const u = D.pf.find(p => p.emp_id === $("#ck").value.split("|")[0].trim().toUpperCase()); if (!u) throw new Error("Choose the employee from the list.");
  const out = $("#ckr"); out.innerHTML = "";
  try {
    const r = await ok(sb.rpc("hr_preview_route", { p_emp: u.id }));
    out.innerHTML = `<div class="hint"><b>${esc(u.full_name)}</b> · rule used: <b>${esc(r.source)}</b></div><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${r.route.map((x, i) => `<span class="b y" style="font-size:12px;padding:5px 10px">${i + 1}. ${esc(x.label)}: ${esc(x.name)}</span> →`).join(" ")} <span class="b g" style="font-size:12px;padding:5px 10px">HR Admin (final)</span></div>`;
  } catch (e) { out.innerHTML = `<div class="msg">${esc(e.message)}</div>` }
};
CH.lvl = async (d, el) => {
  const levels = $$(`input[data-c=lvl][data-id='${d.id}']`).filter(c => c.checked).map(c => c.dataset.l);
  try { await ok(sb.rpc("hr_set_levels", { p_dept: +d.id, p_levels: levels })); toast("Approval levels saved.") } catch (e) { toast(e.message, true) }
  hrView();
};
CH.uasg = async (d, el) => { await ok(sb.rpc("hr_assign_unit", { p_kind: d.k, p_id: +d.id, p_slot: d.s, p_user: el.value || null })); toast("Saved."); hrView() };
CH.ddiv = async (d, el) => { await ok(sb.from("departments").update({ division_id: el.value ? +el.value : null }).eq("id", +d.id)); toast("Division saved."); hrView() };
CH.pzone = async (d, el) => { await ok(sb.from("projects").update({ zone_id: el.value ? +el.value : null }).eq("code", d.id)); toast("Zone saved."); hrView() };
CH.cpol = async (d, el) => { await ok(sb.from("employee_categories").update({ policy_id: el.value ? +el.value : null }).eq("id", +d.id)); toast("Leave policy saved."); hrView() };
CH.ptmap = async (d, el) => {
  if (el.value) await ok(sb.from("policy_types").upsert({ policy_id: +d.p, leave_type: d.t, pool_id: +el.value }, { onConflict: "policy_id,leave_type" }));
  else await ok(sb.from("policy_types").delete().eq("policy_id", +d.p).eq("leave_type", d.t));
  toast("Saved."); hrView();
};
H.odel = d => {
  const x = D[d.k].find(r => r.id === +d.id);
  modal(`<h3>Delete ${esc(x.name)}?</h3><p>This cannot be undone. ${d.k === "dv" || d.k === "zn" ? "Only the group label is removed. Its " + (d.k === "dv" ? "departments" : "projects") + " stay and simply belong to no group." : "It only works when no employee belongs to it" + (d.k === "dp" ? " and it has no sections" : d.k === "sc" ? " and it has no wings" : "") + ". Otherwise use Deactivate."}</p><div class="row"><button class="btn r" id="sv">Yes, delete</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => { await ok(d.k === "dv" || d.k === "zn" ? sb.rpc("hr_delete_group", { p_kind: d.k === "dv" ? "division" : "zone", p_id: x.id }) : sb.rpc("hr_delete_unit", { p_kind: d.k === "dp" ? "department" : d.k === "wg" ? "wing" : "section", p_id: x.id })); closeM(); toast("Deleted."); hrView() });
};
H.padd2 = async () => { const v = $("#np_n").value.trim(); if (!v) throw new Error("Name is required."); await ok(sb.from("leave_policies").insert({ name: v, is_active: false })); toast("Policy added (inactive until you activate it)."); hrView() };
H.ptog = async d => { const p = D.lp.find(x => x.id === +d.id); await ok(sb.from("leave_policies").update({ is_active: !p.is_active }).eq("id", p.id)); hrView() };
H.pool_add = async d => { const n = $("#pn_" + d.id).value.trim(), v = $("#pd_" + d.id).value; if (!n || v === "") throw new Error("Pool name and days per year are required."); await ok(sb.from("policy_pools").insert({ policy_id: +d.id, name: n, annual_days: +v })); toast("Pool added. Edit it to set the other rules."); hrView() };
H.pped = d => {
  const x = D.pp.find(r => r.id === +d.id), so = (v, l) => `<option value="${v}"${x[l[0]] === v ? " selected" : ""}>${l[1]}</option>`;
  modal(`<h3>Edit pool: ${esc(x.name)}</h3><div class="f"><div class="full"><label for="qn">Pool name</label><input id="qn" value="${esc(x.name)}"></div>
  <div><label for="qd">Days per year</label><input id="qd" type="number" step="0.5" value="${x.annual_days}"></div><div><label for="qb">Based on</label><select id="qb"><option value="joining"${x.basis === "joining" ? " selected" : ""}>Joining date</option><option value="confirmation"${x.basis === "confirmation" ? " selected" : ""}>Confirmation date</option></select></div>
  <div><label for="qw">Leave starts after (months)</label><input id="qw" type="number" value="${x.wait_months}"></div><div><label for="qo">Plus extra days</label><input id="qo" type="number" value="${x.start_offset_days}"></div>
  <div class="full"><label for="qa">How the first year is counted</label><select id="qa"><option value="full_year"${x.accrual_method === "full_year" ? " selected" : ""}>Full amount (no proration)</option><option value="monthly"${x.accrual_method === "monthly" ? " selected" : ""}>By month: days x months left / 12 (the start month counts)</option><option value="daily"${x.accrual_method === "daily" ? " selected" : ""}>Daily: days / 365 or 366 x days left</option></select></div>
  <div><label for="qc">Carry forward unused days</label><select id="qc"><option value="no"${x.carry_forward ? "" : " selected"}>No - unused days expire on 31 December</option><option value="yes"${x.carry_forward ? " selected" : ""}>Yes - unused days move to next year</option></select></div><div><label for="qp">Carry-forward limit (empty = none)</label><input id="qp" type="number" step="0.5" value="${x.carry_cap ?? ""}"></div>
  <div><label for="qm">Longest leave in one application, calendar days (empty = no limit)</label><input id="qm" type="number" value="${x.max_consecutive_days ?? ""}"></div><div><label for="qy">Balance counted from year</label><input id="qy" type="number" value="${x.ledger_start_year}"></div></div>
  <p class="hint">Changes apply to everyone who uses this policy, for all balances calculated from now on. Past approved leave is not changed.</p>
  <div class="row"><button class="btn" id="sv">Save</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => {
    const n = $("#qn").value.trim(); if (!n || $("#qd").value === "") throw new Error("Name and days per year are required.");
    await ok(sb.from("policy_pools").update({ name: n, annual_days: +$("#qd").value, basis: $("#qb").value, wait_months: +$("#qw").value || 0, start_offset_days: +$("#qo").value || 0, accrual_method: $("#qa").value, carry_forward: $("#qc").value === "yes", carry_cap: $("#qp").value === "" ? null : +$("#qp").value, max_consecutive_days: $("#qm").value === "" ? null : +$("#qm").value, ledger_start_year: +$("#qy").value || new Date().getFullYear() }).eq("id", x.id));
    closeM(); toast("Saved."); hrView();
  });
};
H.eadj = d => {
  const u = D.pf.find(p => p.id === d.id), pol = u.policy_id || (D.ct.find(c => c.id === u.category_id) || {}).policy_id, pools = D.pp.filter(x => x.policy_id === pol);
  if (!pools.length) throw new Error("This employee has no leave policy yet. Give a policy to the category or to the employee first.");
  modal(`<h3>Adjust leave: ${esc(u.full_name)}</h3><p class="sub">Use this for an opening balance (for example unused leave brought from last year) or a correction. Every change is saved with your reason.</p>
  <div class="f"><div class="full"><label for="jp">Leave pool</label><select id="jp">${pools.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></div><div><label for="jy">Year</label><input id="jy" type="number" value="${new Date().getFullYear()}"></div><div><label for="jd">Days (minus to reduce)</label><input id="jd" type="number" step="0.5"></div><div class="full"><label for="jr">Reason (required)</label><input id="jr"></div></div>
  <div class="row"><button class="btn" id="sv">Save</button><button class="btn s" id="cl">Cancel</button></div>`);
  $("#cl").onclick = closeM;
  $("#sv").onclick = guard(async () => { await ok(sb.rpc("hr_adjust_leave", { p_emp: u.id, p_pool: +$("#jp").value, p_year: +$("#jy").value, p_days: +$("#jd").value, p_reason: $("#jr").value })); closeM(); toast("Balance adjusted."); hrView() });
};
CH.asg = async (d, el) => { await ok(sb.rpc("hr_assign", { p_project: d.p, p_slot: d.k, p_user: el.value || null })); toast("Assignment saved."); hrView() };
const placeOf = u => [u.project_code ? "Project " + u.project_code : "", u.department_id ? "Dept " + onm(D.dp, u.department_id) : "", u.section_id ? "Section " + onm(D.sc, u.section_id) : "", u.wing_id ? "Wing " + onm(D.wg, u.wing_id) : ""].filter(Boolean).join(" · ") || "No project or department";
function trfBind() {
  const emps = D.pf.filter(p => p.status === "active" && p.role !== "hr_admin"), none = `<option value="">- none -</option>`, keep = `<option value="">- keep as now -</option>`;
  const opt = (list, f) => list.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
  const fillWg = () => { $("#twg").innerHTML = none + opt(D.wg.filter(x => x.section_id === +$("#tsc").value && x.is_active)) };
  const fillSec = () => { $("#tsc").innerHTML = none + opt(D.sc.filter(x => x.department_id === +$("#tdp").value && x.is_active)); fillWg() };
  const pick = u => {
    const o = u.organization_id;
    $("#te").value = `${u.full_name} (${u.emp_id})`; $("#tid").value = u.id; $("#tl").hidden = true;
    $("#tcur").hidden = false; $("#tcur").innerHTML = `Now: <b>${esc(placeOf(u))}</b> · ${esc(onm(D.ct, u.category_id))} · ${esc(u.designation)}`;
    $("#tpj").value = u.project_code || "";
    $("#tdp").innerHTML = none + opt(D.dp.filter(x => x.organization_id === o && x.is_active)); $("#tdp").value = u.department_id || ""; fillSec(); $("#tsc").value = u.section_id || ""; fillWg(); $("#twg").value = u.wing_id || "";
    $("#tct").innerHTML = keep + opt(D.ct.filter(c => c.organization_id === o && c.is_active));
    $("#tds").innerHTML = keep + D.ds.filter(x => !x.organization_id || x.organization_id === o).map(x => `<option>${esc(x.name)}</option>`).join("");
  };
  const show = () => {
    const q = $("#te").value.trim().toLowerCase(), L = emps.filter(u => !q || (u.full_name + " " + u.emp_id).toLowerCase().includes(q)).slice(0, 8);
    $("#tl").innerHTML = L.length ? L.map(u => `<div class="ri" data-id="${u.id}">${esc(u.full_name)} <small>${esc(u.emp_id)} · ${esc(placeOf(u))}</small></div>`).join("") : `<div class="ri">No match</div>`; $("#tl").hidden = false;
  };
  $("#te").oninput = () => { $("#tid").value = ""; $("#tcur").hidden = true; show() }; $("#te").onfocus = show;
  $("#tl").onclick = ev => { const r = ev.target.closest("[data-id]"); if (r) pick(emps.find(x => x.id === r.dataset.id)) };
  $("#tdp").onchange = fillSec; $("#tsc").onchange = fillWg;
}
H.etr = async () => {
  const id = $("#tid").value; if (!id) throw new Error("Choose the employee from the list.");
  const pv = $("#tpj").value.trim(), pj = pv ? pcode(pv, D.pj) : null; if (pv && !pj) throw new Error("Choose a valid project from the list.");
  if (!$("#trs").value.trim()) throw new Error("Please write the reason.");
  const msg = await ok(sb.rpc("hr_transfer_employee", { p_user: id, p_project: pj, p_department: $("#tdp").value ? +$("#tdp").value : null, p_section: $("#tsc").value ? +$("#tsc").value : null, p_wing: $("#twg").value ? +$("#twg").value : null, p_category: $("#tct").value ? +$("#tct").value : null, p_designation: $("#tds").value || null, p_order_date: $("#tod").value || null, p_reason: $("#trs").value }));
  toast("Employee transferred." + (msg ? " Removed from: " + msg : "")); hrView();
};
H.trf = async () => { const c = pcode($("#tc").value, D.pj); if (!c) throw new Error("Choose a project from the list."); const [tu, ts] = $("#tp").value.split("|"); await ok(sb.rpc("hr_transfer", { p_user: tu, p_project: c, p_slot: ts })); toast("Transfer done."); hrView() };
H.dadd = async () => { const v = $("#nd").value.trim(); if (!v) return; await ok(sb.from("designations").insert({ name: v, organization_id: $("#dorg").value ? +$("#dorg").value : null })); hrView() };
H.ddel = async d => { await ok(sb.from("designations").delete().eq("id", d.id)); hrView() };
CH.hy = (d, el) => { HY = el.value; hrView() };
H.hed = d => { const h = D.ho.find(x => x.hdate === d.d); $("#hd").value = h.hdate; $("#hn").value = h.name; $("#ho").value = h.hdate };
H.hsave = async () => { const d = $("#hd").value, e = $("#h2").value || d, n = $("#hn").value.trim(), o = $("#ho").value; if (!d || !n) throw new Error("Date and name are required."); if (e < d) throw new Error("To date is before the start date.");
  const rows = []; for (let t = new Date(d + "T00:00:00"); t <= new Date(e + "T00:00:00") && rows.length < 400; t.setDate(t.getDate() + 1)) rows.push({ hdate: t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"), name: n });
  if (o && o !== d) await ok(sb.from("holidays").delete().eq("hdate", o)); await ok(sb.from("holidays").upsert(rows)); HY = d.slice(0, 4); toast("Holiday saved."); hrView() };
H.hdl = async d => { await ok(sb.from("holidays").delete().eq("hdate", d.d)); hrView() };
document.addEventListener("change", guard(async e => {
  if (e.target.id !== "fx" || !e.target.files[0]) return;
  const wb = XLSX.read(await e.target.files[0].arrayBuffer(), { type: "array" }), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" }), out = {};
  rows.forEach(o => { const g = (k, ex) => { const key = Object.keys(o).find(x => { const m = x.toLowerCase().replace(/[^a-z]/g, ""); return m.includes(k) && !(ex && m.includes(ex)) }); return key ? String(o[key]).trim() : "" }; const code = g("code", "old").toUpperCase(); if (code) out[code] = { code, name: g("name") || code, address: g("address"), old: g("oldcode").toUpperCase() } });
  const L = Object.values(out); if (!L.length) throw new Error("No rows found. Row 1 must have: Code, Name, Address.");
  let ren = 0; for (const r of L) if (r.old && r.old !== r.code && D.pj.some(x => x.code === r.old) && !D.pj.some(x => x.code === r.code)) { await ok(sb.rpc("hr_change_project_code", { p_old: r.old, p_new: r.code })); ren++ }
  const rows2 = L.map(r => ({ code: r.code, name: r.name, address: r.address }));
  for (let i = 0; i < rows2.length; i += 200) await ok(sb.from("projects").upsert(rows2.slice(i, i + 200), { onConflict: "code" }));
  toast(L.length + " projects imported" + (ren ? ", " + ren + " codes changed" : "") + "."); hrView();
}));

/* ---------- Start ---------- */
sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT" && me) { me = null; authView("login"); toast("Your session ended. Please login again.", true) } });
window.addEventListener("unhandledrejection", e => toast((e.reason && e.reason.message) || "Something went wrong", true));
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
boot().catch(e => { authView("login"); toast(e.message, true) });

/** Deploy as a Google Apps Script web app. See REGISTRATION_SETUP.md. */
const HEADERS = ["Submitted at (UTC)", "First name", "Last name", "Email", "School", "Grade", "Experience", "Team status", "Teammates", "Notes", "Data consent"];
function doPost(e) {
  const output = (value) => ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty("REGISTRATION_SECRET");
    if (!secret || body.secret !== secret) return output({ ok: false });
    const r = body.registration;
    const limits = {firstName:80,lastName:80,email:254,school:150,grade:2,experience:40,team:40,teammates:400,notes:1000};
    if (!r || r.consent !== true) return output({ ok: false });
    for (const key in limits) if (typeof r[key] !== "string" || r[key].length > limits[key]) return output({ ok: false });
    if (!r.firstName.trim() || !r.lastName.trim() || !r.school.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return output({ ok: false });
    if (!["6","7","8","9","10","11","12"].includes(r.grade) || !["Just getting started","Some experience","Experienced builder"].includes(r.experience) || !["Looking for teammates","Already have a team","Planning to work solo"].includes(r.team)) return output({ ok: false });
    lock.waitLock(15000);
    const sheet = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID")).getSheetByName("Registrations");
    if (!sheet || sheet.getRange(1,1).getValue() !== HEADERS[0]) return output({ok:false});
    // Normalize emails for idempotent retries; do not overwrite an earlier signup.
    const email = r.email.trim().toLowerCase();
    const emails = sheet.getLastRow() > 1 ? sheet.getRange(2,4,sheet.getLastRow()-1,1).getDisplayValues().flat() : [];
    if (emails.some(value => value.trim().toLowerCase() === email)) return output({ ok: true });
    // A shared, persistent burst limit protects the sheet across server instances.
    const cache = CacheService.getScriptCache();
    const key = "registrations:" + Math.floor(Date.now()/60000);
    const count = Number(cache.get(key) || 0);
    if (count >= 30) return output({ok:false,code:"RATE_LIMIT"});
    cache.put(key,String(count+1),120);
    // Prefix user strings so spreadsheet software cannot execute formulas on export.
    const safe = value => "'" + String(value || "");
    sheet.appendRow([new Date().toISOString(),safe(r.firstName),safe(r.lastName),safe(email),safe(r.school),safe(r.grade),safe(r.experience),safe(r.team),safe(r.teammates),safe(r.notes),"Agreed"]);
    SpreadsheetApp.flush();
    return output({ ok: true });
  } catch (_) { return output({ ok: false }); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}
function setupRegistrations() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("REGISTRATION_SECRET") || !props.getProperty("SPREADSHEET_ID")) throw new Error("Set the two Script Properties first.");
  const book = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID"));
  const sheet = book.getSheetByName("Registrations") || book.insertSheet("Registrations");
  if (sheet.getLastRow() !== 0) throw new Error("Registrations already has data. Setup stopped without changing it.");
  sheet.appendRow(HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1,1,1,HEADERS.length).setBackground("#183e80").setFontColor("#ffffff").setFontWeight("bold");
  sheet.getRange(1,1,1,HEADERS.length).createFilter();
  sheet.autoResizeColumns(1,HEADERS.length);
}

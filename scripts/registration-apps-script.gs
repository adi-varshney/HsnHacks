/** Deploy as a Google Apps Script web app. See REGISTRATION_SETUP.md. */
const HEADERS = ["Submitted at (UTC)", "First name", "Last name", "School email (older entries may differ)", "School", "Grade", "Experience", "Team status", "Teammates", "Notes", "Data consent", "Personal email"];
const LEGACY_HEADERS = HEADERS.slice(0, 11).map((header, index) => index === 3 ? "Email" : header);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SCHOOL_EMAIL_PATTERN = /^[^\s@]+@wwprsd\.org$/;

function prepareRegistrationColumns(sheet) {
  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  const current = headerRange.getValues()[0];
  if (HEADERS.every((header, index) => header === current[index])) return;
  const empty = current.every(value => value === "") && sheet.getLastRow() === 0;
  const legacy = LEGACY_HEADERS.every((header, index) => header === current[index]) && current[11] === "";
  if (!empty && !legacy) throw new Error("Unexpected Registrations headers. No data was changed.");

  const filter = sheet.getFilter();
  if (filter && filter.getRange().getLastColumn() === LEGACY_HEADERS.length) {
    const criteria = LEGACY_HEADERS.map((_, index) => filter.getColumnFilterCriteria(index + 1));
    const rowCount = Math.max(filter.getRange().getNumRows(), sheet.getLastRow(), 2);
    filter.remove();
    const expanded = sheet.getRange(1, 1, rowCount, HEADERS.length).createFilter();
    criteria.forEach((criterion, index) => {
      if (criterion) expanded.setColumnFilterCriteria(index + 1, criterion);
    });
  } else if (!filter) {
    sheet.getRange(1, 1, sheet.getMaxRows(), HEADERS.length).createFilter();
  }
  headerRange.setValues([HEADERS]).setBackground("#183e80").setFontColor("#ffffff").setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(4, 245);
  sheet.setColumnWidth(12, 245);
}

function doPost(e) {
  const output = (value) => ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty("REGISTRATION_SECRET");
    if (!secret || body.secret !== secret) return output({ ok: false });
    const r = body.registration;
    const limits = {firstName:80,lastName:80,school:150,grade:2,experience:40,team:40,teammates:400,notes:1000};
    if (!r || r.consent !== true) return output({ ok: false });
    for (const key in limits) if (typeof r[key] !== "string" || r[key].length > limits[key]) return output({ ok: false });
    if (!r.firstName.trim() || !r.lastName.trim() || !r.school.trim()) return output({ ok: false });
    // Keep the existing website working while its production deployment switches over.
    const legacyPayload = r.schoolEmail === undefined && r.personalEmail === undefined;
    const primary = legacyPayload ? r.email : r.schoolEmail;
    const secondary = r.personalEmail ?? "";
    if (typeof primary !== "string" || primary.length > 254 || typeof secondary !== "string" || secondary.length > 254) return output({ ok: false });
    const schoolEmail = primary.trim().toLowerCase();
    const personalEmail = secondary.trim().toLowerCase();
    if (!(legacyPayload ? EMAIL_PATTERN : SCHOOL_EMAIL_PATTERN).test(schoolEmail)) return output({ ok: false });
    if (personalEmail && (!EMAIL_PATTERN.test(personalEmail) || personalEmail.endsWith("@wwprsd.org"))) return output({ ok: false });
    if (!["6","7","8","9","10","11","12"].includes(r.grade) || !["Just getting started","Some experience","Experienced builder"].includes(r.experience) || !["Looking for teammates","Already have a team","Planning to work solo"].includes(r.team)) return output({ ok: false });
    lock.waitLock(15000);
    const sheet = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID")).getSheetByName("Registrations");
    if (!sheet) return output({ ok: false });
    prepareRegistrationColumns(sheet);
    // A shared personal inbox can be used by siblings. Deduplicate by school email only.
    const lastRow = sheet.getLastRow();
    const emails = lastRow > 1 ? sheet.getRange(2, 4, lastRow - 1, 1).getDisplayValues().flat() : [];
    if (emails.some(value => value.trim().toLowerCase() === schoolEmail)) return output({ ok: true });
    // A shared, persistent burst limit protects the sheet across server instances.
    const cache = CacheService.getScriptCache();
    const key = "registrations:" + Math.floor(Date.now()/60000);
    const count = Number(cache.get(key) || 0);
    if (count >= 30) return output({ok:false,code:"RATE_LIMIT"});
    cache.put(key,String(count+1),120);
    // Prefix user strings so spreadsheet software cannot execute formulas on export.
    const safe = value => "'" + String(value || "");
    sheet.appendRow([new Date().toISOString(), safe(r.firstName), safe(r.lastName), safe(schoolEmail), safe(r.school), safe(r.grade), safe(r.experience), safe(r.team), safe(r.teammates), safe(r.notes), "Agreed", personalEmail ? safe(personalEmail) : ""]);
    SpreadsheetApp.flush();
    return output({ ok: true });
  } catch (_) { return output({ ok: false }); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}
function setupRegistrations() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("REGISTRATION_SECRET") || !props.getProperty("SPREADSHEET_ID")) throw new Error("Set the two Script Properties first.");
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const book = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID"));
    prepareRegistrationColumns(book.getSheetByName("Registrations") || book.insertSheet("Registrations"));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

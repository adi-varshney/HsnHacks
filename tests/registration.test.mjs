import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { validateRegistration } from "../lib/registration.mjs";
const valid = {firstName:"Test",lastName:"Builder",schoolEmail:"TEST@WWPRSD.ORG",personalEmail:"PERSONAL@example.com",school:"Test school",grade:"12",experience:"Just getting started",team:"Looking for teammates",teammates:"",notes:"",consent:true};
const legacyHeaders = ["Submitted at (UTC)", "First name", "Last name", "Email", "School", "Grade", "Experience", "Team status", "Teammates", "Notes", "Data consent"];
test("normalizes valid data and removes irrelevant teammates",()=>{
 const {data}=validateRegistration({...valid,teammates:"not applicable"}); assert.equal(data.schoolEmail,"test@wwprsd.org"); assert.equal(data.personalEmail,"personal@example.com"); assert.equal(data.teammates,"");
 assert.equal(validateRegistration({...valid,personalEmail:undefined}).data.personalEmail, "");
});
test("rejects invalid or oversized fields, missing consent, and invalid options",()=>{
 for(const input of [null,[],{...valid,schoolEmail:""},{...valid,schoolEmail:"student@wwprsd.org.example.com"},{...valid,personalEmail:"bad"},{...valid,personalEmail:"student@wwprsd.org"},{...valid,firstName:" "},{...valid,notes:"a".repeat(1001)},{...valid,grade:"13"},{...valid,experience:"invalid"},{...valid,team:"invalid"},{...valid,consent:"true"},{...valid,school:{}}]) assert.ok(validateRegistration(input).error);
});
function receiver(initialRows = []) {
 const rows=[legacyHeaders.slice(), ...initialRows]; let flushes=0; const cache=new Map(); let held=false;
 const makeRange = (_row, col, rowCount, colCount) => ({
  getValues: () => [Array.from({length: colCount}, (_, i) => rows[0][i] ?? "")],
  getDisplayValues: () => rows.slice(1).map(row => [(row[col - 1] ?? "").replace(/^'/, "")]),
  setValues(values) { rows[0] = [...values[0]]; return this; },
  setBackground() { return this; },
  setFontColor() { return this; },
  setFontWeight() { return this; },
  getNumRows: () => rowCount,
  getLastColumn: () => colCount,
  createFilter() { filter = makeFilter(rowCount, colCount); return filter; },
 });
 const criterion = {kind: "existing criterion"};
 const makeFilter = (rows, columns) => ({
  criteria: new Map(),
  getRange: () => makeRange(1, 1, rows, columns),
  getColumnFilterCriteria(col) { return this.criteria.get(col) ?? null; },
  setColumnFilterCriteria(col, value) { this.criteria.set(col, value); },
  remove() { filter = null; },
 });
 let filter = makeFilter(1000, 11);
 filter.setColumnFilterCriteria(5, criterion);
 const sheet={getRange:makeRange,getFilter:()=>filter,getMaxRows:()=>1000,setFrozenRows(){},setColumnWidth(){},getLastRow:()=>rows.length,appendRow:row=>rows.push(row)};
 const ctx={ContentService:{MimeType:{JSON:"json"},createTextOutput:value=>({setMimeType:()=>JSON.parse(value)})},LockService:{getScriptLock:()=>({waitLock:()=>held=true,hasLock:()=>held,releaseLock:()=>held=false})},PropertiesService:{getScriptProperties:()=>({getProperty:key=>({REGISTRATION_SECRET:"test-secret",SPREADSHEET_ID:"test-sheet"})[key]})},SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush:()=>flushes++},CacheService:{getScriptCache:()=>({get:key=>cache.get(key),put:(key,value)=>cache.set(key,value)})}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL("../scripts/registration-apps-script.gs",import.meta.url),"utf8"),ctx);
 return {rows,filter:()=>filter,criterion,send:(registration,secret="test-secret")=>ctx.doPost({postData:{contents:JSON.stringify({secret,registration})}}),flushes:()=>flushes};
}
test("receiver persists a literal-text row, confirms flush, and deduplicates retries",()=>{
 const r=receiver();assert.equal(r.send({...valid,notes:"=IMPORTXML(bad)"}).ok,true);assert.equal(r.rows.length,2);assert.equal(r.rows[1][3],"'test@wwprsd.org");assert.equal(r.rows[1][9],"'=IMPORTXML(bad)");assert.equal(r.rows[1][11],"'personal@example.com");assert.equal(r.flushes(),1);assert.equal(r.send({...valid,schoolEmail:"test@wwprsd.org",personalEmail:"another@example.com"}).ok,true);assert.equal(r.rows.length,2);
 assert.equal(r.send({...valid,schoolEmail:"sibling@wwprsd.org"}).ok,true);
 assert.equal(r.send({...valid,schoolEmail:"optional@wwprsd.org",personalEmail:""}).ok,true);
 assert.equal(r.rows[3][11], "");
});
test("migrates the live sheet without losing old emails, other columns, or filter criteria", () => {
 const oldRow = ["2026-12-09T00:00:00.000Z", "Old", "Signup", "old@example.com", "School", "12", "Some experience", "Planning to work solo", "", "Original note", "Agreed"];
 const r = receiver([oldRow]);
 const {schoolEmail, personalEmail, ...other} = valid;
 assert.equal(r.send({...other,email:"legacy@example.com"}).ok, true);
 assert.equal(r.rows[1], oldRow);
 assert.equal(r.rows[1][3], "old@example.com");
 assert.equal(r.rows[0][11], "Personal email");
 assert.equal(r.filter().getRange().getLastColumn(), 12);
 assert.equal(r.filter().getColumnFilterCriteria(5), r.criterion);
});
test("receiver rejects unauthenticated and invalid writes",()=>{
 const r=receiver();assert.equal(r.send(valid,"wrong").ok,false);assert.equal(r.send({...valid,consent:false}).ok,false);assert.equal(r.send({...valid,schoolEmail:"outside@example.com"}).ok,false);assert.equal(r.send({...valid,personalEmail:"invalid"}).ok,false);assert.equal(r.rows.length,1);
});
test("receiver limits bursts without adding a row",()=>{
 const r=receiver();for(let i=0;i<30;i++)assert.equal(r.send({...valid,schoolEmail:`test${i}@wwprsd.org`}).ok,true);assert.equal(r.send({...valid,schoolEmail:"extra@wwprsd.org"}).code,"RATE_LIMIT");assert.equal(r.rows.length,31);
});

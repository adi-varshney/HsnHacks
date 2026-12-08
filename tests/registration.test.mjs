import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { validateRegistration } from "../lib/registration.mjs";
const valid = {firstName:"Test",lastName:"Builder",email:"TEST@example.com",school:"Test school",grade:"12",experience:"Just getting started",team:"Looking for teammates",teammates:"",notes:"",consent:true};
test("normalizes valid data and removes irrelevant teammates",()=>{
 const {data}=validateRegistration({...valid,teammates:"not applicable"}); assert.equal(data.email,"test@example.com"); assert.equal(data.teammates,"");
});
test("rejects invalid or oversized fields, missing consent, and invalid options",()=>{
 for(const input of [null,[],{...valid,email:"bad"},{...valid,firstName:" "},{...valid,notes:"a".repeat(1001)},{...valid,grade:"13"},{...valid,experience:"invalid"},{...valid,team:"invalid"},{...valid,consent:"true"},{...valid,school:{}}]) assert.ok(validateRegistration(input).error);
});
function receiver() {
 const rows=[["Submitted at (UTC)"]]; let flushes=0; const cache=new Map(); let held=false;
 const sheet={getRange:(_r,c)=>({getValue:()=>rows[0][0],getDisplayValues:()=>rows.slice(1).map(row=>[row[c-1].replace(/^'/,"")])}),getLastRow:()=>rows.length,appendRow:row=>rows.push(row)};
 const ctx={ContentService:{MimeType:{JSON:"json"},createTextOutput:value=>({setMimeType:()=>JSON.parse(value)})},LockService:{getScriptLock:()=>({waitLock:()=>held=true,hasLock:()=>held,releaseLock:()=>held=false})},PropertiesService:{getScriptProperties:()=>({getProperty:key=>({REGISTRATION_SECRET:"test-secret",SPREADSHEET_ID:"test-sheet"})[key]})},SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush:()=>flushes++},CacheService:{getScriptCache:()=>({get:key=>cache.get(key),put:(key,value)=>cache.set(key,value)})}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL("../scripts/registration-apps-script.gs",import.meta.url),"utf8"),ctx);
 return {rows,send:(registration,secret="test-secret")=>ctx.doPost({postData:{contents:JSON.stringify({secret,registration})}}),flushes:()=>flushes};
}
test("receiver persists a literal-text row, confirms flush, and deduplicates retries",()=>{
 const r=receiver();assert.equal(r.send({...valid,notes:"=IMPORTXML(bad)"}).ok,true);assert.equal(r.rows.length,2);assert.equal(r.rows[1][9],"'=IMPORTXML(bad)");assert.equal(r.flushes(),1);assert.equal(r.send({...valid,email:"test@EXAMPLE.com"}).ok,true);assert.equal(r.rows.length,2);
});
test("receiver rejects unauthenticated and invalid writes",()=>{
 const r=receiver();assert.equal(r.send(valid,"wrong").ok,false);assert.equal(r.send({...valid,consent:false}).ok,false);assert.equal(r.rows.length,1);
});
test("receiver limits bursts without adding a row",()=>{
 const r=receiver();for(let i=0;i<30;i++)assert.equal(r.send({...valid,email:`test${i}@example.com`}).ok,true);assert.equal(r.send({...valid,email:"extra@example.com"}).code,"RATE_LIMIT");assert.equal(r.rows.length,31);
});

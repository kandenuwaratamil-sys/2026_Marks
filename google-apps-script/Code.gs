/**
 * Marks Dashboard — Google Sheets + Apps Script backend
 *
 * Stores every saved report card as one row in a Google Sheet tied to YOUR Gmail/Google account.
 * The hosted page calls this web app to add/list/delete records.
 *
 * SETUP (one time)
 * 1. Create a blank Google Sheet (https://sheets.google.com).
 * 2. Open Extensions → Apps Script.
 * 3. Delete the default code, paste this whole file, and save.
 * 4. Run setup() once (authorize with your Google account when asked).
 * 5. Deploy → New deployment → Web app:
 *      Execute as: Me
 *      Who has access: Anyone   (needed so the hosted page can call it)
 *    Copy the Web app URL and paste it into the page (Settings → Online storage).
 *
 * NOTES
 * - "Anyone" allows new records from anyone with the page. Add APP_TOKEN below and
 *   set it in the page too if you want a shared secret.
 * - Reads use JSONP so the browser can call the Google web app across origins.
 * - Writes use a simple POST with a text/plain body (no CORS preflight).
 */

const APP_TOKEN = ""; // optional shared secret; leave blank to disable
const SHEET_ID = "1K43cgeINhvnAGIqDzWc1ORQZCRfmS5TdjCbzfU3MpCQ"; // your Google Sheet
const SHEET_NAME = "Records";
const HEADERS = [
  "id", "savedAt", "studentName", "indexNo", "className", "percentage", "result",
  "grade", "totalObtained", "totalMax", "payload"
];
const PAYLOAD_COL = HEADERS.length; // 1-based column number

function setup() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  ensureColumns_(sheet);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, HEADERS.length);
}

function doGet(e) {
  const result = handle_(e || {});
  const cb = String((e && e.parameter && e.parameter.callback) || "");
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + "(" + result + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return respond_(result);
}

function doPost(e) {
  return respond_(handle_(e || {}));
}

function handle_(e) {
  try {
    const params = Object.assign({}, e.parameter || {});
    if ((e.postData && e.postData.contents) || params.payload) {
      try {
        const body = JSON.parse(e.postData ? e.postData.contents : params.payload);
        Object.keys(body || {}).forEach((k) => { params[k] = body[k]; });
      } catch (err) { /* keep params as-is */ }
    }

    if (APP_TOKEN && String(params.token || "") !== APP_TOKEN) {
      return error_("Invalid token.");
    }

    const action = String(params.action || "list");

    if (action === "add") {
      const record = parseRecord_(params);
      if (!record) return error_("Invalid record payload.");
      getSheet_().appendRow(buildRow_(record));
      return ok_({ saved: true, id: record.id });
    }

    if (action === "delete") {
      const id = String(params.id || "");
      const sheet = getSheet_();
      const ids = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 0), 1).getValues();
      let removed = 0;
      for (let i = ids.length - 1; i >= 0; i--) {
        if (String(ids[i][0]) === id) {
          sheet.deleteRow(i + 2);
          removed++;
        }
      }
      return ok_({ deleted: removed });
    }

    if (action === "list" || action === "load") {
      const sheet = getSheet_();
      const last = sheet.getLastRow();
      if (last < 2) return ok_({ records: [] });
      const rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
      const records = rows
        .filter((r) => r[0])
        .map((r) => {
          try { return JSON.parse(r[PAYLOAD_COL - 1]); }
          catch (err) { return null; }
        })
        .filter(Boolean)
        .sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0));
      return ok_({ records });
    }

    return error_("Unknown action: " + action);
  } catch (err) {
    return error_(err && err.message ? err.message : String(err));
  }
}

function parseRecord_(params) {
  let raw = params.payload || params.record;
  if (!raw) return null;
  try {
    const record = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record || !record.id) return null;
    return record;
  } catch (err) {
    return null;
  }
}

function buildRow_(r) {
  const s = r.student || {};
  const snap = r.snapshot || {};
  return [
    String(r.id || ""),
    Number(r.savedAt) || Date.now(),
    String(s.name || ""),
    String(s.indexNo || ""),
    String(s.className || ""),
    snap.percentage == null ? "" : Number(snap.percentage),
    String(snap.result || ""),
    String(snap.grade || ""),
    snap.totalObtained == null ? "" : Number(snap.totalObtained),
    snap.totalMax == null ? "" : Number(snap.totalMax),
    JSON.stringify(r)
  ];
}

function getSpreadsheet_() {
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    ensureColumns_(sheet);
    sheet.setFrozenRows(1);
  } else {
    ensureColumns_(sheet);
  }
  return sheet;
}

function ensureColumns_(sheet) {
  const count = sheet.getLastColumn();
  if (count >= HEADERS.length) return;

  // Migrate the old 10-column sheet: insert Index No. before the payload column
  // so existing saved records stay in the new payload column.
  if (count === 10 && String(sheet.getRange(1, 10).getValue()) === "payload") {
    sheet.insertColumnBefore(PAYLOAD_COL - 1);
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const payloads = sheet.getRange(2, PAYLOAD_COL, lastRow - 1, 1).getValues();
      payloads.forEach((row, i) => {
        try {
          const rec = JSON.parse(row[0]);
          const indexNo = rec && rec.student ? rec.student.indexNo || rec.student.index || "" : "";
          if (indexNo) sheet.getRange(i + 2, 4).setValue(String(indexNo));
        } catch (err) { /* leave blank if payload is not JSON */ }
      });
    }
  } else if (count > 0) {
    sheet.insertColumnsAfter(count, HEADERS.length - count);
  } else {
    sheet.insertColumnsAfter(1, HEADERS.length - 1);
  }

  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
}

function ok_(data) {
  return JSON.stringify(Object.assign({ ok: true }, data || {}));
}

function error_(message) {
  return JSON.stringify({ ok: false, error: String(message) });
}

function respond_(json) {
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.TEXT);
}

/**
 * ============================================================================
 * Neon Rope Light orders: table + webhook + email notifications
 * Yoyos Devices. Google Apps Script (V8), deployed as a web app that reads
 * and writes the orders spreadsheet named in CONFIG.spreadsheetId.
 * ============================================================================
 *
 * WHAT THIS SCRIPT DOES
 *   doPost  receives an order from the landing page, validates it, recomputes
 *           the price on the server, appends a row to the "Orders" sheet and
 *           emails a copy to every address in CONFIG.notifyEmails.
 *   doGet   answers a health check, and private admin actions (setup, status,
 *           delete) when called with CONFIG.setupKey.
 *   setup   creates the "Orders" table with its header row and formatting.
 *
 * FIRST-TIME SETUP (about 3 minutes)
 *   1. Create a new Google Sheet named "Neon Rope Light Orders".
 *   2. Extensions > Apps Script. Delete the sample code and paste this file
 *      into Code.gs. Add an appsscript.json file (Project Settings > Show
 *      "appsscript.json" manifest file) and paste appsscript.json.
 *   3. Copy the sheet ID from its URL into CONFIG.spreadsheetId, check
 *      CONFIG.notifyEmails and set CONFIG.setupKey to a private random string
 *      (letters and numbers, 20+ characters).
 *   4. Run setup once and approve the permissions prompt.
 *   5. Deploy > New deployment > Web app:
 *        Execute as:        Me (yoyosdevices@gmail.com)
 *        Who has access:    Anyone
 *      Copy the /exec URL and paste it into SETTINGS.orderWebhook in app.js.
 *   6. After any edit: Deploy > Manage deployments > edit the deployment >
 *      Version: New version > Deploy. The /exec URL stays the same.
 *
 * The table is private. Only this script can read or write it, and the
 * spreadsheet is only shared with the Google account that owns it.
 * ============================================================================
 */

var CONFIG = {
  /* ID of the Google Sheet that holds the orders. It is the long string in the
     sheet URL: docs.google.com/spreadsheets/d/THIS_PART/edit */
  spreadsheetId: '10dFpwFXAGC-wVmVpSpgG9dnPhTmnfAz6UvDccBabvT4',

  sheetName: 'Orders',
  storeName: 'Yoyos Devices',
  productName: 'Neon Rope Light',
  instagram: '@yoyosdevices',

  /* Every new order is emailed to each of these addresses. */
  notifyEmails: ['yoyosdevices@gmail.com', 'imranaharuna551@gmail.com'],

  /* Private key for the admin GET actions (setup, status, delete).
     Replace this placeholder with your own random string. Never publish it. */
  setupKey: 'PASTE_A_PRIVATE_SETUP_KEY',

  /* Delivery rules. Keep these in sync with SETTINGS in app.js. */
  homeState: 'Kano',
  homeFee: 0,
  otherFee: 5000,

  packs: {
    '1': { qty: 1, name: '1 Kit', price: 20000 },
    '3': { qty: 3, name: '3 Kits', price: 55000 }
  },

  states: [
    'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
    'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
    'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
    'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
    'Taraba', 'Yobe', 'Zamfara'
  ],

  /* Column order of the "Orders" table. */
  headers: [
    'Timestamp',
    'Order ref',
    'Status',
    'Name',
    'Phone',
    'Delivery address',
    'City / Area',
    'State',
    'Pack',
    'Quantity',
    'Subtotal (₦)',
    'Delivery fee (₦)',
    'Total (₦)',
    'Payment',
    'Notes',
    'Email status',
    'Source page'
  ],

  statuses: ['New', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'],
  refPattern: /^NR-[A-Z2-9]{6}$/
};

/* ============================================================================
 * GET: health check and private admin actions
 * ========================================================================== */

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || 'ping').toLowerCase();

  if (action === 'ping') {
    return json_({
      ok: true,
      service: CONFIG.storeName + ' ' + CONFIG.productName + ' orders',
      accepting: true
    });
  }

  if (!sameKey_(params.key)) {
    return json_({ ok: false, error: 'unauthorised' });
  }

  try {
    if (action === 'setup') {
      var sheet = ensureSheet_();
      return json_({ ok: true, sheet: sheet.getName(), headers: CONFIG.headers });
    }

    if (action === 'status') {
      var ordersSheet = ensureSheet_();
      return json_({
        ok: true,
        sheet: ordersSheet.getName(),
        orders: Math.max(0, ordersSheet.getLastRow() - 1),
        notifyCount: CONFIG.notifyEmails.length
      });
    }

    if (action === 'delete') {
      var ref = String(params.ref || '').trim().toUpperCase();
      if (!CONFIG.refPattern.test(ref)) return json_({ ok: false, error: 'Invalid order reference.' });
      var target = ensureSheet_();
      var deleted = deleteByRef_(target, ref);
      return json_({ ok: true, ref: ref, deleted: deleted });
    }
  } catch (error) {
    return json_({ ok: false, error: String((error && error.message) || error) });
  }

  return json_({ ok: false, error: 'Unknown action.' });
}

/* ============================================================================
 * POST: receive an order from the landing page
 * ========================================================================== */

function doPost(e) {
  try {
    var params = readParams_(e);

    /* Honeypot field: humans never see or fill it. Pretend all is well. */
    if (clean_(params.website, 100) !== '') {
      return json_({ success: true, skipped: true });
    }

    if (String(params.action || 'order').toLowerCase() !== 'order') {
      return json_({ success: false, error: 'Unknown action.' });
    }

    var checked = validateInput_(params);
    if (!checked.ok) {
      return json_({ success: false, error: checked.error });
    }
    var order = checked.order;

    /* One order at a time through read-check-write so a double click or a
       retry can never add two rows or send two sets of emails. */
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) {
      return json_({ success: false, error: 'The order service is busy. Please try again in a moment.' });
    }

    try {
      var sheet = ensureSheet_();

      /* Same order reference again: treat as a retry and return the first result. */
      var existing = findByRef_(sheet, order.ref);
      if (existing.row > 0) {
        return json_({
          success: true,
          ref: order.ref,
          duplicate: true,
          totals: existing.totals,
          emailed: /^Sent to (\d+) of (\d+)$/.test(existing.emailStatus) &&
            RegExp.$1 === RegExp.$2
        });
      }

      var totals = computeTotals_(order.packKey, order.state);
      var now = new Date();

      var row = [
        now,
        order.ref,
        'New',
        safeCell_(order.name),
        safeCell_(order.phone),
        safeCell_(order.address),
        safeCell_(order.city),
        safeCell_(order.state),
        order.pack.name,
        order.pack.qty,
        totals.subtotal,
        totals.deliveryFee,
        totals.total,
        order.payment,
        safeCell_(order.notes),
        'Sending',
        safeCell_(order.page)
      ];

      sheet.appendRow(row);
      var rowIndex = sheet.getLastRow();

      var mail = sendOrderEmails_(order, totals, now);
      try {
        var emailColumn = CONFIG.headers.indexOf('Email status') + 1;
        sheet.getRange(rowIndex, emailColumn).setValue(safeCell_(mail.summary));
      } catch (err) {
        console.error('Could not write email status: ' + err);
      }

      return json_({
        success: true,
        ref: order.ref,
        duplicate: false,
        pack: order.pack.name,
        quantity: order.pack.qty,
        state: order.state,
        payment: order.payment,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        total: totals.total,
        totals: totals,
        emailed: mail.allSent,
        emailStatus: mail.summary,
        receivedAt: now.toISOString()
      });
    } finally {
      try { lock.releaseLock(); } catch (err) { /* never held */ }
    }
  } catch (error) {
    console.error('Order failed: ' + ((error && error.stack) || error));
    return json_({ success: false, error: 'We could not save your order right now. Please try again or message us on Instagram.' });
  }
}

/* ============================================================================
 * Input validation and pricing (server is the source of truth)
 * ========================================================================== */

function validateInput_(params) {
  var name = clean_(params.name, 70);
  var phone = normalisePhone_(params.phone);
  var address = clean_(params.address, 220);
  var city = clean_(params.city, 60);
  var state = clean_(params.state, 40);
  var notes = clean_(params.notes, 240);

  if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
  if (!/^0[789][01]\d{8}$/.test(phone)) {
    return { ok: false, error: 'Enter a valid Nigerian mobile number, for example 0803 123 4567.' };
  }
  if (address.length < 8) return { ok: false, error: 'Please enter your full delivery address.' };
  if (city.length < 2) return { ok: false, error: 'Please enter your city or area.' };
  if (CONFIG.states.indexOf(state) === -1) return { ok: false, error: 'Please choose your state from the list.' };

  var consent = String(params.consent == null ? '' : params.consent).toLowerCase();
  var consented = params.consent === true || consent === 'yes' || consent === 'true' || consent === 'on' || consent === '1';
  if (!consented) return { ok: false, error: 'Please tick the box so we can contact you about this order.' };

  var packKey = String(params.pack == null ? '' : params.pack).trim();
  if (!Object.prototype.hasOwnProperty.call(CONFIG.packs, packKey)) {
    return { ok: false, error: 'Please choose a valid pack: 1 Kit or 3 Kits.' };
  }
  var pack = CONFIG.packs[packKey];

  /* Pay on delivery is offered in Kano only. Every other state is bank transfer. */
  var requested = clean_(params.payment, 30);
  var payment;
  if (state !== CONFIG.homeState) payment = 'Bank transfer';
  else payment = requested === 'Bank transfer' ? 'Bank transfer' : 'Pay on delivery';

  var ref = clean_(params.ref, 20).toUpperCase();
  if (!CONFIG.refPattern.test(ref)) ref = generateRef_();

  var page = clean_(params.page, 300);
  if (page !== '' && !/^https?:\/\//i.test(page)) page = '';

  return {
    ok: true,
    order: {
      ref: ref,
      packKey: packKey,
      pack: pack,
      name: name,
      phone: phone,
      address: address,
      city: city,
      state: state,
      payment: payment,
      notes: notes,
      page: page
    }
  };
}

function computeTotals_(packKey, state) {
  var pack = CONFIG.packs[packKey];
  var subtotal = pack.price;
  var deliveryFee = state === CONFIG.homeState ? CONFIG.homeFee : CONFIG.otherFee;
  return { subtotal: subtotal, deliveryFee: deliveryFee, total: subtotal + deliveryFee };
}

function normalisePhone_(raw) {
  var digits = String(raw == null ? '' : raw).replace(/[^\d+]/g, '');
  if (digits.charAt(0) === '+') digits = digits.slice(1);
  if (digits.indexOf('234') === 0 && digits.length === 13) digits = '0' + digits.slice(3);
  return digits;
}

function generateRef_() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var out = '';
  for (var i = 0; i < 6; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return 'NR-' + out;
}

function clean_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max || 300);
}

/* Keep text cells from being read as formulas by Google Sheets. */
function safeCell_(value) {
  var text = String(value == null ? '' : value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return text;
}

/* ============================================================================
 * The "Orders" table
 * ========================================================================== */

/* Run this once from the Apps Script editor to create the table immediately. */
function setup() {
  var sheet = ensureSheet_();
  console.log('Orders table ready: ' + sheet.getName() + ' (' + CONFIG.headers.length + ' columns)');
}

function ensureSheet_() {
  var spreadsheet = null;
  if (CONFIG.spreadsheetId) {
    spreadsheet = SpreadsheetApp.openById(CONFIG.spreadsheetId);
  } else {
    spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  }
  var sheet = spreadsheet.getSheetByName(CONFIG.sheetName);
  var created = false;

  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONFIG.sheetName);
    created = true;
  }

  var width = CONFIG.headers.length;
  var firstRow = width > 0 ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
  var hasHeader = firstRow.join('').trim() !== '';

  if (!hasHeader) {
    sheet.getRange(1, 1, 1, width).setValues([CONFIG.headers]);
    formatSheet_(sheet, width);
    created = true;
  }

  /* Remove the empty default tab left behind in a brand new spreadsheet. */
  if (created) {
    try {
      var sheets = spreadsheet.getSheets();
      if (sheets.length > 1) {
        var fallback = spreadsheet.getSheetByName('Sheet1');
        if (fallback && fallback.getSheetId() !== sheet.getSheetId() && fallback.getLastRow() === 0) {
          spreadsheet.deleteSheet(fallback);
        }
      }
    } catch (err) { /* not important */ }
  }

  return sheet;
}

function formatSheet_(sheet, width) {
  try {
    var header = sheet.getRange(1, 1, 1, width);
    header
      .setBackground('#15122a')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setVerticalAlignment('middle')
      .setHorizontalAlignment('left');
    sheet.setRowHeight(1, 38);
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(2);

    var maxRows = Math.max(sheet.getMaxRows(), 2);
    sheet.getRange(2, 1, maxRows - 1, 1).setNumberFormat('dd mmm yyyy, hh:mm');
    sheet.getRange(2, 11, maxRows - 1, 3).setNumberFormat('"₦"#,##0');
    sheet.getRange(2, 6, maxRows - 1, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    sheet.getRange(2, 15, maxRows - 1, 2).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

    var statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(CONFIG.statuses, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(2, 3, maxRows - 1, 1).setDataValidation(statusRule);

    var widths = [150, 110, 105, 170, 120, 260, 130, 115, 90, 80, 110, 125, 120, 130, 220, 250, 190];
    for (var i = 0; i < width; i++) sheet.setColumnWidth(i + 1, widths[i] || 130);

    if (!sheet.getFilter()) sheet.getRange(1, 1, 1, width).createFilter();
  } catch (err) {
    /* Formatting is a nicety. Never let it stop an order. */
    console.error('Sheet formatting skipped: ' + err);
  }
}

function findByRef_(sheet, ref) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return { row: 0, totals: null, emailStatus: '' };
  var refs = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (var i = 0; i < refs.length; i++) {
    if (String(refs[i][0]).trim().toUpperCase() === ref) {
      var row = i + 2;
      var values = sheet.getRange(row, 1, 1, CONFIG.headers.length).getValues()[0];
      return {
        row: row,
        emailStatus: String(values[15] || ''),
        totals: {
          subtotal: Number(values[10]) || 0,
          deliveryFee: Number(values[11]) || 0,
          total: Number(values[12]) || 0
        }
      };
    }
  }
  return { row: 0, totals: null, emailStatus: '' };
}

function deleteByRef_(sheet, ref) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  var refs = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  var deleted = 0;
  for (var i = refs.length - 1; i >= 0; i--) {
    if (String(refs[i][0]).trim().toUpperCase() === ref) {
      sheet.deleteRow(i + 2);
      deleted++;
    }
  }
  return deleted;
}

/* ============================================================================
 * Email notifications
 * ========================================================================== */

function sendOrderEmails_(order, totals, date) {
  var subject = 'New order ' + order.ref + ': ' + order.pack.name + ' to ' + order.state +
    ' (' + formatNaira_(totals.total) + ')';
  var text = orderText_(order, totals, date);
  var html = orderHtml_(order, totals, date);
  var sent = 0;
  var failures = [];

  CONFIG.notifyEmails.forEach(function (email) {
    try {
      MailApp.sendEmail({
        to: email,
        name: CONFIG.storeName + ' Orders',
        subject: subject,
        body: text,
        htmlBody: html
      });
      sent++;
    } catch (err) {
      failures.push(email + ': ' + ((err && err.message) || err));
    }
  });

  var summary;
  if (failures.length === 0) {
    summary = 'Sent to ' + sent + ' of ' + CONFIG.notifyEmails.length;
  } else if (sent > 0) {
    summary = 'Sent to ' + sent + ' of ' + CONFIG.notifyEmails.length + '; failed: ' + failures.join('; ');
  } else {
    summary = 'Not sent: ' + failures.join('; ');
  }
  if (summary.length > 480) summary = summary.slice(0, 477) + '...';

  return {
    sent: sent,
    total: CONFIG.notifyEmails.length,
    allSent: sent === CONFIG.notifyEmails.length,
    summary: summary
  };
}

function nextStep_(order) {
  if (order.payment === 'Bank transfer') {
    return 'Payment is by bank transfer. Send the bank account details to the customer on Instagram (' +
      CONFIG.instagram + '), by email or by phone.';
  }
  return 'Pay on delivery within ' + CONFIG.homeState + '. Call or message the customer to confirm the order and delivery time.';
}

function formatNaira_(amount) {
  var n = Math.round(Number(amount) || 0);
  return '₦' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatWhen_(date) {
  return Utilities.formatDate(date, 'Africa/Lagos', "dd MMM yyyy, h:mm a") + ' (West Africa Time)';
}

function sheetUrl_() {
  try {
    var ss = CONFIG.spreadsheetId ? SpreadsheetApp.openById(CONFIG.spreadsheetId) : SpreadsheetApp.getActiveSpreadsheet();
    return ss.getUrl();
  } catch (err) { return ''; }
}

function orderText_(order, totals, date) {
  var lines = [
    'NEW ORDER ' + order.ref,
    'Placed: ' + formatWhen_(date),
    '',
    'PACK',
    order.pack.name + ' (quantity: ' + order.pack.qty + ')',
    'Subtotal: ' + formatNaira_(totals.subtotal),
    'Delivery (' + order.state + '): ' + (totals.deliveryFee === 0 ? 'Free' : formatNaira_(totals.deliveryFee)),
    'Total: ' + formatNaira_(totals.total),
    'Payment: ' + order.payment,
    '',
    'CUSTOMER',
    'Name: ' + order.name,
    'Phone: ' + formatPhone_(order.phone),
    'Delivery address: ' + order.address,
    'City / Area: ' + order.city,
    'State: ' + order.state,
    'Notes: ' + (order.notes || 'None'),
    '',
    'NEXT STEP',
    nextStep_(order)
  ];
  var url = sheetUrl_();
  if (url) {
    lines.push('', 'Open the orders sheet: ' + url);
  }
  return lines.join('\n');
}

function orderHtml_(order, totals, date) {
  var e = escapeHtml_;
  var feeLine = totals.deliveryFee === 0 ? 'Free' : formatNaira_(totals.deliveryFee);
  var url = sheetUrl_();

  var rows = [
    ['Order reference', order.ref],
    ['Placed', formatWhen_(date)],
    ['Pack', order.pack.name + ' (quantity: ' + order.pack.qty + ')'],
    ['Subtotal', formatNaira_(totals.subtotal)],
    ['Delivery (' + order.state + ')', feeLine],
    ['Total', formatNaira_(totals.total)],
    ['Payment', order.payment],
    ['Name', order.name],
    ['Phone', formatPhone_(order.phone)],
    ['Delivery address', order.address],
    ['City / Area', order.city],
    ['State', order.state],
    ['Notes', order.notes || 'None']
  ];

  var tableRows = rows.map(function (pair, index) {
    var strong = pair[0] === 'Total';
    return '<tr>' +
      '<td style="padding:8px 12px;border-bottom:1px solid #ece8f6;color:#6b6484;font-size:13px;vertical-align:top;white-space:nowrap">' + e(pair[0]) + '</td>' +
      '<td style="padding:8px 12px;border-bottom:1px solid #ece8f6;color:#15122a;font-size:' + (strong ? '16px' : '14px') + ';font-weight:' + (strong ? '700' : '600') + ';vertical-align:top">' + e(pair[1]) + '</td>' +
      '</tr>';
  }).join('');

  return '' +
    '<div style="margin:0;padding:24px 12px;background:#f4f1fb;font-family:Arial,Helvetica,sans-serif;color:#15122a">' +
      '<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4def5">' +
        '<div style="padding:22px 24px;background:#15122a;color:#ffffff">' +
          '<div style="font-size:12px;letter-spacing:1.6px;text-transform:uppercase;color:#b9b2d8">' + e(CONFIG.storeName) + ' orders</div>' +
          '<div style="margin-top:6px;font-size:22px;font-weight:700">New order ' + e(order.ref) + '</div>' +
          '<div style="margin-top:6px;font-size:14px;color:#d8d3ef">' + e(order.pack.name) + ' to ' + e(order.state) + ' · ' + e(formatNaira_(totals.total)) + '</div>' +
        '</div>' +
        '<div style="padding:18px 12px 6px">' +
          '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse">' + tableRows + '</table>' +
        '</div>' +
        '<div style="margin:10px 24px 0;padding:14px 16px;border-radius:12px;background:#f1ecff;color:#2c2350;font-size:14px;line-height:1.55">' +
          '<strong>Next step:</strong> ' + e(nextStep_(order)) +
        '</div>' +
        (url ? '<div style="padding:18px 24px 24px"><a href="' + e(url) + '" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#15122a;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none">Open the orders sheet</a></div>' : '<div style="height:20px"></div>') +
      '</div>' +
    '</div>';
}

function formatPhone_(local) {
  var p = String(local || '');
  if (!/^0\d{10}$/.test(p)) return p;
  return p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7);
}

function escapeHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ============================================================================
 * Small helpers
 * ========================================================================== */

function readParams_(e) {
  var out = {};
  var raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : '';

  if (raw) {
    var trimmed = raw.replace(/^\s+/, '');
    if (trimmed.charAt(0) === '{') {
      try {
        var parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') out = parsed;
      } catch (err) { /* fall through to form parsing */ }
    } else {
      trimmed.split('&').forEach(function (pair) {
        if (!pair) return;
        var bits = pair.split('=');
        var key = '';
        var value = '';
        try { key = decodeURIComponent(bits[0].replace(/\+/g, ' ')); } catch (err) { key = bits[0]; }
        try { value = decodeURIComponent(bits.slice(1).join('=').replace(/\+/g, ' ')); } catch (err) { value = bits.slice(1).join('='); }
        if (key) out[key] = value;
      });
    }
  }

  var params = (e && e.parameter) || {};
  Object.keys(params).forEach(function (key) {
    if (out[key] === undefined) out[key] = params[key];
  });
  return out;
}

function sameKey_(candidate) {
  var expected = String(CONFIG.setupKey || '');
  if (expected === '' || expected.indexOf('PASTE_') === 0) return false;
  var given = String(candidate == null ? '' : candidate);
  if (given.length !== expected.length) return false;
  var difference = 0;
  for (var i = 0; i < expected.length; i++) {
    difference |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return difference === 0;
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

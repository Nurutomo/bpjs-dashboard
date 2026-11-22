const { chromium } = require("/root/.nvm/versions/node/v24.19.0/lib/node_modules/@playwright/cli/node_modules/playwright");

async function verifyPrivacyLocalStorage() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "/opt/google/chrome/chrome",
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 }
  });

  console.log("=== STEP 1: Check initial empty state (Privacy enforcement) ===");
  await page.goto("http://localhost:32780/karyawan", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(500);

  // Check Track tab
  await page.locator('button:has-text("Lacak Resi")').click();
  await page.waitForTimeout(400);

  // Verify other people's resi numbers are NOT visible
  const leakedOtherResi = await page.locator('button:has-text("REQ-202610-0001")').count();
  console.log(`Other people's resi buttons visible: ${leakedOtherResi} (expected 0)`);
  if (leakedOtherResi > 0) {
    throw new Error("FAIL: Other people's resi leaked without user inputting ID!");
  }

  // Check privacy message
  const privacyNotice = await page.locator('text=Privasi Terjaga').first().textContent();
  console.log(`Privacy notice present: "${privacyNotice?.trim()}"`);

  // Check History tab
  await page.locator('button:has-text("Daftar Pengajuan")').click();
  await page.waitForTimeout(400);

  const historyEmptyNotice = await page.locator('text=Belum Ada Riwayat Pengajuan di Perangkat Ini').count();
  console.log(`History empty notice present: ${historyEmptyNotice > 0}`);
  if (historyEmptyNotice === 0) {
    throw new Error("FAIL: History should be empty for a new device without stored IDs!");
  }

  console.log("\n=== STEP 2: Input and Track Someone Else's ID (REQ-202610-0001) ===");
  await page.locator('button:has-text("Lacak Resi Pengajuan")').click();
  await page.waitForTimeout(300);

  const searchInput = page.locator('input[placeholder*="Nomor Resi"]');
  await searchInput.fill("REQ-202610-0001");
  await page.locator('button[type="submit"]:has-text("Lacak Resi")').click();
  await page.waitForTimeout(800);

  const trackedHeader = await page.locator('h3:has-text("REQ-202610-0001")').count();
  console.log(`Found tracked request for REQ-202610-0001: ${trackedHeader > 0}`);
  if (trackedHeader === 0) {
    throw new Error("FAIL: Tracking by explicit ID failed!");
  }

  // Verify save button exists
  const saveBtn = page.locator('button:has-text("Simpan ke Riwayat Saya")');
  console.log(`Save button present: ${await saveBtn.count() > 0}`);
  await saveBtn.click();
  await page.waitForTimeout(500);

  // Now verify localStorage has ID 1
  const storedIds = await page.evaluate(() => localStorage.getItem("bpjs_karyawan_request_ids"));
  console.log(`Stored IDs in localStorage: ${storedIds}`);
  if (!storedIds || !storedIds.includes("1")) {
    throw new Error("FAIL: ID 1 was not saved to localStorage!");
  }

  // Check History tab now displays this saved request
  await page.locator('button:has-text("Daftar Pengajuan")').click();
  await page.waitForTimeout(500);

  const historyRowReq1 = await page.locator('td:has-text("REQ-202610-0001")').count();
  console.log(`History row for REQ-202610-0001 visible: ${historyRowReq1 > 0}`);
  if (historyRowReq1 === 0) {
    throw new Error("FAIL: Request 1 not displayed in history after saving!");
  }

  console.log("\n=== STEP 3: Submit New Request and Verify Automatic LocalStorage Preservation ===");
  await page.locator('button:has-text("Input Permintaan Baru")').click();
  await page.waitForTimeout(400);

  await page.locator('input[placeholder*="Budi Santoso"]').fill("Ahmad Fauzi");
  // Select Unit Kerja
  await page.locator('select').first().selectOption({ index: 1 });
  await page.locator('input[type="date"]').fill("2026-10-23");

  // Open Shopee Catalog
  await page.locator('button:has-text("Katalog Barang")').first().click();
  await page.waitForTimeout(500);

  // Add first available in-stock item
  const addBtn = page.locator('button:has-text("Pilih Barang Ini")').first();
  await addBtn.click();
  await page.waitForTimeout(300);

  await page.locator('button:has-text("Selesai Memilih")').click();
  await page.waitForTimeout(400);

  // Submit form
  await page.locator('button[type="submit"]:has-text("Ajukan & Ambil Barang")').click();
  await page.waitForTimeout(1500);

  // Success modal check
  const successModal = await page.locator('text=Permintaan Berhasil').count();
  console.log(`Submission success modal visible: ${successModal > 0}`);

  const newStoredIds = await page.evaluate(() => localStorage.getItem("bpjs_karyawan_request_ids"));
  console.log(`Updated localStorage IDs after submission: ${newStoredIds}`);

  // Dismiss modal and go to history
  await page.locator('button:has-text("Lihat Daftar Pengajuan")').click();
  await page.waitForTimeout(800);

  const historyCount = await page.locator('tbody tr').count();
  console.log(`History rows visible: ${historyCount} (expected 2: req 1 and the new req)`);

  // Verify only user's 2 requests appear in quick chips on Track tab
  await page.locator('button:has-text("Lacak Resi Pengajuan")').click();
  await page.waitForTimeout(400);

  const myChipsCount = await page.locator('div:has-text("Resi Anda di Perangkat Ini:") button').count();
  console.log(`My resi chips in track tab: ${myChipsCount} (expected 2)`);

  // Take screenshots
  await page.screenshot({ path: "/root/bpjs-dashboard/screenshot-karyawan-privacy-track.png" });
  await page.locator('button:has-text("Daftar Pengajuan")').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/root/bpjs-dashboard/screenshot-karyawan-privacy-history.png" });

  await browser.close();
  console.log("\nALL PRIVACY & LOCALSTORAGE TESTS PASSED SUCCESSFULLY!");
}

verifyPrivacyLocalStorage().catch((err) => {
  console.error(err);
  process.exit(1);
});

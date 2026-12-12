const { chromium } = require("/root/.nvm/versions/node/v24.19.0/lib/node_modules/@playwright/cli/node_modules/playwright");

async function verifyPrivacyLocalStorage() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "/opt/google/chrome/chrome",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto("http://localhost:32780/karyawan", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });

    const trackingControls = await page.getByRole("button", { name: /lacak resi/i }).count();
    if (trackingControls > 0) {
      throw new Error("Receipt-tracking controls should not appear in the employee portal.");
    }

    await page.getByRole("button", { name: /daftar pengajuan/i }).click();
    const emptyHistory = await page
      .getByText("Belum Ada Riwayat Pengajuan di Perangkat Ini")
      .count();
    if (emptyHistory !== 1) {
      throw new Error("History should be empty on a device without stored request IDs.");
    }

    console.log("Privacy check passed: no receipt-tracking controls; empty local history stays private.");
  } finally {
    await browser.close();
  }
}

verifyPrivacyLocalStorage().catch((err) => {
  console.error(err);
  process.exit(1);
});

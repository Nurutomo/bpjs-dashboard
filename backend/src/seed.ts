import fs from "fs";
import path from "path";
import pool from "./db";

export async function runSeed() {
  console.log("Starting seed process...");
  const jsonPath = path.resolve(__dirname, "../items_extracted.json");
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Seed data file not found at ${jsonPath}`);
  }

  const items = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  console.log(`Loaded ${items.length} items from JSON.`);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query("TRUNCATE TABLE inventory_items");

    const insertSql = `
      INSERT INTO inventory_items (
        category_code, category_name, item_no, name, unit,
        initial_qty, initial_price, initial_total,
        in_qty, in_price, in_total,
        out_qty, out_price, out_total,
        ending_qty, ending_price, ending_total,
        calculated_ending_qty, qty_discrepancy, has_discrepancy, has_price_change,
        status, period
      ) VALUES ?
    `;

    const values = items.map((it: any) => [
      it.category_code,
      it.category_name,
      it.item_no,
      it.name,
      it.unit,
      it.initial_qty,
      it.initial_price,
      it.initial_total,
      it.in_qty,
      it.in_price,
      it.in_total,
      it.out_qty,
      it.out_price,
      it.out_total,
      it.ending_qty,
      it.ending_price,
      it.ending_total,
      it.calculated_ending_qty,
      it.qty_discrepancy,
      it.has_discrepancy,
      it.has_price_change,
      it.status,
      it.period || "September 2026",
    ]);

    await connection.query(insertSql, [values]);

    // Check if metadata exists
    const [metaRows]: any = await connection.query("SELECT COUNT(*) as cnt FROM stock_opname_metadata");
    if (metaRows[0].cnt === 0) {
      await connection.query(`
        INSERT INTO stock_opname_metadata (
          title, period, as_of_date, location,
          signee_mengetahui_name, signee_mengetahui_role,
          signee_menyetujui_name, signee_menyetujui_role,
          signee_membuat_name, signee_membuat_role,
          tax_multiplier, tax_rate
        ) VALUES (
          'Daftar Stock Opname Alat Tulis Kantor, Barang Cetakan, Meterai dan Consumable',
          'September 2026', '2026-09-30', 'Surabaya',
          'Muhammad Zulkarnaen', 'Kepala',
          'Agus Ismantoro', 'Kabid Pengendalian Operasional',
          'Kimon Budi Laksana Putra', 'Penata Operasional Cabang',
          0.916667, 12.00
        )
      `);
    }

    await connection.commit();
    console.log(`Successfully seeded ${items.length} items and verified metadata.`);
  } catch (error) {
    await connection.rollback();
    console.error("Error during seeding:", error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  runSeed()
    .then(() => {
      console.log("Seeding complete!");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seeding failed:", err);
      process.exit(1);
    });
}

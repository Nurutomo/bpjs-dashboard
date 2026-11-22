import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "./db";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const PORT = Number(process.env.PORT || 32781);
const HOST = process.env.HOST || "127.0.0.1";
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET belum dikonfigurasi. Set variabel ini di backend/.env.");
}

app.use(cors());
app.use(express.json());

// Middleware to verify JWT token for protected admin endpoints
interface AuthRequest extends Request {
  user?: any;
}

const authenticateAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Akses ditolak. Token autentikasi tidak ditemukan." });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." });
  }
};

// 1. Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "BPJS Stock Opname API",
    version: "1.1.0",
  });
});

// 2. Auth Endpoints
app.post("/api/auth/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username dan password wajib diisi." });
    }

    const [rows]: any = await pool.query(
      "SELECT * FROM admin_users WHERE username = ? LIMIT 1",
      [username.trim()]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({ error: "Username atau password salah." });
    }

    const admin = rows[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Username atau password salah." });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, name: admin.name, role: admin.role },
      JWT_SECRET,
      { expiresIn: "12h" }
    );

    res.json({
      message: "Login berhasil",
      token,
      user: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Terjadi kesalahan pada server saat login." });
  }
});

app.get("/api/auth/me", authenticateAdmin, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// 3. Metadata & Signees (including Sheet 2 tax params)
app.get("/api/metadata", async (_req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query("SELECT * FROM stock_opname_metadata LIMIT 1");
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: "Metadata not found" });
    }
    res.json({ data: rows[0] });
  } catch (error) {
    console.error("Error fetching metadata:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 4. Overview KPIs
app.get("/api/overview", async (_req: Request, res: Response) => {
  try {
    const [summaryRows]: any = await pool.query(`
      SELECT
        COUNT(*) as total_items,
        COALESCE(SUM(initial_total), 0) as total_initial_value,
        COALESCE(SUM(in_total), 0) as total_in_value,
        COALESCE(SUM(out_total), 0) as total_out_value,
        COALESCE(SUM(ending_total), 0) as total_ending_value,
        COALESCE(SUM(initial_qty), 0) as total_initial_qty,
        COALESCE(SUM(in_qty), 0) as total_in_qty,
        COALESCE(SUM(out_qty), 0) as total_out_qty,
        COALESCE(SUM(ending_qty), 0) as total_ending_qty,
        COALESCE(SUM(CASE WHEN status = 'in_stock' THEN 1 ELSE 0 END), 0) as in_stock_count,
        COALESCE(SUM(CASE WHEN status = 'out_of_stock' THEN 1 ELSE 0 END), 0) as out_of_stock_count,
        COALESCE(SUM(CASE WHEN status = 'low_stock' THEN 1 ELSE 0 END), 0) as low_stock_count,
        COALESCE(SUM(CASE WHEN has_discrepancy = 1 THEN 1 ELSE 0 END), 0) as discrepancy_count,
        COALESCE(SUM(CASE WHEN has_price_change = 1 THEN 1 ELSE 0 END), 0) as price_change_count,
        COALESCE(SUM(CASE WHEN out_qty > 0 THEN 1 ELSE 0 END), 0) as active_usage_count,
        COALESCE(SUM(CASE WHEN in_qty > 0 THEN 1 ELSE 0 END), 0) as active_inflow_count
      FROM inventory_items
    `);

    const summary = summaryRows[0];
    const netValueChange = Number(summary.total_ending_value) - Number(summary.total_initial_value);
    const turnoverRate = Number(summary.total_initial_value) > 0
      ? (Number(summary.total_out_value) / Number(summary.total_initial_value)) * 100
      : 0;

    // Also get total pending employee requests count
    const [reqRows]: any = await pool.query(
      "SELECT COUNT(*) as pending_requests FROM karyawan_requests WHERE status = 'pending'"
    );
    const pendingRequests = reqRows[0]?.pending_requests || 0;

    res.json({
      data: {
        financial: {
          beginningValue: Number(summary.total_initial_value),
          inflowValue: Number(summary.total_in_value),
          outflowValue: Number(summary.total_out_value),
          endingValue: Number(summary.total_ending_value),
          netValueChange: Number(netValueChange.toFixed(2)),
          turnoverRatePercentage: Number(turnoverRate.toFixed(2)),
        },
        inventory: {
          totalItems: Number(summary.total_items),
          beginningQty: Number(summary.total_initial_qty),
          inflowQty: Number(summary.total_in_qty),
          outflowQty: Number(summary.total_out_qty),
          endingQty: Number(summary.total_ending_qty),
          inStockCount: Number(summary.in_stock_count),
          outOfStockCount: Number(summary.out_of_stock_count),
          lowStockCount: Number(summary.low_stock_count),
          discrepancyCount: Number(summary.discrepancy_count),
          priceChangeCount: Number(summary.price_change_count),
          activeUsageCount: Number(summary.active_usage_count),
          activeInflowCount: Number(summary.active_inflow_count),
          pendingRequests: Number(pendingRequests),
        },
      },
    });
  } catch (error) {
    console.error("Error fetching overview:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 5. Category breakdown
app.get("/api/categories", async (_req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query(`
      SELECT
        category_code,
        category_name,
        COUNT(*) as item_count,
        COALESCE(SUM(initial_qty), 0) as initial_qty,
        COALESCE(SUM(initial_total), 0) as initial_value,
        COALESCE(SUM(in_qty), 0) as in_qty,
        COALESCE(SUM(in_total), 0) as in_value,
        COALESCE(SUM(out_qty), 0) as out_qty,
        COALESCE(SUM(out_total), 0) as out_value,
        COALESCE(SUM(ending_qty), 0) as ending_qty,
        COALESCE(SUM(ending_total), 0) as ending_value,
        COALESCE(SUM(CASE WHEN ending_qty > 0 THEN 1 ELSE 0 END), 0) as active_items,
        COALESCE(SUM(CASE WHEN ending_qty = 0 THEN 1 ELSE 0 END), 0) as zero_items
      FROM inventory_items
      GROUP BY category_code, category_name
      ORDER BY category_code ASC
    `);

    const grandTotalEnding = rows.reduce((acc: number, r: any) => acc + Number(r.ending_value), 0);

    const categories = rows.map((r: any) => ({
      code: r.category_code,
      name: r.category_name,
      itemCount: Number(r.item_count),
      initialQty: Number(r.initial_qty),
      initialValue: Number(r.initial_value),
      inflowQty: Number(r.in_qty),
      inflowValue: Number(r.in_value),
      outflowQty: Number(r.out_qty),
      outflowValue: Number(r.out_value),
      endingQty: Number(r.ending_qty),
      endingValue: Number(r.ending_value),
      activeItems: Number(r.active_items),
      zeroItems: Number(r.zero_items),
      percentageOfTotalValue: grandTotalEnding > 0
        ? Number(((Number(r.ending_value) / grandTotalEnding) * 100).toFixed(2))
        : 0,
    }));

    res.json({ data: categories });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 6. Analytics: Top Items
app.get("/api/analytics/top-items", async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 50);

    const [topUsageValue]: any = await pool.query(
      `SELECT id, category_name, item_no, name, unit, out_qty, out_price, out_total, ending_qty, ending_total
       FROM inventory_items
       WHERE out_total > 0
       ORDER BY out_total DESC
       LIMIT ?`,
      [limit]
    );

    const [topEndingValue]: any = await pool.query(
      `SELECT id, category_name, item_no, name, unit, ending_qty, ending_price, ending_total, out_total
       FROM inventory_items
       WHERE ending_total > 0
       ORDER BY ending_total DESC
       LIMIT ?`,
      [limit]
    );

    const [topInflowValue]: any = await pool.query(
      `SELECT id, category_name, item_no, name, unit, in_qty, in_price, in_total, ending_qty
       FROM inventory_items
       WHERE in_total > 0
       ORDER BY in_total DESC
       LIMIT ?`,
      [limit]
    );

    const [topUsageQty]: any = await pool.query(
      `SELECT id, category_name, item_no, name, unit, out_qty, out_price, out_total, ending_qty
       FROM inventory_items
       WHERE out_qty > 0
       ORDER BY out_qty DESC
       LIMIT ?`,
      [limit]
    );

    res.json({
      data: {
        topUsageValue,
        topEndingValue,
        topInflowValue,
        topUsageQty,
      },
    });
  } catch (error) {
    console.error("Error fetching top items:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 7. Discrepancies
app.get("/api/discrepancies", async (_req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      `SELECT * FROM inventory_items WHERE has_discrepancy = 1 ORDER BY id ASC`
    );
    res.json({ data: rows });
  } catch (error) {
    console.error("Error fetching discrepancies:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 8. Price Changes
app.get("/api/price-changes", async (_req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      `SELECT id, category_name, item_no, name, unit, initial_price, in_price,
              (in_price - initial_price) as price_diff,
              (((in_price - initial_price) / initial_price) * 100) as price_diff_pct,
              in_qty, in_total
       FROM inventory_items
       WHERE has_price_change = 1
       ORDER BY ABS(in_price - initial_price) DESC`
    );
    res.json({ data: rows });
  } catch (error) {
    console.error("Error fetching price changes:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 9. Items search, filter, pagination, sorting
app.get("/api/items", async (req: Request, res: Response) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 500);
    const offset = (page - 1) * limit;

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const discrepancyOnly = req.query.discrepancyOnly === "true";
    const priceChangeOnly = req.query.priceChangeOnly === "true";
    const usageOnly = req.query.usageOnly === "true";
    const inflowOnly = req.query.inflowOnly === "true";

    const allowedSortFields: Record<string, string> = {
      id: "id",
      item_no: "item_no",
      name: "name",
      category_name: "category_name",
      initial_qty: "initial_qty",
      initial_total: "initial_total",
      in_qty: "in_qty",
      in_total: "in_total",
      out_qty: "out_qty",
      out_total: "out_total",
      ending_qty: "ending_qty",
      ending_price: "ending_price",
      ending_total: "ending_total",
    };

    const sortByParam = typeof req.query.sortBy === "string" ? req.query.sortBy : "id";
    const sortField = allowedSortFields[sortByParam] || "id";
    const sortOrder = req.query.sortOrder === "desc" || req.query.sortOrder === "DESC" ? "DESC" : "ASC";

    const whereClauses: string[] = ["1=1"];
    const params: any[] = [];

    if (search) {
      whereClauses.push("(name LIKE ? OR unit LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category && category !== "all") {
      whereClauses.push("category_name = ?");
      params.push(category);
    }

    if (status && status !== "all") {
      whereClauses.push("status = ?");
      params.push(status);
    }

    if (discrepancyOnly) {
      whereClauses.push("has_discrepancy = 1");
    }

    if (priceChangeOnly) {
      whereClauses.push("has_price_change = 1");
    }

    if (usageOnly) {
      whereClauses.push("out_qty > 0");
    }

    if (inflowOnly) {
      whereClauses.push("in_qty > 0");
    }

    const whereSql = whereClauses.join(" AND ");

    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM inventory_items WHERE ${whereSql}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const [items]: any = await pool.query(
      `SELECT * FROM inventory_items
       WHERE ${whereSql}
       ORDER BY ${sortField} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching items:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 10. Single Item detail
app.get("/api/items/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [rows]: any = await pool.query("SELECT * FROM inventory_items WHERE id = ?", [id]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: "Item not found" });
    }
    res.json({ data: rows[0] });
  } catch (error) {
    console.error("Error fetching item:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 11. Admin: Add New Item
app.post("/api/items", authenticateAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const {
      category_name,
      category_code,
      name,
      unit,
      initial_qty,
      initial_price,
      ending_qty,
      ending_price,
    } = req.body;

    if (!name || !unit) {
      return res.status(400).json({ error: "Nama barang dan satuan wajib diisi." });
    }

    const [maxRows]: any = await pool.query(
      "SELECT COALESCE(MAX(item_no), 0) + 1 as next_no FROM inventory_items WHERE category_name = ?",
      [category_name || "Alat Tulis Kantor (ATK)"]
    );
    const nextNo = maxRows[0]?.next_no || 1;

    const initQ = Number(initial_qty) || 0;
    const initP = Number(initial_price) || 0;
    const endQ = Number(ending_qty) || initQ;
    const endP = Number(ending_price) || initP;
    const status = endQ === 0 ? "out_of_stock" : endQ <= 2 ? "low_stock" : "in_stock";

    const [result]: any = await pool.query(
      `INSERT INTO inventory_items (
        category_code, category_name, item_no, name, unit,
        initial_qty, initial_price, initial_total,
        ending_qty, ending_price, ending_total,
        calculated_ending_qty, qty_discrepancy, status, period
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'September 2026')`,
      [
        category_code || "01",
        category_name || "Alat Tulis Kantor (ATK)",
        nextNo,
        name.trim(),
        unit.trim(),
        initQ,
        initP,
        initQ * initP,
        endQ,
        endP,
        endQ * endP,
        endQ,
        0,
        status,
      ]
    );

    res.json({ message: "Barang berhasil ditambahkan", id: result.insertId });
  } catch (error) {
    console.error("Error adding item:", error);
    res.status(500).json({ error: "Gagal menambahkan barang." });
  }
});

// 12. Admin: Update Item
app.put("/api/items/:id", authenticateAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, unit, ending_qty, ending_price } = req.body;

    const [rows]: any = await pool.query("SELECT * FROM inventory_items WHERE id = ?", [id]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: "Barang tidak ditemukan." });
    }

    const item = rows[0];
    const newEndQ = ending_qty !== undefined ? Number(ending_qty) : Number(item.ending_qty);
    const newEndP = ending_price !== undefined ? Number(ending_price) : Number(item.ending_price);
    const status = newEndQ === 0 ? "out_of_stock" : newEndQ <= 2 ? "low_stock" : "in_stock";

    const calcQ = Number(item.initial_qty) + Number(item.in_qty) - Number(item.out_qty);
    const discrepancy = calcQ - newEndQ;
    const hasDiscrepancy = Math.abs(discrepancy) > 0.001 ? 1 : 0;

    await pool.query(
      `UPDATE inventory_items
       SET name = COALESCE(?, name),
           unit = COALESCE(?, unit),
           ending_qty = ?,
           ending_price = ?,
           ending_total = ?,
           qty_discrepancy = ?,
           has_discrepancy = ?,
           status = ?
       WHERE id = ?`,
      [name?.trim() || null, unit?.trim() || null, newEndQ, newEndP, newEndQ * newEndP, discrepancy, hasDiscrepancy, status, id]
    );

    res.json({ message: "Data barang berhasil diperbarui" });
  } catch (error) {
    console.error("Error updating item:", error);
    res.status(500).json({ error: "Gagal memperbarui barang." });
  }
});

// 13. Admin: Delete Item
app.delete("/api/items/:id", authenticateAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const id = Number(_req.params.id);
    await pool.query("DELETE FROM inventory_items WHERE id = ?", [id]);
    res.json({ message: "Barang berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting item:", error);
    res.status(500).json({ error: "Gagal menghapus barang." });
  }
});

// 14. Karyawan: Submit Request (Multiple Items Supported)
app.post("/api/requests", async (req: Request, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const { employee_name, department, request_date, purpose, items } = req.body;

    if (!employee_name || !department) {
      return res.status(400).json({ error: "Nama karyawan dan unit kerja/bagian wajib diisi." });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Daftar barang permintaan minimal 1 item." });
    }

    await connection.beginTransaction();

    // Generate Request Number: REQ-YYYYMM-XXXX
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const [cntRows]: any = await connection.query(
      "SELECT COUNT(*) as cnt FROM karyawan_requests WHERE request_no LIKE ?",
      [`REQ-${ym}-%`]
    );
    const nextSeq = String((cntRows[0]?.cnt || 0) + 1).padStart(4, "0");
    const requestNo = `REQ-${ym}-${nextSeq}`;

    const [reqResult]: any = await connection.query(
      `INSERT INTO karyawan_requests (
        request_no, employee_name, department, request_date, purpose, status, approved_by, approved_at, notes
      ) VALUES (?, ?, ?, ?, ?, 'approved', 'Sistem Otomatis (Tanpa Persetujuan Admin)', CURRENT_TIMESTAMP, 'Disetujui otomatis tanpa persetujuan admin. Barang dapat langsung diambil di gudang/logistik.')`,
      [
        requestNo,
        employee_name.trim(),
        department.trim(),
        request_date || new Date().toISOString().slice(0, 10),
        purpose?.trim() || "",
      ]
    );

    const requestId = reqResult.insertId;

    for (const it of items) {
      if (!it.item_name || !it.quantity || Number(it.quantity) <= 0) {
        continue;
      }
      await connection.query(
        `INSERT INTO karyawan_request_items (
          request_id, item_id, item_name, quantity, unit, notes
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          requestId,
          it.item_id || null,
          it.item_name.trim(),
          Number(it.quantity),
          it.unit?.trim() || "Pcs",
          it.notes?.trim() || "",
        ]
      );

      // Permintaan barang langsung disetujui tanpa perlu persetujuan admin -> stok otomatis langsung dipotong
      if (it.item_id) {
        const itemQty = Number(it.quantity);
        await connection.query(
          `UPDATE inventory_items
           SET out_qty = out_qty + ?,
               out_total = out_total + (? * COALESCE(ending_price, initial_price)),
               ending_qty = GREATEST(0, ending_qty - ?),
               ending_total = GREATEST(0, ending_qty - ?) * COALESCE(ending_price, initial_price),
               status = CASE WHEN GREATEST(0, ending_qty - ?) = 0 THEN 'out_of_stock'
                             WHEN GREATEST(0, ending_qty - ?) <= 2 THEN 'low_stock'
                             ELSE 'in_stock' END
           WHERE id = ?`,
          [itemQty, itemQty, itemQty, itemQty, itemQty, itemQty, it.item_id]
        );
      }
    }

    await connection.commit();

    res.status(201).json({
      message: "Permintaan barang berhasil diajukan dan langsung disetujui secara otomatis (tanpa perlu persetujuan admin).",
      data: {
        id: requestId,
        request_no: requestNo,
        employee_name,
        department,
        status: "approved",
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Error submitting employee request:", error);
    res.status(500).json({ error: "Gagal mengajukan permintaan barang." });
  } finally {
    connection.release();
  }
});

// 15. Karyawan/Admin: Get Requests List
app.get("/api/requests", async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string;
    const search = req.query.search as string;
    const ids = req.query.ids as string;

    const whereClauses: string[] = ["1=1"];
    const params: any[] = [];

    if (ids !== undefined) {
      const parsedIds = ids
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => !isNaN(n) && n > 0);
      if (parsedIds.length > 0) {
        whereClauses.push(`r.id IN (${parsedIds.map(() => "?").join(",")})`);
        params.push(...parsedIds);
      } else {
        whereClauses.push("1=0");
      }
    }

    if (status && status !== "all") {
      whereClauses.push("r.status = ?");
      params.push(status);
    }

    if (search) {
      whereClauses.push("(r.request_no LIKE ? OR r.employee_name LIKE ? OR r.department LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereSql = whereClauses.join(" AND ");

    const [rows]: any = await pool.query(
      `SELECT r.*, COUNT(i.id) as total_items, COALESCE(SUM(i.quantity), 0) as total_quantity
       FROM karyawan_requests r
       LEFT JOIN karyawan_request_items i ON r.id = i.request_id
       WHERE ${whereSql}
       GROUP BY r.id
       ORDER BY r.id DESC`,
      params
    );

    res.json({ data: rows });
  } catch (error) {
    console.error("Error fetching requests:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 16. Karyawan/Admin: Get Request Detail with items (by ID or by Nomor Resi / request_no)
app.get("/api/requests/:identifier", async (req: Request, res: Response) => {
  try {
    const identifierParam = req.params.identifier;
    const rawParam = (Array.isArray(identifierParam) ? identifierParam[0] : identifierParam).trim();
    const isNumeric = /^\d+$/.test(rawParam);

    let reqRows: any;
    if (isNumeric) {
      const [rows]: any = await pool.query(
        "SELECT * FROM karyawan_requests WHERE id = ? LIMIT 1",
        [Number(rawParam)]
      );
      reqRows = rows;
    } else {
      const [rows]: any = await pool.query(
        "SELECT * FROM karyawan_requests WHERE LOWER(request_no) = LOWER(?) LIMIT 1",
        [rawParam]
      );
      reqRows = rows;
    }

    if (!reqRows || reqRows.length === 0) {
      return res.status(404).json({
        error: "Nomor pengajuan tidak ditemukan. Pastikan format nomor resi/pengajuan sudah benar (contoh: REQ-202610-0001)."
      });
    }

    const requestData = reqRows[0];
    const [itemRows]: any = await pool.query(
      "SELECT * FROM karyawan_request_items WHERE request_id = ? ORDER BY id ASC",
      [requestData.id]
    );

    res.json({
      data: {
        ...requestData,
        items: itemRows,
      },
    });
  } catch (error) {
    console.error("Error fetching request detail:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 17. Admin: Update Request Status (Approve / Reject / Complete)
app.patch("/api/requests/:id/status", authenticateAdmin, async (req: AuthRequest, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const { status, notes, deductInventory } = req.body;

    if (!["approved", "rejected", "completed", "pending"].includes(status)) {
      return res.status(400).json({ error: "Status tidak valid." });
    }

    await connection.beginTransaction();

    const [reqRows]: any = await connection.query(
      "SELECT * FROM karyawan_requests WHERE id = ?",
      [id]
    );

    if (!reqRows || reqRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Permintaan tidak ditemukan" });
    }

    const prevStatus = reqRows[0].status;

    await connection.query(
      `UPDATE karyawan_requests
       SET status = ?,
           notes = COALESCE(?, notes),
           approved_by = ?,
           approved_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, notes || null, req.user.name || "Administrator", id]
    );

    // If approved or completed and deductInventory is true, optionally record usage in inventory
    if ((status === "approved" || status === "completed") && deductInventory && prevStatus !== "approved" && prevStatus !== "completed") {
      const [items]: any = await connection.query(
        "SELECT * FROM karyawan_request_items WHERE request_id = ?",
        [id]
      );

      for (const item of items) {
        if (item.item_id) {
          await connection.query(
            `UPDATE inventory_items
             SET out_qty = out_qty + ?,
                 out_total = out_total + (? * COALESCE(ending_price, initial_price)),
                 ending_qty = GREATEST(0, ending_qty - ?),
                 ending_total = GREATEST(0, ending_qty - ?) * COALESCE(ending_price, initial_price),
                 status = CASE WHEN GREATEST(0, ending_qty - ?) = 0 THEN 'out_of_stock'
                               WHEN GREATEST(0, ending_qty - ?) <= 2 THEN 'low_stock'
                               ELSE 'in_stock' END
             WHERE id = ?`,
            [item.quantity, item.quantity, item.quantity, item.quantity, item.quantity, item.quantity, item.item_id]
          );
        }
      }
    } else if (status === "rejected" && (prevStatus === "approved" || prevStatus === "completed")) {
      // If previously approved/completed and now rejected, restore deducted inventory stock
      const [items]: any = await connection.query(
        "SELECT * FROM karyawan_request_items WHERE request_id = ?",
        [id]
      );

      for (const item of items) {
        if (item.item_id) {
          await connection.query(
            `UPDATE inventory_items
             SET out_qty = GREATEST(0, out_qty - ?),
                 out_total = GREATEST(0, out_total - (? * COALESCE(ending_price, initial_price))),
                 ending_qty = ending_qty + ?,
                 ending_total = (ending_qty + ?) * COALESCE(ending_price, initial_price),
                 status = CASE WHEN (ending_qty + ?) = 0 THEN 'out_of_stock'
                               WHEN (ending_qty + ?) <= 2 THEN 'low_stock'
                               ELSE 'in_stock' END
             WHERE id = ?`,
            [item.quantity, item.quantity, item.quantity, item.quantity, item.quantity, item.quantity, item.item_id]
          );
        }
      }
    }

    await connection.commit();

    res.json({ message: `Status permintaan berhasil diubah menjadi ${status}` });
  } catch (error) {
    await connection.rollback();
    console.error("Error updating request status:", error);
    res.status(500).json({ error: "Gagal memperbarui status permintaan." });
  } finally {
    connection.release();
  }
});

// 18. Tax Calculator
app.post("/api/tax-calculator", (req: Request, res: Response) => {
  const { price, customMultiplier, customRate } = req.body;
  const rawPrice = Number(price);

  if (isNaN(rawPrice) || rawPrice < 0) {
    return res.status(400).json({ error: "Invalid price value" });
  }

  const multiplier = customMultiplier !== undefined ? Number(customMultiplier) : 11 / 12;
  const rate = customRate !== undefined ? Number(customRate) / 100 : 0.12;

  const dpp = rawPrice * multiplier;
  const ppn = dpp * rate;
  const priceWithTax = rawPrice + ppn;

  res.json({
    data: {
      inputPrice: rawPrice,
      multiplier,
      ratePercentage: (rate * 100).toFixed(2),
      dpp: Number(dpp.toFixed(2)),
      ppn: Number(ppn.toFixed(2)),
      priceWithTax: Number(priceWithTax.toFixed(2)),
    },
  });
});

app.listen(PORT, HOST, () => {
  console.log(`[BPJS Stock Opname API] Server running on http://${HOST}:${PORT}`);
});

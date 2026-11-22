-- BPJS Dashboard schema. Safe to run repeatedly: existing data is preserved.
CREATE DATABASE IF NOT EXISTS bpjs CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bpjs;

CREATE TABLE IF NOT EXISTS stock_opname_metadata (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    period VARCHAR(100) NOT NULL,
    as_of_date DATE NOT NULL,
    location VARCHAR(100) NOT NULL,
    signee_mengetahui_name VARCHAR(100) NOT NULL,
    signee_mengetahui_role VARCHAR(100) NOT NULL,
    signee_menyetujui_name VARCHAR(100) NOT NULL,
    signee_menyetujui_role VARCHAR(100) NOT NULL,
    signee_membuat_name VARCHAR(100) NOT NULL,
    signee_membuat_role VARCHAR(100) NOT NULL,
    tax_multiplier DECIMAL(12, 6) DEFAULT 0.916667,
    tax_rate DECIMAL(5, 2) DEFAULT 12.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO stock_opname_metadata (
    title, period, as_of_date, location,
    signee_mengetahui_name, signee_mengetahui_role,
    signee_menyetujui_name, signee_menyetujui_role,
    signee_membuat_name, signee_membuat_role, tax_multiplier, tax_rate
)
SELECT
    'Daftar Stock Opname Alat Tulis Kantor, Barang Cetakan, Meterai dan Consumable',
    'September 2026', '2026-09-30', 'Surabaya',
    'Muhammad Zulkarnaen', 'Kepala',
    'Agus Ismantoro', 'Kabid Pengendalian Operasional',
    'Kimon Budi Laksana Putra', 'Penata Operasional Cabang', 0.916667, 12.00
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM stock_opname_metadata);

CREATE TABLE IF NOT EXISTS inventory_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_code VARCHAR(10) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    item_no INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    initial_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    initial_price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    initial_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    in_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    in_price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    in_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    out_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    out_price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    out_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    ending_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    ending_price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    ending_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    calculated_ending_qty DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    qty_discrepancy DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    has_discrepancy TINYINT(1) NOT NULL DEFAULT 0,
    has_price_change TINYINT(1) NOT NULL DEFAULT 0,
    status ENUM('in_stock', 'out_of_stock', 'low_stock') NOT NULL DEFAULT 'in_stock',
    period VARCHAR(50) NOT NULL DEFAULT 'September 2026',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category (category_name),
    INDEX idx_category_code (category_code),
    INDEX idx_status (status),
    INDEX idx_discrepancy (has_discrepancy),
    INDEX idx_price_change (has_price_change),
    INDEX idx_name (name)
);

CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS karyawan_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    request_no VARCHAR(50) NOT NULL UNIQUE,
    employee_name VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    request_date DATE NOT NULL,
    purpose TEXT DEFAULT NULL,
    status ENUM('pending','approved','rejected','completed') DEFAULT 'pending',
    approved_by VARCHAR(100) DEFAULT NULL,
    approved_at TIMESTAMP NULL DEFAULT NULL,
    notes TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS karyawan_request_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    request_id INT NOT NULL,
    item_id INT DEFAULT NULL,
    item_name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    notes VARCHAR(255) DEFAULT NULL,
    INDEX idx_request_id (request_id),
    CONSTRAINT fk_request_items_request FOREIGN KEY (request_id)
      REFERENCES karyawan_requests (id) ON DELETE CASCADE
);

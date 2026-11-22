-- BPJS Stock Opname Database Schema
USE bpjs;

DROP TABLE IF EXISTS inventory_items;
DROP TABLE IF EXISTS stock_opname_metadata;

CREATE TABLE stock_opname_metadata (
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
    tax_multiplier DECIMAL(12, 6) DEFAULT 0.916667, -- 11/12 for DPP
    tax_rate DECIMAL(5, 2) DEFAULT 12.00, -- PPN 12%
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO stock_opname_metadata (
    title,
    period,
    as_of_date,
    location,
    signee_mengetahui_name,
    signee_mengetahui_role,
    signee_menyetujui_name,
    signee_menyetujui_role,
    signee_membuat_name,
    signee_membuat_role,
    tax_multiplier,
    tax_rate
) VALUES (
    'Daftar Stock Opname Alat Tulis Kantor, Barang Cetakan, Meterai dan Consumable',
    'September 2026',
    '2026-09-30',
    'Surabaya',
    'Muhammad Zulkarnaen',
    'Kepala',
    'Agus Ismantoro',
    'Kabid Pengendalian Operasional',
    'Kimon Budi Laksana Putra',
    'Penata Operasional Cabang',
    0.916667,
    12.00
);

CREATE TABLE inventory_items (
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

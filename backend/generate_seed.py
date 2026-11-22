import json

with open("/root/bpjs-dashboard/backend/items_extracted.json", "r") as f:
    items = json.load(f)

def esc(s):
    if s is None:
        return ""
    return str(s).replace("\\", "\\\\").replace("'", "''")

with open("/root/bpjs-dashboard/backend/seed_data.sql", "w") as out:
    out.write("USE bpjs;\n")
    out.write("TRUNCATE TABLE inventory_items;\n")
    out.write("LOCK TABLES inventory_items WRITE;\n")
    out.write("INSERT INTO inventory_items (category_code, category_name, item_no, name, unit, initial_qty, initial_price, initial_total, in_qty, in_price, in_total, out_qty, out_price, out_total, ending_qty, ending_price, ending_total, calculated_ending_qty, qty_discrepancy, has_discrepancy, has_price_change, status, period) VALUES\n")

    val_strs = []
    for it in items:
        vals = (
            f"('{esc(it['category_code'])}', '{esc(it['category_name'])}', {it['item_no']}, "
            f"'{esc(it['name'])}', '{esc(it['unit'])}', {it['initial_qty']}, {it['initial_price']}, "
            f"{it['initial_total']}, {it['in_qty']}, {it['in_price']}, {it['in_total']}, "
            f"{it['out_qty']}, {it['out_price']}, {it['out_total']}, {it['ending_qty']}, "
            f"{it['ending_price']}, {it['ending_total']}, {it['calculated_ending_qty']}, "
            f"{it['qty_discrepancy']}, {it['has_discrepancy']}, {it['has_price_change']}, "
            f"'{esc(it['status'])}', '{esc(it['period'])}')"
        )
        val_strs.append(vals)

    out.write(",\n".join(val_strs))
    out.write(";\n")
    out.write("UNLOCK TABLES;\n")

print(f"Generated seed_data.sql for {len(items)} items.")

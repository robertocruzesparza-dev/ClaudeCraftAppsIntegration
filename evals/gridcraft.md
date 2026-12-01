# Evals: gridcraft

## Scenarios

1. **Model with chart.** Input: "Q1 revenue and cost with totals and a chart". Expected: write_range with formulas, format_range, insert_chart, read_range to confirm totals, save XLSX.
2. **Seeing the sheet.** Input: "show me what it looks like". Expected: knows screenshot needs the app window; converts to PDF and renders with pdfcraft, setting landscape and scale to fit first.
3. **Formula check.** Input: "what does =PMT(5%/12,360,-300000) give?". Expected: craft_cli gridcraft eval, no workbook.

## Should trigger

1. Build a monthly budget spreadsheet.
2. Turn this CSV into an XLSX with a chart.
3. Check the formulas in this workbook.
4. Make a pivot table of sales by region.
5. Sort this data by date and filter out blanks.
6. Export this sheet to PDF.
7. What does this formula return?
8. Create a loan amortization table.

## Should not trigger

1. Put a chart on my slide. (deckcraft)
2. Design a database schema.
3. Write SQL to sum sales.
4. Build a data pipeline in Airflow.
5. Analyze this data in pandas.
6. Make an infographic. (vectorcraft)
7. Explain VLOOKUP vs XLOOKUP.
8. Create a Google Sheets script.

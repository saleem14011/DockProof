# Data and imports

## Real freight sample

**Source** — Olist and contributors, [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce?select=olist_order_items_dataset.csv), Kaggle, olist_order_items_dataset.csv. Retrieved 16 December 2026 from the public preview. [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This adapted CSV and its embedded copy are distributed under that same license. Attribute Olist and retain these notices for reuse. No endorsement is implied.

We included all 50 order-item rows in the public preview in source order. The full ZIP download required sign-in. This is a convenience sample, so do not generalize to all orders. We shortened order_id to eight characters, kept order_item_id, removed product and seller identifiers, kept only the date part of shipping_limit_date and renamed price and freight_value to show BRL. The shipping deadline is not the delivery date. The app ranks by the ratio of freight to item price. Treat identifier columns as text to preserve leading zeroes.

The 50 rows contain 44 distinct order prefixes. Prices total R$6,067.17 and allocated freight totals R$881.85. With an illustrative threshold of 50%, 13 items qualify for review. This is a screening rule, not evidence of a billing error. The original data supplies no gate times, detention fees or free-time agreements.

**Try it.** Open Freight analysis and tick Show review items only. Raise the threshold to 100% and then return to 50%. The first row, order prefix 00024acb, shows R$12.79 freight on a R$12.99 item. To examine more data, use Import freight CSV with the original unzipped order-items file. The browser accepts up to 150,000 rows and 28 MB, computes metrics across all accepted rows and displays the 100 highest ratios. A custom upload lasts for the current page session. No file or order data from this view goes to Hindsight.

## Invoice review

The Indian invoice examples are fictional. Choose Import CSV / PDF on Review and open samples/DF-3088.pdf. Confirm the nine fields, then run the review. With the included 1 December agreement, the 14 December delivery has an illustrative INR 3,000 discrepancy. The alternate CSV has three invoices. Pick one row at a time and reopen Import to choose another.

Use a single-page PDF with selectable text and labeled fields on separate lines like the example. Missing or conflicting fields require manual verification. There is no image OCR. Use Chrome or Edge with current PDF.js browser support. CSV files should be UTF-8, comma separated and follow samples/invoices.csv. Use ISO dates, integer minutes and INR amounts with at most two decimal places. The limit is 5 MB and 100 invoice rows.

Keep uploaded examples anonymized. Files are parsed on the device. When you save an invoice, its fields enter the local register. Connected reviews send the carrier, hub and date to Hindsight. Agreement excerpts and amendments use the separate confirmation workflow.

## Third-party software

Mozilla PDF.js 5.6.205 is included unmodified as pdf.min.mjs and pdf.worker.min.mjs under the Apache License 2.0. See public/vendor/LICENSE and [PDF.js](https://github.com/mozilla/pdf.js).

# Buyer cabinet

[Open the English demo](https://chidori31.github.io/buyer-cabinet/en/) · [По-русски](README.md)

A buyer asks for ten plumbing parts. Nine are priced and one is pending. Compare the buyer’s wording with the supplier’s offer, filter the list and print or export just the visible rows. All data is fictional. The Russian sample invoice is for demonstration only.

![Filtered order with one priced fitting and one pending fitting](docs/selection-en.png)

## Try it

1. Search for `tee`. Two fittings match. One costs ₽5,880 in total. The other has no confirmed price. The sample invoice still totals ₽131,786.
2. Select **Download CSV**. The download contains the two visible rows. Unknown prices are blank and payer details are excluded. English exports use UTF-8, comma-separated columns and a decimal point. Russian exports use semicolons and a decimal comma.
3. Switch **Demo scenario** to the first option. This resets the view to the moment the order was received. Supplier names, prices and codes are absent from the table, search and export. The final two scenarios show the same offer before and after payment.

Compare the [pending item](https://chidori31.github.io/buyer-cabinet/en/#picking/pending) with [the same item after payment](https://chidori31.github.io/buyer-cabinet/en/#paid/pending). The supplier could not source it, so it remains outside the invoice.

The chain icon beside the scenario picker opens a share link. Only the scenario and row filter are encoded. Searches, payer details and incoming URL parameters stay out of the link. Copy the selected address manually if the browser blocks clipboard access. Reloading restores the linked view.

Select **RU** or **EN** to keep the current scenario and filter in the other language. This clears the search. Both views use the same amounts and SKU codes. The fictional buyer’s legal name, address and the original invoice PDF stay in Russian.

The four scenarios share one public fixture. They illustrate UI states only. Use synthetic data when hosting this demo.

## Print a comparison sheet

Choose **Sourcing**, search for `tee` and use the printer button beside CSV. The print dialog lets you save a PDF. The sheet shows 2 of 10 items, one quoted and one unpriced, with a subtotal of **₽5,880**. If every visible item is unpriced, the subtotal is a dash. An empty selection disables the button.

[Open the full ten-item sheet (PDF)](docs/quote-en.pdf) · [Original sample invoice in Russian](invoice-demo.pdf)

The sheet uses the current rows, request number and stage. It hides the payer details, search text and controls, even when the payer dialog is open. Your browser may add a URL and date. You can turn these off in the print settings.

## Run locally

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/en/). The app uses native JavaScript modules, local fonts and plain CSS. Run `node --test` with Node.js 22+ for the filtering, calculation, CSV, language and share link tests. No package installation is required.

To check where focus lands after closing the payer and share dialogs, keep the local server running on port 8000. Import `checkDialogs` from [checks/dialogs.mjs](checks/dialogs.mjs) and call `await checkDialogs(page)` with a Playwright Page. It tests pointer and keyboard input in both languages at two screen widths. Include WebKit to catch focus loss after a pointer click.

To test print layouts, use a fresh Playwright Page with `await checkPrint(page)` from [checks/print.mjs](checks/print.mjs). It emulates print media, verifies both languages and checks that payer details stay hidden. It never sends a job to a printer.

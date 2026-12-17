# ari's Lifestyle — billing tool

This is the billing tool for **ari's Lifestyle**. The shop uses it every day to make bills, keep stock correct and see daily sales.

- **The tool runs on GitHub Pages:** https://drsourrabhbairwa.github.io/thearislifestyle.com/
- **All data is saved in a Google Sheet.** Products, bills and shop details live in the sheet, so every phone and computer sees the same data.

## What the tool does

- **Make a bill.** Tap a product to add it. Each item starts at the retail price. During bargaining you can type a new price or tap "Lowest". A red note shows when the price goes below the lowest price or below the buying price.
- **Send the bill.** After you save a bill, one button opens WhatsApp with the full bill typed in the chat with the customer's number. You can also download the bill as a designed PNG image. On Android phones, "Share bill image" sends the image straight into WhatsApp. Every bill image carries a thank-you message for the customer, which you can change in the Shop details tab.
- **Keep stock correct.** When you save a bill, the stock goes down in the sheet. When you cancel a bill, the items go back into stock, and the bill stays in the sheet marked as "Cancelled".
- **See the money.** The top of the page shows today's sales, today's profit, and how much of the money invested has come back.
- **Many devices at once.** The Google Sheet gives every bill its number, so two phones can never make the same bill number. Each device checks the sheet for new data every 30 seconds.

## One-time setup (about 10 minutes)

### Step 1. Make the Google Sheet and the script

1. Open Google Sheets and create a new, empty sheet. Name it **ari's Lifestyle Billing**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete the code that is already there. Copy all of the code from [`apps-script/Code.gs`](apps-script/Code.gs) and paste it in. Press **Save**.
4. At the top, choose the function **setup** and press **Run**. Google asks for permission the first time. Allow it.
5. At the bottom, the log shows **"Your SHOP KEY is: ……"**. Write this 6-digit key down and keep it private. Staff need it to use the tool.

After this step, the sheet has three tabs: **Products** (with the 14 starting products), **Invoices** and **Settings**.

### Step 2. Put the script online

1. In Apps Script, press **Deploy → New deployment**.
2. Click the gear icon and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. Press **Deploy**.
4. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/……/exec`.

"Anyone" is needed so that the phones can reach the sheet. The sheet stays safe, because every request must carry the shop key.

### Step 3. Connect each phone or computer

1. Open the tool link on the phone or computer.
2. The **Shop details** tab opens. Paste the Web app URL and type the shop key. Press **Connect**.
3. Do this once on each device. The device remembers it.

**Tip:** if you paste the Web app URL into `API_URL` near the top of the script in `billing/index.html`, new devices only need to type the shop key.

## Daily care

- **If a staff member leaves:** in Apps Script, run the function **newShopKey**. Then type the new key on every device again.
- **If you change Code.gs later:** use **Deploy → Manage deployments → Edit → New version**. This keeps the same Web app URL.
- **Backup:** the Google Sheet is the main record. You can also download a backup file from the Shop details tab.

## Files

| File | What it is |
|---|---|
| `index.html` | Start page. It opens the billing tool. |
| `billing/index.html` | The full billing tool in one file |
| `billing/logo.png` | The ari's Lifestyle knot logo |
| `apps-script/Code.gs` | The Google Sheet backend (paste into Apps Script) |

## Contact

- Website: thearislifestyle.com
- Email: thearislifestyle@gmail.com
- Phone: +91 9461154970
- Instagram: @thearislifestyle

# Marks Dashboard — hosting + online data setup

## 1. Publish the page on GitHub Pages

Files for the website live in this folder:

- `index.html` — the complete static app (host this file)
- `google-apps-script/Code.gs` — backend stored in your Google account
- `SETUP.md` — this guide

### If you already have a GitHub repository

In PowerShell, run (replace the URL with your own):

```powershell
cd "D:\open code"
git init
git add index.html SETUP.md google-apps-script\Code.gs
git commit -m "Add marks dashboard with Google Sheets sync"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git branch -M main
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → main / root → Save**.

Your site will be live at: `https://YOUR-USERNAME.github.io/YOUR-REPO/`

> If your repo already has files/history, skip `git init`, clone it first, copy `index.html` etc. into it, then commit/push.

## 2. Connect Google Sheets + Gmail (online data collection)

The data is stored in a Google Sheet in **your Google (Gmail) account**.

1. The script is already pointed at your sheet: `1K43cgeINhvnAGIqDzWc1ORQZCRfmS5TdjCbzfU3MpCQ` ("Online Report Sheet"). No new sheet is needed.
2. Open your sheet: https://docs.google.com/spreadsheets/d/1K43cgeINhvnAGIqDzWc1ORQZCRfmS5TdjCbzfU3MpCQ/edit
3. Open **Extensions → Apps Script**.
4. Delete the default `myFunction()` code, paste the whole contents of `google-apps-script/Code.gs`, and save (Ctrl+S).
5. Select the function `setup` in the toolbar and click **Run**. Authorize with your Google account when prompted (the first run will show "Google hasn't verified this app" → Advanced → Go to project (unsafe) → Allow — this is normal for your own script).
6. Deploy: **Deploy → New deployment → gear icon → Web app**
   - Description: anything
   - **Execute as: Me**
   - **Who has access: Anyone**
   - Click **Deploy**, authorize again, then **copy the Web app URL** (`https://script.google.com/macros/s/AKfy.../exec`).
7. The final web-app URL is already configured in the hosted page. If you deploy again and the URL changes, open the hosted site, expand **Grading & pass settings → Online Storage**, paste the new URL into **Web app URL**, and click **Save settings**.
8. Optional: set `APP_TOKEN` in `Code.gs` before deploying and enter the same value in **Access token**.

### How it works

- **💾 Save** stores the card in this browser AND sends it to your Google Sheet immediately.
- **☁ Sync Online** (or **Pull from Sheet**) loads all cards from the Sheet into the current browser and merges by record ID.
- Deleting a saved card also removes its row from the Sheet.
- Each row contains student name, index number, class, percentage, result, grade, totals, and the full JSON payload.
- Use the **Search** box under **Saved Report Cards** to filter students by name or index number.

### Privacy note

With **Who has access: Anyone**, anyone with the page+URL can add records. Use a strong `APP_TOKEN` if the page is public. The web-app URL is effectively your write key — don't share it publicly.

## 3. Brave browser

Brave is installed at `C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe`.
Open the hosted URL in Brave to use the app normally. The OpenCode in-app browser is separate from Brave and currently has no tabs connected; I could not log in to GitHub/Gmail for you — you chose to do the login yourself.

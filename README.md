# InviteMint Platform: wedding invitations, auto

එක website එකකින් customers ලා ඔක්කොටම invitations හදන්න පුළුවන්. **Admin form එක fill කරලා Create** click කළාම:

- `ඔයාගේ-site.vercel.app/කසුන්-නිමේෂා` වගේ invitation link එක **එවෙලේම** වැඩ කරනවා (GitHub push, Vercel deploy මුකුත් ඕනේ නැහැ)
- ඒ customer ට **වෙනම Google Sheet** එකක් (RSVP + Wishes + Summary) auto හැදිලා customer ගේ email එකට share වෙනවා
- Colours, fonts, photos, sections, wording ඔක්කොම form එකෙන්ම වෙනස් කරන්න පුළුවන්

---

## පළමු වතාවට setup කරන විදිය (එක පාරක් විතරයි, විනාඩි 20ක් විතර)

### පියවර 1: Google Apps Script (backend එක)

1. https://script.google.com එකට ගිහින් **New project** click කරන්න. නම `InviteMint API` කියලා දාන්න.
2. තියෙන code එක ඔක්කොම මකලා, මේ project එකේ `apps-script/Code.gs` file එකේ තියෙන දේ copy කරලා paste කරන්න.
3. උඩම තියෙන මේ line එකේ password එක ඔයා කැමති එකකට වෙනස් කරන්න:
   ```js
   const ADMIN_PASSWORD = 'change-this-password';
   ```
4. 💾 **Save** click කරන්න.
5. උඩ තියෙන function dropdown එකෙන් **`setup`** තෝරලා **▶ Run** click කරන්න.
   - "Authorization required" කියලා ආවොත් **Review permissions**, ඔයාගේ Google account එක, **Advanced**, **Go to InviteMint API (unsafe)**, **Allow** කියන පිළිවෙළට click කරන්න. (ඔයාගේම script එකක් නිසා මේක safe.)
   - Execution log එකේ `✅ Setup complete` කියලා ආවම හරි. Google Drive එකේ **InviteMint** කියලා folder එකක් හැදිලා තියෙයි.
6. **Deploy**, ඊට පස්සේ **New deployment** click කරන්න. ⚙️ එකෙන් **Web app** තෝරන්න.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** click කරන්න
7. ලැබෙන **Web app URL** එක (`https://script.google.com/macros/s/.../exec`) copy කරලා තියාගන්න.

### පියවර 2: GitHub

1. GitHub එකේ අලුත් repository එකක් හදන්න (උදා: `invitemint-platform`). Private වුණාට කමක් නැහැ.
2. මේ zip එකේ තියෙන files ඔක්කොම ඒ repo එකට upload කරන්න (**Add file**, **Upload files**, ඊට පස්සේ drag & drop). Git පාවිච්චි කරනවා නම් සාමාන්‍ය විදියට push කරන්න.

### පියවර 3: Vercel

1. Vercel එකේ **Add New…**, **Project** click කරලා අර repo එක **Import** කරන්න. Framework එක **Vite** කියලා auto අඳුරගනීවි.
2. Deploy කරන්න කලින් **Environment Variables** එකේ මේක දාන්න:
   - Name: `VITE_API_URL`
   - Value: පියවර 1 එකේදී copy කරගත්ත Web app URL එක
3. **Deploy** click කරන්න.
4. ඕනේ නම් **Settings**, **Domains** එකෙන් ඔයාගේ domain එක දාන්න (උදා: `invitemint.lk`).

ඔච්චරයි! 🎉

---

## දිනපතා පාවිච්චි කරන විදිය

| කරන්න ඕනේ දේ | කොහෙද |
|---|---|
| Samples customers ට යවන්න | `ඔයාගේ-site/demo/royal-envelope` (ඔක්කොම designs: `ඔයාගේ-site/`) |
| අලුත් invitation එකක් | `ඔයාගේ-site/admin`, ඊට පස්සේ **New invitation**, details දාලා **Create** |
| Link එක customer ට යවන්න | Create කළාම එන box එකේ **Send to customer** (WhatsApp) |
| Customer ගේ details වෙනස් කරන්න | Admin එකේ customer ළඟ **Edit**, වෙනස් කරලා **Save** (එවෙලේම live වෙනවා) |
| Guest කෙනෙක්ට personal link (“Dear Mr. & Mrs. Perera”) | Admin save box එකෙන්, නැත්නම් customer ට `ඔයාගේ-site/<link-name>/links` දෙන්න |
| Invitation එක hide කරන්න (ගෙවලා නැති අය / පරණ ඒවා) | Edit, **Invitation is live** off කරලා Save |
| නරක wish එකක් site එකෙන් අයින් කරන්න | ඒ customer ගේ Sheet එකේ **Wishes** tab එකේ **Show** column එක `No` කරන්න |
| RSVP count බලන්න | Customer ගේ Sheet එකේ **Summary** tab එක |

- Admin form එකේ දකුණු පැත්තේ **live preview** එකක් තියෙනවා (Phone / Desktop). ඒ preview එකේ දාන RSVP save වෙන්නේ නැහැ.
- Photos upload කරාම ඒවා Google Drive එකේ `InviteMint/Photos/<link-name>` folder එකට යනවා. ලොකු phone photos auto පොඩි වෙනවා.
- Wording එකේ `{venue}`, `{city}`, `{bride}`, `{groom}` දැම්මොත් ඒ customer ගේ details auto පිරෙනවා.
- අමුතු වෙනස්කමක් ඉල්ලුවොත් **Custom CSS** box එක පාවිච්චි කරන්න. ඒක බලපාන්නේ ඒ customer ට විතරයි.

---

## පස්සේ වෙනස්කම් කරනකොට

- **Apps Script code එක වෙනස් කළොත්** (password වෙනස් කළොත් වුණත්): **Deploy**, **Manage deployments**, ✏️ Edit, Version: **New version**, **Deploy**. URL එක වෙනස් වෙන්නේ නැහැ.
- **Website code එක වෙනස් කළොත්:** GitHub එකට push කරාම Vercel auto deploy වෙනවා. Customers ලාගේ data Google Sheet එකේ තියෙන නිසා ඒවට කිසිම බලපෑමක් නැහැ.
- මොකක් හරි කැඩුණොත්: Vercel, **Deployments**, කලින් හොඳට වැඩ කරපු එක, **⋯**, **Promote to Production** (instant rollback).

## අලුත් sample/design එකක් එකතු කරන්න

`src/templates/` ඇතුළේ අලුත් folder එකක් හදලා `src/templates/index.ts` එකේ list එකට එකතු කරන්න. ලේසිම ක්‍රමේ: sample folder එක Claude ට දීලා “template එකක් කරලා දෙන්න” කියන්න.

## Computer එකේ run කරලා බලන්න (optional)

```bash
npm install
copy .env.example .env      # ඊට පස්සේ .env එකේ VITE_API_URL දාන්න
npm run dev                 # http://localhost:3000
```

## Project එකේ ව්‍යුහය

```
apps-script/Code.gs              Google Apps Script backend (customers, RSVP, wishes, photos)
src/templates/index.ts           Designs list
src/templates/royal-envelope/    Sample 1 design (defaults.ts = demo details)
src/pages/admin/                 Admin panel
src/lib/                         Shared code (dates, colours, API)
public/templates/royal-envelope/ Sample 1 default photos
public/music/                    Music tracks
```

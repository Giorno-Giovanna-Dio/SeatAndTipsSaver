# One website, three apps

Each person in the café gets their own app. All three use the same code and the same server.

| App | Address | For | Tabs |
|---|---|---|---|
| SeatSaver | `/` | Guests | Seats, Book, My table, Points |
| SeatSaver Crew | `/crew.html` | Waiters | Log, Activity, Earnings |
| SeatSaver Manager | `/manager.html` | Café staff | Overview, Orders, Tips, More |

**Switch:** gear button (top right) → Settings → Choose your app.
**Three icons on a phone:** open each address in Safari → Share → Add to Home Screen.

Choosing an app only changes the screens. Crew still needs a waiter name and PIN, and Manager still needs the staff login.
Old links (`/#/waiter`, `/#/staff`, table QR codes, NFC tags) still work and open the right app.

## Where the layout ideas came from (Mobbin, iOS screens)

Only layout patterns were used. Colours, icons, drawings and text are our own.

- Guest home (search bar, filter buttons, picture cards): [DoorDash home](https://mobbin.com/screens/57a27599-0014-4f0c-b9e9-29102f8559aa)
- My table (status steps): [DoorDash order status](https://mobbin.com/screens/f0a996b0-c3f4-41e0-8a7f-8b9fda80618e)
- Menu (round + button, basket bar): [Instacart store](https://mobbin.com/screens/9b873162-7e36-435d-8413-650289f32424)
- Tip page (tip choices, one fixed button): [Instacart tip](https://mobbin.com/screens/c201b165-027c-4d59-aa66-4d9fb7d1a8a2)
- Settings (choose an account): [DoorDash accounts](https://mobbin.com/screens/ff19e2b2-7a22-41ba-abd9-53ce73b7cc2c)

Files: `website/ui.js` (three apps, icons, Settings), `website/app.js` (pages), `website/style.css` (three themes).

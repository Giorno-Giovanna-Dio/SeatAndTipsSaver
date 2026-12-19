# Phone rehearsal

Date: 2026-12-19 23:49 · iPhone 13 + Pixel 7 (emulated) · fake camera

| Check | Result | Detail |
|---|---|---|
| QR link opens the check-in page | pass | http://127.0.0.1:8022/#/checkin?table=T1 |
| Check in starts a session with the timer | pass | 3 min |
| Other phones see the table taken live (no refresh) | pass | Window 1 · Occupied · Free ~11:52 PM |
| Away notice reaches the customer's phone | pass | Your table is marked as away · Come back within 10 min or tap Leave to release it and earn seat points. |
| Time reminder is sent before the session ends | pass | 2 minutes left |
| Reminder shows on the phone while the site is open | pass | 2 minutes left · Leave on time to earn 10 seat points, or extend with a purchase. |
| +60 min extension with a purchase | pass | 2 min → 62 min |
| Leave releases the table and gives seat points | pass | 15 points |
| Released table no longer shows as in use on other phones | pass | Window 1 · Free · 2 seats |
| Booking a table (hold it now) | pass | table T1 |
| Other phones see the booked table as Reserved | pass | Window 1 · Reserved · Held until 11:49 PM |
| No-show: booking released after the hold | pass | within 100 s |
| Released booking disappears from the map live | pass | Window 1 · Free · 2 seats |

Still needs a real phone: scanning the printed QR with the camera app, notifications with the site closed
(start_all.bat https), and how it feels on the café Wi-Fi.

ZAIKA - FOOD DELIVERY DEMO
==========================

Everything (website, server and database) runs on ONE laptop. Phones and other
laptops on the same Wi-Fi open it in their browser - nothing to install on them.

START IT
--------
Windows : double-click  start-windows.bat
          Nothing else to install; works offline.
          If Windows shows "Windows protected your PC", click More info > Run anyway.
          If Windows Firewall asks, click Allow (private networks).

macOS   : install Node.js 20+ from https://nodejs.org, then right-click
          start-mac-linux.command > Open (the first time only; macOS asks because the
          file was downloaded). Needs internet on the very first start only.

Linux   : install Node.js 20+, then run:  bash start-mac-linux.command

The browser opens http://localhost:8080 by itself. Keep the black window open.

OPEN IT ON A PHONE OR ANOTHER LAPTOP
------------------------------------
Connect the phone to the SAME Wi-Fi. The black window shows a line like:
    Other devices on the same Wi-Fi: http://192.168.1.20:8080
Type that address into the phone's browser.
(Some university/public Wi-Fi blocks device-to-device traffic. Use a phone hotspot
 with the laptop connected to it instead - that always works.)

DEMO ACCOUNTS  (password for all: Demo@1234)
-------------
Customer   : customer@demo.com
Restaurant : restaurant@demo.com
Rider      : rider@demo.com
The login page has one-click buttons for these. Use one account per browser/device
(e.g. customer on the phone, restaurant on the laptop, rider in an incognito window).

DEMO FLOW
---------
1. Customer: pick Lahori Karahi House, add food, checkout (Cash on Delivery).
2. Restaurant: the order pops up live -> Confirm -> Start preparing -> Mark ready.
3. Rider: the order is assigned automatically -> Accept -> Picked up -> Start delivery.
4. Customer: watch the rider move on the map in real time -> Delivered.

GOOD TO KNOW
------------
- Your data is saved in the  server\data  folder and survives restarts.
- To reset to the original demo data, delete the  server\data  folder (server stopped).
- Port 8080 busy? Close other apps using it, or set a different PORT before starting.
- Food photos load from the internet; without internet a placeholder is shown.
- Payments are simulated. No real money is involved.

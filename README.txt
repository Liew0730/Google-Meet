Google Meet (PHP + WebRTC) - setup
==================================
XAMPP (Windows):  copy this folder to C:\xampp\htdocs\GoogleMeet\ and open http://localhost/GoogleMeet/
cPanel hosting:   upload the folder, serve over HTTPS (camera/mic need a secure context),
                  and make data/rooms/ writable (chmod 775, or 755/777 depending on the host).
Requires PHP 8.0+. No database. Rooms are JSON files in data/rooms/ (idle rooms are pruned after 24h).
Note: STUN only (no TURN), so some strict networks/NATs may not connect peer-to-peer.

MobiPC Connect — Board aur Remote Controls Update

WEBSITE INSTALL
1. ZIP ko extract karein. Iske andar ki saari files aur folders ko apne GitHub Pages repository ke root par upload/replace karein. update.css bhi zaroor upload karein.
2. GitHub Pages deployment poora hone ke baad website ko hard refresh karein (Ctrl+Shift+R). Browser ki purani cache ho to reload karein.
3. Is ZIP me existing Android APK rebuild nahi kiya gaya hai. Website code badla gaya hai; purana APK tab tak wahi rahega jab tak Android app dobara build nahi hoti.

KYA BADLA
- Local whiteboard ka New blank board ek naya board kholta hai jisme sirf ek blank page hai. Pichhla local board browser storage me rehta hai aur choice dialog me Previous board se khola ja sakta hai. Ye option current aur pichhle board ke beech switch karta hai. Browser data clear karne par local boards mit sakte hain.
- Shared board ke liye existing connection aur doosre user ke data ko surakshit rakhne ke liye option ab saaf batata hai ki vo existing shared board me blank page jodta hai; use separate shared board nahi kehta.
- Board ke Open file se image seedhe board me add hoti hai. PDF, text aur anya supported files board ke andar dismissible local preview panel me khulti hain; vo canvas objects nahi banti. Preview ke annotation temporary hain.
- Layer panel light/dark theme ke anusar hai. Image ya text row select karein, phir arrows se usi type ke items ka order badlein.
- Control center me page-specific shortcuts ke liye page chunein; neeche general shortcuts milte hain. Remote browser ki active website automatically padhna sambhav nahi, isliye selection manually bhi badlein. Site/player ko focus karna zaroori hai; keys site aur agent par nirbhar hain.
- Kuch Hindi/Hinglish voice phrases badhaye gaye hain. Speech browser ki recognition service, language aur microphone par nirbhar hai; har baat samajhne ki guarantee nahi. Review aur device-owner approval pehle ki tarah zaroori hain.

TESTING
Desktop/mobile browser me local blank board, purane board ki wapasi, layer selection, image import, text preview aur UI shortcuts janche gaye. Real paired devices, microphone recognition, PDF renderer aur Android APK ka end-to-end test nahi hua hai.

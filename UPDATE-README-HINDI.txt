MobiPC board update — source package
===================================

इंस्टॉल / deploy
यह ZIP updated source package है; इसे GitHub Pages या live site पर यहाँ से publish नहीं किया गया।
1. ZIP की सभी फ़ाइलें GitHub Pages साइट की root में रखें (जैसे /Remote-/), मौजूदा Supabase configuration और vendor फ़ोल्डर सहित। index.html और board/ सहित पूरा source publish करें।
2. मोबाइल और PC पर प्रकाशित वेबसाइट खोलें, sign in करें और connection को approve करें। पहले से अनुमोदित session में एक तरफ Open shared board खोलें; दूसरी तरफ बोर्ड खुलेगा। यह बिना नेटवर्क/बिना approved session वाला offline sync नहीं है।
3. android/ में source है। इस वातावरण में Android SDK/Gradle उपलब्ध नहीं था, इसलिए नया APK build या वास्तविक Android device पर test नहीं किया गया। app-download/MobiPC-debug.apk पुराने package का APK है, नए Android source का build नहीं। इसे नया build बताकर न बाँटें। ANDROID-BUILD-README-HINDI.txt या GitHub Actions से नया APK बनाएँ। Android WebView उसी GitHub Pages URL को खोलता है; पहले वेबसाइट deploy करें।

बोर्ड में क्या बदला
- Light/Dark mode के अनुसार toolbar, selected tool और shape selection का साफ़ रंग/बॉर्डर। Shape picker में 41 बड़े, साफ़ shape thumbnails; चुनी हुई shape का icon toolbar में भी दिखता है। Selection tool में move/resize/rotate controls।
- Image panel में Wikimedia Commons search अब इसी panel में रहता है; Google Images की नई tab नहीं खुलती। Search result पर click करने से image board में जुड़ती है, या result को board पर drag करके जगह तय करें। Source/license जानकारी साथ रहती है।
- Import picture और Import as background विकल्प। Device से चुनी image compact JPEG बनाकर share होती है; background को select करके drag, resize, rotate या Fit board कर सकते हैं। उसे वापस normal image भी बना सकते हैं। Direct HTTPS image link भी समर्थित है।
- Voice में Hindi/Hinglish/English के लिए board text/headings, आम shapes, select/pen/highlighter/eraser, undo/redo, नया page और Fit जैसे तय commands जोड़े/साफ़ किए। एक ही बोली में पहले सामान्य text, फिर heading और उसके नीचे paragraph सही क्रम में बनते हैं। Devanagari और Hinglish में “फिर heading लगाओ … इसमें लिखो …” जैसे classroom commands की जाँच की गई। यह free-form AI नहीं है; असली speech recognition browser, language, network और mic अनुमति पर निर्भर है।
- Board text पर single tap से selection, double-tap/click से edit; drag से move और handles से resize/rotate। मोबाइल पर साफ़ selection के लिए A−/A+ और Rotate control है; desktop पर on-object handles भी हैं।
- More में अलग My notes workspace है: कई notes, autosave, पुराने local notes का migration, download और delete। Notes केवल इसी browser/device में रहते हैं; peer को share नहीं होते।
- More → Open file से स्थानीय PDF, image, video, audio और आम text files के लिए अलग File workspace खुलता है। Zoom, rotate, fit और Pan controls उपलब्ध हैं; unsupported formats Download से खोले जा सकते हैं। फाइलें स्थानीय रहती हैं, दूसरे device पर भेजी नहीं जातीं।
- Shape/board controls, 41 shape thumbnails, light/dark selected indicator, image panel, drag-drop, local-image import, background adjustment, mobile/desktop layouts और voice text ordering का browser-level test किया गया।
Voice / mobile access
- Voice screen अब All mode और Keep listening को default रखती है। बिना “Hey AI” के सीधे command बोल सकते हैं; लगभग 2 सेकंड की चुप्पी के बाद command चलेगी। हिंदी speech language में “open YouTube”/“ओपन यूट्यूब” जैसे mixed phrases भी समर्थित हैं। Android download/pane मोबाइल के App nav में है।
- Android wrapper इस build में एक Start पर एक command लेता है; background microphone लगातार चालू रखने का दावा नहीं है। Browser/OS की अनुमति और foreground नियम लागू होते हैं। ChatGPT/Gemini provider frame को रोक सकते हैं; जरूरत पर official site नई tab में खोलें।

ज़रूरी सीमाएँ
- Board items browser की session storage और connected peer में रहते हैं, स्थायी cloud backup नहीं है। Browser/session समाप्त होने, storage भरने, refresh/reconnect या दूसरे peer के बंद रहने पर डेटा और screenshot खो सकते हैं। महत्वपूर्ण सामग्री का अलग backup लें।
- Device से import की गई image को sharing के लिए छोटा JPEG बनाया जाता है; बहुत अधिक detail वाली image पर import रोक सकता है। External HTTPS host hotlink block/remove कर सकता है; ऐसी स्थिति में दूसरी image या local import इस्तेमाल करें।
- Voice correction केवल पहचाने गए command patterns पर आधारित है। Automatic meaning-level correction नहीं है।
- Browser में desktop/mobile viewport, icon-only chat header, All/Keep listening defaults, direct English/Hindi speech commands (2 सेकंड debounce), mobile APK pane और mocked board channel के जरिए local operations test हुए। वास्तविक Supabase pairing, दो physical devices, Android native capture, microphone, Wikimedia service की live उपलब्धता और APK build का end-to-end test नहीं हुआ है। app-download/MobiPC-debug.apk पुराना APK है; नया Android build नहीं है। Release से पहले अपने devices/account पर verify करें।


मुखपृष्ठ / theme / mobile update
--------------------------------
- Home page, Remote, Board और Lab theme अब एक साझा light/dark setting पढ़ते और लिखते हैं; theme बदलाव दूसरी खुली tab में भी sync होता है। पहली बार खुलने पर default light है।
- Phone पर homepage में safe-area के साथ fixed Home / Explore / Board / Remote / Guide bottom bar है। Tablet और desktop पर मौजूदा header navigation रखा गया है।
- How to use section में board, 3D lab, device connect और theme/navigation के छोटे, सीधे steps तथा सही destinations जोड़े गए हैं। Side pillars light/dark दोनों में अधिक साफ़ दिखते हैं।
- Board/Lab में floating Chat entry bottom-left पर है। Chat panel उसी तरफ compact size में खुलता है; mobile पर नीचे board controls के लिए जगह छोड़ता है। URL डालकर Go दबाने से compatible website panel में खुलती है। कुछ sites iframe block करती हैं; उनके लिए New tab/side window उपलब्ध है।
- Mobile remote viewer के More options खुलने पर touch controls active हों तो वे छिपते नहीं; options list को सीमित ऊँचाई और अंदर scroll दिया है। Board canvas backing resolution high-DPI screens पर 2.5x तक है।
- Website source package में changes किए गए; यह ZIP live site पर deploy नहीं करता। Browser-level checks करें; असली phones, network/pairing और external sites पर अपने environment में जाँच आवश्यक है।

MobiPC Voice / Board / Lab / Chat update
=======================================

1. Voice, board voice and file voice start with English selected. You can manually change the language. Review one-shot speech starts unchecked; you may check it later. Speech recognition is provided by the browser/device and is not guaranteed to recognize every word or every language correctly. The limited mode-word corrections do not rewrite your search text.

2. Say “select in page mode” (also recognizes “select in page mood”), “select global mode”, or “select all mode”. All mode sends a plain “search about Mr Indian Hacker” to the current-page search method for an approved remote device. Select YouTube in the In-page search method first if Auto does not know the site. “search in new tab about Mr Indian Hacker” opens the chosen supported search in a new tab; if no supported method is known it uses Google. Current-tab navigation asks for confirmation to avoid replacing the MobiPC sharing page. The remote browser must be focused. On Android, opening URLs still requires the owner's permission and the Android app decides where to open them.

IMPORTANT: A normal webpage cannot inspect another tab or determine the currently focused remote website. Auto only remembers a supported site opened through MobiPC and can become stale if you change tabs yourself. Check the active tab and choose the search method manually. “This device” cannot control other browser tabs; use the approved connected-device mode for remote controls. Background microphone listening depends on your browser/device.

3. Board and 3D Lab have a top-bar hide button (up chevron) and a separate show button (down chevron). On desktop the AI panel docks on the right; on mobile it appears as a bottom panel. ChatGPT and Gemini may prohibit their sites from being embedded. The panel offers an official new-tab link and an optional “Try embedded view”; it cannot bypass the provider's security policy or guarantee embedded sign-in. No API key or server has been added.

4. Upload the whole project, including index.html, update.css, ai-chat.js and workspace-bars.js, to the existing GitHub Pages folder, maintaining the current file structure. Hard-refresh after deployment. Existing Android code loads the configured hosted page; check the Android MainActivity URL and deploy to that exact path. The APK included in this ZIP is the original prebuilt APK; it was NOT rebuilt or tested for this update.

5. Tests are in tests/. The mocked remote tests do not replace testing with your own real microphone, approved PC/Android connection, browser, provider account and live GitHub Pages deployment.

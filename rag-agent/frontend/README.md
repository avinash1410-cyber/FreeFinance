# Browser extension

This Chrome Manifest V3 extension adds a floating **F** launcher at the bottom-left of regular web pages. It does not open until clicked. The button opens the document assistant in an overlay, and clicking **×** or pressing Escape closes it. The assistant has one document-based mode: it can filter to Reliance Industries, Adani Enterprises, or HDFC Bank, or search across approved report pages and the SEBI investor education booklet. It shows source names and PDF pages for retrieved passages.

It does not read the current website, keep a watchlist, search news, or show current prices. It requests access to regular HTTP/HTTPS pages only to place the launcher; page contents are not sent to the assistant. Build with `npm install` and `npm run build`; load `dist/` using `chrome://extensions` and Developer mode. After rebuilding, click Reload on the extension page. The API defaults to `http://localhost:8010/api/assistant/chat/`.

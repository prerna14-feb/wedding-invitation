/*
 * All guest-facing text in English and Hindi. Keep the same keys in both.
 * Names and event details are in config.json (nameHi, titleHi, ...).
 * The default language is English; ?lang=hi opens the page in Hindi.
 */
const TRANSLATIONS = {
  en: {
    pageTitle: 'Prerna & Shivam — Wedding Invitation',
    topNote: 'A wedding invitation, sealed just for you',
    blessings: 'With the blessings of our elders',
    coupleHtml: 'Prerna <span>&amp;</span> Shivam',
    hintTap: 'Tap the seal to open your invitation',
    hintOpening: 'Opening your invitation…',
    hintJustForYou: 'A little something, just for you…',
    hintNeedsLink: 'This invitation opens with your personal link',
    openInvitation: 'Open invitation',
    inviteCopyHtml: 'request the pleasure of your company<br>and your blessings<br>as they begin their forever',
    inviteStory: 'Different paths, many memories, and one beautiful journey brought us here.',
    tapToContinue: 'Tap anywhere to continue',
    saveTheDate: 'Save the date',
    respondNow: 'Respond to the invitation',
    bride: 'Bride',
    groom: 'Groom',
    weds: 'weds',
    daughterOf: 'Daughter of',
    sonOf: 'Son of',
    and: ' &\n', // one parent per line, so titles fit in the heart
    countdownTitle: 'Counting down to the big day',
    started: 'The celebration has begun!',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Mins',
    seconds: 'Secs',
    openMap: 'Open in Google Maps',
    contactPrompt: 'Need directions or have a question?',
    callUs: 'Call us',
    whatsappUs: 'WhatsApp us',
    closingHtml: 'Your presence and blessings<br>will make our celebration complete.',
    signatureHtml: 'With love,<br>Prerna, Shivam &amp; families',
    kindlyRespond: 'Kindly respond',
    rsvpByHtml: 'Please RSVP by <strong>14 January 2027</strong>.',
    rsvpClosed: 'RSVPs closed on 14 January 2027.',
    willYouJoin: 'Will you join us?',
    accept: 'Joyfully accepting',
    decline: 'Regretfully declining',
    noteLabel: 'A note for the couple (optional)',
    notePlaceholder: 'Travel plans, or anything we should know',
    sendRsvp: 'Send my RSVP',
    sending: 'Sending…',
    chooseAttendance: 'Please choose whether you can join us.',
    rsvpSaved: 'Thank you! Your RSVP has been saved.',
    noServer: 'We couldn’t reach the server. Please check your connection and try again.',
    rsvpFailed: 'We could not save your RSVP. Please try again.',
    accepted: 'You’ve accepted — we can’t wait to see you!',
    declined: 'You’ve let us know you can’t make it. We’ll miss you!',
    shareWish: 'Share a wish',
    wishByHtml: 'Share a photo or a few words until <strong>15 February 2027</strong>, even from the celebration itself.',
    wishClosedNote: 'Thank you for the love. Wish sharing has closed.',
    photo: 'Photo',
    takePhoto: 'Take photo',
    chooseGallery: 'Choose from gallery',
    selectedPhoto: 'Your selected photo',
    remove: 'Remove',
    sendPhoto: 'Send photo',
    photoLimitReached: 'Photo limit reached',
    photoSentCountOne: '{count} of {limit} photo sent',
    photoSentCount: '{count} of {limit} photos sent',
    photoUpTo: 'You can send up to {limit} photos.',
    photoMaxThanks: 'You’ve reached the maximum of {limit} photos. Thank you!',
    photoMax: 'You’ve reached the maximum of {limit} photos.',
    photoUnreadable: 'Could not read that photo. Try another image.',
    photoFirst: 'Choose or take a photo first.',
    uploading: 'Uploading…',
    photoSent: 'Photo sent — {count} of {limit}. Thank you!',
    wishClosed: 'Wish sharing has closed.',
    uploadFailed: 'Upload failed. Please try again.',
    writtenWish: 'Written wish',
    yourWish: 'Your wish',
    wishPlaceholder: 'A few heartfelt lines for Prerna & Shivam',
    sendCard: 'Send wish card',
    cardEmpty: 'Your wish…',
    wishFirst: 'Write a short wish first.',
    cardSent: 'Your wish card was sent — thank you!',
    sendFailed: 'Could not send. Please try again.',
    ourMoments: 'Our moments',
    swipe: 'Swipe for more',
    previousPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    photoAlt: 'Prerna and Shivam, photo {n} of {total}',
    replay: 'Replay the reveal',
    madeWithLove: 'MADE WITH LOVE',
    dear: 'Dear {name},',
    music: 'Music',
    musicOn: 'Music on',
    musicOff: 'Music off',
    musicTap: 'Tap for music',
    errorNoCode: 'This invitation needs your personal link. Please use the URL shared with you, or contact Prerna & Shivam.',
    errorNotReady: 'The invitation isn’t ready yet. Please check back soon.',
    errorBadCode: 'This link doesn’t look right. Please ask Prerna & Shivam for your personal invitation.',
    errorNetwork: 'We couldn’t load your invitation. Please try again on a better network or contact the couple.',
  },
  hi: {
    pageTitle: 'प्रेरणा & शिवम — विवाह निमंत्रण',
    topNote: 'आपके लिए एक विवाह निमंत्रण',
    blessings: 'बड़ों के आशीर्वाद से',
    coupleHtml: 'प्रेरणा <span>&amp;</span> शिवम',
    hintTap: 'निमंत्रण खोलने के लिए मुहर को छुएँ',
    hintOpening: 'आपका निमंत्रण खुल रहा है…',
    hintJustForYou: 'कुछ खास, सिर्फ़ आपके लिए…',
    hintNeedsLink: 'यह निमंत्रण आपके निजी लिंक से खुलता है',
    openInvitation: 'निमंत्रण खोलें',
    inviteCopyHtml: 'अपने नए जीवन के शुभारंभ पर<br>आपकी उपस्थिति और आशीर्वाद<br>की कामना करते हैं',
    inviteStory: 'विभिन्न राहों, कई यादों और इस सुंदर सफ़र ने हमें यहाँ तक पहुँचाया।',
    tapToContinue: 'आगे बढ़ने के लिए कहीं भी छुएँ',
    saveTheDate: 'तारीख सहेजें',
    respondNow: 'निमंत्रण का उत्तर दें',
    bride: 'वधू',
    groom: 'वर',
    weds: 'संग',
    daughterOf: 'सुपुत्री',
    sonOf: 'सुपुत्र',
    and: ' एवं\n', // one parent per line: titles like श्रीमती make the pair too wide
    countdownTitle: 'शुभ घड़ी की प्रतीक्षा',
    started: 'उत्सव आरंभ हो गया है!',
    days: 'दिन',
    hours: 'घंटे',
    minutes: 'मिनट',
    seconds: 'सेकंड',
    openMap: 'गूगल मैप में देखें',
    contactPrompt: 'रास्ता पूछना हो या कोई सवाल?',
    callUs: 'कॉल करें',
    whatsappUs: 'व्हाट्सऐप करें',
    closingHtml: 'आपकी उपस्थिति और आशीर्वाद से<br>हमारा उत्सव पूर्ण होगा।',
    signatureHtml: 'सस्नेह,<br>प्रेरणा, शिवम एवं परिवार',
    kindlyRespond: 'कृपया उत्तर दें',
    rsvpByHtml: 'कृपया <strong>14 जनवरी 2027</strong> तक अपना उत्तर दें।',
    rsvpClosed: 'उत्तर देने की अंतिम तिथि 14 जनवरी 2027 थी।',
    willYouJoin: 'क्या आप पधारेंगे?',
    accept: 'सहर्ष आएँगे',
    decline: 'क्षमा करें, नहीं आ पाएँगे',
    noteLabel: 'वर-वधू के लिए संदेश (वैकल्पिक)',
    notePlaceholder: 'यात्रा की जानकारी, या कुछ और जो हमें पता होना चाहिए',
    sendRsvp: 'उत्तर भेजें',
    sending: 'भेजा जा रहा है…',
    chooseAttendance: 'कृपया बताएँ कि क्या आप आ पाएँगे।',
    rsvpSaved: 'धन्यवाद! आपका उत्तर मिल गया है।',
    noServer: 'सर्वर से संपर्क नहीं हो पाया। कृपया इंटरनेट जाँचकर फिर कोशिश करें।',
    rsvpFailed: 'आपका उत्तर सेव नहीं हो पाया। कृपया फिर कोशिश करें।',
    accepted: 'आपने निमंत्रण स्वीकार कर लिया है — आपसे मिलने की प्रतीक्षा रहेगी!',
    declined: 'आपने बताया है कि आप नहीं आ पाएँगे। आपकी कमी खलेगी!',
    shareWish: 'शुभकामनाएँ भेजें',
    wishByHtml: '<strong>15 फ़रवरी 2027</strong> तक फ़ोटो या कुछ शब्द साझा करें, समारोह से भी।',
    wishClosedNote: 'आपके स्नेह के लिए धन्यवाद। शुभकामनाएँ भेजने का समय समाप्त हो गया है।',
    photo: 'फ़ोटो',
    takePhoto: 'फ़ोटो खींचें',
    chooseGallery: 'गैलरी से चुनें',
    selectedPhoto: 'आपकी चुनी हुई फ़ोटो',
    remove: 'हटाएँ',
    sendPhoto: 'फ़ोटो भेजें',
    photoLimitReached: 'फ़ोटो सीमा पूरी',
    photoSentCountOne: '{limit} में से {count} फ़ोटो भेजी गई',
    photoSentCount: '{limit} में से {count} फ़ोटो भेजी गईं',
    photoUpTo: 'आप {limit} फ़ोटो तक भेज सकते हैं।',
    photoMaxThanks: 'आपने {limit} फ़ोटो की सीमा पूरी कर ली है। धन्यवाद!',
    photoMax: 'आपने {limit} फ़ोटो की सीमा पूरी कर ली है।',
    photoUnreadable: 'यह फ़ोटो नहीं खुल पाई। कोई दूसरी फ़ोटो चुनें।',
    photoFirst: 'पहले फ़ोटो चुनें या खींचें।',
    uploading: 'अपलोड हो रही है…',
    photoSent: 'फ़ोटो भेज दी गई — {limit} में से {count}। धन्यवाद!',
    wishClosed: 'शुभकामनाएँ भेजने का समय समाप्त हो गया है।',
    uploadFailed: 'अपलोड नहीं हो पाया। कृपया फिर कोशिश करें।',
    writtenWish: 'लिखित शुभकामना',
    yourWish: 'आपकी शुभकामना',
    wishPlaceholder: 'प्रेरणा और शिवम के लिए दिल से कुछ शब्द',
    sendCard: 'शुभकामना कार्ड भेजें',
    cardEmpty: 'आपकी शुभकामना…',
    wishFirst: 'पहले अपनी शुभकामना लिखें।',
    cardSent: 'आपका शुभकामना कार्ड भेज दिया गया — धन्यवाद!',
    sendFailed: 'भेज नहीं पाए। कृपया फिर कोशिश करें।',
    ourMoments: 'हमारे कुछ पल',
    swipe: 'और देखने के लिए स्वाइप करें',
    previousPhoto: 'पिछली फ़ोटो',
    nextPhoto: 'अगली फ़ोटो',
    photoAlt: 'प्रेरणा और शिवम, फ़ोटो {n} / {total}',
    replay: 'दोबारा देखें',
    madeWithLove: 'प्रेम सहित',
    dear: 'प्रिय {name},',
    music: 'संगीत',
    musicOn: 'संगीत चालू',
    musicOff: 'संगीत बंद',
    musicTap: 'संगीत के लिए छुएँ',
    errorNoCode: 'इस निमंत्रण के लिए आपका निजी लिंक चाहिए। कृपया आपको भेजा गया लिंक खोलें, या प्रेरणा और शिवम से संपर्क करें।',
    errorNotReady: 'निमंत्रण अभी तैयार नहीं है। कृपया थोड़ी देर बाद देखें।',
    errorBadCode: 'यह लिंक सही नहीं लगता। कृपया प्रेरणा और शिवम से अपना निमंत्रण लिंक माँगें।',
    errorNetwork: 'निमंत्रण नहीं खुल पाया। कृपया बेहतर नेटवर्क पर फिर कोशिश करें या हमसे संपर्क करें।',
  },
};

const LANGUAGE_KEY = 'weddingLang';

function savedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch {
    return null;
  }
}

let currentLanguage = [new URLSearchParams(window.location.search).get('lang'), savedLanguage()]
  .find((value) => value === 'en' || value === 'hi') || 'en';

function t(key, vars = {}) {
  const text = TRANSLATIONS[currentLanguage][key] ?? TRANSLATIONS.en[key] ?? '';
  return text.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
}

/** Hindi value from config.json (e.g. nameHi) when the page is in Hindi. */
function localized(item, key) {
  return (currentLanguage === 'hi' && item[`${key}Hi`]) || item[key];
}

/** Sets text that stays translated when the language changes; no key clears it. */
function say(el, key, vars) {
  if (!el) return;
  if (!key) {
    delete el.dataset.i18n;
    el.textContent = '';
    return;
  }
  el.dataset.i18n = key;
  el.i18nVars = vars;
  el.textContent = t(key, vars);
}

function applyTranslations() {
  document.documentElement.lang = currentLanguage;
  document.title = t('pageTitle');
  const each = (selector, apply) => document.querySelectorAll(selector).forEach(apply);
  each('[data-i18n]', (el) => { el.textContent = t(el.dataset.i18n, el.i18nVars); });
  // Only fixed strings from the list above are ever inserted as HTML.
  each('[data-i18n-html]', (el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  each('[data-i18n-placeholder]', (el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  each('[data-i18n-aria-label]', (el) => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
  each('[data-i18n-alt]', (el) => { el.alt = t(el.dataset.i18nAlt, el.i18nVars); });

  const toggle = document.getElementById('langToggle');
  if (toggle) {
    toggle.textContent = currentLanguage === 'hi' ? 'English' : 'हिंदी';
    toggle.lang = currentLanguage === 'hi' ? 'en' : 'hi';
  }
}

/** Remembers the choice and keeps ?lang= in the address bar in step with it. */
function setCurrentLanguage(language) {
  currentLanguage = language;
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    /* private browsing: the choice lasts until reload */
  }
  const url = new URL(window.location.href);
  url.searchParams.set('lang', language);
  window.history.replaceState(null, '', url);
}

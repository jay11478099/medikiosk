import type {
  ClinicalMode,
  DashavidhaPariksha,
  RedFlagDetectionResult,
  SocratesData,
  SupportedLanguage,
} from "./types";

export const LANGUAGE_META: Record<
  SupportedLanguage,
  { label: string; nativeLabel: string; speechLang: string; htmlLang: string }
> = {
  en: {
    label: "English",
    nativeLabel: "English",
    speechLang: "en-IN",
    htmlLang: "en",
  },
  hi: {
    label: "Hindi",
    nativeLabel: "हिन्दी",
    speechLang: "hi-IN",
    htmlLang: "hi",
  },
  gu: {
    label: "Gujarati",
    nativeLabel: "ગુજરાતી",
    speechLang: "gu-IN",
    htmlLang: "gu",
  },
};

export interface LocalizedStrings {
  kioskTitle: string;
  kioskSubtitle: string;
  steps: [string, string, string, string];
  step1Title: string;
  step1Subtitle: string;
  selectLanguage: string;
  abhaLabel: string;
  abhaHint: string;
  loadDemoStandard: string;
  loadDemoRedFlag: string;
  fullNameLabel: string;
  ageLabel: string;
  genderLabel: string;
  phoneLabel: string;
  consentHeading: string;
  consentSubtext: string;
  playAudioConsent: string;
  stopAudio: string;
  consentAudioScript: string;
  consentIntake: string;
  consentOcr: string;
  consentAbdm: string;
  continueBtn: string;
  backBtn: string;
  step2Title: string;
  step2Subtitle: string;
  allopathicMode: string;
  ayushMode: string;
  chooseChiefComplaint: string;
  speakBtn: string;
  listeningText: string;
  typeOrSpeakPlaceholder: string;
  sendAnswer: string;
  readAloud: string;
  redFlagBannerTitle: string;
  redFlagBannerBody: string;
  step3Title: string;
  step3Subtitle: string;
  uploadPrompt: string;
  uploadHint: string;
  sampleLabBtn: string;
  sampleRxBtn: string;
  analyzingDoc: string;
  skipOrContinue: string;
  step4Title: string;
  step4Subtitle: string;
  yourToken: string;
  playRecap: string;
  finishAndClear: string;
  recapPrefix: string;
  pastHistoryTitle: string;
  allergiesTitle: string;
}

export const KIOSK_STRINGS: Record<SupportedLanguage, LocalizedStrings> = {
  en: {
    kioskTitle: "MediKiosk Patient Check-In",
    kioskSubtitle: "Touch or speak to share your health concern before seeing the doctor.",
    steps: ["Identify & Consent", "Symptoms & History", "Reports & Rx", "Token & Confirm"],
    step1Title: "Welcome! Let us identify you",
    step1Subtitle: "Enter your ABHA ID or basic details, choose your language, and review privacy consent.",
    selectLanguage: "Choose Language / भाषा / ભાષા",
    abhaLabel: "ABHA ID (14-digit Health ID)",
    abhaHint: "Format: XX-XXXX-XXXX-XXXX (or leave blank to generate a temporary OPD ID)",
    loadDemoStandard: "Load Demo Patient",
    loadDemoRedFlag: "Demo: Emergency Chest Pain",
    fullNameLabel: "Full Name",
    ageLabel: "Age (Years)",
    genderLabel: "Gender",
    phoneLabel: "Mobile Number",
    consentHeading: "DPDP Act 2023 & ABDM Granular Consent",
    consentSubtext: "Your health data is protected under India's DPDP Act 2023. Toggle what you permit:",
    playAudioConsent: "Listen to Consent Guide",
    stopAudio: "Stop Audio",
    consentAudioScript:
      "Namaste. Welcome to MediKiosk. Under India's Digital Personal Data Protection Act, you control your medical data. Turn on the first switch to share your symptoms with today's OPD doctor. Turn on the second switch to scan old lab reports and prescriptions. Turn on the third switch if you want to link this visit to your ABHA health record.",
    consentIntake: "Allow clinical symptom intake & red-flag triage screening (Required)",
    consentOcr: "Allow AI reading of my uploaded prescriptions & lab reports",
    consentAbdm: "Link structured summary to my ABDM / ABHA Health Record (HL7 FHIR)",
    continueBtn: "Continue",
    backBtn: "Back",
    step2Title: "Tell us what brings you in today",
    step2Subtitle: "Tap a picture below or press the microphone to speak in your language.",
    allopathicMode: "Allopathic OPD (SOCRATES)",
    ayushMode: "AYUSH Mode (Dashavidha Pariksha)",
    chooseChiefComplaint: "Select your main problem",
    speakBtn: "Tap to Speak",
    listeningText: "Listening... speak clearly",
    typeOrSpeakPlaceholder: "Type or speak your answer here...",
    sendAnswer: "Send",
    readAloud: "Read Aloud",
    redFlagBannerTitle: "PRIORITY EMERGENCY ALERT SENT TO TRIAGE",
    redFlagBannerBody:
      "We detected urgent warning signs. Our nursing station and OPD doctor have been alerted immediately. Please stay seated—a triage nurse is coming to assist you.",
    step3Title: "Scan Prescriptions & Lab Reports",
    step3Subtitle: "Upload photos or PDFs of past reports so your doctor sees abnormal values on a timeline.",
    uploadPrompt: "Tap to upload Lab Report or Prescription",
    uploadHint: "Supports JPG, PNG, WEBP, or PDF",
    sampleLabBtn: "Demo: Sample Lab Report",
    sampleRxBtn: "Demo: Sample Prescription",
    analyzingDoc: "Extracting diagnoses, dosages & abnormal labs...",
    skipOrContinue: "Generate Summary & Get Token",
    step4Title: "Check-In Complete!",
    step4Subtitle: "Your structured clinical history is now ready on the doctor's screen.",
    yourToken: "Your OPD Queue Token",
    playRecap: "Listen to Summary Recap",
    finishAndClear: "Finish & Clear Kiosk for Next Patient",
    recapPrefix: "Thank you. Your check-in is complete.",
    pastHistoryTitle: "Any existing health conditions? (Tap all that apply)",
    allergiesTitle: "Known drug or food allergies",
  },
  hi: {
    kioskTitle: "मेडीकियोस्क रोगी पंजीकरण",
    kioskSubtitle: "डॉक्टर से मिलने से पहले अपनी समस्या बोलकर या छूकर बताएं।",
    steps: ["पहचान और सहमति", "लक्षण और इतिहास", "रिपोर्ट और पर्ची", "टोकन और पुष्टि"],
    step1Title: "नमस्ते! अपनी पहचान दर्ज करें",
    step1Subtitle: "अपना ABHA ID या विवरण भरें, भाषा चुनें और डेटा सहमति दें।",
    selectLanguage: "भाषा चुनें (Choose Language)",
    abhaLabel: "ABHA ID (14 अंकों का हेल्थ आईडी)",
    abhaHint: "उदाहरण: XX-XXXX-XXXX-XXXX (न होने पर खाली छोड़ें)",
    loadDemoStandard: "डेमो मरीज़ लोड करें",
    loadDemoRedFlag: "डेमो: सीने में दर्द (आपातकालीन)",
    fullNameLabel: "पूरा नाम",
    ageLabel: "उम्र (वर्ष)",
    genderLabel: "लिंग",
    phoneLabel: "मोबाइल नंबर",
    consentHeading: "DPDP अधिनियम 2023 और ABDM सहमति",
    consentSubtext: "आपका स्वास्थ्य डेटा सुरक्षित है। कृपया अनुमति चुनें:",
    playAudioConsent: "ऑडियो सहमति सुनें",
    stopAudio: "ऑडियो रोकें",
    consentAudioScript:
      "नमस्ते, मेडीकियोस्क में आपका स्वागत है। डीपीडीपी कानून के तहत आपका मेडिकल डेटा आपके नियंत्रण में है। पहला विकल्प डॉक्टर को आपके लक्षण बताने के लिए है। दूसरा विकल्प पुरानी जांच रिपोर्ट और पर्ची पढ़ने के लिए है। तीसरा विकल्प आपकी ABHA हेल्थ आईडी से जोड़ने के लिए है।",
    consentIntake: "डॉक्टर के लिए लक्षण और आपातकालीन जांच की अनुमति (आवश्यक)",
    consentOcr: "मेरी पुरानी पर्ची और लैब रिपोर्ट को स्कैन करने की अनुमति",
    consentAbdm: "मेरी रिपोर्ट को ABHA / ABDM हेल्थ रिकॉर्ड से जोड़ें",
    continueBtn: "आगे बढ़ें",
    backBtn: "पीछे जाएं",
    step2Title: "आज आपको क्या तकलीफ़ है?",
    step2Subtitle: "नीचे चित्र चुनें या माइक दबाकर हिंदी में बोलें।",
    allopathicMode: "एलोपैथिक OPD (SOCRATES)",
    ayushMode: "आयुष मोड (दशविध परीक्षा)",
    chooseChiefComplaint: "अपनी मुख्य समस्या चुनें",
    speakBtn: "बोलने के लिए दबाएं",
    listeningText: "सुन रहा हूँ... कृपया स्पष्ट बोलें",
    typeOrSpeakPlaceholder: "यहाँ लिखें या बोलकर बताएं...",
    sendAnswer: "भेजें",
    readAloud: "सुनें",
    redFlagBannerTitle: "आपातकालीन प्राथमिकता अलर्ट डॉक्टर को भेजा गया",
    redFlagBannerBody:
      "गंभीर चेतावनी लक्षण पाए गए हैं। नर्सिंग डेस्क और डॉक्टर को तुरंत सूचित कर दिया गया है। कृपया यहीं बैठें, सहायता तुरंत आ रही है।",
    step3Title: "पुरानी पर्ची और लैब रिपोर्ट स्कैन करें",
    step3Subtitle: "पुरानी रिपोर्ट की फोटो या PDF अपलोड करें ताकि डॉक्टर असामान्य मान देख सकें।",
    uploadPrompt: "लैब रिपोर्ट या पर्ची अपलोड करने के लिए दबाएं",
    uploadHint: "JPG, PNG, WEBP या PDF स्वीकार्य",
    sampleLabBtn: "डेमो: लैब रिपोर्ट जांचें",
    sampleRxBtn: "डेमो: पुरानी पर्ची जांचें",
    analyzingDoc: "रिपोर्ट से दवाइयाँ और लैब मान निकाले जा रहे हैं...",
    skipOrContinue: "सारांश बनाएं और टोकन लें",
    step4Title: "पंजीकरण पूरा हुआ!",
    step4Subtitle: "आपका पूरा मेडिकल सारांश डॉक्टर की स्क्रीन पर भेज दिया गया है।",
    yourToken: "आपका OPD टोकन नंबर",
    playRecap: "अपना सारांश सुनें",
    finishAndClear: "समाप्त करें और अगला मरीज़ शुरू करें",
    recapPrefix: "धन्यवाद। आपका पंजीकरण पूरा हो गया है।",
    pastHistoryTitle: "क्या आपको पहले से कोई बीमारी है? (जो लागू हो चुनें)",
    allergiesTitle: "किसी दवाई या खाने से एलर्जी",
  },
  gu: {
    kioskTitle: "મેડીકિઓસ્ક દર્દી નોંધણી",
    kioskSubtitle: "ડૉક્ટરને મળતા પહેલાં તમારી તકલીફ બોલીને અથવા સ્પર્શ કરીને જણાવો.",
    steps: ["ઓળખ અને સંમતિ", "લક્ષણો અને ઇતિહાસ", "રિપોર્ટ અને પ્રિસ્ક્રિપ્શન", "ટોકન અને પુષ્ટિ"],
    step1Title: "નમસ્તે! તમારી ઓળખ દાખલ કરો",
    step1Subtitle: "તમારું ABHA ID અથવા વિગતો દાખલ કરો, ભાષા પસંદ કરો અને સંમતિ આપો.",
    selectLanguage: "ભાષા પસંદ કરો (Choose Language)",
    abhaLabel: "ABHA ID (14 અંકનું હેલ્થ આઈડી)",
    abhaHint: "ફોર્મેટ: XX-XXXX-XXXX-XXXX (ન હોય તો ખાલી રાખો)",
    loadDemoStandard: "ડેમો દર્દી લોડ કરો",
    loadDemoRedFlag: "ડેમો: છાતીમાં દુખાવો (ઈમરજન્સી)",
    fullNameLabel: "પૂરું નામ",
    ageLabel: "ઉંમર (વર્ષ)",
    genderLabel: "જાતિ",
    phoneLabel: "મોબાઇલ નંબર",
    consentHeading: "DPDP એક્ટ 2023 અને ABDM સંમતિ",
    consentSubtext: "તમારો આરોગ્ય ડેટા સુરક્ષિત છે. કૃપા કરીને પરવાનગી પસંદ કરો:",
    playAudioConsent: "ઓડિયો સંમતિ સાંભળો",
    stopAudio: "ઓડિયો બંધ કરો",
    consentAudioScript:
      "નમસ્તે, મેડીકિઓસ્કમાં આપનું સ્વાગત છે. ડીપીડીપી કાયદા હેઠળ તમારો મેડિકલ ડેટા તમારા નિયંત્રણમાં છે. પ્રથમ વિકલ્પ ડૉક્ટરને તમારા લક્ષણો જણાવવા માટે છે. બીજો વિકલ્પ જૂના લેબ રિપોર્ટ અને પ્રિસ્ક્રિપ્શન વાંચવા માટે છે. ત્રીજો વિકલ્પ તમારા ABHA હેલ્થ રેકોર્ડ સાથે જોડવા માટે છે.",
    consentIntake: "ડૉક્ટર માટે લક્ષણો અને ઈમરજન્સી તપાસની મંજૂરી (જરૂરી)",
    consentOcr: "મારા અપલોડ કરેલા પ્રિસ્ક્રિપ્શન અને લેબ રિપોર્ટ વાંચવાની મંજૂરી",
    consentAbdm: "મારો સારાંશ ABDM / ABHA હેલ્થ રેકોર્ડ સાથે જોડો",
    continueBtn: "આગળ વધો",
    backBtn: "પાછા જાઓ",
    step2Title: "આજે તમને શું તકલીફ છે?",
    step2Subtitle: "નીચેનું ચિત્ર પસંદ કરો અથવા માઈક દબાવીને ગુજરાતીમાં બોલો.",
    allopathicMode: "એલોપેથિક OPD (SOCRATES)",
    ayushMode: "આયુષ મોડ (દશવિધ પરીક્ષા)",
    chooseChiefComplaint: "તમારી મુખ્ય તકલીફ પસંદ કરો",
    speakBtn: "બોલવા માટે દબાવો",
    listeningText: "સાંભળી રહ્યા છીએ... કૃપા કરીને સ્પષ્ટ બોલો",
    typeOrSpeakPlaceholder: "અહીં લખો અથવા બોલીને જણાવો...",
    sendAnswer: "મોકલો",
    readAloud: "સાંભળો",
    redFlagBannerTitle: "તાત્કાલિક ઈમરજન્સી એલર્ટ ડૉક્ટરને મોકલવામાં આવ્યું",
    redFlagBannerBody:
      "ગંભીર ચેતવણીના લક્ષણો મળ્યા છે. નર્સિંગ સ્ટેશન અને ડૉક્ટરને તરત જાણ કરવામાં આવી છે. કૃપા કરીને અહીં જ બેસો, મદદ તરત આવી રહી છે.",
    step3Title: "પ્રિસ્ક્રિપ્શન અને લેબ રિપોર્ટ સ્કેન કરો",
    step3Subtitle: "જૂના રિપોર્ટના ફોટા અથવા PDF અપલોડ કરો જેથી ડૉક્ટર અસામાન્ય મૂલ્યો જોઈ શકે.",
    uploadPrompt: "લેબ રિપોર્ટ અથવા પ્રિસ્ક્રિપ્શન અપલોડ કરો",
    uploadHint: "JPG, PNG, WEBP અથવા PDF સ્વીકાર્ય",
    sampleLabBtn: "ડેમો: લેબ રિપોર્ટ ઉમેરો",
    sampleRxBtn: "ડેમો: પ્રિસ્ક્રિપ્શન ઉમેરો",
    analyzingDoc: "રિપોર્ટમાંથી નિદાન, દવાઓ અને લેબ મૂલ્યો કાઢી રહ્યા છીએ...",
    skipOrContinue: "સારાંશ બનાવો અને ટોકન મેળવો",
    step4Title: "નોંધણી પૂર્ણ થઈ!",
    step4Subtitle: "તમારો સંપૂર્ણ ક્લિનિકલ સારાંશ ડૉક્ટરની સ્ક્રીન પર તૈયાર છે.",
    yourToken: "તમારો OPD ટોકન નંબર",
    playRecap: "તમારો સારાંશ સાંભળો",
    finishAndClear: "પૂર્ણ કરો અને આગલા દર્દી માટે સાફ કરો",
    recapPrefix: "આભાર. તમારી નોંધણી પૂર્ણ થઈ ગઈ છે.",
    pastHistoryTitle: "શું તમને પહેલાંથી કોઈ બીમારી છે? (લાગુ પડતું પસંદ કરો)",
    allergiesTitle: "કોઈ દવા અથવા ખોરાકની એલર્જી",
  },
};

export interface ChiefComplaintOption {
  id: string;
  icon: "heart" | "thermometer" | "wind" | "brain" | "activity" | "bone" | "stethoscope" | "shield";
  label: Record<SupportedLanguage, string>;
  clinicalName: string;
  urgencyHint?: "high" | "medium" | "low";
}

export const CHIEF_COMPLAINTS: ChiefComplaintOption[] = [
  {
    id: "chest_pain",
    icon: "heart",
    clinicalName: "Chest pain or tightness",
    urgencyHint: "high",
    label: {
      en: "Chest Pain / Tightness",
      hi: "सीने में दर्द या जकड़न",
      gu: "છાતીમાં દુખાવો / ભારેપણું",
    },
  },
  {
    id: "fever",
    icon: "thermometer",
    clinicalName: "Fever & chills",
    urgencyHint: "medium",
    label: {
      en: "Fever & Chills",
      hi: "बुखार और ठंड लगना",
      gu: "તાવ અને ઠંડી લાગવી",
    },
  },
  {
    id: "breathlessness",
    icon: "wind",
    clinicalName: "Shortness of breath",
    urgencyHint: "high",
    label: {
      en: "Difficulty Breathing",
      hi: "सांस लेने में तकलीफ",
      gu: "શ્વાસ લેવામાં તકલીફ",
    },
  },
  {
    id: "headache",
    icon: "brain",
    clinicalName: "Headache or dizziness",
    urgencyHint: "medium",
    label: {
      en: "Headache / Dizziness",
      hi: "सिरदर्द या चक्कर आना",
      gu: "માથાનો દુખાવો / ચક્કર",
    },
  },
  {
    id: "abdominal_pain",
    icon: "activity",
    clinicalName: "Stomach / abdominal pain",
    urgencyHint: "medium",
    label: {
      en: "Stomach / Acidity Pain",
      hi: "पेट दर्द या गैस/एसिडिटी",
      gu: "પેટમાં દુખાવો / એસિડિટી",
    },
  },
  {
    id: "joint_pain",
    icon: "bone",
    clinicalName: "Joint / knee / back pain",
    urgencyHint: "low",
    label: {
      en: "Joint / Knee / Back Pain",
      hi: "जोड़ों, घुटने या कमर दर्द",
      gu: "સાંધા / ઘૂંટણ / કમરનો દુખાવો",
    },
  },
  {
    id: "cough_cold",
    icon: "stethoscope",
    clinicalName: "Cough, cold or sore throat",
    urgencyHint: "low",
    label: {
      en: "Cough / Cold / Throat",
      hi: "खांसी, जुकाम या गले में खराश",
      gu: "ઉધરસ / શરદી / ગળામાં ખરાશ",
    },
  },
  {
    id: "weakness_stroke",
    icon: "shield",
    clinicalName: "Sudden weakness or numbness",
    urgencyHint: "high",
    label: {
      en: "Sudden Weakness / Numbness",
      hi: "अचानक कमजोरी या सुन्नपन",
      gu: "અચાનક નબળાઈ / ખોટું પડી જવું",
    },
  },
];

export interface SocratesQuestionNode {
  dimension: keyof SocratesData;
  question: Record<SupportedLanguage, string>;
  chips: Record<SupportedLanguage, string[]>;
}

export const SOCRATES_FLOWS: Record<string, SocratesQuestionNode[]> = {
  chest_pain: [
    {
      dimension: "onset",
      question: {
        en: "When did this chest pain start, and did it come on suddenly?",
        hi: "सीने में यह दर्द कब शुरू हुआ, और क्या यह अचानक शुरू हुआ?",
        gu: "છાતીમાં આ દુખાવો ક્યારે શરૂ થયો અને શું તે અચાનક શરૂ થયો?",
      },
      chips: {
        en: ["Sudden (< 1 hour ago)", "Started today", "2–3 days ago", "Comes and goes for weeks"],
        hi: ["अचानक (1 घंटे से कम)", "आज शुरू हुआ", "2-3 दिन से", "कई हफ्तों से आता-जाता है"],
        gu: ["અચાનક (1 કલાકથી ઓછું)", "આજે શરૂ થયો", "2-3 દિવસથી", "અઠવાડિયાઓથી આવે-જાય છે"],
      },
    },
    {
      dimension: "character",
      question: {
        en: "How does the pain feel, and does it spread anywhere?",
        hi: "दर्द कैसा महसूस होता है, और क्या यह कहीं और फैल रहा है?",
        gu: "દુખાવો કેવો લાગે છે અને શું તે બીજે ક્યાંય ફેલાય છે?",
      },
      chips: {
        en: [
          "Heavy crushing pressure spreading to left arm/jaw",
          "Sharp stabbing when breathing",
          "Burning behind chest after meals",
          "Dull localized ache",
        ],
        hi: [
          "भारी दबाव जो बाएं हाथ या जबड़े तक जाता है",
          "सांस लेने पर चुभने वाला दर्द",
          "खाने के बाद सीने में जलन",
          "हल्का एक जगह पर दर्द",
        ],
        gu: [
          "ભારે દબાણ જે ડાબા હાથ કે જડબામાં જાય છે",
          "શ્વાસ લેતા તીક્ષ્ણ ચૂંટણી જેવો દુખાવો",
          "જમ્યા પછી છાતીમાં બળતરા",
          "એક જગ્યાએ હળવો દુખાવો",
        ],
      },
    },
    {
      dimension: "associations",
      question: {
        en: "Are you also experiencing any of these symptoms right now?",
        hi: "क्या आपको अभी इनमें से कोई और लक्षण भी महसूस हो रहे हैं?",
        gu: "શું તમને અત્યારે નીચેમાંથી કોઈ અન્ય લક્ષણો પણ થાય છે?",
      },
      chips: {
        en: [
          "Shortness of breath & cold sweats",
          "Nausea or dizziness",
          "Cough or fever",
          "None of these",
        ],
        hi: [
          "सांस फूलना और ठंडा पसीना आना",
          "जी मिचलाना या चक्कर आना",
          "खांसी या बुखार",
          "इनमें से कोई नहीं",
        ],
        gu: [
          "શ્વાસ ચડવો અને ઠંડો પરસેવો",
          "ઊબકા અથવા ચક્કર આવવા",
          "ઉધરસ અથવા તાવ",
          "આમાંથી કોઈ નહીં",
        ],
      },
    },
    {
      dimension: "severity",
      question: {
        en: "How severe is the pain from 1 (mild) to 10 (worst imaginable), and what makes it better or worse?",
        hi: "1 से 10 के पैमाने पर दर्द कितना तेज है, और किससे बढ़ता या कम होता है?",
        gu: "1 થી 10 ના સ્કેલ પર દુખાવો કેટલો તીવ્ર છે અને શેનાથી વધે કે ઘટે છે?",
      },
      chips: {
        en: [
          "Severe (8–10/10), not relieved by rest",
          "Moderate (5–7/10), worse on walking",
          "Mild (2–4/10), relieved by antacid",
          "Mild (2–4/10), relieved by rest",
        ],
        hi: [
          "बहुत तेज (8-10/10), आराम से कम नहीं",
          "मध्यम (5-7/10), चलने पर बढ़ता है",
          "हल्का (2-4/10), एंटासिड से आराम",
          "हल्का (2-4/10), आराम करने से ठीक",
        ],
        gu: [
          "ખૂબ તીવ્ર (8-10/10), આરામથી ઓછો નથી થતો",
          "મધ્યમ (5-7/10), ચાલવાથી વધે છે",
          "હળવો (2-4/10), એન્ટાસિડથી રાહત",
          "હળવો (2-4/10), આરામથી રાહત",
        ],
      },
    },
  ],
  default: [
    {
      dimension: "onset",
      question: {
        en: "When did your symptoms begin, and how have they changed over time?",
        hi: "आपके लक्षण कब शुरू हुए और समय के साथ कैसे बदले हैं?",
        gu: "તમારા લક્ષણો ક્યારે શરૂ થયા અને સમય સાથે કેવી રીતે બદલાયા છે?",
      },
      chips: {
        en: ["Started suddenly today", "2–4 days ago", "1–2 weeks ago", "More than 1 month (chronic)"],
        hi: ["आज अचानक शुरू हुआ", "2-4 दिन पहले", "1-2 हफ्ते पहले", "1 महीने से अधिक (पुराना)"],
        gu: ["આજે અચાનક શરૂ થયું", "2-4 દિવસ પહેલાં", "1-2 અઠવાડિયા પહેલાં", "1 મહિનાથી વધુ (જૂનું)"],
      },
    },
    {
      dimension: "character",
      question: {
        en: "Where exactly do you feel it and what does it feel like?",
        hi: "यह तकलीफ शरीर के किस हिस्से में है और कैसा महसूस होता है?",
        gu: "આ તકલીફ શરીરના કયા ભાગમાં છે અને કેવું લાગે છે?",
      },
      chips: {
        en: ["Throbbing / aching", "Burning / stinging", "Stiffness & heaviness", "Generalized weakness / feverish"],
        hi: ["टीस या धड़कने जैसा दर्द", "जलन या चुभन", "जकड़न और भारीपन", "पूरे शरीर में कमजोरी / बुखार"],
        gu: ["ધબકારા જેવો દુખાવો", "બળતરા કે ચૂંટણી", "અક્કડતા અને ભારેપણું", "આખા શરીરમાં નબળાઈ / તાવ"],
      },
    },
    {
      dimension: "associations",
      question: {
        en: "Do you have any associated symptoms like fever, breathlessness, vomiting, or numbness?",
        hi: "क्या इसके साथ बुखार, सांस फूलना, उल्टी, या चेहरे/हाथ में सुन्नपन है?",
        gu: "શું તેની સાથે તાવ, શ્વાસ ચડવો, ઊલટી અથવા ચહેરા/હાથમાં સુન્નતા છે?",
      },
      chips: {
        en: [
          "Mild fatigue or poor sleep",
          "High fever with chills",
          "Shortness of breath or chest tightness",
          "Sudden facial droop / slurred speech",
          "No other major symptoms",
        ],
        hi: [
          "हल्की थकान या नींद की कमी",
          "तेज बुखार और कंपकंपी",
          "सांस फूलना या सीने में जकड़न",
          "अचानक मुंह टेढ़ा होना / बोलने में दिक्कत",
          "कोई अन्य गंभीर लक्षण नहीं",
        ],
        gu: [
          "હળવો થાક અથવા ઊંઘ ન આવવી",
          "તીવ્ર તાવ અને ધ્રુજારી",
          "શ્વાસ ચડવો કે છાતીમાં ભારેપણું",
          "અચાનક મોઢું વાંકું થવું / બોલવામાં તકલીફ",
          "અન્ય કોઈ ગંભીર લક્ષણ નથી",
        ],
      },
    },
    {
      dimension: "severity",
      question: {
        en: "How severe is it (1–10) and what relieves or worsens it?",
        hi: "1 से 10 में यह कितना गंभीर है और किस चीज़ से आराम या बढ़ोतरी होती है?",
        gu: "1 થી 10 માં આ કેટલું તીવ્ર છે અને શેનાથી રાહત મળે કે વધે છે?",
      },
      chips: {
        en: [
          "Mild (2–4/10), improves with rest",
          "Moderate (5–7/10), interferes with daily work",
          "Severe (8–10/10), constant & worsening",
          "Worse in morning / cold weather, better with warmth",
        ],
        hi: [
          "हल्का (2-4/10), आराम से ठीक लगता है",
          "मध्यम (5-7/10), रोज़ के काम में दिक्कत",
          "गंभीर (8-10/10), लगातार बढ़ रहा है",
          "सुबह या ठंड में ज्यादा, सिकाई से आराम",
        ],
        gu: [
          "હળવું (2-4/10), આરામથી સારું લાગે છે",
          "મધ્યમ (5-7/10), રોજના કામમાં તકલીફ",
          "ગંભીર (8-10/10), સતત વધી રહ્યું છે",
          "સવારે કે ઠંડીમાં વધે, ગરમ શેકથી રાહત",
        ],
      },
    },
  ],
};

export interface AyushFieldOption {
  key: keyof DashavidhaPariksha;
  title: Record<SupportedLanguage, string>;
  subtitle: Record<SupportedLanguage, string>;
  options: { value: string; label: Record<SupportedLanguage, string> }[];
}

export const AYUSH_PARIKSHA_FIELDS: AyushFieldOption[] = [
  {
    key: "prakriti",
    title: { en: "Prakriti (Body Constitution)", hi: "प्रकृति (शारीरिक संरचना)", gu: "પ્રકૃતિ (શારીરિક બંધારણ)" },
    subtitle: {
      en: "Natural lifelong body build & temperament",
      hi: "स्वाभाविक शारीरिक प्रवृत्ति",
      gu: "સ્વાભાવિક શારીરિક પ્રકૃતિ",
    },
    options: [
      { value: "Vata", label: { en: "Vata (Lean, dry skin, active)", hi: "वात (पतला, रूखी त्वचा)", gu: "વાત (પાતળું, શુષ્ક ત્વચા)" } },
      { value: "Pitta", label: { en: "Pitta (Medium, warm, sharp hunger)", hi: "पित्त (मध्यम, गर्मी अधिक)", gu: "પિત્ત (મધ્યમ, ગરમી વધુ)" } },
      { value: "Kapha", label: { en: "Kapha (Sturdy, calm, steady)", hi: "कफ (सुदृढ़, शांत स्वभाव)", gu: "કફ (મજબૂત, શાંત સ્વભાવ)" } },
      { value: "Vata-Pitta", label: { en: "Vata-Pitta (Dual)", hi: "वात-पित्त (द्वंद्वज)", gu: "વાત-પિત્ત (દ્વંદ્વજ)" } },
      { value: "Vata-Kapha", label: { en: "Vata-Kapha (Dual)", hi: "वात-कफ (द्वंद्वज)", gu: "વાત-કફ (દ્વંદ્વજ)" } },
      { value: "Pitta-Kapha", label: { en: "Pitta-Kapha (Dual)", hi: "पित्त-कफ (द्वंद्वज)", gu: "પિત્ત-કફ (દ્વંદ્વજ)" } },
    ],
  },
  {
    key: "vikriti",
    title: { en: "Vikriti (Current Dosha Imbalance)", hi: "विकृति (वर्तमान दोष असंतुलन)", gu: "વિકૃતિ (વર્તમાન દોષ અસંતુલન)" },
    subtitle: {
      en: "Dominant imbalance felt during current illness",
      hi: "वर्तमान रोग में मुख्य दोष लक्षण",
      gu: "હાલની તકલીફમાં મુખ્ય દોષના લક્ષણો",
    },
    options: [
      { value: "Vata-pradhana (Pain, stiffness, dryness, anxiety)", label: { en: "Vata-dominant (Pain / Stiffness / Gas)", hi: "वात प्रधान (दर्द / जकड़न / गैस)", gu: "વાત પ્રધાન (દુખાવો / અક્કડતા / ગેસ)" } },
      { value: "Pitta-pradhana (Burning, acidity, heat, rash)", label: { en: "Pitta-dominant (Burning / Heat / Acidity)", hi: "पित्त प्रधान (जलन / एसिडिटी / गर्मी)", gu: "પિત્ત પ્રધાન (બળતરા / એસિડિટી / ગરમી)" } },
      { value: "Kapha-pradhana (Heaviness, congestion, lethargy)", label: { en: "Kapha-dominant (Heaviness / Mucus / Swelling)", hi: "कफ प्रधान (भारीपन / बलगम / सूजन)", gu: "કફ પ્રધાન (ભારેપણું / કફ / સોજો)" } },
      { value: "Sannipataja / Ama-yukta (Mixed with toxin coating)", label: { en: "Mixed with Ama (Coated tongue / sluggishness)", hi: "आमयुक्त / मिश्रित (जीभ पर परत / सुस्ती)", gu: "આમયુક્ત / મિશ્ર (જીભ પર છારી / આળસ)" } },
    ],
  },
  {
    key: "agni",
    title: { en: "Agni (Digestive Fire)", hi: "अग्नि (पाचन शक्ति)", gu: "અગ્નિ (પાચન શક્તિ)" },
    subtitle: { en: "Appetite & post-meal digestion pattern", hi: "भूख और पाचन की स्थिति", gu: "ભૂખ અને પાચનની સ્થિતિ" },
    options: [
      { value: "Samagni (Balanced digestion)", label: { en: "Samagni (Balanced & timely)", hi: "समाग्नि (संतुलित पाचन)", gu: "સમાગ્નિ (સંતુલિત પાચન)" } },
      { value: "Vishamagni (Irregular appetite, gas)", label: { en: "Vishamagni (Irregular / Bloating)", hi: "विषमाग्नि (अनियमित / गैस)", gu: "વિષમાગ્નિ (અનિયમિત / ગેસ)" } },
      { value: "Tikshnagni (Intense hunger, acidity)", label: { en: "Tikshnagni (Sharp hunger / Acidity)", hi: "तीक्ष्णाग्नि (तेज भूख / खट्टी डकार)", gu: "તીક્ષ્ણાગ્નિ (તીવ્ર ભૂખ / ખાટા ઓડકાર)" } },
      { value: "Mandagni (Low appetite, heavy after meals)", label: { en: "Mandagni (Slow / Heavy after food)", hi: "मंदाग्नि (कम भूख / खाने के बाद भारीपन)", gu: "મંદાગ્નિ (ઓછી ભૂખ / જમ્યા પછી ભારેપણું)" } },
    ],
  },
  {
    key: "koshtha",
    title: { en: "Koshtha (Bowel Nature)", hi: "कोष्ठ (मल प्रवृत्ति)", gu: "કોષ્ઠ (મળ પ્રવૃત્તિ)" },
    subtitle: { en: "Usual stool consistency & frequency", hi: "सामान्य शौच की प्रकृति", gu: "સામાન્ય ઝાડાની પ્રકૃતિ" },
    options: [
      { value: "Mridu Koshtha (Soft / frequent stools)", label: { en: "Mridu (Soft / Loose easily)", hi: "मृदु कोष्ठ (नरम / जल्दी)", gu: "મૃદુ કોષ્ઠ (નરમ / સરળ)" } },
      { value: "Madhyama Koshtha (Normal formed daily)", label: { en: "Madhyama (Normal daily)", hi: "मध्यम कोष्ठ (सामान्य नियमित)", gu: "મધ્યમ કોષ્ઠ (સામાન્ય નિયમિત)" } },
      { value: "Krura Koshtha (Hard stools / Constipation)", label: { en: "Krura (Hard / Constipation tendency)", hi: "क्रूर कोष्ठ (कब्ज / कठोर मल)", gu: "ક્રૂર કોષ્ઠ (કબજિયાત / કઠણ મળ)" } },
    ],
  },
  {
    key: "aharaVihara",
    title: { en: "Ahara-Vihara (Diet & Daily Routine)", hi: "आहार-विहार (खानपान और दिनचर्या)", gu: "આહાર-વિહાર (ખોરાક અને દિનચર્યા)" },
    subtitle: { en: "Food habits, sleep & physical activity", hi: "भोजन, नींद और व्यायाम की आदतें", gu: "ભોજન, ઊંઘ અને કસરતની આદતો" },
    options: [
      { value: "Regular warm home-cooked meals, active routine, sound sleep", label: { en: "Balanced home meals & regular sleep", hi: "संतुलित घर का भोजन व नियमित नींद", gu: "સંતુલિત ઘરનું ભોજન અને નિયમિત ઊંઘ" } },
      { value: "Irregular meal times, cold/dry snacks, late nights, sedentary", label: { en: "Irregular meals, dry/cold food, late nights", hi: "अनियमित भोजन, देर रात जागना", gu: "અનિયમિત ભોજન, મોડી રાત સુધી જાગવું" } },
      { value: "Spicy/oily/sour foods, high stress, daytime sleep", label: { en: "Spicy/oily diet, stress or day sleep", hi: "तीखा/तला भोजन, तनाव या दिन में सोना", gu: "તીખું/તળેલું ભોજન, તણાવ કે દિવસે ઊંઘવું" } },
      { value: "Heavy/sweet/dairy-rich diet, low physical exercise", label: { en: "Heavy/sweet diet, low activity", hi: "भारी/मीठा भोजन, कम व्यायाम", gu: "ભારે/મીઠો ખોરાક, ઓછી કસરત" } },
    ],
  },
];

export const COMMON_PAST_CONDITIONS = [
  "Diabetes (Sugar)",
  "Hypertension (High BP)",
  "Heart Disease",
  "Asthma / COPD",
  "Thyroid Disorder",
  "Kidney / Liver Disease",
  "Arthritis / Joint Issue",
  "None",
];

export const COMMON_ALLERGIES = [
  "No Known Allergies (NKDA)",
  "Penicillin / Antibiotics",
  "Sulfa Drugs",
  "NSAIDs / Painkillers",
  "Dust / Pollen",
  "Food / Nuts / Dairy",
];

/**
 * Deterministic Clinical Red-Flag Triage Engine
 * Evaluates English, Hindi, and Gujarati symptom combinations immediately.
 */
export function evaluateRedFlags(
  textInputs: string[],
  socrates?: SocratesData,
  chiefComplaintId?: string
): RedFlagDetectionResult {
  const combined = [
    ...textInputs,
    socrates?.site,
    socrates?.onset,
    socrates?.character,
    socrates?.radiation,
    socrates?.associations,
    socrates?.severity,
    chiefComplaintId,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const reasons: string[] = [];
  const keywords: string[] = [];

  const hasChestPain =
    chiefComplaintId === "chest_pain" ||
    /chest\s*(pain|tight|press|crush|heav)|सीने में दर्द|सीने में जकड़न|છાતીમાં દુખાવો|છાતીમાં ભારે/.test(
      combined
    );
  const hasDyspnea =
    chiefComplaintId === "breathlessness" ||
    /shortness of breath|breathless|difficulty breathing|can'?t breathe|सांस फूल|सांस लेने में तकलीफ|શ્વાસ ચડ|શ્વાસ લેવામાં તકલીફ/.test(
      combined
    );
  const hasCardiacRadiationOrSweat =
    /left arm|jaw|cold sweat|diaphoresis|crushing|squeezing|8–10|9\/10|10\/10|बाएं हाथ|जबड़े|ठंडा पसीना|ડાબા હાથ|જડબા|ઠંડો પરસેવો|not relieved by rest/.test(
      combined
    );

  // Rule 1: Suspected Acute Coronary Syndrome (ACS)
  if (hasChestPain && (hasDyspnea || hasCardiacRadiationOrSweat)) {
    reasons.push("Suspected Acute Coronary Syndrome: Chest pain with dyspnea / radiation / diaphoresis");
    keywords.push("chest pain");
    if (hasDyspnea) keywords.push("shortness of breath");
    if (hasCardiacRadiationOrSweat) keywords.push("crushing/radiation/cold sweats");
  }

  // Rule 2: Suspected Acute Stroke (FAST criteria)
  const hasStrokeSigns =
    /facial droop|face droop|slurred speech|one[- ]sided weakness|arm weakness|sudden numbness|paralysis|मुंह टेढ़ा|बोलने में दिक्कत|अचानक कमजोरी|મોઢું વાંકું|બોલવામાં તકલીફ|અચાનક નબળાઈ/.test(
      combined
    );
  if (hasStrokeSigns) {
    reasons.push("Suspected Acute Stroke (FAST Positive): Facial droop, slurred speech, or sudden focal weakness");
    keywords.push("acute neurological deficit / FAST signs");
  }

  // Rule 3: Severe Uncontrolled Bleeding / Hemorrhage
  const hasSevereBleeding =
    /severe bleeding|uncontrolled bleeding|vomiting blood|coughing blood|blood in vomit|heavy bleeding|तेज खून बहना|खून की उल्टी|ખૂબ લોહી|લોહીની ઊલટી/.test(
      combined
    );
  if (hasSevereBleeding) {
    reasons.push("Severe Bleeding / Hemorrhage Risk");
    keywords.push("severe bleeding");
  }

  // Rule 4: Severe Respiratory Distress / Anaphylaxis
  const hasAnaphylaxisOrSevereAirway =
    /throat swelling|tongue swelling|lips blue|turning blue|cannot speak|gasping|anaphylaxis|गले में सूजन|होंठ नीले|ગળામાં સોજો/.test(
      combined
    );
  if (hasAnaphylaxisOrSevereAirway) {
    reasons.push("Airway Compromise / Suspected Anaphylaxis or Severe Hypoxia");
    keywords.push("airway distress / cyanosis");
  }

  // Rule 5: Seizure / Loss of consciousness / Thunderclap headache
  const hasNeuroEmergency =
    /unconscious|fainted|seizure|fits|worst headache of life|thunderclap|बेहोशी|मिर्गी|दौरे|બેભાન|ખેંચ/.test(
      combined
    );
  if (hasNeuroEmergency) {
    reasons.push("Altered Sensorium / Seizure / Syncope Emergency");
    keywords.push("syncope / seizure / thunderclap");
  }

  if (reasons.length > 0) {
    return {
      isRedFlag: true,
      severity: "CRITICAL",
      reasons,
      triggeredKeywords: Array.from(new Set(keywords)),
      alertMessage: reasons.join(" | "),
      recommendedAction:
        hasChestPain
          ? "Immediate Nursing Triage, STAT 12-Lead ECG, BP/SpO2 monitoring, escalate to Emergency Physician."
          : hasStrokeSigns
            ? "Activate Code Stroke Protocol: STAT blood glucose, vital signs, urgent CT Brain & Neurology review."
            : "Immediate Emergency Triage Assessment: Check ABCs (Airway, Breathing, Circulation) and vital signs.",
    };
  }

  // High-priority urgent (non-critical) check: isolated severe breathlessness or 9-10/10 pain
  if (hasDyspnea && /severe|8–10|9\/10|10\/10|गंभीर|તીવ્ર/.test(combined)) {
    return {
      isRedFlag: true,
      severity: "HIGH",
      reasons: ["Acute Severe Dyspnea — Immediate SpO2 & respiratory triage required"],
      triggeredKeywords: ["severe breathlessness"],
      alertMessage: "Severe shortness of breath reported at kiosk intake.",
      recommendedAction: "Check SpO2 immediately, prepare supplemental oxygen, prioritize OPD assessment.",
    };
  }

  return {
    isRedFlag: false,
    severity: "NONE",
    reasons: [],
    triggeredKeywords: [],
    alertMessage: "",
    recommendedAction: "",
  };
}

export function getSocratesFlowForComplaint(complaintId: string): SocratesQuestionNode[] {
  return SOCRATES_FLOWS[complaintId] ?? SOCRATES_FLOWS.default;
}

export interface DemoPatientPreset {
  abhaId: string;
  fullName: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  phone: string;
  language: SupportedLanguage;
  mode: ClinicalMode;
  chiefComplaintId?: string;
  prefillPastConditions?: string[];
  prefillAllergies?: string[];
}

export const DEMO_PATIENTS: Record<"standard" | "red_flag", DemoPatientPreset> = {
  standard: {
    abhaId: "42-7831-5509-2194",
    fullName: "Aarav Deshmukh",
    age: 44,
    gender: "Male",
    phone: "+91 98201 55312",
    language: "en",
    mode: "allopathic",
    chiefComplaintId: "joint_pain",
    prefillPastConditions: ["Hypertension (High BP)", "Arthritis / Joint Issue"],
    prefillAllergies: ["No Known Allergies (NKDA)"],
  },
  red_flag: {
    abhaId: "27-6190-4412-8835",
    fullName: "Vikramjit Singh",
    age: 62,
    gender: "Male",
    phone: "+91 98102 33490",
    language: "hi",
    mode: "allopathic",
    chiefComplaintId: "chest_pain",
    prefillPastConditions: ["Diabetes (Sugar)", "Hypertension (High BP)"],
    prefillAllergies: ["Sulfa Drugs"],
  },
};

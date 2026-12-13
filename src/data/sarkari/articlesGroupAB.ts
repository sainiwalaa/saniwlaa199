import { BlogArticle } from '../../types/blog';

const COMMON_SAFETY_PRECAUTIONS = [
  'SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है—इसका किसी सरकारी विभाग, मंत्रालय या CSC केंद्र से कोई सीधा संबंध नहीं है।',
  'अपना आधार नंबर, OTP, पासवर्ड, बैंक खाता या कार्ड विवरण कभी भी SAINIWALAA Deals या किसी अनजान थर्ड-पार्टी वेबसाइट पर दर्ज न करें।',
  'किसी भी ऑनलाइन फॉर्म को भरने से पहले ब्राउज़र में वेबसाइट का डोमेन (.gov.in या अधिकृत पोर्टल) अवश्य जांचें।'
];

export const SARKARI_ARTICLES_AB: BlogArticle[] = [
  {
    slug: 'aadhaar-card-online-services-update-download',
    categoryId: 'sarkari-kaam',
    subGroupId: 'A',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'आधार कार्ड ऑनलाइन सेवाएँ: e-Aadhaar डाउनलोड, अपडेट, PVC कार्ड व मोबाइल लिंक गाइड',
    seoTitle: 'Aadhaar Card Online Services: Download, Update Fee, PVC Card & Status Guide | SAINIWALAA',
    seoDescription:
      'myAadhaar UIDAI पोर्टल से e-Aadhaar Download, फ्री डॉक्यूमेंट अपडेट, आधार PVC कार्ड ऑर्डर, बायोमेट्रिक लॉक और मोबाइल नंबर अपडेट शुल्क की संपूर्ण हिंदी गाइड।',
    keywords: [
      'Aadhaar Card Download Kaise Kare',
      'myAadhaar UIDAI Portal',
      'Aadhaar Document Update Free',
      'Aadhaar PVC Card Online Order',
      'Aadhaar Mobile Number Update',
      'आधार कार्ड ऑनलाइन सेवाएँ'
    ],
    image: '/blog/sarkari-group-a.svg',
    imageAlt: 'myAadhaar UIDAI पोर्टल पर आधार डाउनलोड और अपडेट सेवाओं का चित्रण',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'आधार कार्ड भारत में पहचान, पते और सरकारी योजनाओं के डायरेक्ट बेनिफिट ट्रांसफर (DBT) का सबसे महत्वपूर्ण दस्तावेज है। UIDAI के आधिकारिक myAadhaar पोर्टल के जरिए घर बैठे e-Aadhaar डाउनलोड, PVC कार्ड ऑर्डर और दस्तावेज़ अपडेट जैसे कई काम सुरक्षित रूप से किए जा सकते हैं।',
    whatIsIt:
      'UIDAI (भारतीय विशिष्ट पहचान प्राधिकरण) का ऑनलाइन नागरिक पोर्टल नागरिकों को डिजिटल आधार (e-Aadhaar), वर्चुअल आईडी (VID), डॉक्यूमेंट अपलोड, पता अपडेट, बायोमेट्रिक लॉक/अनलॉक और PVC आधार कार्ड ऑर्डर करने की डिजिटल सुविधा प्रदान करता है।',
    whoCanUse: [
      'वे सभी भारतीय निवासी जिनके पास मान्य 12-अंकीय आधार संख्या या Enrolment ID (EID) है।',
      'लॉगिन-आधारित सेवाओं के लिए आधार से सक्रिय मोबाइल नंबर जुड़ा होना आवश्यक है।'
    ],
    eligibility: [
      'जिनका आधार 10 वर्ष से अधिक पुराना है और उन्होंने कभी POI/POA दस्तावेज़ अपडेट नहीं किए हैं, वे ऑनलाइन डॉक्यूमेंट अपडेट कर सकते हैं।',
      'बायोमेट्रिक या मोबाइल नंबर अपडेट के लिए नजदीकी अधिकृत Aadhaar Seva Kendra पर जाना अनिवार्य होता है।'
    ],
    requiredDocuments: [
      '12-अंकीय आधार नंबर या 28-अंकीय Enrolment ID (EID)',
      'आधार से लिंक मोबाइल नंबर (OTP सत्यापन के लिए)',
      'पहचान का प्रमाण (POI) व पते का प्रमाण (POA) जैसे वोटर आईडी, पासपोर्ट, राशन कार्ड या बिजली बिल (यदि डॉक्यूमेंट/पता अपडेट कर रहे हैं)'
    ],
    sections: [
      {
        heading: 'myAadhaar पोर्टल से आधार कार्ड डाउनलोड और अपडेट की प्रक्रिया',
        paragraphs: [
          'आप बिना किसी एजेंट या अतिरिक्त शुल्क के सीधे आधिकारिक UIDAI वेबसाइट से नीचे दिए गए स्टेप्स द्वारा सेवाएँ उपयोग कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल myaadhaar.uidai.gov.in पर जाएँ और "Login" पर क्लिक करें (या बिना लॉगिन "Download Aadhaar" चुनें)।',
          'अपना 12-अंकीय आधार नंबर और स्क्रीन पर दिख रहा Captcha दर्ज कर "Send OTP" पर क्लिक करें।',
          'रजिस्टर्ड मोबाइल पर आया OTP डालकर डैशबोर्ड खोलें (Masked Aadhaar चुनने का विकल्प भी मिलता है)।',
          'डैशबोर्ड से "Document Update", "Address Update", "Order Aadhaar PVC Card" या "Lock/Unlock Biometrics" सेवा चुनें।',
          'निर्देशानुसार स्पष्ट दस्तावेज़ अपलोड करें या PVC कार्ड के लिए ₹50 शुल्क ऑनलाइन भुगतान कर Service Request Number (SRN) सुरक्षित रखें।'
        ]
      }
    ],
    statusCheckSteps: [
      'myaadhaar.uidai.gov.in के होमपेज पर "Check Enrolment & Update Status" पर क्लिक करें।',
      'अपना 14-अंकीय URN / SRN या 28-अंकीय EID और Captcha दर्ज करें।',
      'सबमिट करने पर स्क्रीन पर आपके अपडेट या PVC कार्ड डिस्पैच की ताज़ा स्थिति दिखाई देगी।'
    ],
    feesAndDeadlines:
      'myAadhaar पोर्टल पर ऑनलाइन Document Update 14 जून 2027 तक निशुल्क है। PVC कार्ड ऑर्डर शुल्क ₹50 है। अधिकृत आधार केंद्र पर डेमोग्राफिक अपडेट (नाम/पता/मोबाइल) ₹75 और बायोमेट्रिक अपडेट ₹125 तय हैं (5 व 15 वर्ष के बच्चों के अनिवार्य बायोमेट्रिक अपडेट तय नियम अनुसार निशुल्क हैं; ताज़ा शुल्क UIDAI पोर्टल पर जांचें)।',
    tips: [
      'डाउनलोड की गई e-Aadhaar PDF खोलने का पासवर्ड आपके नाम के पहले 4 बड़े अक्षर (CAPITALS) और जन्म वर्ष (YYYY) होता है।',
      'सार्वजनिक कामों के लिए Masked Aadhaar का उपयोग करना अधिक सुरक्षित रहता है।'
    ],
    faqs: [
      {
        question: 'क्या घर बैठे ऑनलाइन आधार में मोबाइल नंबर बदला जा सकता है?',
        answer: 'नहीं, सुरक्षा कारणों से मोबाइल नंबर या बायोमेट्रिक बदलाव के लिए नजदीकी अधिकृत Aadhaar Seva Kendra पर बायोमेट्रिक सत्यापन कराना होता है।'
      },
      {
        question: 'आधार PVC कार्ड घर आने में कितना समय लगता है?',
        answer: 'ऑनलाइन ऑर्डर के बाद UIDAI द्वारा इसे मुद्रित कर India Post Speed Post से भेजा जाता है; स्पीड पोस्ट ट्रैकिंग SRN से देखी जा सकती है।'
      },
      {
        question: 'ईमेल आईडी या डॉक्यूमेंट अपडेट की मुफ्त सुविधा कब तक है?',
        answer: 'myAadhaar पोर्टल पर मुफ्त ऑनलाइन Document Update 14 जून 2027 तक और ऐप द्वारा ईमेल अपडेट की विशेष निशुल्क सुविधा 31 दिसंबर 2026 तक निर्धारित बताई गई है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'myAadhaar आधिकारिक नागरिक पोर्टल (UIDAI)',
        url: 'https://myaadhaar.uidai.gov.in/',
        platformType: 'government',
        note: 'e-Aadhaar डाउनलोड, डॉक्यूमेंट अपडेट और PVC कार्ड ऑर्डर के लिए।'
      },
      {
        label: 'UIDAI मुख्य आधिकारिक वेबसाइट',
        url: 'https://uidai.gov.in/',
        platformType: 'government',
        note: 'आधिकारिक शुल्क सूची, नियम व नजदीकी आधार केंद्र खोजने के लिए।'
      }
    ],
    relatedSlugs: [
      'pan-card-apply-correction-instant-epan',
      'aadhaar-bank-linking-npci-status-check',
      'digilocker-se-document-download'
    ]
  },
  {
    slug: 'pan-card-apply-correction-instant-epan',
    categoryId: 'sarkari-kaam',
    subGroupId: 'A',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'पैन कार्ड ऑनलाइन आवेदन, सुधार (Correction) और फ्री Instant e-PAN गाइड',
    seoTitle: 'PAN Card Online Apply, Correction & Free Instant e-PAN Guide | SAINIWALAA',
    seoDescription:
      'Income Tax पोर्टल से निशुल्क Instant e-PAN कैसे बनाएं? Protean (NSDL) व UTIITSL के जरिए फिजिकल पैन कार्ड आवेदन, सुधार और ₹107 शुल्क की पूरी जानकारी।',
    keywords: [
      'PAN Card Online Apply',
      'Instant e-PAN Free Download',
      'PAN Card Correction Online',
      'Protean NSDL PAN Portal',
      'UTIITSL PAN Status Check',
      'पैन कार्ड कैसे बनाएं'
    ],
    image: '/blog/sarkari-group-a.svg',
    imageAlt: 'Instant e-PAN और फिजिकल पैन कार्ड ऑनलाइन आवेदन का चित्रण',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'बैंक खाता खोलने, आयकर रिटर्न (ITR) भरने, निवेश करने और ₹50,000 से अधिक के वित्तीय लेनदेन के लिए PAN (Permanent Account Number) अनिवार्य होता है। अब आप आधार OTP की मदद से निशुल्क डिजिटल e-PAN या नाममात्र शुल्क में फिजिकल पैन कार्ड बनवा सकते हैं।',
    whatIsIt:
      'PAN आयकर विभाग द्वारा जारी 10-अंकीय अल्फ़ान्यूमेरिक पहचान संख्या है। नया पैन या सुधार आवेदन भारत सरकार के Income Tax e-Filing पोर्टल (Instant e-PAN) या अधिकृत एजेंसी Protean (पूर्व NSDL) और UTIITSL पोर्टल से होता है।',
    whoCanUse: [
      'वे भारतीय नागरिक जिनके पास पहले से कोई पैन कार्ड नहीं है (Instant e-PAN केवल वयस्कों व आधार-मोबाइल लिंक उपयोगकर्ताओं के लिए)।',
      'मौजूदा पैन कार्ड में नाम, जन्म तिथि, फोटो या हस्ताक्षर अपडेट करने वाले कार्डधारक।'
    ],
    eligibility: [
      'Instant e-PAN के लिए आवेदक की आयु 18 वर्ष से अधिक हो और आधार से सक्रिय मोबाइल नंबर जुड़ा होना चाहिए।',
      'हस्ताक्षर या पिता का नाम प्रिंट करवाने के लिए फिजिकल PAN आवेदन (Protean/UTIITSL) चुनना बेहतर होता है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार से जुड़ा सक्रिय मोबाइल नंबर',
      'फोटो व हस्ताक्षर स्कैन कॉपी (Protean/UTIITSL आवेदन के लिए)',
      'सुधार के मामले में नाम/जन्मतिथि प्रमाण-पत्र व पुराने PAN की प्रति'
    ],
    sections: [
      {
        heading: '1. निशुल्क Instant e-PAN (incometax.gov.in) बनाने के स्टेप्स',
        paragraphs: [
          'यदि आपको तुरंत पेपरलेस डिजिटल पैन चाहिए और आपके आधार में सही विवरण व मोबाइल जुड़ा है, तो यह सबसे तेज आधिकारिक तरीका है:'
        ],
        steps: [
          'आयकर विभाग के आधिकारिक पोर्टल incometax.gov.in पर जाएँ और बाएँ पैनल में "Instant e-PAN" चुनें।',
          '"Get New e-PAN" पर क्लिक करें, अपना 12-अंकीय आधार नंबर दर्ज करें और सहमति बॉक्स टिक करें।',
          'आधार से लिंक मोबाइल नंबर पर प्राप्त OTP से e-KYC सत्यापन पूरा करें।',
          'आवेदन सबमिट होने के कुछ ही समय बाद "Check Status / Download PAN" से 10-अंकीय e-PAN PDF डाउनलोड कर लें।'
        ]
      },
      {
        heading: '2. फिजिकल पैन कार्ड / सुधार आवेदन (Protean NSDL या UTIITSL)',
        paragraphs: [
          'प्लास्टिक कार्ड घर पर मंगवाने या नाम/हस्ताक्षर/फोटो सुधारने के लिए अधिकृत एजेंसियों के पोर्टल पर Form 49A (नया) या CSF फॉर्म (सुधार) भरा जाता है। ऑनलाइन सत्यापन आधार e-Sign या दस्तावेज़ अपलोड से होता है।'
        ]
      }
    ],
    statusCheckSteps: [
      'Instant e-PAN के लिए incometax.gov.in के "Instant e-PAN > Check Status" में आधार OTP डालें।',
      'Protean या UTIITSL आवेदन के लिए अपने 15-अंकीय Acknowledgement Number से संबंधित पोर्टल के Track Status पेज पर स्थिति देखें।'
    ],
    feesAndDeadlines:
      'Income Tax पोर्टल पर Instant e-PAN पूरी तरह निशुल्क (₹0) है। Protean (NSDL) या UTIITSL से भारतीय पते पर फिजिकल पैन कार्ड के लिए सामान्यतः ₹107 (GST सहित) और केवल डिजिटल e-PAN रीप्रिंट/सुधार सेवाओं पर सरकारी दरों अनुसार शुल्क लागू होता है।',
    tips: [
      'कभी भी एक व्यक्ति के पास दो पैन नंबर नहीं होने चाहिए; आयकर नियमों के तहत यह दंडनीय है।',
      'पैन बनवाने के बाद अपने आधार से पैन लिंक स्थिति (Link Aadhaar Status) अवश्य जांचें।'
    ],
    faqs: [
      {
        question: 'क्या Instant e-PAN बैंकों और सरकारी कामों में मान्य होता है?',
        answer: 'जी हाँ, आयकर विभाग द्वारा जारी डिजिटल e-PAN जिसमें QR कोड होता है, फिजिकल पैन कार्ड के समान पूरी तरह मान्य है।'
      },
      {
        question: 'फिजिकल पैन कार्ड घर आने में कितने दिन लगते हैं?',
        answer: 'आवेदन सफलतापूर्वक सत्यापित होने के बाद सामान्यतः 10 से 15 कार्य दिवसों में India Post के जरिए पते पर पहुँच जाता है।'
      },
      {
        question: 'क्या पैन सुधार के लिए ऑफलाइन कागज भेजना जरूरी है?',
        answer: 'आधार OTP/e-Sign विकल्प चुनने पर पेपरलेस ऑनलाइन आवेदन हो जाता है और दस्तावेज़ भेजने की जरूरत नहीं पड़ती।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Income Tax India आधिकारिक पोर्टल (Instant e-PAN)',
        url: 'https://www.incometax.gov.in/',
        platformType: 'government',
        note: 'निशुल्क Instant e-PAN बनाने और आधार-पैन लिंक स्थिति देखने के लिए।'
      },
      {
        label: 'Protean (NSDL) आधिकारिक PAN सेवा पोर्टल',
        url: 'https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html',
        platformType: 'government',
        note: 'नए फिजिकल पैन और सुधार आवेदन के लिए अधिकृत एजेंसी पोर्टल।'
      },
      {
        label: 'UTIITSL आधिकारिक PAN पोर्टल',
        url: 'https://www.pan.utiitsl.com/',
        platformType: 'government',
        note: 'UTIITSL द्वारा नया पैन, सुधार व स्टेटस ट्रैकिंग।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'digilocker-se-document-download'
    ]
  },
  {
    slug: 'passport-online-apply-status-check',
    categoryId: 'sarkari-kaam',
    subGroupId: 'A',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'पासपोर्ट ऑनलाइन आवेदन (Passport Seva), अपॉइंटमेंट और स्टेटस चेक गाइड',
    seoTitle: 'Passport Online Apply India: Passport Seva Portal, Fee & Tracking Guide | SAINIWALAA',
    seoDescription:
      'passportindia.gov.in से नया पासपोर्ट (Fresh/Re-issue) ऑनलाइन आवेदन कैसे करें? जरूरी दस्तावेज़, पुलिस वेरिफिकेशन, PSK अपॉइंटमेंट और फीस कैलकुलेटर जानकारी।',
    keywords: [
      'Passport Online Apply India',
      'Passport Seva Portal Login',
      'Passport Application Status Check',
      'Passport Police Verification Process',
      'पासपोर्ट ऑनलाइन आवेदन'
    ],
    image: '/blog/sarkari-group-a.svg',
    imageAlt: 'Passport Seva भारत सरकार पोर्टल पर पासपोर्ट आवेदन और अपॉइंटमेंट गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'विदेश यात्रा, पढ़ाई, रोजगार या अंतर्राष्ट्रीय पहचान के लिए भारतीय पासपोर्ट जरूरी दस्तावेज है। विदेश मंत्रालय के आधिकारिक Passport Seva पोर्टल पर ऑनलाइन फॉर्म भरकर नजदीकी PSK/POPSK केंद्र का अपॉइंटमेंट बुक किया जा सकता है।',
    whatIsIt:
      'Passport Seva भारत सरकार के विदेश मंत्रालय (MEA) की आधिकारिक ऑनलाइन सेवा है, जिसके माध्यम से Fresh Passport, Re-issue, Tatkaal और Police Clearance Certificate (PCC) आवेदन किए जाते हैं।',
    whoCanUse: [
      'सभी पात्र भारतीय नागरिक (वयस्क व नाबालिग—माता-पिता की सहमति से)।',
      'पासपोर्ट नवीनीकरण (Re-issue) या पते/नाम सुधार के इच्छुक पासपोर्ट धारक।'
    ],
    eligibility: [
      'आवेदक जन्म या देशीयकरण द्वारा भारतीय नागरिक होना चाहिए।',
      'ऑनलाइन फॉर्म के बाद चुने गए Passport Seva Kendra (PSK/POPSK) में व्यक्तिगत उपस्थिति व बायोमेट्रिक अनिवार्य है।'
    ],
    requiredDocuments: [
      'पते का प्रमाण (आधार कार्ड, बिजली/पानी बिल, बैंक पासबुक आदि)',
      'जन्म तिथि का प्रमाण (जन्म प्रमाण-पत्र, 10वीं मार्कशीट, पैन कार्ड या आधार में मान्य प्रारूप)',
      'Non-ECR श्रेणी के लिए 10वीं या उच्च शैक्षिक प्रमाण-पत्र (यदि लागू हो)'
    ],
    sections: [
      {
        heading: 'Passport Seva पोर्टल से ऑनलाइन आवेदन की चरणबद्ध प्रक्रिया',
        paragraphs: [
          'सही जानकारी और मूल दस्तावेज़ों के साथ नीचे दिए गए स्टेप्स का पालन करें:'
        ],
        steps: [
          'आधिकारिक पोर्टल passportindia.gov.in पर "New User Registration" चुनें और नजदीकी Passport Office व ईमेल से अकाउंट बनाएँ।',
          'User ID से लॉगिन कर "Apply for Fresh Passport / Re-issue of Passport" चुनें।',
          'आवेदन प्रकार (Normal या Tatkaal), पुस्तिका (36 या 60 पेज), व्यक्तिगत व परिवार विवरण ध्यान से भरें।',
          'फॉर्म सबमिट करके "Pay and Schedule Appointment" चुनें, ऑनलाइन शुल्क जमा करें और नजदीकी PSK/POPSK स्लॉट बुक करें।',
          'निर्धारित तिथि पर मूल दस्तावेज़ और अपॉइंटमेंट रसीद लेकर PSK जाएँ, जहाँ बायोमेट्रिक व सत्यापन के बाद पुलिस वेरिफिकेशन प्रक्रिया पूरी होगी।'
        ]
      }
    ],
    statusCheckSteps: [
      'passportindia.gov.in के होमपेज पर "Track Application Status" विकल्प खोलें।',
      'आवेदन प्रकार चुनें, 15-अंकीय File Number और जन्म तिथि दर्ज करें।',
      '"Track Status" पर क्लिक कर प्रिंटिंग, पुलिस वेरिफिकेशन या स्पीड पोस्ट डिस्पैच की स्थिति देखें।'
    ],
    feesAndDeadlines:
      'पासपोर्ट शुल्क आवेदन के प्रकार (Normal/Tatkaal), आयु (वयस्क/नाबालिग) और पेज संख्या (36/60 पेज) पर निर्भर करता है। सटीक वर्तमान शुल्क के लिए passportindia.gov.in पर आधिकारिक Fee Calculator देखें।',
    tips: [
      'DigiLocker में दस्तावेज़ पहले से सेव रखने पर आवेदन में दस्तावेज़ सत्यापन आसान होता है।',
      'पुलिस वेरिफिकेशन के समय पते पर उपलब्ध रहें और सभी मूल पहचान पत्र तैयार रखें।'
    ],
    faqs: [
      {
        question: 'क्या पासपोर्ट अपॉइंटमेंट री-शेड्यूल किया जा सकता है?',
        answer: 'हाँ, पोर्टल के आधिकारिक नियमों के तहत सीमित बार अपॉइंटमेंट की तारीख ऑनलाइन बदली जा सकती है।'
      },
      {
        question: 'सामान्य और तत्काल (Tatkaal) पासपोर्ट में क्या अंतर है?',
        answer: 'तत्काल श्रेणी में अतिरिक्त शुल्क के साथ प्राथमिकता प्रोसेसिंग मिलती है, बशर्ते आवश्यक पहचान सत्यापन शर्तें पूरी हों।'
      },
      {
        question: 'पासपोर्ट स्टेटस में पुलिस वेरिफिकेशन कब होता है?',
        answer: 'आवेदन की श्रेणी के अनुसार PSK में दस्तावेज़ जांच के बाद या पासपोर्ट जारी होने से पहले/बाद में पुलिस सत्यापन होता है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Passport Seva आधिकारिक पोर्टल (MEA)',
        url: 'https://www.passportindia.gov.in/',
        platformType: 'government',
        note: 'ऑनलाइन पासपोर्ट रजिस्ट्रेशन, अपॉइंटमेंट बुकिंग और स्टेटस ट्रैकिंग।'
      },
      {
        label: 'Passport Seva Fee Calculator (आधिकारिक)',
        url: 'https://www.passportindia.gov.in/AppOnlineProject/welcomeLink',
        platformType: 'government',
        note: 'आयु व सेवा श्रेणी अनुसार आधिकारिक शुल्क जानने के लिए।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'digilocker-se-document-download'
    ]
  },
  {
    slug: 'birth-certificate-online-apply-crs-portal',
    categoryId: 'sarkari-kaam',
    subGroupId: 'A',
    schemeScope: 'mixed',
    popularSarkari: false,
    title: 'जन्म प्रमाण-पत्र (Birth Certificate) ऑनलाइन आवेदन व CRS पोर्टल गाइड',
    seoTitle: 'Birth Certificate Online Apply India – CRS Portal & State e-District Guide | SAINIWALAA',
    seoDescription:
      'crsorgi.gov.in (CRS पोर्टल) से जन्म प्रमाण-पत्र पंजीकरण, अस्पताल रिपोर्टिंग, डाउनलोड व वेरिफिकेशन कैसे करें? समय सीमा व राज्य ई-डिस्ट्रिक्ट नियमों की हिंदी गाइड।',
    keywords: [
      'Birth Certificate Online Apply',
      'CRS Portal Birth Certificate',
      'crsorgi.gov.in Download',
      'Janam Praman Patra Kaise Banaye',
      'जन्म प्रमाण पत्र ऑनलाइन'
    ],
    image: '/blog/sarkari-group-a.svg',
    imageAlt: 'Civil Registration System CRS पोर्टल जन्म प्रमाण पत्र पंजीकरण गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'स्कूल प्रवेश, पासपोर्ट, आधार पंजीकरण और कानूनी आयु प्रमाण के लिए जन्म प्रमाण-पत्र (Birth Certificate) सबसे प्राथमिक सरकारी दस्तावेज है। भारत में जन्म और मृत्यु का पंजीकरण Civil Registration System (CRS) और राज्य के संबंधित नगर निकाय या ई-डिस्ट्रिक्ट पोर्टल से होता है।',
    whatIsIt:
      'CRS (Civil Registration System) भारत के महापंजीयक (ORGI) का केंद्रीय डिजिटल पोर्टल है, जहाँ जन्म की घटना के 21 दिनों के भीतर अस्पताल या अधिकृत रजिस्ट्रार द्वारा जन्म दर्ज किया जाता है। कई राज्यों में अतिरिक्त आवेदन राज्य e-District पोर्टल से भी होते हैं।',
    whoCanUse: [
      'नवजात शिशु के माता-पिता या अभिभावक (अस्पताल या रजिस्ट्रार के माध्यम से)।',
      'जन्म रिकॉर्ड की जांच और प्रमाणित प्रति सत्यापित करने वाले नागरिक।'
    ],
    eligibility: [
      'जन्म के 21 दिनों के भीतर सामान्य पंजीकरण निशुल्क होता है।',
      '21 दिन के बाद विलंबित पंजीकरण के लिए संबंधित ग्राम पंचायत, नगर पालिका या SDM/रजिस्ट्रार के राज्य नियमों अनुसार प्रक्रिया अपनानी होती है।'
    ],
    requiredDocuments: [
      'अस्पताल द्वारा जारी डिस्चार्ज स्लिप या जन्म सूचना प्रपत्र',
      'माता और पिता दोनों का आधार कार्ड / पहचान प्रमाण-पत्र',
      'पते का प्रमाण व विलंब की स्थिति में शपथ-पत्र/रजिस्ट्रार आदेश (नियम अनुसार)'
    ],
    sections: [
      {
        heading: 'जन्म प्रमाण-पत्र पंजीकरण और ऑनलाइन प्राप्ति के मुख्य चरण',
        paragraphs: [
          'अस्पताल में जन्म होने पर अधिकतर संस्थान सीधे CRS पोर्टल पर रिपोर्टिंग कर देते हैं; घर पर जन्म या ऑनलाइन आवेदन की स्थिति में नीचे दी गई प्रक्रिया समझें:'
        ],
        steps: [
          'आधिकारिक CRS पोर्टल (crsorgi.gov.in / dc.crsorgi.gov.in) पर जाएँ या अपने राज्य का आधिकारिक e-District/नगर निकाय पोर्टल खोलें।',
          'जनरल पब्लिक साइन-अप या अस्पताल/रजिस्ट्रार द्वारा दी गई User/Registration जानकारी से विवरण जांचें।',
          'शिशु का जन्म दिनांक, स्थान, माता-पिता का नाम और पता बिल्कुल सही दर्ज करें (नाम जोड़ने या सुधार का मौका तय अवधि में मिलता है)।',
          'संबंधित रजिस्ट्रार (नगर निगम/ग्राम पंचायत/प्राथमिक स्वास्थ्य केंद्र) द्वारा सत्यापन होने पर QR कोड युक्त जन्म प्रमाण-पत्र जारी किया जाता है।'
        ]
      }
    ],
    statusCheckSteps: [
      'रजिस्ट्रार या e-District पोर्टल से मिले Application / Registration Number को नोट करें।',
      'CRS पोर्टल या संबंधित राज्य ई-डिस्ट्रिक्ट पोर्टल के Track Status / Verify Certificate सेक्शन में रजिस्ट्रेशन नंबर व जन्म तिथि डालकर स्थिति जांचें।'
    ],
    feesAndDeadlines:
      'RBD अधिनियम के तहत जन्म के 21 दिनों के भीतर पंजीकरण निशुल्क है। 21 से 30 दिन, 30 दिन से 1 वर्ष और 1 वर्ष के बाद के आवेदन पर राज्य नियमों के अनुसार विलंब शुल्क व मजिस्ट्रेट/रजिस्ट्रार स्वीकृति आवश्यक होती है (सटीक शुल्क संबंधित नगर निकाय/राज्य पोर्टल पर जांचें)।',
    tips: [
      'बच्चे का नाम सोच-समझकर समय सीमा के भीतर प्रमाण-पत्र में दर्ज कराएँ ताकि बाद में सुधार के चक्कर न लगें।',
      'फर्जी वेबसाइटों से बचें जो बिना अस्पताल/रजिस्ट्रार सत्यापन के तुरंत जन्म प्रमाण-पत्र देने का दावा करती हैं।'
    ],
    faqs: [
      {
        question: 'क्या किसी भी व्यक्ति का जन्म प्रमाण-पत्र बिना रजिस्ट्रार के खुद ऑनलाइन बन सकता है?',
        answer: 'नहीं, जन्म प्रमाण-पत्र हमेशा संबंधित क्षेत्रीय रजिस्ट्रार (नगर निकाय/ग्राम पंचायत/स्वास्थ्य केंद्र) के सत्यापन के बाद ही वैध रूप से जारी होता है।'
      },
      {
        question: 'अस्पताल ने CRS पर एंट्री कर दी है तो प्रमाण-पत्र कैसे मिलेगा?',
        answer: 'रजिस्ट्रेशन स्वीकृत होने के बाद रजिस्टर्ड ईमेल/मोबाइल लिंक या रजिस्ट्रार कार्यालय/संबंधित राज्य पोर्टल से प्रमाणित प्रति डाउनलोड की जा सकती है।'
      },
      {
        question: 'क्या पुराना हस्तलिखित जन्म प्रमाण-पत्र डिजिटल हो सकता है?',
        answer: 'आप अपने मूल नगर निकाय या तहसील/ग्राम पंचायत रजिस्ट्रार कार्यालय में पुराने रिकॉर्ड के आधार पर डिजिटल प्रति के लिए आवेदन कर सकते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'CRS आधिकारिक वेबसाइट (ORGI, भारत सरकार)',
        url: 'https://crsorgi.gov.in/',
        platformType: 'government',
        note: 'केंद्रीय जन्म एवं मृत्यु पंजीकरण प्रणाली और आधिकारिक निर्देश।'
      },
      {
        label: 'CRS ऑनलाइन लॉगिन पोर्टल',
        url: 'https://dc.crsorgi.gov.in/crs/',
        platformType: 'government',
        note: 'पंजीकृत उपयोगकर्ताओं और प्रमाण-पत्र पोर्टल सेवाओं के लिए।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'jan-aadhaar-emitra-umang-portal-guide'
    ]
  },
  {
    slug: 'voter-id-card-apply-download-epic',
    categoryId: 'sarkari-kaam',
    subGroupId: 'B',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'वोटर आईडी कार्ड ऑनलाइन आवेदन (Form 6/8), e-EPIC डाउनलोड व नाम जांच गाइड',
    seoTitle: 'Voter ID Card Online Apply, Form 6, Search Name & e-EPIC Download | SAINIWALAA',
    seoDescription:
      'voters.eci.gov.in से नया वोटर कार्ड (Form 6), सुधार (Form 8), SIR मतदाता सूची जांच और e-EPIC PDF डाउनलोड करने के आसान स्टेप्स हिंदी में पढ़ें।',
    keywords: [
      'Voter ID Card Online Apply',
      'voters.eci.gov.in Download',
      'e-EPIC Download Kaise Kare',
      'Voter List Name Search',
      'Form 6 Form 8 ECI',
      'वोटर आईडी कार्ड ऑनलाइन'
    ],
    image: '/blog/sarkari-group-b.svg',
    imageAlt: 'Election Commission of India Voter Service Portal से वोटर कार्ड और e-EPIC गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      '18 वर्ष की आयु पूरी करने वाले प्रत्येक भारतीय नागरिक को मतदान अधिकार के लिए मतदाता सूची में नाम जुड़वाना चाहिए। भारत निर्वाचन आयोग (ECI) के Voters Service Portal के जरिए नया पंजीकरण, पता/नाम सुधार और डिजिटल e-EPIC डाउनलोड घर बैठे बिल्कुल मुफ्त किया जा सकता है।',
    whatIsIt:
      'Voters Service Portal (voters.eci.gov.in) भारतीय निर्वाचन आयोग की आधिकारिक वेबसाइट है जो मतदाता पंजीकरण (Form 6), सुधार/स्थानांतरण (Form 8), आधार लिंकिंग (Form 6B), मतदाता सूची में नाम खोजने और e-EPIC कार्ड डाउनलोड करने की सुविधा देती है।',
    whoCanUse: [
      '18 वर्ष या उससे अधिक आयु के भारतीय नागरिक जो अभी तक मतदाता सूची में दर्ज नहीं हैं।',
      'पता बदलने या नाम/फोटो सुधारने के इच्छुक मौजूदा मतदाता और SIR (Special Intensive Revision) जांच करने वाले नागरिक।'
    ],
    eligibility: [
      'आवेदक भारतीय नागरिक होना चाहिए और उसकी आयु 18 वर्ष पूरी होनी चाहिए।',
      'केवल एक ही निर्वाचन क्षेत्र में सामान्य निवास पते पर नाम पंजीकृत कराया जा सकता है।'
    ],
    requiredDocuments: [
      'पासपोर्ट आकार का नवीनतम रंगीन फोटो',
      'आयु का प्रमाण (जन्म प्रमाण-पत्र, आधार कार्ड, 10वीं अंकतालिका, पैन या पासपोर्ट में से कोई एक)',
      'निवास का प्रमाण (आधार, बिजली/पानी/गैस बिल, बैंक पासबुक, पासपोर्ट या किरायानामा)'
    ],
    sections: [
      {
        heading: 'नया वोटर कार्ड (Form 6) और e-EPIC डाउनलोड करने की प्रक्रिया',
        paragraphs: [
          'ECI पोर्टल पर मोबाइल नंबर रजिस्टर करके आप कुछ ही मिनटों में आवेदन कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल voters.eci.gov.in पर जाएँ और मोबाइल नंबर व OTP से "Sign Up / Login" करें।',
          'नए पंजीकरण के लिए "Fill Form 6" या पता/सुधार बदलने के लिए "Fill Form 8" चुनें।',
          'अपना राज्य, जिला, विधानसभा क्षेत्र, नाम, जन्म तिथि व रिश्तेदार की जानकारी भरें और फोटो/दस्तावेज़ अपलोड करें।',
          'Preview जांच कर फॉर्म सबमिट करें और प्राप्त Reference ID को संभाल कर रखें।',
          'नाम जुड़ने के बाद पोर्टल से "Download e-EPIC" पर EPIC नंबर और OTP डालकर डिजिटल वोटर कार्ड डाउनलोड करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'voters.eci.gov.in पर लॉगिन करके "Track Application Status" खोलें।',
      'अपना Reference Number और राज्य चुनकर सबमिट करें—BLO सत्यापन से EPIC जनरेशन तक हर चरण दिखेगा।',
      'नाम खोजने के लिए electoralsearch.eci.gov.in पर EPIC नंबर या नाम से तुरंत विवरण जांचें।'
    ],
    feesAndDeadlines:
      'ECI वोटर सर्विस पोर्टल पर नया पंजीकरण, सुधार और e-EPIC डाउनलोड पूरी तरह निशुल्क (₹0) है। Special Summary Revision (SSR/SIR) के दौरान विशेष दावे-आपत्तियों की तिथियाँ निर्वाचन आयोग द्वारा राज्यवार जारी की जाती हैं।',
    tips: [
      'e-EPIC डाउनलोड करने के लिए आपके वोटर कार्ड में एक यूनिक मोबाइल नंबर जुड़ा होना आवश्यक है (Form 8 से नंबर लिंक कर सकते हैं)।',
      'दो स्थानों पर वोटर लिस्ट में नाम न रखें; शहर बदलने पर Form 8 के जरिए ट्रांसफर करें।'
    ],
    faqs: [
      {
        question: 'अगर नाम मतदाता सूची में है लेकिन कार्ड खो गया है तो क्या करें?',
        answer: 'electoralsearch.eci.gov.in से अपना EPIC नंबर खोजें और voters.eci.gov.in पर जाकर डिजिटल e-EPIC डाउनलोड या Form 8 से रिप्लेसमेंट अनुरोध करें।'
      },
      {
        question: 'वोटर आईडी बनने में कितना समय लगता है?',
        answer: 'BLO फील्ड वेरिफिकेशन और ERO स्वीकृति के बाद सामान्यतः कुछ सप्ताह में EPIC नंबर जारी हो जाता है।'
      },
      {
        question: 'क्या 17+ युवा भी अग्रिम आवेदन कर सकते हैं?',
        answer: 'हाँ, ECI के नियमों के तहत 17 वर्ष से अधिक आयु के युवा पात्रता तिथियों (1 जनवरी, 1 अप्रैल, 1 जुलाई, 1 अक्टूबर) के अनुसार अग्रिम Form 6 भर सकते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Voters Service Portal (ECI आधिकारिक)',
        url: 'https://voters.eci.gov.in/',
        platformType: 'government',
        note: 'Form 6/8 आवेदन, स्टेटस ट्रैकिंग और e-EPIC डाउनलोड के लिए।'
      },
      {
        label: 'Electoral Search (मतदाता सूची में नाम खोजें)',
        url: 'https://electoralsearch.eci.gov.in/',
        platformType: 'government',
        note: 'नाम या EPIC नंबर से मतदान केंद्र और मतदाता क्रमांक जांचने के लिए।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'passport-online-apply-status-check'
    ]
  },
  {
    slug: 'apaar-id-card-abc-id-kaise-banaye',
    categoryId: 'sarkari-kaam',
    subGroupId: 'B',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'APAAR ID Card (One Nation One Student ID) क्या है और कैसे बनवाएँ?',
    seoTitle: 'APAAR ID Card Kaise Banaye: Registration, ABC ID & DigiLocker Download | SAINIWALAA',
    seoDescription:
      'Automated Permanent Academic Account Registry (APAAR ID / ABC ID) क्या है? स्कूल व कॉलेज छात्र DigiLocker से APAAR ID कार्ड कैसे बनाएं और डाउनलोड करें।',
    keywords: [
      'APAAR ID Card Kaise Banaye',
      'apaar.education.gov.in',
      'ABC ID Academic Bank of Credits',
      'One Nation One Student ID',
      'DigiLocker APAAR ID Download'
    ],
    image: '/blog/sarkari-group-b.svg',
    imageAlt: 'शिक्षा मंत्रालय APAAR ID कार्ड और ABC ID निर्माण गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'राष्ट्रीय शिक्षा नीति (NEP 2020) के तहत भारत सरकार के शिक्षा मंत्रालय ने सभी छात्रों के लिए "One Nation, One Student ID" के रूप में APAAR (Automated Permanent Academic Account Registry) शुरू किया है। यह छात्रों के पूरे शैक्षिक जीवन के अंक, डिग्री और क्रेडिट को एक 12-अंकीय डिजिटल आईडी से जोड़ता है।',
    whatIsIt:
      'APAAR ID एक आजीवन 12-अंकीय शैक्षिक पहचान संख्या है जो Academic Bank of Credits (ABC) और DigiLocker से जुड़ी रहती है। इसमें छात्र की मार्कशीट, ट्रांसफर सर्टिफिकेट, छात्रवृत्ति और सह-शैक्षिक उपलब्धियाँ सुरक्षित रहती हैं।',
    whoCanUse: [
      'भारत के स्कूलों में पढ़ने वाले छात्र (स्कूल व अभिभावक सहमति के साथ UDISE+ द्वारा)।',
      'कॉलेज, विश्वविद्यालय और कौशल संस्थानों में पढ़ने वाले छात्र (DigiLocker / ABC के माध्यम से)।'
    ],
    eligibility: [
      'मान्यता प्राप्त स्कूल, कॉलेज या विश्वविद्यालय में नामांकित छात्र।',
      'नाबालिग छात्रों के लिए माता-पिता या अभिभावक की लिखित/डिजिटल सहमति आवश्यक है।'
    ],
    requiredDocuments: [
      'छात्र का आधार कार्ड और आधार से लिंक मोबाइल नंबर',
      'स्कूल/कॉलेज नामांकन विवरण (UDISE+ कोड या विश्वविद्यालय का नाम)',
      'अभिभावक का सहमति पत्र (स्कूली छात्रों के मामले में)'
    ],
    sections: [
      {
        heading: 'कॉलेज छात्र (ABC/DigiLocker) व स्कूली छात्रों के लिए APAAR बनाने के चरण',
        paragraphs: [
          'स्कूली छात्रों का APAAR निर्माण UDISE+ पोर्टल के माध्यम से स्कूल द्वारा अभिभावक की सहमति लेकर किया जाता है, जबकि कॉलेज छात्र स्वयं DigiLocker से बना सकते हैं:'
        ],
        steps: [
          'कॉलेज छात्र DigiLocker वेबसाइट/ऐप या abc.gov.in पर जाएँ और मोबाइल/आधार से साइन इन करें।',
          'Search Documents में "Academic Bank of Credits" या "APAAR ID" खोजें।',
          'अपना शैक्षिक संस्थान (University/College), एडमिशन वर्ष और रोल/रजिस्ट्रेशन नंबर चुनकर सहमति सबमिट करें।',
          'तुरंत आपका 12-अंकीय APAAR/ABC ID कार्ड जनरेट हो जाएगा जिसे PDF के रूप में डाउनलोड किया जा सकता है।',
          'स्कूली छात्र अपने स्कूल में अभिभावक सहमति प्रपत्र जमा कर स्कूल प्रशासन से 12-अंकीय APAAR ID प्राप्त करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'DigiLocker के "Issued Documents" सेक्शन में जाकर "APAAR ID Card" देखें।',
      'अधिक जानकारी व संस्थान सूची के लिए apaar.education.gov.in पर जाएं।'
    ],
    feesAndDeadlines:
      'APAAR ID और ABC ID पंजीकरण पूरी तरह निशुल्क (₹0) है। शैक्षणिक सत्र के दौरान विभिन्न कॉलेज प्रवेश व परीक्षा फॉर्म में ABC/APAAR ID मांगा जा रहा है।',
    tips: [
      'सुनिश्चित करें कि स्कूल रिकॉर्ड और आधार कार्ड में छात्र का नाम व जन्म तिथि एक समान हो।',
      'APAAR आईडी बनने के बाद यह कक्षा बदलने या नया कॉलेज लेने पर भी वही रहती है।'
    ],
    faqs: [
      {
        question: 'क्या ABC ID और APAAR ID एक ही हैं?',
        answer: 'हाँ, उच्च शिक्षा में प्रचलित Academic Bank of Credits (ABC) आईडी को अब एकीकृत APAAR पारिस्थितिकी तंत्र के साथ जोड़ा गया है।'
      },
      {
        question: 'क्या अभिभावक की अनुमति के बिना स्कूली बच्चे की APAAR ID बनेगी?',
        answer: 'आधिकारिक दिशानिर्देशों के अनुसार स्कूली छात्रों के लिए अभिभावक की सहमति आवश्यक होती है।'
      },
      {
        question: 'आधार में नाम अलग होने पर APAAR जनरेट नहीं हो रहा, क्या करें?',
        answer: 'पहले स्कूल रिकॉर्ड या आधार में से जो गलत है उसे सही कराएं ताकि डेटा मिलान सफल हो सके।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'APAAR आधिकारिक पोर्टल (शिक्षा मंत्रालय)',
        url: 'https://apaar.education.gov.in/',
        platformType: 'government',
        note: 'APAAR योजना के नियम, FAQs और दिशानिर्देश देखने के लिए।'
      },
      {
        label: 'DigiLocker आधिकारिक पोर्टल',
        url: 'https://www.digilocker.gov.in/',
        platformType: 'government',
        note: 'ABC / APAAR ID जनरेट और डाउनलोड करने के लिए।'
      }
    ],
    relatedSlugs: [
      'digilocker-se-document-download',
      'nsp-scholarship-otr-registration-status',
      'free-online-courses-digital-skills-india'
    ]
  },
  {
    slug: 'abha-health-id-card-kaise-banaye',
    categoryId: 'sarkari-kaam',
    subGroupId: 'B',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'ABHA Health ID Card कैसे बनाएँ? फायदे, डाउनलोड और आयुष्मान डिजिटल हेल्थ गाइड',
    seoTitle: 'ABHA Health ID Card Kaise Banaye: Registration, Benefits & Download | SAINIWALAA',
    seoDescription:
      'Ayushman Bharat Digital Mission (ABDM) के तहत abha.abdm.gov.in से 14-अंकीय ABHA Health ID Card कैसे बनाएं? फायदे और डाउनलोड स्टेप्स हिंदी में जानें।',
    keywords: [
      'ABHA Health ID Card Kaise Banaye',
      'abha.abdm.gov.in Registration',
      'ABHA Card Download',
      'Digital Health Card India',
      'आभा हेल्थ कार्ड'
    ],
    image: '/blog/sarkari-group-b.svg',
    imageAlt: 'ABHA Ayushman Bharat Digital Health Account कार्ड बनाने की प्रक्रिया',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'अस्पताल की पर्चियाँ, लैब रिपोर्ट और पुरानी दवाओं का रिकॉर्ड अक्सर गुम हो जाता है। भारत सरकार के Ayushman Bharat Digital Mission (ABDM) के तहत जारी ABHA (Ayushman Bharat Health Account) कार्ड आपके सभी मेडिकल रिकॉर्ड्स को एक सुरक्षित 14-अंकीय डिजिटल हेल्थ आईडी से जोड़ता है।',
    whatIsIt:
      'ABHA एक 14-अंकीय यूनिक हेल्थ अकाउंट नंबर और PHR एड्रेस है, जिसकी मदद से देश के ABDM-पंजीकृत अस्पतालों और क्लिनिक्स में आपकी सहमति से मेडिकल इतिहास डिजिटल रूप से साझा किया जा सकता है।',
    whoCanUse: [
      'भारत का कोई भी नागरिक (शिशु, छात्र, वयस्क व वरिष्ठ नागरिक) अपना ABHA अकाउंट बना सकता है।',
      'यह सरकारी और निजी दोनों तरह के ABDM-सक्षम अस्पतालों में काम आता है।'
    ],
    eligibility: [
      'आधार कार्ड या ड्राइविंग लाइसेंस (भारतीय नागरिक) होने पर ऑनलाइन तुरंत ABHA बन सकता है।',
      'आयु या आय की कोई सीमा नहीं है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार से लिंक मोबाइल नंबर (सबसे तेज प्रक्रिया)',
      'वैकल्पिक रूप से ड्राइविंग लाइसेंस व सक्रिय मोबाइल नंबर'
    ],
    sections: [
      {
        heading: 'abha.abdm.gov.in से 2 मिनट में ABHA कार्ड बनाने के स्टेप्स',
        paragraphs: [
          'नीचे दिए गए आसान स्टेप्स का पालन करके आप तुरंत अपना डिजिटल ABHA कार्ड डाउनलोड कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल abha.abdm.gov.in पर जाएँ और "Create ABHA Number" बटन चुनें।',
          '"Create your ABHA number using Aadhaar" या "Driving Licence" चुनें।',
          'अपना 12-अंकीय आधार नंबर डालें, नियम पढ़कर सहमति दें और मोबाइल पर आए OTP को सत्यापित करें।',
          'अपना एक आसान ABHA Address (जैसे yourname@abdm) चुनें या सुझाए गए एड्रेस में से चुनें।',
          'अकाउंट बनते ही स्क्रीन पर दिख रहे "Download ABHA Card" बटन से कार्ड सेव कर लें।'
        ]
      }
    ],
    statusCheckSteps: [
      'abha.abdm.gov.in पर "Login" चुनकर अपना ABHA नंबर या मोबाइल नंबर व OTP डालें।',
      'डैशबोर्ड पर आप अपना कार्ड दोबारा डाउनलोड कर सकते हैं या प्रोफ़ाइल/KYC अपडेट कर सकते हैं।'
    ],
    feesAndDeadlines:
      'ABHA Health ID कार्ड बनाना और उपयोग करना भारत सरकार द्वारा पूरी तरह निशुल्क (₹0) है। इसमें कोई अंतिम तिथि नहीं है।',
    tips: [
      'ध्यान रखें कि ABHA कार्ड (डिजिटल हेल्थ रिकॉर्ड) और आयुष्मान भारत PM-JAY गोल्डन कार्ड (₹5 लाख इलाज बीमा) दो अलग सेवाएँ हैं।',
      'अस्पतालों में लंबी कतार से बचने के लिए कई सरकारी अस्पतालों में Scan & Share QR टोकन सुविधा ABHA से उपलब्ध है।'
    ],
    faqs: [
      {
        question: 'क्या ABHA कार्ड से ₹5 लाख तक मुफ्त इलाज मिलता है?',
        answer: 'नहीं, ₹5 लाख मुफ्त स्वास्थ्य बीमा केवल आयुष्मान भारत PM-JAY पात्र लाभार्थियों को मिलता है। ABHA एक डिजिटल हेल्थ रिकॉर्ड आईडी है जो हर नागरिक के लिए है।'
      },
      {
        question: 'क्या मेरी अनुमति के बिना डॉक्टर मेरी रिपोर्ट देख सकते हैं?',
        answer: 'नहीं, ABDM ढांचे में हर बार रिकॉर्ड साझा करने से पहले मरीज की डिजिटल सहमति (Consent) जरूरी होती है।'
      },
      {
        question: 'क्या बिना आधार के भी ABHA बन सकता है?',
        answer: 'हाँ, पोर्टल पर ड्राइविंग लाइसेंस विकल्प उपलब्ध है, जिसमें एनरोलमेंट आईडी मिलने के बाद केंद्र पर सत्यापन करना होता है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'ABHA आधिकारिक पोर्टल (ABDM)',
        url: 'https://abha.abdm.gov.in/',
        platformType: 'government',
        note: 'नया ABHA नंबर बनाने, लॉगिन करने और कार्ड डाउनलोड करने के लिए।'
      },
      {
        label: 'National Health Authority / ABDM',
        url: 'https://abdm.gov.in/',
        platformType: 'government',
        note: 'आयुष्मान भारत डिजिटल मिशन की आधिकारिक जानकारी।'
      }
    ],
    relatedSlugs: [
      'ayushman-bharat-golden-card-download',
      'aadhaar-card-online-services-update-download'
    ]
  },
  {
    slug: 'aadhaar-bank-linking-npci-status-check',
    categoryId: 'sarkari-kaam',
    subGroupId: 'B',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'आधार बैंक लिंक व NPCI DBT Mapper स्टेटस कैसे चेक करें?',
    seoTitle: 'Aadhaar Bank Seeding & NPCI DBT Mapper Status Check Online | SAINIWALAA',
    seoDescription:
      'PM-KISAN, छात्रवृत्ति या गैस सब्सिडी का पैसा बैंक में आने के लिए Aadhaar NPCI Bank Seeding Status कैसे चेक करें? myAadhaar व बैंक प्रक्रिया की हिंदी गाइड।',
    keywords: [
      'NPCI Aadhaar Bank Link Status',
      'Bank Seeding Status myAadhaar',
      'DBT Aadhaar Seeding Kaise Kare',
      'आधार बैंक लिंक स्टेटस चेक'
    ],
    image: '/blog/sarkari-group-b.svg',
    imageAlt: 'myAadhaar और NPCI पर आधार-बैंक सीडिंग स्टेटस जांच प्रक्रिया',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'सरकारी योजनाओं जैसे PM-KISAN, स्कॉलरशिप (NSP), उज्ज्वला गैस सब्सिडी, नरेगा या पेंशन का पैसा अब डायरेक्ट बेनिफिट ट्रांसफर (DBT) द्वारा केवल उसी बैंक खाते में जाता है जो NPCI मैपर में आधार से सीडेड (Seeded) हो। कई लोगों का आधार बैंक से e-KYC के रूप में जुड़ा होता है लेकिन NPCI DBT सक्रिय नहीं होता।',
    whatIsIt:
      'NPCI Mapper (National Payments Corporation of India) एक केंद्रीय प्रणाली है जो तय करती है कि आपके आधार नंबर पर भेजी जाने वाली सरकारी सब्सिडी किस बैंक खाते में क्रेडिट होगी। इसकी स्थिति आप UIDAI के myAadhaar पोर्टल पर देख सकते हैं।',
    whoCanUse: [
      'वे सभी नागरिक जो सरकारी सब्सिडी, छात्रवृत्ति, किसान निधि या पेंशन प्राप्त करते हैं।',
      'एक से अधिक बैंक खाते रखने वाले खाताधारक जो जानना चाहते हैं कि उनका पैसा किस बैंक में जा रहा है।'
    ],
    eligibility: [
      'बैंक में सक्रिय बचत खाता और आधार से जुड़ा मोबाइल नंबर होना जरूरी है।',
      'एक समय में केवल एक ही बैंक खाता NPCI DBT के लिए प्राथमिक (Active) रह सकता है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार-लिंक्ड मोबाइल नंबर (ऑनलाइन स्टेटस जांचने के लिए)',
      'बैंक में DBT सक्रिय कराने के लिए पासबुक व आधार सीडिंग सहमति फॉर्म'
    ],
    sections: [
      {
        heading: 'ऑनलाइन Aadhaar Bank Seeding (NPCI) स्टेटस जांचने और सक्रिय करने के स्टेप्स',
        paragraphs: [
          'UIDAI के आधिकारिक myAadhaar पोर्टल पर यह सेवा सीधे उपलब्ध है:'
        ],
        steps: [
          'आधिकारिक पोर्टल myaadhaar.uidai.gov.in पर जाएँ और "Login" पर क्लिक करें।',
          'अपना 12-अंकीय आधार नंबर, Captcha और मोबाइल पर प्राप्त OTP डालकर लॉगिन करें।',
          'डैशबोर्ड में "Bank Seeding Status" विकल्प पर क्लिक करें।',
          'स्क्रीन पर आपको अपने बैंक का नाम, Seeding Status (Active/Inactive) और पिछली अपडेट तारीख दिख जाएगी।',
          'यदि स्टेटस Inactive दिखे या आप बैंक बदलना चाहें, तो अपने बैंक की शाखा में जाकर "Aadhaar Seeding & DBT Mapping Consent Form" जमा करें (या बैंक की आधिकारिक नेट/मोबाइल बैंकिंग के Aadhaar Seeding विकल्प का उपयोग करें)।'
        ]
      }
    ],
    statusCheckSteps: [
      'सीधे https://myaadhaar.uidai.gov.in/bankSeedingStatus लिंक खोलें और आधार OTP से लॉगिन कर स्थिति जांचें।'
    ],
    feesAndDeadlines:
      'NPCI आधार बैंक सीडिंग स्टेटस देखना और बैंक में आधार DBT मैपिंग करवाना पूरी तरह निशुल्क (₹0) है।',
    tips: [
      'केवल बैंक खाते में KYC के लिए आधार देने का मतलब हमेशा DBT मैपिंग होना नहीं होता; स्टेटस में "Active" दिखना जरूरी है।',
      'नया खाता खुलवाते समय ध्यान रखें कि नया बैंक ऑटो-सीडिंग से पुरानी DBT मैपिंग बदल सकता है।'
    ],
    faqs: [
      {
        question: 'क्या दो अलग-अलग बैंकों में एक साथ NPCI DBT सक्रिय रह सकता है?',
        answer: 'नहीं, NPCI के नियम अनुसार एक समय पर केवल आपका सबसे हाल ही में सीड किया गया एक ही बैंक खाता DBT प्राप्त करने के लिए सक्रिय रहता है।'
      },
      {
        question: 'बैंक में फॉर्म देने के कितने दिन बाद NPCI पर Active दिखता है?',
        answer: 'बैंक द्वारा सिस्टम में सीडिंग अनुरोध सबमिट करने के कुछ कार्य दिवसों में स्टेटस अपडेट हो जाता है।'
      },
      {
        question: 'अगर मेरे आधार में मोबाइल नंबर लिंक नहीं है तो स्टेटस कैसे देखें?',
        answer: 'आप अपने बैंक की होम ब्रांच में पासबुक और आधार ले जाकर सीधे पूछ सकते हैं या पहले आधार केंद्र से मोबाइल नंबर जुड़वा सकते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'myAadhaar Bank Seeding Status (UIDAI)',
        url: 'https://myaadhaar.uidai.gov.in/bankSeedingStatus',
        platformType: 'government',
        note: 'आधार-बैंक NPCI मैपिंग की सक्रिय स्थिति देखने का आधिकारिक लिंक।'
      },
      {
        label: 'NPCI आधिकारिक वेबसाइट (BASE Framework)',
        url: 'https://www.npci.org.in/',
        platformType: 'government',
        note: 'NPCI आधार मैपिंग व भुगतान प्रणाली की आधिकारिक जानकारी।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'pm-kisan-samman-nidhi-status-ekyc',
      'nsp-scholarship-otr-registration-status'
    ]
  },
  {
    slug: 'ration-card-download-nfsa-mera-ration',
    categoryId: 'sarkari-kaam',
    subGroupId: 'B',
    schemeScope: 'mixed',
    popularSarkari: true,
    title: 'राशन कार्ड लिस्ट, e-KYC और डिजिटल राशन कार्ड डाउनलोड (NFSA / Mera Ration) गाइड',
    seoTitle: 'Ration Card Download, e-KYC & NFSA List Check (Mera Ration Portal) | SAINIWALAA',
    seoDescription:
      'nfsa.gov.in और Mera Ration / DigiLocker से डिजिटल राशन कार्ड डाउनलोड, सदस्य लिस्ट, वन नेशन वन राशन कार्ड और e-KYC की जानकारी सरल हिंदी में जानें।',
    keywords: [
      'Ration Card Download Kaise Kare',
      'NFSA Ration Card List',
      'Mera Ration eKYC Status',
      'One Nation One Ration Card',
      'राशन कार्ड डाउनलोड और सूची'
    ],
    image: '/blog/sarkari-group-b.svg',
    imageAlt: 'NFSA और Mera Ration पोर्टल पर राशन कार्ड लिस्ट व डाउनलोड गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'राष्ट्रीय खाद्य सुरक्षा अधिनियम (NFSA) के तहत राशन कार्ड गरीब व पात्र परिवारों को सस्ते या निशुल्क खाद्यान्न और कई कल्याणकारी योजनाओं का लाभ दिलाता है। अब "One Nation One Ration Card" (ONORC) और डिजिटल पोर्टल्स की मदद से आप राशन कार्ड विवरण ऑनलाइन देख और डाउनलोड कर सकते हैं।',
    whatIsIt:
      'NFSA केंद्रीय पोर्टल (nfsa.gov.in) पूरे भारत के राज्यों के खाद्य विभाग पोर्टल्स से जुड़ा है, जहाँ से राज्यवार राशन कार्ड रिपोर्ट और पात्रता सूची देखी जाती है। डिजिटल प्रति प्राप्त करने के लिए DigiLocker व Mera Ration ऐप/राज्य पोर्टल उपयोग होते हैं।',
    whoCanUse: [
      'मौजूदा राशन कार्डधारक जो सदस्य विवरण, कोटा या e-KYC स्थिति जांचना चाहते हैं।',
      'प्रवासी परिवार जो One Nation One Ration Card से दूसरे शहर में राशन लेना चाहते हैं।'
    ],
    eligibility: [
      'राशन कार्ड श्रेणी (AAY, PHH, BPL आदि) व नया नाम जोड़ने के नियम प्रत्येक राज्य के खाद्य एवं नागरिक आपूर्ति विभाग द्वारा तय होते हैं।',
      'खाद्यान्न निरंतरता के लिए सभी पंजीकृत सदस्यों की आधार e-KYC पूर्ण होना आवश्यक है।'
    ],
    requiredDocuments: [
      'राशन कार्ड संख्या और आधार कार्ड (परिवार के सभी सदस्यों के लिए)',
      'आधार से जुड़ा मोबाइल नंबर (DigiLocker / OTP डाउनलोड के लिए)',
      'नया आवेदन/सदस्य जोड़ने हेतु पते का प्रमाण, आय प्रमाण-पत्र व परिवार फोटो (राज्य पोर्टल अनुसार)'
    ],
    sections: [
      {
        heading: 'NFSA पोर्टल और DigiLocker से राशन कार्ड विवरण व कार्ड डाउनलोड करने के स्टेप्स',
        paragraphs: [
          'राशन कार्ड की सूची देखने या डिजिटल कॉपी प्राप्त करने के लिए नीचे दिए गए आधिकारिक तरीके अपनाएँ:'
        ],
        steps: [
          'आधिकारिक पोर्टल nfsa.gov.in खोलें और मुख्य मेनू में "Ration Cards > Ration Card Details on State Portals" पर क्लिक करें।',
          'अपने राज्य का नाम चुनें—यह आपको आपके राज्य के आधिकारिक खाद्य विभाग पोर्टल पर ले जाएगा।',
          'वहाँ अपना जिला, ब्लॉक, ग्राम पंचायत/शहरी क्षेत्र और दुकान (FPS) चुनकर परिवार का नाम और सदस्य लिस्ट देखें।',
          'डिजिटल राशन कार्ड PDF के लिए DigiLocker (digilocker.gov.in) पर लॉगिन करें, "Ration Card" सर्च कर अपना राज्य चुनें और राशन कार्ड नंबर व जिला डालकर जारी कॉपी डाउनलोड करें।',
          'e-KYC पूरी न होने पर अपने नजदीकी उचित मूल्य की राशन दुकान (FPS) पर जाकर e-POS मशीन से बायोमेट्रिक सत्यापन या आधिकारिक Mera Ration 2.0 ऐप से आधार फेस-ऑथ जांचें।'
        ]
      }
    ],
    statusCheckSteps: [
      'nfsa.gov.in पर "Know Your Ration Card Status" या अपने राज्य खाद्य विभाग पोर्टल/ई-डिस्ट्रिक्ट पोर्टल पर Application Number दर्ज कर स्थिति देखें।',
      'Mera Ration 2.0 / UMANG पोर्टल में आधार या राशन नंबर डालकर e-KYC व मासिक आवंटन की जानकारी देखी जा सकती है।'
    ],
    feesAndDeadlines:
      'राशन कार्ड सूची देखना और DigiLocker से डाउनलोड करना पूरी तरह निशुल्क (₹0) है। नया आवेदन शुल्क व e-KYC की अंतिम तिथियाँ राज्य के खाद्य विभागों द्वारा समय-समय पर घोषित की जाती हैं (ताज़ा तिथि राज्य पोर्टल पर जांचें)।',
    tips: [
      'परिवार के किसी सदस्य की आधार e-KYC अधूरी रहने पर राशन वितरण प्रभावित हो सकता है, इसलिए समय पर पुष्टि कराएँ।',
      'नया राशन कार्ड बनवाने के लिए राज्य के आधिकारिक e-District / e-Mitra / RTPS / SARAL पोर्टल का उपयोग करें।'
    ],
    faqs: [
      {
        question: 'क्या डिजिटल राशन कार्ड या DigiLocker वाला राशन कार्ड मान्य होता है?',
        answer: 'हाँ, DigiLocker से जारी डिजिटल राशन कार्ड IT एक्ट के तहत पूरी तरह मान्य है।'
      },
      {
        question: 'दूसरे राज्य में काम करने पर क्या राशन मिल सकता है?',
        answer: 'जी हाँ, One Nation One Ration Card (ONORC) और आधार-सीडेड राशन कार्ड होने पर देश के किसी भी पोर्टेड राशन डीलर से पात्रता अनुसार राशन लिया जा सकता है।'
      },
      {
        question: 'राशन कार्ड में नए सदस्य (बच्चे/पत्नी) का नाम कैसे जोड़ें?',
        answer: 'नए सदस्य का नाम जोड़ने के लिए अपने राज्य के खाद्य विभाग या e-District/CSC पोर्टल पर संबंधित जन्म या विवाह प्रमाण-पत्र के साथ अपडेट आवेदन करना होता है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'NFSA आधिकारिक पोर्टल (भारत सरकार)',
        url: 'https://nfsa.gov.in/',
        platformType: 'government',
        note: 'सभी राज्यों के राशन कार्ड पोर्टल लिंक व राशन स्थिति जांचने के लिए।'
      },
      {
        label: 'DigiLocker आधिकारिक पोर्टल',
        url: 'https://www.digilocker.gov.in/',
        platformType: 'government',
        note: 'डिजिटल राशन कार्ड सुरक्षित रूप से डाउनलोड करने के लिए।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'digilocker-se-document-download',
      'ayushman-bharat-golden-card-download'
    ]
  }
];

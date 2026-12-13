import { BlogArticle } from '../../types/blog';

const COMMON_SAFETY_PRECAUTIONS = [
  'SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है—इसका किसी सरकारी विभाग, कृषि मंत्रालय या CSC केंद्र से कोई सीधा संबंध नहीं है।',
  'अपना आधार नंबर, OTP, बैंक विवरण या पासवर्ड कभी भी SAINIWALAA Deals या किसी अनजान वेबसाइट/कॉलर के साथ साझा न करें।',
  'पात्रता, किस्त की तारीख, सब्सिडी दर व आवेदन तिथि हमेशा संबंधित आधिकारिक .gov.in पोर्टल पर जांचें।'
];

export const SARKARI_ARTICLES_CD: BlogArticle[] = [
  {
    slug: 'farmer-registry-agristack-farmer-id',
    categoryId: 'sarkari-kaam',
    subGroupId: 'C',
    schemeScope: 'mixed',
    popularSarkari: true,
    title: 'Farmer Registry (AgriStack) क्या है? 11-अंकीय किसान आईडी (Farmer ID) कैसे बनाएँ?',
    seoTitle: 'Farmer Registry (AgriStack) Farmer ID Registration, Status & Benefits | SAINIWALAA',
    seoDescription:
      'agristack.gov.in Farmer Registry से 11-अंकीय यूनिक Farmer ID कैसे बनाएं? जरूरी दस्तावेज़, राज्यवार पोर्टल, PM-KISAN से संबंध व स्टेटस चेक की पूरी हिंदी गाइड।',
    keywords: [
      'Farmer Registry Online',
      'AgriStack Farmer ID Kaise Banaye',
      'agristack.gov.in Portal',
      'Kisan ID Card Registration',
      'फार्मर रजिस्ट्री किसान आईडी'
    ],
    image: '/blog/sarkari-group-c.svg',
    imageAlt: 'AgriStack Farmer Registry और 11-अंकीय किसान आईडी पंजीकरण गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'कृषि एवं किसान कल्याण मंत्रालय द्वारा शुरू किया गया AgriStack और Farmer Registry अभियान किसानों की भूमि व फसल जानकारी को एक 11-अंकीय डिजिटल पहचान (Farmer ID) से जोड़ने की पहल है। आने वाले समय में PM-KISAN, फसल बीमा, खाद-बीज और केसीसी ऋण जैसी सेवाओं में इसकी महत्वपूर्ण भूमिका है।',
    whatIsIt:
      'Farmer Registry एक डिजिटल किसान डेटाबेस है जिसमें किसान के आधार विवरण और उसके स्वामित्व वाली कृषि भूमि (खसरा/खतौनी/जमाबंदी) को सत्यापित कर 11-अंकीय यूनिक Farmer ID जारी की जाती है। यह हर राज्य के अपने AgriStack पोर्टल (जैसे UPFR, MHFR आदि) से संचालित होता है।',
    whoCanUse: [
      'जिन किसानों के नाम पर कृषि भूमि का वैध रिकॉर्ड (खतौनी/जमाबंदी/7-12) दर्ज है।',
      'PM-KISAN, फसल बीमा और कृषि सब्सिडी योजनाओं का लाभ लेने वाले किसान।'
    ],
    eligibility: [
      'आवेदक के पास स्वयं के नाम से भूमि रिकॉर्ड होना आवश्यक है (राज्य भूलेख पोर्टल से मिलान होता है)।',
      'किसान का आधार कार्ड मोबाइल नंबर से लिंक होना चाहिए।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार-लिंक्ड मोबाइल नंबर',
      'जमीन का विवरण (खसरा / गाटा / खाता संख्या या खतौनी नकल)',
      'बैंक खाता और मोबाइल नंबर (OTP सत्यापन के लिए)'
    ],
    sections: [
      {
        heading: 'AgriStack राज्य पोर्टल से Farmer Registry पंजीकरण प्रक्रिया',
        paragraphs: [
          'केंद्र का agristack.gov.in पोर्टल राज्यों की फेडरेटेड रजिस्ट्री से जुड़ा है। किसान नीचे दिए गए चरणों से स्वयं या अधिकृत केंद्र से पंजीकरण करा सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल agristack.gov.in पर जाकर अपने राज्य की Farmer Registry लिंक चुनें (या राज्य के आधिकारिक फ्रंट जैसे upfr.agristack.gov.in पर जाएँ)।',
          '"Farmer" लॉगिन चुनें और नया खाता बनाने के लिए आधार नंबर दर्ज कर OTP से e-KYC सत्यापित करें।',
          'मोबाइल नंबर और पासवर्ड सेट करके डैशबोर्ड में लॉगिन करें।',
          'अपना जिला, तहसील, ग्राम चुनें और खसरा/गाटा संख्या खोजकर अपनी सभी जमीन के रिकॉर्ड जोड़ें।',
          'जमीन विवरण सत्यापित करने के बाद e-Sign / आधार OTP से सहमति सबमिट करें; विभाग अनुमोदन के बाद Farmer ID जारी हो जाएगी।'
        ]
      }
    ],
    statusCheckSteps: [
      'अपने राज्य के Farmer Registry पोर्टल में Farmer Login या "Check Enrolment Status" विकल्प खोलें।',
      'आधार नंबर या Enrolment ID दर्ज कर पंजीकरण स्वीकृति व 11-अंकीय Farmer ID स्थिति देखें।'
    ],
    feesAndDeadlines:
      'आधिकारिक पोर्टल पर स्वयं पंजीकरण निशुल्क (₹0) है। यदि आप CSC/शिविर के माध्यम से कराते हैं तो राज्य द्वारा निर्धारित सेवा शुल्क लागू हो सकता है। समय-सीमा राज्य कृषि विभागों द्वारा घोषित की जाती है।',
    tips: [
      'रजिस्ट्रेशन से पहले सुनिश्चित करें कि आधार और जमीन की खतौनी में किसान का नाम सही मेल खाता हो।',
      'यदि आपके पास अलग-अलग गाँवों में जमीन है तो सभी खसरा/गाटा नंबर एक साथ जोड़ें।'
    ],
    faqs: [
      {
        question: 'क्या Farmer ID के बिना भविष्य की PM-KISAN किस्तें रुक सकती हैं?',
        answer: 'सरकार राज्यों में फार्मर रजिस्ट्री अभियान तेज कर रही है; अपने राज्य व PM-KISAN पोर्टल पर जारी ताज़ा निर्देशों का पालन करना सुरक्षित रहता है।'
      },
      {
        question: 'क्या किराए पर खेती करने वाले (बटाईदार) भी इसमें जुड़ सकते हैं?',
        answer: 'प्रमुख रूप से वर्तमान चरण भूमि-स्वामी किसानों के खसरा/खतौनी सत्यापन पर केंद्रित है; अतिरिक्त प्रावधान राज्य दिशानिर्देशों पर निर्भर करते हैं।'
      },
      {
        question: 'नाम में अंतर आने पर पंजीकरण अटक जाए तो क्या करें?',
        answer: 'तहसील/भूलेख विभाग में नाम शुद्धिकरण या आधार अपडेट कराने के बाद दोबारा प्रयास करें।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'AgriStack आधिकारिक केंद्रीय पोर्टल',
        url: 'https://agristack.gov.in/',
        platformType: 'government',
        note: 'AgriStack फ्रेमवर्क व राज्यों की Farmer Registry जानकारी के लिए।'
      },
      {
        label: 'PM-KISAN आधिकारिक पोर्टल',
        url: 'https://pmkisan.gov.in/',
        platformType: 'government',
        note: 'किसान सम्मान निधि और लाभार्थी स्थिति जांचने के लिए।'
      }
    ],
    relatedSlugs: [
      'pm-kisan-samman-nidhi-status-ekyc',
      'bhulekh-apna-khata-land-records-india',
      'aadhaar-bank-linking-npci-status-check'
    ]
  },
  {
    slug: 'pm-kisan-samman-nidhi-status-ekyc',
    categoryId: 'sarkari-kaam',
    subGroupId: 'C',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'PM Kisan Samman Nidhi: किस्त स्टेटस, e-KYC, नया रजिस्ट्रेशन और PFMS गाइड',
    seoTitle: 'PM Kisan Status Check, e-KYC, New Registration & Beneficiary List | SAINIWALAA',
    seoDescription:
      'pmkisan.gov.in से पीएम किसान सम्मान निधि (₹6,000 सालाना) किस्त स्टेटस, Aadhaar e-KYC, नया किसान पंजीकरण और Land Seeding जांच कैसे करें? पूरी हिंदी गाइड।',
    keywords: [
      'PM Kisan Status Check',
      'PM Kisan eKYC Kaise Kare',
      'pmkisan.gov.in Beneficiary Status',
      'PM Kisan New Registration',
      'पीएम किसान सम्मान निधि'
    ],
    image: '/blog/sarkari-group-c.svg',
    imageAlt: 'PM-KISAN आधिकारिक पोर्टल पर किसान सम्मान निधि स्टेटस और e-KYC गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'प्रधानमंत्री किसान सम्मान निधि (PM-KISAN) केंद्र सरकार की प्रमुख किसान कल्याण योजना है, जिसके अंतर्गत पात्र भूमिधारक किसान परिवारों को तीन समान किस्तों में कुल ₹6,000 प्रति वर्ष की आर्थिक सहायता सीधे बैंक खाते (DBT) में भेजी जाती है।',
    whatIsIt:
      'PM-KISAN पोर्टल (pmkisan.gov.in) पर किसान नया पंजीकरण कर सकते हैं, आधार आधारित e-KYC पूरी कर सकते हैं, लाभार्थी सूची में नाम देख सकते हैं और अपनी पिछली व आगामी किस्तों की स्थिति जांच सकते हैं।',
    whoCanUse: [
      'कृषि योग्य भूमि वाले पात्र किसान परिवार (पति, पत्नी व नाबालिग बच्चे एक इकाई के रूप में)।',
      'मौजूदा लाभार्थी जिन्हें Land Seeding, e-KYC या Aadhaar Bank Seeding स्टेटस जांचना है।'
    ],
    eligibility: [
      'परिवार के नाम पर खेती योग्य जमीन का वैध रिकॉर्ड होना जरूरी है।',
      'आयकर दाता, संवैधानिक पद धारक, उच्च पेंशनभोगी (तय सीमा अनुसार) व पेशेवर (डॉक्टर, इंजीनियर आदि) श्रेणी के अपात्र व्यक्ति योजना में शामिल नहीं हैं—आधिकारिक पोर्टल पर Exclusion Criteria पढ़ें।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार से जुड़ा मोबाइल नंबर',
      'जमीन की खतौनी / जमाबंदी (Land Ownership Record)',
      'NPCI DBT-सक्रिय बैंक खाता'
    ],
    sections: [
      {
        heading: 'PM-KISAN e-KYC और Know Your Status जांचने की प्रक्रिया',
        paragraphs: [
          'किस्त सुचारु रूप से पाने के लिए पोर्टल पर तीन चीजें "Yes" (हरित चिह्न) होनी जरूरी हैं: e-KYC, Land Seeding और Aadhaar Bank Account Seeding Status।'
        ],
        steps: [
          'आधिकारिक पोर्टल pmkisan.gov.in खोलें और "Farmers Corner" अनुभाग पर जाएँ।',
          'e-KYC करने के लिए "e-KYC" चुनें, आधार नंबर डालें और OTP से सत्यापन करें (या बायोमेट्रिक के लिए CSC केंद्र व चेहरे से PM-KISAN ऐप उपयोग करें)।',
          'किस्त की स्थिति देखने के लिए "Know Your Status" पर क्लिक करें।',
          'अपना PM-KISAN Registration Number (न पता हो तो "Know Your Registration No." से खोजें) और Captcha डालकर "Get OTP" पूरा करें।',
          'स्क्रीन पर आपकी पात्रता स्थिति (Eligibility Status) और लेटेस्ट किस्त का भुगतान विवरण खुल जाएगा।'
        ]
      }
    ],
    statusCheckSteps: [
      'pmkisan.gov.in > Farmers Corner > "Know Your Status" से रजिस्ट्रेशन नंबर और मोबाइल OTP द्वारा देखें।',
      'गाँव के सभी लाभार्थियों की सूची देखने के लिए "Beneficiary List" में राज्य, जिला, ब्लॉक व गाँव चुनें।',
      'DBT पेमेंट ट्रैक करने के लिए pfms.nic.in के DBT Status Tracker विकल्प का भी उपयोग किया जा सकता है।'
    ],
    feesAndDeadlines:
      'PM-KISAN पंजीकरण, e-KYC और स्टेटस चेक पूरी तरह निशुल्क (₹0) है। प्रत्येक 4 महीने में ₹2,000 (वार्षिक ₹6,000) की किस्त केंद्र सरकार द्वारा तय तिथि पर जारी की जाती है; किस्त मिलने के लिए e-KYC समय से पहले पूरी रखें।',
    tips: [
      'यदि स्टेटस में FTO Processed: No या Land Seeding: No दिख रहा हो, तो अपने क्षेत्रीय कृषि अधिकारी / लेखपाल या पटवारी से दस्तावेज़ सत्यापित कराएँ।',
      'किसी फर्जी APK लिंक या "PM-KISAN किस्त अपडेट ऐप" पर क्लिक न करें—केवल Play Store के आधिकारिक ऐप या .gov.in वेबसाइट ही इस्तेमाल करें।'
    ],
    faqs: [
      {
        question: 'क्या पति और पत्नी दोनों को अलग-अलग ₹6,000 मिल सकते हैं?',
        answer: 'नहीं, PM-KISAN योजना में पति, पत्नी और नाबालिग बच्चों को मिलाकर एक किसान परिवार माना जाता है और एक ही परिवार को वार्षिक ₹6,000 मिलता है।'
      },
      {
        question: 'अगर Land Seeding No आ रहा है तो क्या करें?',
        answer: 'अपनी जमीन की खतौनी और आधार की प्रति लेकर ब्लॉक कृषि कार्यालय या पटवारी से संपर्क करके ऑनलाइन पोर्टल पर भूलेख सत्यापन अपडेट कराएँ।'
      },
      {
        question: 'बैंक खाता बदल गया है तो किस्त किस खाते में जाएगी?',
        answer: 'भुगतान केवल आधार-लिंक्ड NPCI DBT सक्रिय बैंक खाते में ही जाता है, इसलिए अकाउंट नंबर पोर्टल पर अलग से बदलने की जरूरत नहीं—बैंक में NPCI मैपिंग कराएँ।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'PM-KISAN आधिकारिक वेबसाइट',
        url: 'https://pmkisan.gov.in/',
        platformType: 'government',
        note: 'किसान सम्मान निधि पंजीकरण, e-KYC, लाभार्थी सूची और स्टेटस के लिए।'
      },
      {
        label: 'PFMS आधिकारिक पोर्टल',
        url: 'https://pfms.nic.in/',
        platformType: 'government',
        note: 'सरकारी DBT भुगतान स्थिति सत्यापित करने के लिए।'
      }
    ],
    relatedSlugs: [
      'farmer-registry-agristack-farmer-id',
      'aadhaar-bank-linking-npci-status-check',
      'pm-fasal-bima-krishi-yantra-subsidy'
    ]
  },
  {
    slug: 'pm-fasal-bima-krishi-yantra-subsidy',
    categoryId: 'sarkari-kaam',
    subGroupId: 'C',
    schemeScope: 'mixed',
    popularSarkari: false,
    title: 'PM फसल बीमा योजना (PMFBY) व कृषि यंत्र अनुदान (SMAM) पोर्टल गाइड',
    seoTitle: 'PM Fasal Bima Yojana (PMFBY) & Krishi Yantra Subsidy Portal Guide | SAINIWALAA',
    seoDescription:
      'pmfby.gov.in पर फसल बीमा प्रीमियम, आवेदन व क्लेम स्टेटस कैसे देखें? साथ ही agrimachinery.nic.in (SMAM) कृषि यंत्र सब्सिडी पोर्टल और तारबंदी योजना की वास्तविक जानकारी।',
    keywords: [
      'PM Fasal Bima Yojana PMFBY',
      'Krishi Yantra Subsidy Portal',
      'agrimachinery.nic.in SMAM',
      'Fasal Bima Claim Status',
      'फसल बीमा और कृषि यंत्र सब्सिडी'
    ],
    image: '/blog/sarkari-group-c.svg',
    imageAlt: 'PMFBY फसल बीमा और SMAM कृषि यंत्र सब्सिडी पोर्टल की जानकारी',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'प्राकृतिक आपदाओं, बेमौसम बारिश या ओलावृष्टि से फसल नुकसान से सुरक्षा के लिए प्रधानमंत्री फसल बीमा योजना (PMFBY) और आधुनिक खेती के लिए कृषि मशीनीकरण उप-मिशन (SMAM) पोर्टल किसानों के लिए उपयोगी सरकारी मंच हैं।',
    whatIsIt:
      'PMFBY (pmfby.gov.in) भारत सरकार की फसल बीमा योजना है, जबकि agrimachinery.nic.in (SMAM / DBT in Agriculture) ट्रैक्टर-चालित उपकरण, थ्रेशर, रोटावेटर व कस्टम हायरिंग केंद्रों के लिए मशीनीकरण पोर्टल है (कई राज्यों में अलग राज्य कृषि पोर्टल भी संचालित होते हैं)।',
    whoCanUse: [
      'अधिसूचित क्षेत्रों में अधिसूचित फसलें उगाने वाले ऋणी और गैर-ऋणी किसान (बटाईदार/काश्तकार राज्य नियम अनुसार)।',
      'कृषि यंत्रों पर अनुदान लेने के इच्छुक पंजीकृत किसान व कृषक समूह।'
    ],
    eligibility: [
      'फसल बीमा केवल सरकार द्वारा अधिसूचित फसलों व मौसम (खरीफ/रबी) की अंतिम तिथि तक कराया जा सकता है।',
      'कृषि यंत्र सब्सिडी की पात्रता व प्रतिशत किसान श्रेणी (SC/ST/लघु/सीमांत/महिला/सामान्य) व राज्य बजट के अनुसार बदलता है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और बैंक खाता पासबुक',
      'भूमि स्वामित्व प्रमाण (खसरा/खतौनी) या वैध किराया/बटाई समझौता (राज्य नियमानुसार)',
      'फसल बुवाई प्रमाण-पत्र व मोबाइल नंबर'
    ],
    sections: [
      {
        heading: '1. PMFBY (फसल बीमा) आवेदन और नुकसान सूचना की प्रक्रिया',
        paragraphs: [
          'किसान बैंक (KCC), CSC या सीधे pmfby.gov.in के Farmer Corner से फसल बीमा आवेदन व प्रीमियम गणना कर सकते हैं:'
        ],
        steps: [
          'pmfby.gov.in पर "Farmer Corner" खोलें और मोबाइल नंबर व OTP से रजिस्ट्रेशन या लॉगिन करें।',
          'Insurance Premium Calculator से अपने राज्य, फसल मौसम (खरीफ/रबी) और रकबे के अनुसार किसान प्रीमियम जांचें।',
          'फसल विवरण व दस्तावेज़ अपलोड कर ऑनलाइन प्रीमियम जमा करें और पॉलिसी रसीद सुरक्षित रखें।',
          'यदि फसल को प्राकृतिक आपदा से नुकसान होता है, तो तय समय (आमतौर पर 72 घंटे के भीतर) पोर्टल या Crop Insurance ऐप या हेल्पलाइन 14447 पर Crop Loss Intimation दर्ज करें।'
        ]
      },
      {
        heading: '2. कृषि यंत्र सब्सिडी व खेत तारबंदी योजना के संबंध में स्पष्ट नोट',
        paragraphs: [
          'केंद्र सरकार का agrimachinery.nic.in पोर्टल SMAM के तहत कृषि मशीनीकरण का मुख्य पोर्टल है, लेकिन अनेक राज्यों (जैसे राजस्थान, UP, MP, बिहार, गुजरात) में कृषि यंत्र व खेत तारबंदी (Farm Fencing) अनुदान राज्य कृषि विभाग की अलग वेबसाइट/डीबीटी पोर्टल से दिए जाते हैं। खेत तारबंदी सब्सिडी के राज्यवार पोर्टल व ताज़ा विज्ञप्ति का सत्यापन अभी लंबित रखा गया है ताकि गलत लिंक न दिए जाएँ।'
        ]
      }
    ],
    statusCheckSteps: [
      'pmfby.gov.in पर "Application Status" विकल्प में Receipt Number या मोबाइल नंबर डालकर पॉलिसी व क्लेम स्थिति देखें।',
      'कृषि यंत्र आवेदन की स्थिति agrimachinery.nic.in या संबंधित राज्य कृषि डीबीटी पोर्टल पर लॉगिन करके देखें।'
    ],
    feesAndDeadlines:
      'PMFBY के मानक प्रीमियम ढांचे में किसानों के लिए सामान्यतः खरीफ फसलों पर अधिकतम 2%, रबी फसलों पर अधिकतम 1.5% और बागवानी/वाणिज्यिक फसलों पर अधिकतम 5% प्रीमियम निर्धारित रहा है (राज्य या विशिष्ट योजना अनुसार भिन्न हो सकता है)। खरीफ व रबी बीमा की अंतिम तिथियाँ हर सीजन राज्य द्वारा अधिसूचित होती हैं; आवेदन से पहले पोर्टल पर कट-ऑफ तिथि अवश्य देखें।',
    tips: [
      'जो किसान KCC लोन लेते हैं वे यदि फसल बीमा नहीं चाहते हैं तो कट-ऑफ तिथि से पहले बैंक को लिखित Opt-Out सूचना दे सकते हैं।',
      'फसल नुकसान होने पर समय सीमा (72 घंटे) के अंदर सूचना देना क्लेम के लिए बेहद महत्वपूर्ण है।'
    ],
    faqs: [
      {
        question: 'क्या बिना KCC वाले किसान भी फसल बीमा करवा सकते हैं?',
        answer: 'हाँ, गैर-ऋणी (Non-Loanee) किसान CSC केंद्र या pmfby.gov.in पोर्टल से सीधे फसल बीमा आवेदन कर सकते हैं।'
      },
      {
        question: 'फसल बीमा सहायता हेल्पलाइन नंबर क्या है?',
        answer: 'PMFBY की राष्ट्रीय कृषि रक्षक हेल्पलाइन 14447 पोर्टल पर उपलब्ध है।'
      },
      {
        question: 'क्या सभी राज्यों में कृषि यंत्र सब्सिडी agrimachinery.nic.in से ही मिलती है?',
        answer: 'कुछ राज्य इसी केंद्रीय पोर्टल पर रजिस्ट्रेशन लेते हैं जबकि कई राज्य अपने राज्य कृषि DBT पोर्टल (जैसे राज किसान साथी, यूपी कृषि पोर्टल आदि) का उपयोग करते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'PMFBY आधिकारिक फसल बीमा पोर्टल',
        url: 'https://pmfby.gov.in/',
        platformType: 'government',
        note: 'फसल बीमा आवेदन, प्रीमियम कैलकुलेटर व क्लेम स्टेटस के लिए।'
      },
      {
        label: 'SMAM कृषि यंत्र आधिकारिक पोर्टल',
        url: 'https://agrimachinery.nic.in/',
        platformType: 'government',
        note: 'कृषि मशीनीकरण उप-मिशन (SMAM) की आधिकारिक वेबसाइट।'
      }
    ],
    relatedSlugs: [
      'pm-kisan-samman-nidhi-status-ekyc',
      'farmer-registry-agristack-farmer-id'
    ]
  },
  {
    slug: 'nsp-scholarship-otr-registration-status',
    categoryId: 'sarkari-kaam',
    subGroupId: 'D',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'NSP Scholarship: OTR रजिस्ट्रेशन, छात्रवृत्ति आवेदन व PFMS पेमेंट स्टेटस गाइड',
    seoTitle: 'NSP Scholarship OTR Registration, Apply Online & PFMS Status Check | SAINIWALAA',
    seoDescription:
      'scholarships.gov.in पर National Scholarship Portal (NSP) OTR Registration कैसे करें? स्कूल-कॉलेज छात्रवृत्ति फॉर्म, बायोमेट्रिक नियम और PFMS भुगतान जांच गाइड।',
    keywords: [
      'NSP Scholarship OTR Registration',
      'scholarships.gov.in Login',
      'PFMS Scholarship Status Check',
      'National Scholarship Portal India',
      'छात्रवृत्ति ऑनलाइन आवेदन'
    ],
    image: '/blog/sarkari-group-d.svg',
    imageAlt: 'National Scholarship Portal NSP OTR पंजीकरण और PFMS पेमेंट ट्रैकिंग गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'आर्थिक रूप से कमजोर, अल्पसंख्यक, दिव्यांग, अनुसूचित जाति/जनजाति और मेधावी छात्रों को पढ़ाई जारी रखने में मदद करने के लिए भारत सरकार National Scholarship Portal (NSP) संचालित करती है। अब NSP पर आवेदन के लिए One Time Registration (OTR) अनिवार्य है।',
    whatIsIt:
      'NSP (scholarships.gov.in) केंद्र सरकार के विभिन्न मंत्रालयों व राज्यों की Pre-Matric, Post-Matric और Merit-cum-Means छात्रवृत्तियों के आवेदन, संस्थान सत्यापन और DBT भुगतान का एकीकृत राष्ट्रीय पोर्टल है।',
    whoCanUse: [
      'कक्षा 1 से लेकर उच्च शिक्षा, डिप्लोमा व शोध स्तर तक के पात्र भारतीय छात्र।',
      'पिछले वर्ष के छात्रवृत्ति लाभार्थी जो Renewal आवेदन करना चाहते हैं।'
    ],
    eligibility: [
      'प्रत्येक छात्रवृत्ति योजना के लिए पारिवारिक आय सीमा, पिछली कक्षा में न्यूनतम अंक प्रतिशत और पाठ्यक्रम शर्तें अलग होती हैं—आवेदन से पहले पोर्टल पर Scheme Guidelines अवश्य पढ़ें।',
      'छात्र का संस्थान AISHE/UDISE+ कोड के साथ NSP पर सक्रिय होना चाहिए।'
    ],
    requiredDocuments: [
      'आधार कार्ड (OTR व Face Authentication के लिए)',
      'आधार-सीडेड (NPCI DBT Active) बैंक खाता विवरण',
      'आय प्रमाण-पत्र, जाति/निवास प्रमाण-पत्र (योजना अनुसार), पिछली परीक्षा की अंकतालिका और बोनाफाइड प्रमाण-पत्र'
    ],
    sections: [
      {
        heading: 'NSP OTR Registration और छात्रवृत्ति फॉर्म भरने की प्रक्रिया',
        paragraphs: [
          'छात्र नीचे दिए गए स्टेप्स से पहले अपना 14-अंकीय OTR प्राप्त करें और फिर योजना के लिए आवेदन करें:'
        ],
        steps: [
          'आधिकारिक पोर्टल scholarships.gov.in पर जाएँ और "Students" > "Apply for One Time Registration (OTR)" चुनें।',
          'मोबाइल नंबर और OTP डालकर आधार e-KYC पूरा करें; इसके बाद अधिकृत NSP OTR मोबाइल ऐप से Face Authentication कर स्थायी OTR नंबर जनरेट करें।',
          'OTR नंबर और पासवर्ड से लॉगिन कर "Apply for Scholarship" पर क्लिक करें।',
          'अपनी शैक्षिक, आय और बैंक जानकारी भरकर अपनी पात्रता के अनुसार उपलब्ध योजना चुनें व आवश्यक दस्तावेज़ अपलोड करें।',
          'फॉर्म लॉक (Final Submit) करने के बाद उसका प्रिंटआउट और दस्तावेज़ अपने स्कूल/कॉलेज के नोडल अधिकारी के पास सत्यापन हेतु जमा करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'scholarships.gov.in पर अपने OTR ID से लॉगिन करके संस्थान व जिला/मंत्रालय स्तर पर सत्यापन स्थिति देखें।',
      'भुगतान की स्थिति जानने के लिए pfms.nic.in पर "Track NSP Payments" या DBT Status Tracker विकल्प में NSP Application ID दर्ज करें।'
    ],
    feesAndDeadlines:
      'NSP OTR पंजीकरण और छात्रवृत्ति आवेदन पूरी तरह निशुल्क (₹0) है। प्रत्येक मंत्रालय की आवेदन खोलने व बंद करने की तिथियाँ शैक्षणिक सत्र के अनुसार हर साल scholarships.gov.in पर प्रकाशित की जाती हैं।',
    tips: [
      'आवेदन करने से पहले myAadhaar पर अपनी NPCI Bank Seeding Status अवश्य चेक करें क्योंकि पेमेंट केवल आधार-सीडेड खाते में आता है।',
      'एक शैक्षणिक वर्ष में एक छात्र केवल एक ही केंद्र/राज्य छात्रवृत्ति लेने का पात्र होता है (योजना नियमों के अधीन)।'
    ],
    faqs: [
      {
        question: 'OTR नंबर क्या हर साल नया बनाना पड़ता है?',
        answer: 'नहीं, OTR (One Time Registration) छात्र के पूरे शैक्षणिक करियर के लिए एक ही बार बनता है और उसी से अगले वर्षों के Renewal भी होते हैं।'
      },
      {
        question: 'संस्थान द्वारा वेरिफिकेशन न होने पर पैसा मिलेगा क्या?',
        answer: 'नहीं, स्कूल/कॉलेज के नोडल अधिकारी और संबंधित राज्य/मंत्रालय स्तर से ऑनलाइन वेरिफिकेशन के बिना छात्रवृत्ति राशि जारी नहीं होती।'
      },
      {
        question: 'क्या राज्य सरकार की सभी छात्रवृत्तियाँ भी NSP पर होती हैं?',
        answer: 'कुछ राज्य NSP का उपयोग करते हैं जबकि कई राज्य (जैसे राजस्थान SSO, UP Scholarship, डिजिटल गुजरात) अपने अलग राज्य पोर्टल चलाते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'National Scholarship Portal (NSP आधिकारिक)',
        url: 'https://scholarships.gov.in/',
        platformType: 'government',
        note: 'OTR पंजीकरण, छात्रवृत्ति आवेदन और ताज़ा अंतिम तिथियों के लिए।'
      },
      {
        label: 'PFMS Track NSP Payments',
        url: 'https://pfms.nic.in/',
        platformType: 'government',
        note: 'छात्रवृत्ति पेमेंट और DBT स्टेटस जांचने के लिए।'
      }
    ],
    relatedSlugs: [
      'aicte-saraswati-pm-vidya-lakshmi-inspire',
      'aadhaar-bank-linking-npci-status-check',
      'apaar-id-card-abc-id-kaise-banaye'
    ]
  },
  {
    slug: 'aicte-saraswati-pm-vidya-lakshmi-inspire',
    categoryId: 'sarkari-kaam',
    subGroupId: 'D',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'AICTE सरस्वती, PM विद्या लक्ष्मी एजुकेशन लोन व DST INSPIRE छात्रवृत्ति गाइड',
    seoTitle: 'AICTE Saraswati Scholarship, PM Vidya Lakshmi & DST INSPIRE Guide | SAINIWALAA',
    seoDescription:
      'उच्च शिक्षा और विज्ञान छात्राओं के लिए AICTE सरस्वती, PM Vidya Lakshmi पोर्टल (pmvidyalaxmi.co.in) व DST INSPIRE Scholarship (online-inspire.gov.in) की आधिकारिक जानकारी।',
    keywords: [
      'AICTE Saraswati Scholarship',
      'PM Vidya Lakshmi Education Loan',
      'DST INSPIRE Scholarship Portal',
      'online-inspire.gov.in Apply',
      'उच्च शिक्षा छात्रवृत्ति और लोन'
    ],
    image: '/blog/sarkari-group-d.svg',
    imageAlt: 'AICTE सरस्वती, PM Vidya Lakshmi और DST INSPIRE उच्च शिक्षा पोर्टल्स',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'कॉलेज, तकनीकी शिक्षा, मैनेजमेंट और विज्ञान में आगे की पढ़ाई करने वाले छात्रों के लिए केंद्र सरकार द्वारा कई विशेष छात्रवृत्ति व शिक्षा ऋण पोर्टल चलाए जाते हैं। इनमें AICTE सरस्वती योजना, PM Vidya Lakshmi और DST INSPIRE प्रमुख हैं।',
    whatIsIt:
      'ये तीन अलग-अलग आधिकारिक पोर्टल हैं: (1) AICTE सरस्वती छात्राओं के तकनीकी/प्रबंधन अध्ययन हेतु, (2) PM Vidya Lakshmi मेधावी छात्रों को विभिन्न बैंकों से आसान एजुकेशन लोन व ब्याज सब्सिडी दिलाने हेतु, और (3) DST INSPIRE विज्ञान व शोध छात्रों की छात्रवृत्ति के लिए है।',
    whoCanUse: [
      'AICTE अनुमोदित संस्थानों में BBA/BCA/BMS आदि पढ़ने वाली पात्र छात्राएँ (AICTE Saraswati)।',
      'उच्च शिक्षा के लिए बैंकों से बिना जमानत/सुगम एजुकेशन लोन चाहने वाले छात्र (PM Vidya Lakshmi)।',
      'विज्ञान वर्ग के मेधावी छात्र (स्कूल अवार्ड व SHE कॉलेज छात्रवृत्ति के लिए DST INSPIRE)।'
    ],
    eligibility: [
      'तीनों योजनाओं की शैक्षिक योग्यता, कॉलेज रैंकिंग/NIRF/AICTE मान्यता और पारिवारिक आय सीमाएँ अलग हैं। आवेदन से पहले संबंधित आधिकारिक पोर्टल की ताज़ा Eligibility Notification अवश्य पढ़ें।',
      'निजी CSR छात्रवृत्तियों (जैसे HDFC Parivartan या Tata Capital Pankh) को सरकारी योजना न समझें; वे निजी कॉरपोरेट कार्यक्रम हैं जिनकी स्वतंत्र पुष्टि अलग से करनी होती है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और पैन कार्ड (लोन/छात्रवृत्ति अनुसार)',
      '10वीं, 12वीं की अंकतालिका और कॉलेज प्रवेश/फीस रसीद',
      'माता-पिता का आय प्रमाण-पत्र (योजना शर्त अनुसार) व बैंक पासबुक'
    ],
    sections: [
      {
        heading: 'तीनों आधिकारिक पोर्टल पर आवेदन कैसे करें?',
        paragraphs: [
          'अपनी आवश्यकता अनुसार सही आधिकारिक पोर्टल चुनकर ऑनलाइन आवेदन प्रक्रिया पूरी करें:'
        ],
        steps: [
          'AICTE सरस्वती छात्रवृत्ति के लिए sarswati.aicte.gov.in खोलें, आधिकारिक दिशा-निर्देश पढ़कर छात्रा पंजीकरण व संस्थान सत्यापन पूरा करें।',
          'PM विद्या लक्ष्मी (एजुकेशन लोन) के लिए pmvidyalaxmi.co.in पर छात्र पंजीकरण करें, Common Education Loan Application Form (CELAF) भरें और पसंदीदा बैंक चुनें।',
          'DST INSPIRE के लिए online-inspire.gov.in पर लॉगिन कर INSPIRE-SHE या फेलोशिप विंडो खुलने पर आवश्यक दस्तावेज़ व Endorsement Form अपलोड करें।',
          'सबमिट करने के बाद Application Reference सुरक्षित रखें और संस्थान से समय पर ऑनलाइन स्वीकृति कराएँ।'
        ]
      }
    ],
    statusCheckSteps: [
      'sarswati.aicte.gov.in, pmvidyalaxmi.co.in या online-inspire.gov.in पर अपनी User ID/Email से लॉगिन करके डैशबोर्ड पर आवेदन व बैंक/संस्थान अनुमोदन स्थिति देखें।'
    ],
    feesAndDeadlines:
      'इन तीनों सरकारी पोर्टल्स पर ऑनलाइन आवेदन पूरी तरह निशुल्क (₹0) है। छात्रवृत्ति राशि (जैसे AICTE सरस्वती या INSPIRE) व आवेदन तिथियाँ हर वर्ष संबंधित विभाग के आधिकारिक सर्कुलर द्वारा घोषित की जाती हैं—सटीक राशि व अंतिम तिथि आधिकारिक वेबसाइट पर ही देखें।',
    tips: [
      'एजुकेशन लोन लेते समय PM Vidya Lakshmi पोर्टल के अंतर्गत ब्याज सब्सिडी (Interest Subvention) पात्रता शर्तों की जांच जरूर करें।',
      'निजी छात्रवृत्ति वेबसाइटों पर कभी भी प्रोसेसिंग फीस या कमीशन न दें।'
    ],
    faqs: [
      {
        question: 'क्या PM Vidya Lakshmi पोर्टल से लोन सीधा सरकार देती है?',
        answer: 'नहीं, यह पोर्टल कई सार्वजनिक और निजी बैंकों से जुड़ा एकल मंच है; लोन की मंजूरी व शर्तें संबंधित बैंक द्वारा तय होती हैं, जबकि पात्र छात्रों को सरकारी ब्याज सब्सिडी योजना का लाभ मिल सकता है।'
      },
      {
        question: 'क्या INSPIRE Scholarship हर साल रिन्यू करानी होती है?',
        answer: 'जी हाँ, प्रत्येक वर्ष परीक्षा परिणाम व संस्थान के प्रदर्शन प्रमाण-पत्र पोर्टल पर अपलोड करने पर आगे की किस्त जारी होती है।'
      },
      {
        question: 'क्या राज्य बेरोजगारी भत्ता या निजी CSR स्कॉलरशिप भी इन्हीं पोर्टल्स पर आती हैं?',
        answer: 'नहीं, राज्य बेरोजगारी भत्ता और कॉरपोरेट CSR स्कॉलरशिप अलग-अलग पोर्टल्स पर होती हैं—उनका उपयोग आधिकारिक पुष्टि के बाद ही करें।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'AICTE सरस्वती छात्रवृत्ति पोर्टल',
        url: 'https://sarswati.aicte.gov.in/',
        platformType: 'government',
        note: 'AICTE छात्रा छात्रवृत्ति योजना की आधिकारिक वेबसाइट।'
      },
      {
        label: 'PM Vidya Lakshmi आधिकारिक पोर्टल',
        url: 'https://pmvidyalaxmi.co.in/',
        platformType: 'government',
        note: 'शिक्षा ऋण और ब्याज सब्सिडी आवेदन के लिए आधिकारिक पोर्टल।'
      },
      {
        label: 'DST INSPIRE आधिकारिक पोर्टल',
        url: 'https://www.online-inspire.gov.in/',
        platformType: 'government',
        note: 'विज्ञान व तकनीक विभाग (DST) INSPIRE छात्रवृत्ति व फेलोशिप पोर्टल।'
      }
    ],
    relatedSlugs: [
      'nsp-scholarship-otr-registration-status',
      'pm-internship-jansamarth-mudra-portal',
      'free-online-courses-digital-skills-india'
    ]
  }
];

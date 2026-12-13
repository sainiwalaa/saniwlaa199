import { BlogArticle } from '../../types/blog';

const COMMON_SAFETY_PRECAUTIONS = [
  'SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है—हमारा किसी सरकारी पोर्टल, परिवहन कार्यालय, EPFO या राज्य राजस्व विभाग से कोई आधिकारिक संबंध नहीं है।',
  'अपना आधार नंबर, OTP, UAN पासवर्ड, वाहन चेसिस नंबर या बैंक खाता विवरण कभी भी SAINIWALAA Deals या किसी संदिग्ध वेबसाइट पर दर्ज न करें।',
  'किसी भी चालान भुगतान, KYC अपडेट या प्रमाण-पत्र आवेदन से पहले हमेशा ब्राउज़र में आधिकारिक .gov.in / .nic.in डोमेन की पुष्टि करें।'
];

export const SARKARI_ARTICLES_GL: BlogArticle[] = [
  {
    slug: 'myscheme-india-utility-bills-guide',
    categoryId: 'sarkari-kaam',
    subGroupId: 'G',
    schemeScope: 'mixed',
    popularSarkari: false,
    title: 'MyScheme पोर्टल से सरकारी योजनाओं की पात्रता खोज और बिजली सेवाओं की गाइड',
    seoTitle: 'MyScheme India Portal: Find Eligible Govt Schemes & Electricity Subsidy Guide | SAINIWALAA',
    seoDescription:
      'myscheme.gov.in पर अपनी उम्र, आय और राज्य के अनुसार सभी केंद्र व राज्य सरकारी योजनाएं कैसे खोजें? बिजली बिल राहत व सोलर सब्सिडी से जुड़ी सही जानकारी पढ़ें।',
    keywords: [
      'MyScheme India Portal',
      'myscheme.gov.in Scheme Finder',
      'Govt Schemes Eligibility Check',
      'Electricity Bill Subsidy Portal Info',
      'सरकारी योजना कैसे खोजें'
    ],
    image: '/blog/sarkari-group-g.svg',
    imageAlt: 'MyScheme भारत सरकार योजना खोज पोर्टल व बिजली सब्सिडी मार्गदर्शन',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'भारत में केंद्र और राज्य सरकारों की सैकड़ों जनकल्याणकारी योजनाएँ चलती हैं, लेकिन कई नागरिकों को पता ही नहीं होता कि वे किस योजना के पात्र हैं। भारत सरकार का MyScheme (myscheme.gov.in) पोर्टल कुछ ही सवालों के आधार पर आपके लिए उपयुक्त सभी सरकारी योजनाओं की सूची खोजकर देता है।',
    whatIsIt:
      'MyScheme भारत सरकार के इलेक्ट्रॉनिक्स और सूचना प्रौद्योगिकी मंत्रालय (NeGD) द्वारा विकसित आधिकारिक नेशनल स्कीम डिस्कवरी प्लेटफॉर्म है, जहाँ शिक्षा, कृषि, आवास, बिजली, स्वास्थ्य और रोजगार से जुड़ी योजनाओं की सत्यापित शर्तें व आधिकारिक आवेदन लिंक एक जगह मिलते हैं।',
    whoCanUse: [
      'भारत का कोई भी नागरिक, छात्र, किसान, महिला, वरिष्ठ नागरिक या उद्यमी।',
      'वे लोग जो किसी भी सरकारी योजना का नाम, पात्रता और आधिकारिक आवेदन लिंक खोजना चाहते हैं।'
    ],
    eligibility: [
      'MyScheme एक खोज और मार्गदर्शन पोर्टल है—पात्रता आपकी आयु, राज्य, लिंग, श्रेणी, व्यवसाय और पारिवारिक आय डालने पर संबंधित योजना के नियमों के अनुसार दिखाई जाती है।',
      'नोट: बिजली बिल राहत/छूट कैलकुलेटर व स्मार्ट मीटर नियम प्रत्येक राज्य की अलग DISCOM कंपनी द्वारा तय होते हैं; राष्ट्रीय सोलर सब्सिडी के लिए pmsuryaghar.gov.in उपयोग करें।'
    ],
    requiredDocuments: [
      'खोजने के लिए किसी दस्तावेज़ की आवश्यकता नहीं होती',
      'संबंधित योजना में आवेदन करने पर आधार, आय/निवास प्रमाण-पत्र या बिजली कनेक्शन विवरण (योजना अनुसार)'
    ],
    sections: [
      {
        heading: 'MyScheme पोर्टल से अपनी पात्र सरकारी योजनाएँ खोजने के स्टेप्स',
        paragraphs: [
          'नीचे दिए गए आसान चरणों से आप 2 मिनट में अपने लिए सही सरकारी योजनाएँ व उनके आधिकारिक लिंक प्राप्त कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल myscheme.gov.in खोलें (हिंदी या अंग्रेजी भाषा चुन सकते हैं)।',
          'होमपेज पर "Find Schemes For You" बटन पर क्लिक करें।',
          'अपना राज्य, लिंग, आयु, सामाजिक श्रेणी, विद्यार्थी/रोजगार स्थिति और पारिवारिक आय जैसी सामान्य जानकारी चुनें।',
          'सबमिट करते ही आपकी प्रोफाइल से मेल खाने वाली सभी केंद्र व राज्य योजनाएँ श्रेणीवार दिख जाएँगी।',
          'किसी भी योजना पर क्लिक कर उसके लाभ, दस्तावेज़ और "Application Process" में दिए आधिकारिक लिंक से आवेदन करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'MyScheme जानकारी व पात्रता दिखाता है; किसी योजना में आवेदन के बाद उसका स्टेटस उसी योजना के आधिकारिक .gov.in पोर्टल (जिसका लिंक MyScheme पर दिया जाता है) पर देखा जाता है।'
    ],
    feesAndDeadlines:
      'MyScheme पोर्टल का उपयोग पूरी तरह निशुल्क (₹0) है। योजनाओं के लाभ, अंतिम तिथियाँ व राज्यवार बिजली छूट नियम संबंधित विभाग की मूल अधिसूचना के अनुसार समय पर बदलते रहते हैं।',
    tips: [
      'सोशल मीडिया पर वायरल "नया बिजली बिल माफी कैलकुलेटर" जैसे अपुष्ट लिंक पर भरोसा न करें—केवल अपने राज्य की आधिकारिक बिजली कंपनी (DISCOM) वेबसाइट देखें।',
      'MyScheme पर किसी भी योजना के आधिकारिक FAQ पढ़ना भ्रम से बचाता है।'
    ],
    faqs: [
      {
        question: 'क्या MyScheme पोर्टल पर सीधे सभी योजनाओं के फॉर्म भरे जा सकते हैं?',
        answer: 'कुछ योजनाएँ मेरी पहचान (MeriPehchaan) से लिंक होती हैं, जबकि अधिकतर योजनाओं में MyScheme आपको पात्रता बताकर सीधे उस योजना के मूल .gov.in आवेदन पोर्टल पर भेजता है।'
      },
      {
        question: 'क्या इसमें राज्य सरकार की योजनाएँ भी दिखती हैं?',
        answer: 'हाँ, पोर्टल में राज्यों का चयन करके कई प्रमुख राज्य स्तरीय योजनाएँ भी खोजी जा सकती हैं।'
      },
      {
        question: 'बिजली बिल कम करने के लिए कौन सी राष्ट्रीय योजना सबसे उपयोगी है?',
        answer: 'घरेलू बिजली उपभोक्ता छत पर सोलर लगाने के लिए PM Surya Ghar (pmsuryaghar.gov.in) पर ₹78,000 तक की सब्सिडी की पात्रता देख सकते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'MyScheme आधिकारिक राष्ट्रीय पोर्टल',
        url: 'https://www.myscheme.gov.in/',
        platformType: 'government',
        note: 'अपनी पात्रता के अनुसार केंद्र और राज्य सरकार की योजनाएँ खोजने के लिए।'
      },
      {
        label: 'PM Surya Ghar पोर्टल',
        url: 'https://pmsuryaghar.gov.in/',
        platformType: 'government',
        note: 'रूफटॉप सोलर सब्सिडी और बिजली कनेक्शन आवेदन के लिए।'
      }
    ],
    relatedSlugs: [
      'pm-surya-ghar-muft-bijli-yojana',
      'jan-aadhaar-emitra-umang-portal-guide'
    ]
  },
  {
    slug: 'parivahan-driving-licence-rc-echallan',
    categoryId: 'sarkari-kaam',
    subGroupId: 'H',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'Parivahan Sewa: ड्राइविंग लाइसेंस (Sarathi), वाहन RC व ई-चालान ऑनलाइन गाइड',
    seoTitle: 'Parivahan Sewa: Driving Licence Apply, Vehicle RC & e-Challan Status | SAINIWALAA',
    seoDescription:
      'parivahan.gov.in से Learner व Driving Licence (Sarathi), Vehicle RC विवरण (Vahan) और ऑनलाइन Traffic e-Challan चेक व भुगतान की संपूर्ण हिंदी गाइड।',
    keywords: [
      'Parivahan Sewa Driving Licence',
      'Sarathi Parivahan Apply Online',
      'Vehicle RC Status Vahan',
      'e-Challan Online Check Parivahan',
      'ड्राइविंग लाइसेंस और चालान'
    ],
    image: '/blog/sarkari-group-h.svg',
    imageAlt: 'Parivahan Sewa Sarathi ड्राइविंग लाइसेंस और e-Challan ऑनलाइन पोर्टल',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'नया लर्निंग या पक्का ड्राइविंग लाइसेंस बनवाना हो, गाड़ी की RC व फिटनेस जांचनी हो या ट्रैफिक e-Challan की स्थिति देखनी हो—सड़क परिवहन और राजमार्ग मंत्रालय (MoRTH) का आधिकारिक Parivahan Sewa पोर्टल इन सभी सेवाओं को एक मंच पर उपलब्ध कराता है।',
    whatIsIt:
      'Parivahan Sewa (parivahan.gov.in) दो मुख्य डिजिटल प्रणालियों से जुड़ा है: Sarathi (ड्राइविंग लाइसेंस सेवाएँ) और Vahan (वाहन पंजीकरण व RC सेवाएँ), साथ ही ट्रैफिक नियमों के लिए आधिकारिक e-Challan पोर्टल भी इसी से संचालित होता है।',
    whoCanUse: [
      '18 वर्ष+ के नागरिक (गियरलेस 50cc तक 16+ अभिभावक सहमति से) जो ड्राइविंग लाइसेंस बनवाना या नवीनीकरण करना चाहते हैं।',
      'वाहन मालिक जो अपनी गाड़ी का RC स्टेटस, बीमा, PUC या ट्रैफिक चालान जांचना चाहते हैं।'
    ],
    eligibility: [
      'पक्के ड्राइविंग लाइसेंस (DL) से पहले वैध Learner Licence (LL) होना आवश्यक है (आधार e-KYC से कई राज्यों में LL टेस्ट घर से ऑनलाइन भी उपलब्ध है)।',
      'वाहन के RC या चालान जांचने के लिए सही पंजीकरण संख्या व चेसिस/इंजन नंबर के अंतिम 5 अंक आवश्यक हैं।'
    ],
    requiredDocuments: [
      'आधार कार्ड (आधार आधारित कॉन्टैक्टलेस सेवाओं के लिए मोबाइल नंबर लिंक जरूरी)',
      'आयु व पते का प्रमाण, पासपोर्ट साइज फोटो और मेडिकल सर्टिफिकेट Form 1A (40 वर्ष+ या कमर्शियल लाइसेंस के लिए)',
      'वाहन संबंधित सेवाओं हेतु RC नंबर, चेसिस नंबर और चालान नंबर'
    ],
    sections: [
      {
        heading: 'Parivahan पर Driving Licence आवेदन व e-Challan जांच की प्रक्रिया',
        paragraphs: [
          'नीचे दिए गए आधिकारिक स्टेप्स से आप दलालों के बिना अपना आवेदन शुरू कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल parivahan.gov.in पर जाएँ।',
          'लाइसेंस के लिए "Online Services > Driving Licence Related Services (Sarathi)" चुनें, अपना राज्य चुनें और "Apply for Learner Licence" पर क्लिक करें।',
          'Aadhaar Authentication से फॉर्म भरें, फोटो/हस्ताक्षर अपलोड कर शुल्क जमा करें व ऑनलाइन LL टेस्ट या RTO स्लॉट बुक करें।',
          'वाहन RC जानकारी या मोबाइल अपडेट के लिए "Vehicle Related Services (Vahan)" चुनें।',
          'ट्रैफिक चालान देखने के लिए echallan.parivahan.nic.in पर जाएँ और चालान नंबर, गाड़ी नंबर (चेसिस/इंजन अंतिम 5 अंक सहित) या DL नंबर डालकर Get Detail पर क्लिक करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'Sarathi डैशबोर्ड पर "Application Status" विकल्प में Application Number व जन्म तिथि डालकर DL प्रिंट व डिस्पैच स्थिति देखें।',
      'चालान रसीद और पेंडिंग चालान स्टेटस echallan.parivahan.nic.in पर तुरंत सत्यापित किया जा सकता है।'
    ],
    feesAndDeadlines:
      'ड्राइविंग लाइसेंस (LL/DL), नवीनीकरण और वाहन सेवाओं का शुल्क केंद्रीय मोटर वाहन नियम (CMVR) व राज्य RTO शुल्कों के अनुसार लागू होता है (राज्यानुसार मामूली अंतर संभव है—सटीक फीस Sarathi भुगतान स्क्रीन पर दिखती है)। फर्जी APK लिंक से चालान कभी न भरें।',
    tips: [
      'WhatsApp पर आने वाली किसी भी "eChallan.apk" फाइल को कभी डाउनलोड न करें—यह बैंकिंग फ्रॉड का तरीका है; केवल echallan.parivahan.nic.in ही इस्तेमाल करें।',
      'वैध Driving Licence और Vehicle RC को DigiLocker या mParivahan ऐप में रखने पर पुलिस जांच में वे कानूनी रूप से मान्य होते हैं।'
    ],
    faqs: [
      {
        question: 'क्या लर्निंग लाइसेंस के लिए अब RTO जाना जरूरी है?',
        answer: 'कई राज्यों में आधार e-KYC के माध्यम से कॉन्टैक्टलेस फेसलेस ऑनलाइन LL टेस्ट घर बैठे दिया जा सकता है; अपने राज्य के Sarathi पोर्टल पर उपलब्ध विकल्प देखें।'
      },
      {
        question: 'e-Challan गलत कट गया हो तो शिकायत कहाँ करें?',
        answer: 'echallan.parivahan.nic.in के Grievance पोर्टल पर सबूत के साथ ऑनलाइन आपत्ति दर्ज की जा सकती है या वर्चुअल कोर्ट नोटिस का पालन कर सकते हैं।'
      },
      {
        question: 'वाहन मालिक ऑनलाइन RC और ड्राइविंग लाइसेंस कहाँ से सेव रखें?',
        answer: 'आप आधिकारिक DigiLocker या NextGen mParivahan ऐप में अपना वर्चुअल DL और RC सुरक्षित रख सकते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Parivahan Sewa आधिकारिक पोर्टल (MoRTH)',
        url: 'https://parivahan.gov.in/',
        platformType: 'government',
        note: 'Sarathi (DL) और Vahan (RC) की सभी ऑनलाइन सेवाओं का मुख्य प्रवेश द्वार।'
      },
      {
        label: 'Traffic e-Challan आधिकारिक पोर्टल',
        url: 'https://echallan.parivahan.nic.in/',
        platformType: 'government',
        note: 'ट्रैफिक चालान जांचने, रसीद डाउनलोड व ऑनलाइन भुगतान के लिए।'
      }
    ],
    relatedSlugs: [
      'digilocker-se-document-download',
      'aadhaar-card-online-services-update-download'
    ]
  },
  {
    slug: 'sanchar-saathi-sim-check-lost-phone-block',
    categoryId: 'sarkari-kaam',
    subGroupId: 'I',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'Sanchar Saathi पोर्टल: अपने नाम पर SIM Check (TAFCOP) व चोरी मोबाइल ब्लॉक (CEIR) गाइड',
    seoTitle: 'Sanchar Saathi Portal: Check SIM on Aadhaar (TAFCOP) & Block Lost Phone (CEIR) | SAINIWALAA',
    seoDescription:
      'sancharsaathi.gov.in से अपने आधार पर चल रहे अनजान सिम कार्ड (TAFCOP) कैसे जांचें और बंद कराएं? गुम या चोरी मोबाइल IMEI ब्लॉक (CEIR) व Chakshu फ्रॉड रिपोर्ट की पूरी हिंदी गाइड।',
    keywords: [
      'Sanchar Saathi Portal',
      'sancharsaathi.gov.in TAFCOP',
      'Check SIM on My Aadhaar',
      'CEIR Lost Phone Block IMEI',
      'संचार साथी सिम कार्ड जांच'
    ],
    image: '/blog/sarkari-group-i.svg',
    imageAlt: 'संचार साथी DoT पोर्टल पर TAFCOP सिम जांच और CEIR मोबाइल ब्लॉक गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'आजकल कई बार किसी व्यक्ति के पहचान पत्र पर उसकी जानकारी के बिना फर्जी मोबाइल सिम चल रहे होते हैं या मोबाइल फोन गुम/चोरी हो जाता है। दूरसंचार विभाग (DoT), भारत सरकार का Sanchar Saathi पोर्टल नागरिकों को अपनी मोबाइल पहचान सुरक्षित रखने की सीधी ताकत देता है।',
    whatIsIt:
      'Sanchar Saathi (sancharsaathi.gov.in) दूरसंचार विभाग का नागरिक सुरक्षा प्लेटफॉर्म है, जिस पर TAFCOP (अपने नाम पर चल रहे सिम कनेक्शन जांचना), CEIR (गुम/चोरी फोन का IMEI ब्लॉक व अनब्लॉक करना) और Chakshu (संदिग्ध फ्रॉड कॉल/SMS रिपोर्ट) जैसी सेवाएँ मिलती हैं।',
    whoCanUse: [
      'कोई भी भारतीय मोबाइल उपभोक्ता जो जांचना चाहता है कि उसके नाम/आधार पर कितने सिम सक्रिय हैं।',
      'वे नागरिक जिनका स्मार्टफोन खो गया या चोरी हो गया है (IMEI ब्लॉक करवाने के लिए)।'
    ],
    eligibility: [
      'TAFCOP जांच के लिए वर्तमान में उपयोग हो रहा भारतीय मोबाइल नंबर आवश्यक है।',
      'CEIR फोन ब्लॉक करने के लिए मोबाइल का IMEI नंबर, खरीद बिल और पुलिस शिकायत/FIR कॉपी जरूरी होती है।'
    ],
    requiredDocuments: [
      'सिम जांच (TAFCOP): सक्रिय मोबाइल नंबर (OTP सत्यापन के लिए)',
      'फोन ब्लॉक (CEIR): 15-अंकीय IMEI नंबर, खोए हुए नंबर की जानकारी, पुलिस FIR/रिपोर्ट कॉपी, पहचान पत्र और वैकल्पिक OTP नंबर'
    ],
    sections: [
      {
        heading: '1. अपने नाम पर कितने सिम चल रहे हैं कैसे जांचें (TAFCOP)?',
        paragraphs: [
          'नीचे दिए गए आसान स्टेप्स से अनजान नंबर तुरंत रिपोर्ट कर सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल sancharsaathi.gov.in पर जाएँ और "Citizen Centric Services" में "Know Mobile Connections in Your Name (TAFCOP)" चुनें।',
          'अपना 10-अंकीय मोबाइल नंबर और Captcha दर्ज कर OTP से लॉगिन करें।',
          'स्क्रीन पर आपके दस्तावेज़ से जुड़े सभी मोबाइल नंबरों की सूची दिखेगी।',
          'यदि कोई नंबर आपका नहीं है तो "Not My Number" या जरूरत न होने पर "Not Required" चुनकर Report करें और Request ID सेव रखें।'
        ]
      },
      {
        heading: '2. गुम या चोरी हुआ मोबाइल ब्लॉक कैसे करें (CEIR)?',
        paragraphs: [
          'फोन खोने पर पहले अपने टेलिकॉम ऑपरेटर से डुप्लीकेट सिम और नजदीकी पुलिस थाने/ऑनलाइन पुलिस पोर्टल पर गुमशुदगी रिपोर्ट दर्ज कराएँ। फिर Sanchar Saathi पर "Block Stolen/Lost Mobile (CEIR)" खोलकर IMEI, पुलिस शिकायत संख्या व बिल अपलोड कर सबमिट करें—इससे फोन सभी भारतीय नेटवर्क पर ब्लॉक हो जाएगा।'
        ]
      }
    ],
    statusCheckSteps: [
      'TAFCOP में लॉगिन कर "Track Request" में अपना Request ID डालकर सिम बंद होने की स्थिति जांचें।',
      'CEIR पेज पर "Check Request Status" से अपने Request ID द्वारा IMEI ब्लॉक या मिल जाने पर Unblock करने का विकल्प उपयोग करें।'
    ],
    feesAndDeadlines:
      'Sanchar Saathi पोर्टल की सभी सेवाएँ (TAFCOP, CEIR, KYM, Chakshu) भारत सरकार द्वारा पूरी तरह निशुल्क (₹0) हैं। फोन चोरी होते ही तुरंत FIR व CEIR ब्लॉक कराना सुरक्षित रहता है।',
    tips: [
      'अपने मोबाइल बॉक्स और बिल पर लिखा 15-अंकीय IMEI नंबर हमेशा सुरक्षित जगह नोट करके रखें (*#06# डायल करके भी देखा जा सकता है)।',
      'अगर खोया हुआ फोन मिल जाए, तो उसी CEIR Request ID से पोर्टल पर Unblock करने का अनुरोध कर सकते हैं।'
    ],
    faqs: [
      {
        question: 'क्या TAFCOP से अनजान सिम रिपोर्ट करते ही तुरंत बंद हो जाता है?',
        answer: 'रिपोर्ट सबमिट होने के बाद दूरसंचार ऑपरेटर पुनः सत्यापन (Re-verification) करते हैं और अवैध या अमान्य पाए जाने पर कनेक्शन बंद कर दिया जाता है।'
      },
      {
        question: 'Chakshu सेवा क्या काम आती है?',
        answer: 'Sanchar Saathi का Chakshu विकल्प बैंक/KYC फ्रॉड के नाम पर आने वाले संदिग्ध कॉल, SMS या WhatsApp संदेशों की रिपोर्ट करने के लिए है।'
      },
      {
        question: 'नया सेकंड-हैंड फोन खरीदने से पहले क्या जांचा जा सकता है?',
        answer: 'पोर्टल के "Know Your Mobile (KYM)" से IMEI नंबर डालकर जांच सकते हैं कि फोन ब्लॉकलिस्टेड या चोरी का तो नहीं है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Sanchar Saathi आधिकारिक पोर्टल (DoT)',
        url: 'https://sancharsaathi.gov.in/',
        platformType: 'government',
        note: 'TAFCOP सिम जांच, CEIR फोन ब्लॉक और Chakshu फ्रॉड रिपोर्टिंग के लिए।'
      }
    ],
    relatedSlugs: [
      'aadhaar-card-online-services-update-download',
      'parivahan-driving-licence-rc-echallan'
    ]
  },
  {
    slug: 'epfo-pf-balance-uan-pension-nps-nsap',
    categoryId: 'sarkari-kaam',
    subGroupId: 'J',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'EPFO PF बैलेंस, UAN पासबुक, पेंशन (NSAP) और NPS रिटायरमेंट गाइड',
    seoTitle: 'EPFO PF Balance Check, UAN Activate, NSAP Pension & NPS Portal Guide | SAINIWALAA',
    seoDescription:
      'epfindia.gov.in से PF Passbook बैलेंस व UAN एक्टिवेट कैसे करें? साथ ही वृद्धावस्था/विधवा/दिव्यांग NSAP पेंशन (nsap.nic.in) व NPS (npscra.nsdl.co.in) की पूरी हिंदी गाइड।',
    keywords: [
      'EPFO PF Balance Check',
      'UAN Activate Member Home',
      'NSAP Old Age Pension List',
      'NPS Account Login NSDL',
      'पीएफ बैलेंस और पेंशन योजना'
    ],
    image: '/blog/sarkari-group-j.svg',
    imageAlt: 'EPFO PF बैलेंस, UAN पासबुक, NSAP और NPS पेंशन पोर्टल गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'नौकरीपेशा कर्मचारियों की भविष्य निधि (PF) के लिए EPFO, वृद्धजनों व जरूरतमंद परिवारों के सामाजिक सुरक्षा सहारे के लिए NSAP पेंशन और दीर्घकालिक रिटायरमेंट बचत के लिए NPS भारत के प्रमुख आधिकारिक तंत्र हैं।',
    whatIsIt:
      '(1) EPFO (epfindia.gov.in) संगठित क्षेत्र के कर्मचारियों के PF और EPS पेंशन खातों का प्रबंधन करता है। (2) NSAP (nsap.nic.in) वृद्धावस्था, विधवा व दिव्यांग राष्ट्रीय सामाजिक सहायता पेंशन पोर्टल है। (3) NPS (npscra.nsdl.co.in) PFRDA द्वारा विनियमित स्वैच्छिक व सरकारी रिटायरमेंट पेंशन प्रणाली है।',
    whoCanUse: [
      'नौकरी करने वाले कर्मचारी जिनके पास 12-अंकीय UAN (Universal Account Number) है।',
      'BPL / पात्र वरिष्ठ नागरिक, विधवा महिलाएँ व दिव्यांगजन (NSAP राज्य सामाजिक न्याय विभाग अनुसार) एवं NPS PRAN कार्डधारक।'
    ],
    eligibility: [
      'EPFO ऑनलाइन निकासी और KYC के लिए UAN सक्रिय (Activated) होना और आधार, पैन व बैंक खाते से सीडेड होना आवश्यक है।',
      'NSAP पेंशन की मासिक राशि व आवेदन प्रक्रिया प्रत्येक राज्य के सामाजिक न्याय विभाग पोर्टल के अनुसार तय होती है।'
    ],
    requiredDocuments: [
      'EPFO: UAN नंबर, आधार कार्ड, पैन व बैंक विवरण',
      'NSAP पेंशन: आधार, आयु/मृत्यु/दिव्यांग प्रमाण-पत्र, BPL/आय प्रमाण व बैंक खाता',
      'NPS: PRAN नंबर, आधार/पैन व सक्रिय मोबाइल नंबर'
    ],
    sections: [
      {
        heading: 'EPFO UAN सक्रिय करने व PF पासबुक/बैलेंस देखने की प्रक्रिया',
        paragraphs: [
          'आप घर बैठे EPFO के आधिकारिक सदस्य पोर्टल व पासबुक पोर्टल से अपना पूरा बैलेंस देख सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल epfindia.gov.in पर जाएँ और "Services > For Employees" खोलें।',
          'नया UAN सक्रिय करने के लिए "Member UAN / Online Service (OCS/OTCP)" में जाकर "Activate UAN" चुनें (आधार-लिंक्ड मोबाइल व OTP आवश्यक)।',
          'पासबुक बैलेंस देखने के लिए "Member Passbook" लिंक पर UAN, पासवर्ड और Captcha से लॉगिन करें (या UMANG ऐप में EPFO सेवा चुनें)।',
          'सामाजिक सुरक्षा पेंशन सूची व रिपोर्ट देखने के लिए nsap.nic.in और NPS कॉर्पस व e-PRAN के लिए npscra.nsdl.co.in का उपयोग करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'EPFO क्लेम स्थिति: Member e-Sewa पोर्टल पर "Online Services > Track Claim Status" या Member Passbook में देखें।',
      'NSAP पेंशन लाभार्थी रिपोर्ट nsap.nic.in > Reports या अपने राज्य के सामाजिक सुरक्षा पेंशन पोर्टल पर देखी जा सकती है।'
    ],
    feesAndDeadlines:
      'EPFO पासबुक, UAN सक्रियण व ऑनलाइन क्लेम आवेदन पूरी तरह निशुल्क (₹0) है। पेंशन व PF ब्याज दरें केंद्र सरकार द्वारा समय-समय पर घोषित की जाती हैं।',
    tips: [
      'नौकरी बदलने पर पिछला PF बैलेंस नए Member ID में "One Member - One EPF Account" के जरिए ऑनलाइन ट्रांसफर अवश्य करें।',
      'PF निकालने के किसी अनजान एजेंट को UAN पासवर्ड कभी न दें।'
    ],
    faqs: [
      {
        question: 'क्या बिना कंपनी (Employer) अप्रूवल के PF बैलेंस देखा जा सकता है?',
        answer: 'हाँ, एक बार आपका UAN सक्रिय हो जाने पर आप पासबुक पोर्टल या UMANG ऐप से कभी भी बैलेंस व पासबुक देख सकते हैं।'
      },
      {
        question: 'क्या NSAP वृद्धावस्था पेंशन सीधे केंद्र के पोर्टल से ऑनलाइन भरी जाती है?',
        answer: 'NSAP केंद्र द्वारा समर्थित योजना है लेकिन नया आवेदन व सत्यापन राज्यों के अपने e-District / सामाजिक न्याय पोर्टल व पंचायत/नगर निकाय द्वारा होता है।'
      },
      {
        question: 'EPFO UAN में बैंक खाता व आधार अपडेट कैसे करें?',
        answer: 'Member e-Sewa पोर्टल के "Manage > KYC" अनुभाग से बैंक/पैन जोड़ा जाता है जिसे नियोक्ता डिजिटल रूप से अनुमोदित करते हैं।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'EPFO आधिकारिक वेबसाइट',
        url: 'https://www.epfindia.gov.in/',
        platformType: 'government',
        note: 'PF पासबुक, UAN सेवाएँ, क्लेम और आधिकारिक परिपत्रों के लिए।'
      },
      {
        label: 'NSAP राष्ट्रीय सामाजिक सहायता पोर्टल',
        url: 'https://nsap.nic.in/',
        platformType: 'government',
        note: 'वृद्धावस्था, विधवा और दिव्यांग पेंशन रिपोर्ट व दिशानिर्देश।'
      },
      {
        label: 'NPS (Protean / NSDL CRA) आधिकारिक पोर्टल',
        url: 'https://npscra.nsdl.co.in/',
        platformType: 'government',
        note: 'NPS PRAN लॉगिन, योगदान व रिटायरमेंट जानकारी।'
      }
    ],
    relatedSlugs: [
      'jan-aadhaar-emitra-umang-portal-guide',
      'eshram-card-registration-update-benefits',
      'aadhaar-bank-linking-npci-status-check'
    ]
  },
  {
    slug: 'lpg-gas-cylinder-subsidy-kyc-mylpg',
    categoryId: 'sarkari-kaam',
    subGroupId: 'J',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'LPG गैस सिलेंडर सब्सिडी, KYC और ऑनलाइन बुकिंग (MyLPG) गाइड',
    seoTitle: 'LPG Gas Subsidy Check, e-KYC & Cylinder Booking (MyLPG.in) | SAINIWALAA',
    seoDescription:
      'mylpg.in से Indane, Bharatgas व HP Gas की गैस सब्सिडी कैसे चेक करें? LPG e-KYC क्यों जरूरी है और ऑनलाइन कनेक्शन/शिकायत कैसे दर्ज करें? हिंदी में जानें।',
    keywords: [
      'LPG Gas Subsidy Check',
      'mylpg.in Portal',
      'Gas Cylinder eKYC Kaise Kare',
      'Indane Bharatgas HP Subsidy Status',
      'गैस सब्सिडी चेक और केवाईसी'
    ],
    image: '/blog/sarkari-group-j.svg',
    imageAlt: 'MyLPG.in पर गैस सब्सिडी स्टेटस और LPG e-KYC गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'घरेलू रसोई गैस उपभोक्ताओं (विशेषकर उज्ज्वला लाभार्थियों) के लिए यह जानना बहुत जरूरी है कि उनके सिलेंडर की सब्सिडी बैंक में आ रही है या नहीं और उनका आधार e-KYC पूरा है या नहीं। आधिकारिक MyLPG पोर्टल तीनों सरकारी तेल कंपनियों की सभी सेवाएँ एक जगह देता है।',
    whatIsIt:
      'MyLPG (mylpg.in) पेट्रोलियम एवं प्राकृतिक गैस मंत्रालय का एकीकृत पोर्टल है जहाँ से Indane, Bharatgas और HP Gas उपभोक्ता ऑनलाइन सब्सिडी स्टेटस, 17-अंकीय LPG ID, सिलेंडर बुकिंग व ट्रांसफर अनुरोध कर सकते हैं।',
    whoCanUse: [
      'Indane (IOCL), Bharatgas (BPCL) या HP Gas (HPCL) के घरेलू LPG कनेक्शन धारक।',
      'PM उज्ज्वला योजना लाभार्थी जो अपनी सब्सिडी व e-KYC की पुष्टि करना चाहते हैं।'
    ],
    eligibility: [
      'गैस कनेक्शन सक्रिय होना चाहिए और उपभोक्ता का नाम व मोबाइल नंबर डिस्ट्रीब्यूटर के पास दर्ज होना चाहिए।',
      'PAHAL (DBTL) सब्सिडी के लिए बैंक खाता आधार/NPCI से जुड़ा होना आवश्यक है।'
    ],
    requiredDocuments: [
      '17-अंकीय LPG ID या कस्टमर/कंज्यूमर नंबर और रजिस्टर्ड मोबाइल नंबर',
      'आधार कार्ड व बैंक पासबुक (KYC एवं सब्सिडी लिंकिंग हेतु)'
    ],
    sections: [
      {
        heading: 'MyLPG पोर्टल से गैस सब्सिडी स्थिति और e-KYC की जांच कैसे करें?',
        paragraphs: [
          'केवल कुछ मिनटों में आप अपनी रिफिल और सब्सिडी का पूरा रिकॉर्ड ऑनलाइन देख सकते हैं:'
        ],
        steps: [
          'आधिकारिक वेबसाइट mylpg.in पर जाएँ और दाईं ओर बने तीन गैस सिलेंडरों (Bharatgas / HP Gas / Indane) में से अपनी कंपनी पर क्लिक करें।',
          'अपनी कंपनी के पोर्टल पर 17-अंकीय LPG ID या रजिस्टर्ड मोबाइल नंबर से साइन इन / नया यूजर रजिस्ट्रेशन करें।',
          'डैशबोर्ड में "View Cylinder Booking History / Subsidy Transferred" विकल्प खोलें।',
          'यहाँ हर डिलीवर सिलेंडर के सामने Subsidy Amount और किस बैंक खाते में भेजी गई यह दिख जाएगा।',
          'e-KYC स्थिति लंबित होने पर संबंधित कंपनी के आधिकारिक मोबाइल ऐप या अपनी गैस एजेंसी पर जाकर बायोमेट्रिक/फेस e-KYC कराएँ।'
        ]
      }
    ],
    statusCheckSteps: [
      'mylpg.in पर संबंधित गैस कंपनी लॉगिन करके "Refill History" में सब्सिडी क्रेडिट की तारीख और बैंक विवरण देखें।',
      'यदि सब्सिडी अटक गई है तो पोर्टल के "Give Your Feedback Online" सेक्शन में PAHAL (DBTL) से जुड़ी शिकायत दर्ज कर सकते हैं।'
    ],
    feesAndDeadlines:
      'MyLPG पर स्टेटस जांच और एजेंसी द्वारा LPG e-KYC निशुल्क (₹0) है। एलपीजी सिलेंडर की कीमतें और उज्ज्वला लक्षित सब्सिडी राशि सरकार व तेल कंपनियों द्वारा समय-समय पर तय की जाती हैं।',
    tips: [
      'यदि आपकी कुल वार्षिक करयोग्य आय तय सरकारी सीमा (PAHAL आय मानदंड) से अधिक है, तो सामान्य उपभोक्ता को सब्सिडी लागू नहीं होती।',
      'फर्जी कस्टमर केयर नंबर गूगल से न खोजें—केवल mylpg.in या गैस पासबुक पर छपे आधिकारिक नंबर पर ही कॉल करें।'
    ],
    faqs: [
      {
        question: '17-अंकीय LPG ID कहाँ से मिलती है?',
        answer: 'आप mylpg.in के होमपेज पर "Find Your 17-Digit LPG ID" विकल्प से अपनी कंपनी, राज्य, जिला व वितरक चुनकर आसानी से खोज सकते हैं।'
      },
      {
        question: 'क्या शहर बदलने पर गैस कनेक्शन ऑनलाइन ट्रांसफर हो सकता है?',
        answer: 'हाँ, पोर्टल के "Portability / Transfer of Connection" या एजेंसी के माध्यम से e-Transfer Voucher जारी कराया जा सकता है।'
      },
      {
        question: 'अगर KYC पूरी न हो तो क्या होगा?',
        answer: 'तेल कंपनियों के दिशानिर्देशों के तहत निर्धारित अवधि में e-KYC न कराने पर सब्सिडी या रिफिल सेवा बाधित हो सकती है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'MyLPG आधिकारिक पोर्टल',
        url: 'https://www.mylpg.in/',
        platformType: 'government',
        note: 'Indane, Bharatgas व HP Gas की सब्सिडी, LPG ID व बुकिंग सेवाओं के लिए।'
      },
      {
        label: 'PM Ujjwala Yojana पोर्टल',
        url: 'https://www.pmuy.gov.in/',
        platformType: 'government',
        note: 'उज्ज्वला योजना कनेक्शन और लाभार्थी नियमों की जानकारी।'
      }
    ],
    relatedSlugs: [
      'pm-ujjwala-yojana-free-gas-ekyc',
      'aadhaar-bank-linking-npci-status-check'
    ]
  },
  {
    slug: 'bhulekh-apna-khata-land-records-india',
    categoryId: 'sarkari-kaam',
    subGroupId: 'K',
    schemeScope: 'state',
    popularSarkari: true,
    title: 'भूलेख / अपना खाता (Bhulekh): 10 राज्यों के जमीन, खसरा-खतौनी व नकल पोर्टल गाइड',
    seoTitle: 'Bhulekh & Apna Khata Online Land Records Guide (10 Indian States) | SAINIWALAA',
    seoDescription:
      'राजस्थान अपना खाता, UP भूलेख, MP भूलेख, बिहार भूमि, हरियाणा जमाबंदी, गुजरात AnyROR, महाराष्ट्र 7/12, झारखंड, छत्तीसगढ़ और उत्तराखंड जमीन रिकॉर्ड ऑनलाइन कैसे देखें?',
    keywords: [
      'Bhulekh Online Check',
      'Apna Khata Rajasthan Jamabandi',
      'UP Bhulekh Khatauni',
      'BiharBhumi MP Bhulekh AnyROR',
      'Mahabhumi 7/12 Jamabandi Haryana',
      'खसरा खतौनी जमीन नकल ऑनलाइन'
    ],
    image: '/blog/sarkari-group-k.svg',
    imageAlt: '10 राज्यों के आधिकारिक भूलेख और अपना खाता जमीन रिकॉर्ड पोर्टल',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '7 मिनट पढ़ें',
    introduction:
      'खेती की जमीन, प्लॉट या पैतृक संपत्ति का मालिक कौन है, कितना रकबा है और कोई कर्ज/बंधक दर्ज है या नहीं—यह जानने के लिए पहले पटवारी या तहसील के चक्कर लगाने पड़ते थे। अब भारत के प्रमुख राज्यों के राजस्व विभागों ने ऑनलाइन भूलेख पोर्टल उपलब्ध कराए हैं।',
    whatIsIt:
      'भूलेख (Bhulekh / Record of Rights - RoR) राज्य राजस्व विभागों की डिजिटल व्यवस्था है जहाँ आप जिला, तहसील, ग्राम और खसरा/गाटा/खाता संख्या डालकर अपनी जमाबंदी, खतौनी, 7/12 उतारा या B-1 नकल ऑनलाइन देख सकते हैं।',
    whoCanUse: [
      'भूमि स्वामी किसान, प्लॉट खरीदार व बैंक KCC या जमीन सत्यापन करने वाले नागरिक।',
      'नीचे दिए गए 10 प्रमुख राज्यों के निवासी अपने-अपने आधिकारिक राज्य भूलेख पोर्टल का उपयोग कर सकते हैं।'
    ],
    eligibility: [
      'सूचनात्मक नकल ऑनलाइन देखने के लिए कोई पूर्व पंजीकरण या विशेष पात्रता नहीं चाहिए (डिजिटल हस्ताक्षरित कानूनी प्रति कुछ राज्यों में लॉगिन/e-Mitra/CSC से शुल्क सहित मिलती है)।'
    ],
    requiredDocuments: [
      'केवल जिला, तहसील/ब्लॉक, ग्राम का नाम और खसरा / खाता / गाटा संख्या या खातेदार का नाम (पोर्टल अनुसार)'
    ],
    sections: [
      {
        heading: '10 राज्यों के सत्यापित आधिकारिक भूलेख पोर्टल और उपयोग प्रक्रिया',
        paragraphs: [
          'भूमि रिकॉर्ड राज्य विषय है, इसलिए नीचे दिए गए केवल अपने राज्य के आधिकारिक .gov.in / .nic.in पोर्टल को खोलें और जिला → तहसील → ग्राम → खसरा/खाता चुनकर विवरण देखें:'
        ],
        bullets: [
          'राजस्थान (अपना खाता / जमाबंदी): apnakhata.rajasthan.gov.in',
          'उत्तर प्रदेश (UP Bhulekh खतौनी): upbhulekh.gov.in',
          'मध्य प्रदेश (MP Bhulekh खसरा/खतौनी): mpbhulekh.gov.in',
          'बिहार (BiharBhumi लगान/दाखिल-खारिज): biharbhumi.bihar.gov.in',
          'हरियाणा (Jamabandi फर्द नकल): jamabandi.nic.in',
          'गुजरात (AnyROR 7/12, 8-अ): anyror.gujarat.gov.in',
          'महाराष्ट्र (Mahabhumi 7/12, 8A): bhulekh.mahabhumi.gov.in',
          'झारखंड (Jharbhoomi रजिस्टर-II): jharbhoomi.jharkhand.gov.in',
          'छत्तीसगढ़ (Bhuiyan खसरा/B-1): bhuiyan.cg.nic.in',
          'उत्तराखंड (UK Bhulekh खतौनी): bhulekh.uk.gov.in'
        ]
      }
    ],
    statusCheckSteps: [
      'दाखिल-खारिज (Mutation) आवेदन की स्थिति देखने के लिए अपने राज्य के भूलेख या राजस्व कोर्ट पोर्टल में Mutation / आवेदन संख्या दर्ज करें।',
      'ध्यान रखें कि पोर्टल से निकली सामान्य नकल केवल जानकारी के लिए होती है; बैंक लोन या कोर्ट कार्य के लिए डिजिटल-साइन प्रमाणित प्रति e-Mitra/CSC/तहसील पोर्टल से प्राप्त करें।'
    ],
    feesAndDeadlines:
      'इन आधिकारिक राज्य भूलेख पोर्टल्स पर जमीन का रिकॉर्ड ऑनलाइन देखना निशुल्क (₹0) है। डिजिटल हस्ताक्षरित प्रमाणित खतौनी/जमाबंदी प्रति निकालने पर प्रत्येक राज्य के e-Mitra / e-District नियमों के अनुसार मामूली सरकारी शुल्क लागू होता है।',
    tips: [
      'कभी भी अनजान ऐप या प्राइवेट "भूलेख ऐप" पर जमीन विवरण देखने के लिए पैसे न दें—सीधे ऊपर दिए राज्य .gov.in लिंक का उपयोग करें।',
      'नाम या हिस्सेदारी में कोई त्रुटि दिखे तो तहसील या राजस्व न्यायालय में शुद्धिकरण आवेदन करें।'
    ],
    faqs: [
      {
        question: 'क्या ऑनलाइन निकली जमाबंदी/खतौनी बैंक लोन में चल जाती है?',
        answer: 'बिना हस्ताक्षर वाली सामान्य वेब प्रति केवल जानकारी के लिए होती है। बैंक या सरकारी काम के लिए QR/डिजिटल हस्ताक्षरित (Digitally Signed) नकल संबंधित राज्य सेवा पोर्टल या तहसील से लें।'
      },
      {
        question: 'क्या इन पोर्टल्स से भू-नक्शा (खेत का नक्शा) भी दिखता है?',
        answer: 'अधिकांश राज्यों में भूलेख के साथ Bhu-Naksha पोर्टल भी जुड़ा होता है, जहाँ से प्लॉट/खसरा मानचित्र देखा जा सकता है।'
      },
      {
        question: 'जमीन की दाखिल-खारिज (Mutation) ऑनलाइन कैसे जांचें?',
        answer: 'अपने राज्य के भूलेख पोर्टल या e-Mitra/RTPS/Mahabhumi पर Mutation Status अनुभाग में केस नंबर से स्थिति देखें।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'Apna Khata Rajasthan (अपना खाता)',
        url: 'https://apnakhata.rajasthan.gov.in/',
        platformType: 'government',
        note: 'राजस्थान जमाबंदी और खसरा नकल देखने के लिए।'
      },
      {
        label: 'UP Bhulekh (उत्तर प्रदेश)',
        url: 'https://upbhulekh.gov.in/',
        platformType: 'government',
        note: 'उत्तर प्रदेश खतौनी व रियल-टाइम खतौनी देखने के लिए।'
      },
      {
        label: 'MP Bhulekh (मध्य प्रदेश)',
        url: 'https://mpbhulekh.gov.in/',
        platformType: 'government',
        note: 'मध्य प्रदेश खसरा, बी-1 और भू-अभिलेख पोर्टल।'
      },
      {
        label: 'BiharBhumi (बिहार)',
        url: 'https://biharbhumi.bihar.gov.in/',
        platformType: 'government',
        note: 'बिहार जमाबंदी पंजी, दाखिल-खारिज व भू-लगान पोर्टल।'
      }
    ],
    relatedSlugs: [
      'farmer-registry-agristack-farmer-id',
      'pm-kisan-samman-nidhi-status-ekyc',
      'jan-aadhaar-emitra-umang-portal-guide'
    ]
  },
  {
    slug: 'nrega-job-card-list-sauchalay-yojana',
    categoryId: 'sarkari-kaam',
    subGroupId: 'K',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'NREGA जॉब कार्ड लिस्ट व स्वच्छ भारत मिशन (SBM) शौचालय योजना गाइड',
    seoTitle: 'NREGA Job Card List, Muster Roll & Swachh Bharat Sauchalay Online | SAINIWALAA',
    seoDescription:
      'nrega.nic.in से मनरेगा जॉब कार्ड लिस्ट और भुगतान कैसे देखें? साथ ही sbm.gov.in स्वच्छ भारत मिशन ग्रामीण शौचालय योजना की पात्रता व आवेदन गाइड हिंदी में पढ़ें।',
    keywords: [
      'NREGA Job Card List',
      'nrega.nic.in Muster Roll Payment',
      'Sauchalay Yojana Online Apply SBM',
      'Swachh Bharat Mission IHHL',
      'नरेगा जॉब कार्ड और शौचालय योजना'
    ],
    image: '/blog/sarkari-group-k.svg',
    imageAlt: 'MGNREGA जॉब कार्ड लिस्ट और स्वच्छ भारत मिशन शौचालय पोर्टल गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'ग्रामीण परिवारों को स्थानीय रोजगार की गारंटी देने के लिए महात्मा गांधी नरेगा (MGNREGA) और गांवों को स्वच्छ बनाने के उद्देश्य से व्यक्तिगत घरेलू शौचालय निर्माण हेतु स्वच्छ भारत मिशन (ग्रामीण) भारत सरकार की दो प्रमुख ग्रामीण विकास योजनाएँ हैं।',
    whatIsIt:
      '(1) MGNREGA (nrega.nic.in) ग्रामीण परिवारों को एक वित्तीय वर्ष में कम से कम 100 दिनों के अकुशल शारीरिक कार्य की कानूनी गारंटी देता है। (2) Swachh Bharat Mission - Gramin (swachhbharatmission.ddws.gov.in / sbm.gov.in) पात्र ग्रामीण परिवारों को शौचालय निर्माण हेतु प्रोत्साहन राशि प्रदान करता है।',
    whoCanUse: [
      'ग्रामीण क्षेत्र के वयस्क सदस्य जो स्थानीय स्तर पर अकुशल मजदूरी करने के इच्छुक हों (NREGA जॉब कार्ड)।',
      'पात्र ग्रामीण परिवार जिनके घर में अभी तक पक्का शौचालय नहीं बना है और पहले सरकारी शौचालय लाभ नहीं लिया हो (SBM IHHL)।'
    ],
    eligibility: [
      'NREGA जॉब कार्ड पंजीकरण व काम की मांग ग्राम पंचायत स्तर पर होती है।',
      'SBM-G शौचालय प्रोत्साहन पात्रता BPL, SC/ST, लघु-सीमांत किसान व अन्य लक्षित ग्रामीण श्रेणियों के सरकारी मानदंडों के अनुसार होती है।'
    ],
    requiredDocuments: [
      'आधार कार्ड व बैंक खाता पासबुक (DBT भुगतान के लिए)',
      'ग्राम पंचायत निवासी प्रमाण व परिवार विवरण (राशन/पहचान पत्र)',
      'SBM के लिए आवेदक का मोबाइल नंबर व निर्माण उपरांत जियो-टैग फोटो (विभागीय सत्यापन के समय)'
    ],
    sections: [
      {
        heading: '1. NREGA जॉब कार्ड लिस्ट व मजदूरी भुगतान देखने की प्रक्रिया',
        paragraphs: [
          'आप ऑनलाइन अपनी ग्राम पंचायत की पूरी जॉब कार्ड सूची और मस्टर रोल विवरण देख सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल nrega.nic.in पर जाएँ और "Quick Access" > "Panchayats GP/PS/ZP Login" > "Gram Panchayats" > "Generate Reports" चुनें।',
          'अपना राज्य, जिला, ब्लॉक, ग्राम पंचायत और वित्तीय वर्ष चुनकर Proceed करें।',
          'Job Card / Registration अनुभाग में "Job Card/Employment Register" खोलें—नाम पर क्लिक करते ही आपका जॉब कार्ड, किए गए कार्य व भुगतान स्थिति दिख जाएगी।'
        ]
      },
      {
        heading: '2. स्वच्छ भारत शौचालय योजना (SBM-G IHHL) आवेदन प्रक्रिया',
        paragraphs: [
          'पात्र ग्रामीण नागरिक sbm.gov.in (या swachhbharatmission.ddws.gov.in) पर "Application Form for IHHL" लिंक के जरिए Citizen Registration कर मोबाइल व OTP से लॉगिन करके नया शौचालय फॉर्म भर सकते हैं (ग्राम पंचायत स्तर से सत्यापन के बाद राशि मिलती है)।',
          'नोट: ग्राम पंचायत / सरपंच चुनाव वोटर लिस्ट और परिणाम प्रत्येक राज्य के State Election Commission द्वारा अलग पोर्टल्स पर जारी होते हैं जिनका राज्यवार सत्यापन अभी लंबित है।'
        ]
      }
    ],
    statusCheckSteps: [
      'NREGA कार्य व भुगतान स्टेटस nrega.nic.in के Job Card / FTO ट्रैक रिपोर्ट में देखें।',
      'SBM शौचालय आवेदन स्थिति SBM पोर्टल पर लॉगिन करके "View Application" > "Track Status" में देखें।'
    ],
    feesAndDeadlines:
      'दोनों सरकारी पोर्टल्स पर जानकारी देखना व आवेदन पूरी तरह निशुल्क (₹0) है। मनरेगा दैनिक मजदूरी दर हर राज्य के लिए केंद्र सरकार द्वारा हर वर्ष अधिसूचित की जाती है।',
    tips: [
      'मस्टर रोल भुगतान में देरी न हो इसके लिए अपने बैंक खाते में NPCI Aadhaar Seeding सक्रिय रखें।',
      'शौचालय योजना में किसी दलाल को कमीशन न दें; ग्राम पंचायत व ब्लॉक समन्वयक सत्यापन करते हैं।'
    ],
    faqs: [
      {
        question: 'नया मनरेगा जॉब कार्ड ऑनलाइन घर से बन सकता है क्या?',
        answer: 'जॉब कार्ड जारी करने और फोटो सत्यापन की मुख्य जिम्मेदारी आपकी ग्राम पंचायत कार्यालय और ब्लॉक के पास होती है; पोर्टल से मुख्य रूप से लिस्ट व रिपोर्ट देखी जाती है।'
      },
      {
        question: 'SBM शौचालय आवेदन करने के कितने दिन बाद सत्यापन होता है?',
        answer: 'आवेदन के बाद ग्राम पंचायत / ब्लॉक स्तर से भौतिक सत्यापन और जियो-टैगिंग पूरी होने के उपरांत निर्धारित प्रोत्साहन राशि खाते में आती है।'
      },
      {
        question: 'क्या ग्रामीण व शहरी दोनों जगह से SBM आवेदन होता है?',
        answer: 'ग्रामीण क्षेत्रों के लिए DDWS (sbm.gov.in / swachhbharatmission.ddws.gov.in) और शहरी क्षेत्रों के लिए नगर निकाय / MoHUA व्यवस्था अलग होती है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'MGNREGA आधिकारिक राष्ट्रीय पोर्टल',
        url: 'https://nrega.nic.in/',
        platformType: 'government',
        note: 'जॉब कार्ड लिस्ट, मस्टर रोल और ग्राम पंचायत रिपोर्ट के लिए।'
      },
      {
        label: 'Swachh Bharat Mission (ग्रामीण) पोर्टल',
        url: 'https://swachhbharatmission.ddws.gov.in/',
        platformType: 'government',
        note: 'व्यक्तिगत घरेलू शौचालय (IHHL) आवेदन और दिशानिर्देशों के लिए।'
      }
    ],
    relatedSlugs: [
      'pm-awas-yojana-gramin-urban-list-apply',
      'bhulekh-apna-khata-land-records-india'
    ]
  },
  {
    slug: 'ayushman-bharat-golden-card-download',
    categoryId: 'sarkari-kaam',
    subGroupId: 'L',
    schemeScope: 'central',
    popularSarkari: true,
    title: 'आयुष्मान भारत कार्ड (PM-JAY): पात्रता जांच, e-KYC और कार्ड डाउनलोड गाइड',
    seoTitle: 'Ayushman Bharat Card (PM-JAY) Eligibility Check, e-KYC & Download | SAINIWALAA',
    seoDescription:
      'beneficiary.nha.gov.in से आयुष्मान भारत ₹5 लाख स्वास्थ्य बीमा लिस्ट में नाम कैसे देखें? आधार e-KYC व आयुष्मान गोल्डन कार्ड PDF डाउनलोड की आसान हिंदी गाइड।',
    keywords: [
      'Ayushman Bharat Card Download',
      'beneficiary.nha.gov.in Login',
      'PMJAY Eligibility Check Name',
      'Ayushman Card 70 Plus Senior Citizen',
      'आयुष्मान भारत गोल्डन कार्ड'
    ],
    image: '/blog/sarkari-group-l.svg',
    imageAlt: 'Ayushman Bharat PM-JAY लाभार्थी पोर्टल और कार्ड डाउनलोड गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '6 मिनट पढ़ें',
    introduction:
      'गंभीर बीमारियों के अस्पताल इलाज के खर्च से परिवार को बचाने के लिए भारत सरकार आयुष्मान भारत प्रधानमंत्री जन आरोग्य योजना (AB PM-JAY) चलाती है। इसमें पात्र परिवारों को सूचीबद्ध सरकारी और निजी अस्पतालों में प्रति परिवार प्रति वर्ष ₹5 लाख तक के कैशलेस इलाज की सुविधा मिलती है।',
    whatIsIt:
      'National Health Authority (NHA) का आधिकारिक लाभार्थी पोर्टल (beneficiary.nha.gov.in) नागरिकों को घर बैठे अपनी परिवार पात्रता जांचने, आधार OTP से e-KYC पूरी करने और सत्यापित आयुष्मान कार्ड डाउनलोड करने की सुविधा देता है।',
    whoCanUse: [
      'SECC-2011, NFSA राशन कार्ड या राज्य सरकार द्वारा एकीकृत पात्र परिवारों के सदस्य।',
      'भारत सरकार के विस्तारित प्रावधान के अंतर्गत 70 वर्ष और उससे अधिक आयु के वरिष्ठ नागरिक (आधार आधारित Vaya Vandana कार्ड प्रावधान अनुसार)।'
    ],
    eligibility: [
      'आपका नाम या परिवार का डेटा NHA लाभार्थी डेटाबेस (राशन/SECC/राज्य डेटा या 70+ आयु वर्ग) में पात्र होना चाहिए।',
      'e-KYC पूरी करने के लिए आधार से सक्रिय मोबाइल नंबर जुड़ा होना आवश्यक है (या नजदीकी आयुष्मान मित्र/CSC केंद्र से बायोमेट्रिक से हो सकता है)।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार-लिंक्ड मोबाइल नंबर',
      'राशन कार्ड / समग्र / पारिवारिक पहचान संख्या (राज्य अनुसार खोजने के लिए)'
    ],
    sections: [
      {
        heading: 'beneficiary.nha.gov.in से आयुष्मान लिस्ट जांच व कार्ड डाउनलोड के स्टेप्स',
        paragraphs: [
          'नीचे दिए गए आधिकारिक चरणों का पालन करके आप स्वयं देख सकते हैं कि आपका कार्ड अप्रूव हुआ है या नहीं:'
        ],
        steps: [
          'आधिकारिक पोर्टल beneficiary.nha.gov.in खोलें और "Beneficiary" विकल्प चुनें।',
          'अपना मोबाइल नंबर डालें, "Verify" पर क्लिक कर OTP और Captcha भरकर लॉगिन करें।',
          'योजना (PMJAY), अपना राज्य, उप-योजना और Search By (Aadhaar / Family ID / Name / Location) चुनकर सर्च करें।',
          'परिवार के सदस्यों की सूची में जिनके नाम के आगे "Action" में e-KYC का विकल्प हो, वहां आधार OTP से e-KYC सबमिट करें।',
          'कार्ड स्थिति "Approved" दिखने पर "Download Card" आइकन पर क्लिक कर आधार OTP सत्यापन से PDF डाउनलोड करें।'
        ]
      }
    ],
    statusCheckSteps: [
      'beneficiary.nha.gov.in पर लॉगिन करके परिवार खोजने पर हर सदस्य के सामने Card Status (Approved / Pending / Not Generated) स्पष्ट दिखाई देता है।'
    ],
    feesAndDeadlines:
      'आधिकारिक NHA पोर्टल व सरकारी अस्पतालों में आयुष्मान कार्ड बनाना और डाउनलोड करना पूरी तरह निशुल्क (₹0) है। ₹5 लाख तक के कैशलेस इलाज पैकेज नियम NHA द्वारा निर्धारित हैं।',
    tips: [
      'किसी बीमारी के इलाज से पहले अस्पताल सूचीबध (Empanelled Hospital) लिस्ट पोर्टल पर अवश्य जांचें।',
      'यदि e-KYC में नाम मिलान (Mismatch) कम दिखे, तो पहले आधार या राशन रिकॉर्ड दुरुस्त कराएं।'
    ],
    faqs: [
      {
        question: 'क्या 70 वर्ष से अधिक उम्र के सभी वरिष्ठ नागरिकों का आयुष्मान कार्ड बनता है?',
        answer: 'आधिकारिक दिशानिर्देशों के तहत 70 वर्ष व अधिक आयु के वरिष्ठ नागरिकों के लिए विशेष पंजीकरण विकल्प beneficiary.nha.gov.in और Ayushman ऐप पर उपलब्ध कराया गया है।'
      },
      {
        question: 'कार्ड Approved होने के कितने समय बाद इलाज मिल सकता है?',
        answer: 'कार्ड जनरेट और डाउनलोड होते ही यह सूचीबद्ध अस्पतालों में सत्यापन के बाद उपयोग के लिए सक्रिय हो जाता है।'
      },
      {
        question: 'अगर सूची में नाम न दिखे तो नया नाम कैसे जुड़वाएं?',
        answer: 'NHA पोर्टल केवल पात्र डेटाबेस (SECC/NFSA/राज्य योजना/70+) के लिए कार्ड बनाता है; राज्य स्तर पर जोड़ने की नीति संबंधित राज्य स्वास्थ्य एजेंसी तय करती है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'NHA Beneficiary आधिकारिक पोर्टल (PM-JAY)',
        url: 'https://beneficiary.nha.gov.in/',
        platformType: 'government',
        note: 'आयुष्मान कार्ड लिस्ट जांच, e-KYC और कार्ड डाउनलोड करने के लिए।'
      },
      {
        label: 'National Health Authority (NHA)',
        url: 'https://nha.gov.in/',
        platformType: 'government',
        note: 'सूचीबद्ध अस्पतालों व PM-JAY दिशानिर्देशों की आधिकारिक वेबसाइट।'
      }
    ],
    relatedSlugs: [
      'abha-health-id-card-kaise-banaye',
      'ration-card-download-nfsa-mera-ration',
      'eshram-card-registration-update-benefits'
    ]
  },
  {
    slug: 'eshram-card-registration-update-benefits',
    categoryId: 'sarkari-kaam',
    subGroupId: 'L',
    schemeScope: 'central',
    popularSarkari: false,
    title: 'e-Shram Card: असंगठित श्रमिक ऑनलाइन पंजीकरण, UAN डाउनलोड व फायदे गाइड',
    seoTitle: 'e-Shram Card Online Registration, Update, UAN Download & Benefits | SAINIWALAA',
    seoDescription:
      'eshram.gov.in पर ई-श्रम कार्ड ऑनलाइन कैसे बनाएं, प्रोफ़ाइल अपडेट व UAN कार्ड डाउनलोड कैसे करें? पात्र श्रमिक शर्तें व सरकारी कल्याण योजनाओं की पूरी गाइड।',
    keywords: [
      'e-Shram Card Registration',
      'eshram.gov.in Update Download',
      'eShram UAN Card Benefits',
      'ई श्रम कार्ड ऑनलाइन पंजीकरण'
    ],
    image: '/blog/sarkari-group-l.svg',
    imageAlt: 'e-Shram श्रम एवं रोजगार मंत्रालय UAN कार्ड पंजीकरण गाइड',
    featured: false,
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    publishedLabel: '12 दिसंबर 2026',
    updatedLabel: '12 दिसंबर 2026',
    readingTime: '5 मिनट पढ़ें',
    introduction:
      'देश के करोड़ों असंगठित क्षेत्र के कामगारों (जैसे निर्माण मजदूर, प्रवासी श्रमिक, घरेलू कामगार, रेहड़ी-पटरी विक्रेता, कृषि श्रमिक, ड्राइवर आदि) का राष्ट्रीय डेटाबेस बनाने के लिए भारत सरकार के श्रम एवं रोजगार मंत्रालय ने e-Shram पोर्टल शुरू किया है।',
    whatIsIt:
      'e-Shram (eshram.gov.in) असंगठित कामगारों को 12-अंकीय यूनिवर्सल अकाउंट नंबर (UAN) कार्ड प्रदान करता है और इसे कई कल्याणकारी योजनाओं (One-Stop-Solution) से जोड़ने में मदद करता है।',
    whoCanUse: [
      '16 से 59 वर्ष की आयु के असंगठित क्षेत्र के भारतीय श्रमिक।',
      'जो EPFO और ESIC के नियमित सदस्य नहीं हैं तथा आयकर दाता नहीं हैं।'
    ],
    eligibility: [
      'आवेदक की आयु 16 से 59 वर्ष के बीच होनी चाहिए।',
      'नियमित सरकारी/सैलरी वाले EPFO या ESIC सदस्य या इनकम टैक्स भरने वाले नागरिक पात्र नहीं हैं।',
      'नोट: राज्य स्तर के निर्माण श्रमिक कार्ड (BOCW Labour Card) अलग होते हैं जिनका राज्य पोर्टल सत्यापन लंबित है।'
    ],
    requiredDocuments: [
      'आधार कार्ड और आधार-लिंक्ड सक्रिय मोबाइल नंबर',
      'सक्रिय बैंक खाता संख्या व IFSC कोड',
      'पेशा (NCO कोड), शैक्षिक व कौशल विवरण'
    ],
    sections: [
      {
        heading: 'eshram.gov.in से नया e-Shram Card बनाने और अपडेट करने के स्टेप्स',
        paragraphs: [
          'यदि आपके आधार में मोबाइल नंबर जुड़ा है तो आप बिना किसी केंद्र पर जाए स्वयं कार्ड बना सकते हैं:'
        ],
        steps: [
          'आधिकारिक पोर्टल eshram.gov.in खोलें और "REGISTER on eShram" पर क्लिक करें।',
          'अपना आधार-लिंक्ड मोबाइल नंबर और Captcha दर्ज कर OTP से सत्यापन करें।',
          '12-अंकीय आधार नंबर डालें और नियम पढ़कर OTP से e-KYC पूरी करें।',
          'व्यक्तिगत, पता, शैक्षिक, पेशा (Occupation/Skill) और बैंक खाते का विवरण सही भरें।',
          'प्रिव्यू जांचकर फॉर्म सबमिट करें—तुरंत आपका 12-अंकीय e-Shram UAN कार्ड स्क्रीन पर तैयार हो जाएगा जिसे PDF में डाउनलोड कर लें।'
        ]
      }
    ],
    statusCheckSteps: [
      'पहले से पंजीकृत श्रमिक eshram.gov.in पर "Already Registered > Update / Download UAN Card" में मोबाइल/आधार व OTP डालकर कभी भी अपना कार्ड दोबारा डाउनलोड या अपडेट कर सकते हैं।'
    ],
    feesAndDeadlines:
      'e-Shram स्व-पंजीकरण व प्रोफाइल अपडेट पूरी तरह निशुल्क (₹0) है। इसमें कोई अंतिम तिथि नहीं है। ध्यान रहे कि e-Shram हर महीने तय नकद भत्ता देने की योजना नहीं है—यह सामाजिक सुरक्षा डेटाबेस व लाभ लिंकिंग मंच है।',
    tips: [
      'यदि आपको बाद में EPFO/ESIC वाली नियमित नौकरी मिल जाए या छात्र पढ़ाई पूरी कर ले, तो अपने प्रोफाइल की स्थिति अद्यतन रखें।',
      '"ई-श्रम कार्ड पर हर महीने पैसे मिलेंगे" वाले फर्जी वीडियो व लिंक से सावधान रहें।'
    ],
    faqs: [
      {
        question: 'क्या कॉलेज के छात्र जो पार्ट-टाइम काम नहीं करते, उन्हें e-Shram बनवाना चाहिए?',
        answer: 'नहीं, यह कार्ड विशेष रूप से असंगठित क्षेत्र के वास्तविक कामगारों के लिए है; केवल छात्रवृत्ति के लिए छात्र इसे न बनवाएँ।'
      },
      {
        question: 'क्या e-Shram से राशन या पेंशन की जानकारी जुड़ती है?',
        answer: 'पोर्टल के "One Stop Solution" पहल के अंतर्गत पंजीकृत श्रमिकों को विभिन्न केंद्रीय कल्याण योजनाओं की पात्रता व जानकारी एक डैशबोर्ड पर देखने में मदद मिलती है।'
      },
      {
        question: 'बैंक खाता या पता बदलने पर क्या नया कार्ड बनवाना पड़ेगा?',
        answer: 'नहीं, पुराने ही UAN खाते में लॉगिन कर "Update Profile" से बैंक, पता या पेशा आसानी से बदला जा सकता है।'
      }
    ],
    safetyPrecautions: COMMON_SAFETY_PRECAUTIONS,
    officialLinks: [
      {
        label: 'e-Shram आधिकारिक पोर्टल (श्रम मंत्रालय)',
        url: 'https://eshram.gov.in/',
        platformType: 'government',
        note: 'स्व-पंजीकरण, प्रोफाइल अपडेट और UAN कार्ड डाउनलोड करने के लिए।'
      }
    ],
    relatedSlugs: [
      'ayushman-bharat-golden-card-download',
      'epfo-pf-balance-uan-pension-nps-nsap',
      'pm-vishwakarma-pmegp-loan-scheme'
    ]
  }
];

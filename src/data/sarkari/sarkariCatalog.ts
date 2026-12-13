import {
  SarkariPendingItem,
  SarkariStateInfo,
  SarkariSubGroup
} from '../../types/blog';

export const SARKARI_SUBGROUPS: SarkariSubGroup[] = [
  {
    id: 'A',
    codeLabel: 'Group A',
    titleHi: 'पहचान और प्रमाण-पत्र सेवाएँ',
    titleEn: 'Identity, Aadhaar, PAN, Passport & Documents',
    description: 'आधार कार्ड डाउनलोड/अपडेट, इंस्टेंट e-PAN, पासपोर्ट आवेदन और जन्म प्रमाण-पत्र (CRS) की आधिकारिक प्रक्रिया।',
    accentColor: '#2563eb',
    bgTint: '#dbeafe'
  },
  {
    id: 'B',
    codeLabel: 'Group B',
    titleHi: 'मतदाता, छात्र आईडी और डिजिटल सेवाएँ',
    titleEn: 'Election, Student ID & Digital Governance',
    description: 'Voter ID कार्ड/e-EPIC, APAAR स्टूडेंट आईडी, ABHA हेल्थ कार्ड, NPCI बैंक सीडिंग और राशन कार्ड पोर्टल।',
    accentColor: '#4f46e5',
    bgTint: '#e0e7ff'
  },
  {
    id: 'C',
    codeLabel: 'Group C',
    titleHi: 'कृषि और किसान कल्याण योजनाएँ',
    titleEn: 'Agriculture & Farmer Welfare',
    description: 'AgriStack Farmer Registry ID, PM-KISAN सम्मान निधि किस्त व e-KYC, फसल बीमा और कृषि यंत्र सब्सिडी।',
    accentColor: '#16a34a',
    bgTint: '#dcfce7'
  },
  {
    id: 'D',
    codeLabel: 'Group D',
    titleHi: 'छात्रवृत्ति और शिक्षा योजनाएँ',
    titleEn: 'Education, Scholarships & Student Schemes',
    description: 'National Scholarship Portal (NSP) OTR पंजीकरण, PFMS भुगतान स्थिति, AICTE सरस्वती, Vidya Lakshmi और INSPIRE।',
    accentColor: '#9333ea',
    bgTint: '#f3e8ff'
  },
  {
    id: 'E',
    codeLabel: 'Group E',
    titleHi: 'महिला, विवाह और परिवार कल्याण योजनाएँ',
    titleEn: 'Women, Marriage & Family Schemes',
    description: 'PM मातृ वंदना योजना (PMMVY), सुकन्या समृद्धि योजना (SSY), LIC बीमा सखी और लाड़ली लक्ष्मी योजना।',
    accentColor: '#db2777',
    bgTint: '#fce7f3'
  },
  {
    id: 'F',
    codeLabel: 'Group F',
    titleHi: 'आवास, गैस, सोलर, कारीगर और युवा ऋण',
    titleEn: 'Housing, Gas, Solar, Artisan & Youth Loans',
    description: 'PM उज्ज्वला योजना, PM आवास (ग्रामीण/शहरी), PM सूर्य घर मुफ्त बिजली, PM विश्वकर्मा, PMEGP, PM इंटर्नशिप व JanSamarth।',
    accentColor: '#d97706',
    bgTint: '#fef3c7'
  },
  {
    id: 'G',
    codeLabel: 'Group G',
    titleHi: 'बिजली, योजना खोज और उपयोगी पोर्टल',
    titleEn: 'Electricity & Utility Portals',
    description: 'MyScheme द्वारा सरकारी योजना पात्रता खोज व PM सूर्य घर रूफटॉप सोलर सब्सिडी पोर्टल उपयोग।',
    accentColor: '#0284c7',
    bgTint: '#e0f2fe'
  },
  {
    id: 'H',
    codeLabel: 'Group H',
    titleHi: 'परिवहन, ड्राइविंग लाइसेंस और चालान',
    titleEn: 'Transport, Licence & Challan',
    description: 'Parivahan Sewa पोर्टल से Sarathi ड्राइविंग लाइसेंस, Vahan RC विवरण और ऑनलाइन e-Challan जांच।',
    accentColor: '#0d9488',
    bgTint: '#ccfbf1'
  },
  {
    id: 'I',
    codeLabel: 'Group I',
    titleHi: 'टेलीकॉम सुरक्षा और सिम कार्ड जांच',
    titleEn: 'Telecom Security & Digital Safety',
    description: 'Sanchar Saathi पोर्टल से अपने नाम पर सिम (TAFCOP), गुम/चोरी मोबाइल ब्लॉक (CEIR) और फ्रॉड रिपोर्ट।',
    accentColor: '#dc2626',
    bgTint: '#fee2e2'
  },
  {
    id: 'J',
    codeLabel: 'Group J',
    titleHi: 'EPF, पेंशन, LPG गैस और सामाजिक सुरक्षा',
    titleEn: 'EPF, Pension, LPG & Social Security',
    description: 'EPFO PF बैलेंस व UAN पासबुक, NSAP सामाजिक सुरक्षा पेंशन, NPS और MyLPG गैस सब्सिडी/e-KYC जांच।',
    accentColor: '#b45309',
    bgTint: '#ffedd5'
  },
  {
    id: 'K',
    codeLabel: 'Group K',
    titleHi: 'भूलेख, नरेगा और ग्राम पंचायत सेवाएँ',
    titleEn: 'Land Records, Panchayat & Village Services',
    description: '10 राज्यों के आधिकारिक भूलेख/अपना खाता पोर्टल, MGNREGA जॉब कार्ड लिस्ट और स्वच्छ भारत शौचालय योजना।',
    accentColor: '#059669',
    bgTint: '#d1fae5'
  },
  {
    id: 'L',
    codeLabel: 'Group L',
    titleHi: 'स्वास्थ्य, श्रम और नागरिक कल्याण कार्ड',
    titleEn: 'Health, Labour & Citizen Welfare',
    description: 'आयुष्मान भारत PM-JAY गोल्डन कार्ड पात्रता व डाउनलोड और e-Shram UAN कार्ड ऑनलाइन पंजीकरण।',
    accentColor: '#15803d',
    bgTint: '#dcfce7'
  }
];

export const SARKARI_STATES: SarkariStateInfo[] = [
  {
    id: 'rajasthan',
    nameHi: 'राजस्थान',
    nameEn: 'Rajasthan',
    summary: 'राजस्थान के नागरिकों के लिए SSO ID, e-Mitra, जन आधार और अपना खाता भूलेख की सत्यापित वेबसाइटें।',
    verifiedPortals: [
      { name: 'e-Mitra Rajasthan', url: 'https://emitra.rajasthan.gov.in/', category: 'नागरिक सेवाएँ' },
      { name: 'Apna Khata (भूलेख)', url: 'https://apnakhata.rajasthan.gov.in/', category: 'जमीन/जमाबंदी' },
      { name: 'Rajasthan SSO Portal', url: 'https://sso.rajasthan.gov.in/', category: 'सिंगल साइन-ऑन' },
      { name: 'Jan Aadhaar Portal', url: 'https://janaadhaar.rajasthan.gov.in/', category: 'परिवार पहचान' }
    ],
    pendingServices: [
      'राज्य स्तर तारबंदी सब्सिडी आवेदन पोर्टल (सत्यापन लंबित)',
      'ग्राम पंचायत वार्ड/सरपंच चुनाव पोर्टल लिंक (सत्यापन लंबित)',
      'जिलावार बिजली DISCOM बिल राहत पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'rajasthan-sso-id-registration',
      'jan-aadhaar-emitra-umang-portal-guide',
      'bhulekh-apna-khata-land-records-india'
    ]
  },
  {
    id: 'uttar-pradesh',
    nameHi: 'उत्तर प्रदेश',
    nameEn: 'Uttar Pradesh',
    summary: 'उत्तर प्रदेश के निवासियों के लिए eSathi e-District प्रमाण-पत्र और UP Bhulekh खतौनी की आधिकारिक वेबसाइटें।',
    verifiedPortals: [
      { name: 'eSathi UP (e-District)', url: 'https://esathi.up.gov.in/', category: 'आय/जाति/निवास प्रमाण-पत्र' },
      { name: 'UP Bhulekh (खतौनी)', url: 'https://upbhulekh.gov.in/', category: 'भूमि रिकॉर्ड' }
    ],
    pendingServices: [
      'UP लेबर कार्ड (UPBOCW) एवं कन्यादान/फैमिली आईडी राज्य सेवा पेज (सत्यापन लंबित)',
      'UPPCL ग्रामीण/शहरी बिल माफी कैलकुलेटर पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'farmer-registry-agristack-farmer-id'
    ]
  },
  {
    id: 'madhya-pradesh',
    nameHi: 'मध्य प्रदेश',
    nameEn: 'Madhya Pradesh',
    summary: 'मध्य प्रदेश की लोक सेवा गारंटी (MP e-District), लाड़ली लक्ष्मी और MP भूलेख की सत्यापित वेबसाइटें।',
    verifiedPortals: [
      { name: 'MP e-District (लोक सेवा)', url: 'https://www.mpedistrict.gov.in/', category: 'प्रमाण-पत्र व सेवाएँ' },
      { name: 'MP Bhulekh (भूमि रिकॉर्ड)', url: 'https://mpbhulekh.gov.in/', category: 'खसरा/खतौनी' },
      { name: 'लाड़ली लक्ष्मी योजना', url: 'https://ladlilaxmi.mp.gov.in/', category: 'बालिका योजना' }
    ],
    pendingServices: [
      'MP पंचायत चुनाव एवं समग्र/लाड़ली बहना अद्यतन राज्य पोर्टल लिंक (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'lic-bima-sakhi-ladli-laxmi-yojana',
      'bhulekh-apna-khata-land-records-india'
    ]
  },
  {
    id: 'bihar',
    nameHi: 'बिहार',
    nameEn: 'Bihar',
    summary: 'बिहार में RTPS लोक सेवाओं (जाति, आय, निवास) और BiharBhumi दाखिल-खारिज के लिए आधिकारिक पोर्टल।',
    verifiedPortals: [
      { name: 'RTPS Bihar (ServicePlus)', url: 'https://serviceonline.bihar.gov.in/', category: 'ऑनलाइन प्रमाण-पत्र' },
      { name: 'BiharBhumi (भूलेख/लगान)', url: 'https://biharbhumi.bihar.gov.in/', category: 'जमाबंदी/दाखिल-खारिज' }
    ],
    pendingServices: [
      'बिहार बिजली बोर्ड एवं मुख्यमंत्री महिला/बेरोजगारी भत्ता राज्य पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'ration-card-download-nfsa-mera-ration'
    ]
  },
  {
    id: 'haryana',
    nameHi: 'हरियाणा',
    nameEn: 'Haryana',
    summary: 'हरियाणा सरकार का Antyodaya-SARAL सेवा पोर्टल और जमाबंदी भू-अभिलेख पोर्टल।',
    verifiedPortals: [
      { name: 'SARAL Haryana', url: 'https://saralharyana.gov.in/', category: 'सरकारी योजना व प्रमाण-पत्र' },
      { name: 'Jamabandi Haryana', url: 'https://jamabandi.nic.in/', category: 'जमीन/फर्द नकल' }
    ],
    pendingServices: [
      'हरियाणा PPP / लाड़ो लक्ष्मी एवं राज्य विद्युत बिल छूट पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'ayushman-bharat-golden-card-download'
    ]
  },
  {
    id: 'gujarat',
    nameHi: 'गुजरात',
    nameEn: 'Gujarat',
    summary: 'गुजरात की नागरिक सेवाओं के लिए Digital Gujarat और 7/12, 8-अ भूमि रिकॉर्ड के लिए AnyROR।',
    verifiedPortals: [
      { name: 'Digital Gujarat', url: 'https://www.digitalgujarat.gov.in/', category: 'नागरिक व छात्रवृत्ति सेवाएँ' },
      { name: 'AnyROR Gujarat (7/12)', url: 'https://anyror.gujarat.gov.in/', category: 'भूमि रिकॉर्ड' }
    ],
    pendingServices: [
      'गुजरात कृषि बाड़/सब्सिडी (iKhedut) एवं राज्य श्रम कार्ड पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'pm-surya-ghar-muft-bijli-yojana'
    ]
  },
  {
    id: 'maharashtra',
    nameHi: 'महाराष्ट्र',
    nameEn: 'Maharashtra',
    summary: 'महाराष्ट्र का Aaple Sarkar सेवा पोर्टल और 7/12, 8A ऑनलाइन देखने के लिए Mahabhumi पोर्टल।',
    verifiedPortals: [
      { name: 'Aaple Sarkar Maharashtra', url: 'https://aaplesarkar.mahaonline.gov.in/', category: 'प्रमाण-पत्र व RTS' },
      { name: 'Mahabhumi Bhulekh (7/12)', url: 'https://bhulekh.mahabhumi.gov.in/', category: 'भूमि अभिलेख' }
    ],
    pendingServices: [
      'महाराष्ट्र राज्य लेबर कार्ड (MahaBOCW) व महावितरण सब्सिडी पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'farmer-registry-agristack-farmer-id'
    ]
  },
  {
    id: 'jharkhand',
    nameHi: 'झारखंड',
    nameEn: 'Jharkhand',
    summary: 'झारखंड के निवासियों के लिए JharSewa ई-डिस्ट्रिक्ट पोर्टल और Jharbhoomi भूलेख वेबसाइट।',
    verifiedPortals: [
      { name: 'JharSewa Jharkhand', url: 'https://jharsewa.jharkhand.gov.in/', category: 'जाति/निवास/आय प्रमाण-पत्र' },
      { name: 'Jharbhoomi', url: 'https://jharbhoomi.jharkhand.gov.in/', category: 'रजिस्टर-II व लगान' }
    ],
    pendingServices: [
      'झारखंड राज्य पेंशन व मंईयां सम्मान/श्रम कार्ड अद्यतन पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'nrega-job-card-list-sauchalay-yojana'
    ]
  },
  {
    id: 'chhattisgarh',
    nameHi: 'छत्तीसगढ़',
    nameEn: 'Chhattisgarh',
    summary: 'छत्तीसगढ़ की ऑनलाइन नागरिक सेवाओं के लिए Sewa Setu (ई-डिस्ट्रिक्ट) और भुइयाँ भूमि रिकॉर्ड।',
    verifiedPortals: [
      { name: 'Sewa Setu Chhattisgarh', url: 'https://sewasetu.cgstate.gov.in/', category: 'ई-डिस्ट्रिक्ट सेवाएँ' },
      { name: 'Bhuiyan Chhattisgarh', url: 'https://bhuiyan.cg.nic.in/', category: 'खसरा/B-1 नकल' }
    ],
    pendingServices: [
      'छत्तीसगढ़ कृषि/गोधन व महतारी/श्रम कार्ड राज्य पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'ayushman-bharat-golden-card-download'
    ]
  },
  {
    id: 'uttarakhand',
    nameHi: 'उत्तराखंड',
    nameEn: 'Uttarakhand',
    summary: 'उत्तराखंड नागरिकों के लिए Apuni Sarkar e-Services पोर्टल और UK Bhulekh खतौनी वेबसाइट।',
    verifiedPortals: [
      { name: 'Apuni Sarkar Uttarakhand', url: 'https://eservices.uk.gov.in/', category: 'ई-डिस्ट्रिक्ट सेवाएँ' },
      { name: 'UK Bhulekh (खतौनी)', url: 'https://bhulekh.uk.gov.in/', category: 'भूमि रिकॉर्ड' }
    ],
    pendingServices: [
      'उत्तराखंड राज्य बेरोजगारी भत्ता/श्रम कार्ड व पंचायत निर्वाचन पोर्टल (सत्यापन लंबित)'
    ],
    relatedArticleSlugs: [
      'bhulekh-apna-khata-land-records-india',
      'passport-online-apply-status-check'
    ]
  }
];

export const SARKARI_PENDING_ITEMS: SarkariPendingItem[] = [
  {
    id: 'farm-fencing-subsidy',
    subGroupId: 'C',
    title: 'Farm Fencing / Tarbandi Subsidy (खेत तारबंदी सब्सिडी योजना)',
    reason: 'तारबंदी सब्सिडी मुख्यतः राज्य कृषि विभागों (जैसे राजस्थान राज किसान साथी व अन्य राज्य) द्वारा अलग-अलग पोर्टल पर चलाई जाती है। राज्यवार अद्यतन विज्ञप्ति और पोर्टल लिंक सत्यापन लंबित है।'
  },
  {
    id: 'electricity-bill-relief',
    subGroupId: 'G',
    title: 'Electricity Bill Relief Calculator / State Smart Meter & Bill Waiver Schemes',
    reason: 'बिजली बिल माफी, फ्यूल सरचार्ज छूट और स्मार्ट मीटर नियम प्रत्येक राज्य की अलग DISCOM कंपनी (UPPCL, JVVNL, MSEDCL आदि) के अधीन हैं। कोई एक केंद्रीकृत आधिकारिक कैलकुलेटर पोर्टल सत्यापित नहीं है।'
  },
  {
    id: 'state-panchayat-election',
    subGroupId: 'K',
    title: 'Gram Panchayat & Sarpanch Election Result / State SEC Voter Lists',
    reason: 'पंचायत चुनाव मतदाता सूची व परिणाम प्रत्येक राज्य के State Election Commission द्वारा अलग-अलग वेबसाइट पर जारी होते हैं। राज्यवार आधिकारिक SEC URL सत्यापन लंबित है।'
  },
  {
    id: 'state-labour-bocw',
    subGroupId: 'L',
    title: 'State Labour Card (BOCW Shramik Card) New Registration Portals',
    reason: 'राष्ट्रीय स्तर पर e-Shram कार्ड सत्यापित है, लेकिन निर्माण श्रमिक BOCW लेबर कार्ड प्रत्येक राज्य के श्रम बोर्ड पोर्टल पर अलग होता है। राज्यवार BOCW URL सत्यापन लंबित है।'
  },
  {
    id: 'state-berojgari-bhatta',
    subGroupId: 'D',
    title: 'State Unemployment Allowance (बेरोजगारी भत्ता / राज्य युवा योजनाएँ)',
    reason: 'बेरोजगारी भत्ता, साइकिल वितरण और राज्यवार छात्रवृत्ति पात्रता नियम प्रत्येक राज्य सरकार के बजट अनुसार बदलते रहते हैं। आधिकारिक राज्य पोर्टल सत्यापन लंबित है।'
  },
  {
    id: 'state-marriage-silai',
    subGroupId: 'E',
    title: 'Inter-Caste Marriage Assistance & Free Silai Machine / State Women Schemes',
    reason: 'अंतरजातीय विवाह प्रोत्साहन व राज्य महिला स्वरोजगार सहायता अलग-अलग राज्यों के सामाजिक न्याय विभाग द्वारा संचालित होती है। अनधिकृत "मुफ्त सिलाई मशीन" फॉर्म से बचें—राज्य पोर्टल सत्यापन लंबित है।'
  },
  {
    id: 'csr-non-govt-scholarships',
    subGroupId: 'D',
    title: 'Private / Corporate CSR Scholarships (HDFC Parivartan ECSS, Tata Capital Pankh)',
    reason: 'ये भारत सरकार की योजनाएँ नहीं हैं बल्कि निजी कंपनियों के CSR शिक्षा कार्यक्रम हैं। इनके पात्रता सत्र व आवेदन अवधि समय-समय पर बदलती है; इसलिए स्वतंत्र सत्यापन लंबित रखा गया है।'
  }
];

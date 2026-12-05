// All 64 districts of Bangladesh with approximate SVG polygon paths
// viewBox: "0 0 540 600"
// Coordinate system: x=(lon-88.0)*110, y=(26.7-lat)*97

const p = (x, y, w, h) => `${x},${y} ${x+w},${y} ${x+w},${y+h} ${x},${y+h}`

export const DIVISIONS = [
  { id: 7, name: 'Rangpur',    nameBn: 'রংপুর',      color: '#84cc16' },
  { id: 3, name: 'Rajshahi',   nameBn: 'রাজশাহী',    color: '#f59e0b' },
  { id: 8, name: 'Mymensingh', nameBn: 'ময়মনসিংহ',  color: '#f97316' },
  { id: 1, name: 'Dhaka',      nameBn: 'ঢাকা',       color: '#10b981' },
  { id: 4, name: 'Khulna',     nameBn: 'খুলনা',      color: '#8b5cf6' },
  { id: 5, name: 'Barisal',    nameBn: 'বরিশাল',     color: '#ec4899' },
  { id: 6, name: 'Sylhet',     nameBn: 'সিলেট',      color: '#06b6d4' },
  { id: 2, name: 'Chittagong', nameBn: 'চট্টগ্রাম',  color: '#3b82f6' },
]

export const DISTRICTS = [
  // ── RANGPUR DIVISION ──────────────────────────────
  { id: 1,  name:'Panchagarh',       nameBn:'পঞ্চগড়',         division:'Rangpur',    divisionId:7, lat:26.34, lon:88.55, points:p(20,5,50,40),    cx:45,  cy:25,  season:'winter',    seasonIcon:'❄️', tip:'চা বাগান, সীমান্ত দর্শন' },
  { id: 2,  name:'Thakurgaon',       nameBn:'ঠাকুরগাঁও',      division:'Rangpur',    divisionId:7, lat:26.03, lon:88.46, points:p(20,45,55,40),   cx:47,  cy:65,  season:'winter',    seasonIcon:'❄️', tip:'সবুজ ফসলের মাঠ' },
  { id: 3,  name:'Dinajpur',         nameBn:'দিনাজপুর',       division:'Rangpur',    divisionId:7, lat:25.63, lon:88.63, points:p(15,85,65,70),   cx:47,  cy:120, season:'winter',    seasonIcon:'❄️', tip:'কান্তজীর মন্দির দর্শন' },
  { id: 4,  name:'Nilphamari',       nameBn:'নীলফামারী',      division:'Rangpur',    divisionId:7, lat:25.93, lon:88.86, points:p(78,8,48,45),    cx:102, cy:30,  season:'winter',    seasonIcon:'❄️', tip:'নীলফামারীর সবুজ প্রকৃতি' },
  { id: 5,  name:'Lalmonirhat',      nameBn:'লালমনিরহাট',     division:'Rangpur',    divisionId:7, lat:25.92, lon:89.45, points:p(126,5,45,48),   cx:148, cy:29,  season:'winter',    seasonIcon:'❄️', tip:'তিস্তা নদীর পাড়' },
  { id: 6,  name:'Kurigram',         nameBn:'কুড়িগ্রাম',     division:'Rangpur',    divisionId:7, lat:25.80, lon:89.63, points:p(171,5,52,52),   cx:197, cy:31,  season:'winter',    seasonIcon:'❄️', tip:'ব্রহ্মপুত্র তীর ভ্রমণ' },
  { id: 7,  name:'Rangpur',          nameBn:'রংপুর',          division:'Rangpur',    divisionId:7, lat:25.74, lon:89.25, points:p(90,53,52,52),   cx:116, cy:79,  season:'winter',    seasonIcon:'❄️', tip:'তাজহাট প্রাসাদ ও জাদুঘর' },
  { id: 8,  name:'Gaibandha',        nameBn:'গাইবান্ধা',      division:'Rangpur',    divisionId:7, lat:25.33, lon:89.53, points:p(145,57,52,52),  cx:171, cy:83,  season:'winter',    seasonIcon:'❄️', tip:'ব্রহ্মপুত্র চরাঞ্চল' },

  // ── RAJSHAHI DIVISION ─────────────────────────────
  { id: 9,  name:'Joypurhat',        nameBn:'জয়পুরহাট',      division:'Rajshahi',   divisionId:3, lat:25.10, lon:89.02, points:p(78,110,52,42),  cx:104, cy:131, season:'winter',    seasonIcon:'❄️', tip:'চিনিকল ও সবুজ মাঠ' },
  { id: 10, name:'Bogura',           nameBn:'বগুড়া',          division:'Rajshahi',   divisionId:3, lat:24.85, lon:89.37, points:p(130,110,55,52), cx:157, cy:136, season:'winter',    seasonIcon:'❄️', tip:'মহাস্থানগড় প্রাচীন নগর' },
  { id: 11, name:'Naogaon',          nameBn:'নওগাঁ',          division:'Rajshahi',   divisionId:3, lat:24.80, lon:88.94, points:p(40,128,48,55),  cx:64,  cy:155, season:'winter',    seasonIcon:'❄️', tip:'আমের রাজধানী' },
  { id: 12, name:'Chapainawabganj',  nameBn:'চাঁপাইনবাবগঞ্জ',division:'Rajshahi',   divisionId:3, lat:24.60, lon:88.28, points:p(8,163,45,45),   cx:30,  cy:185, season:'summer',    seasonIcon:'☀️', tip:'আম বাগান ভ্রমণ' },
  { id: 13, name:'Rajshahi',         nameBn:'রাজশাহী',        division:'Rajshahi',   divisionId:3, lat:24.37, lon:88.60, points:p(22,208,60,52),  cx:52,  cy:234, season:'winter',    seasonIcon:'❄️', tip:'পদ্মার পাড়, রেশম শিল্প' },
  { id: 14, name:'Natore',           nameBn:'নাটোর',          division:'Rajshahi',   divisionId:3, lat:24.42, lon:89.00, points:p(83,158,52,52),  cx:109, cy:184, season:'winter',    seasonIcon:'❄️', tip:'চলন বিল ও রাজবাড়ি' },
  { id: 15, name:'Sirajganj',        nameBn:'সিরাজগঞ্জ',      division:'Rajshahi',   divisionId:3, lat:24.45, lon:89.70, points:p(155,163,52,52), cx:181, cy:189, season:'winter',    seasonIcon:'❄️', tip:'যমুনা নদীর ঘাট' },
  { id: 16, name:'Pabna',            nameBn:'পাবনা',          division:'Rajshahi',   divisionId:3, lat:24.00, lon:89.23, points:p(115,210,58,50), cx:144, cy:235, season:'winter',    seasonIcon:'❄️', tip:'হার্ডিঞ্জ ব্রিজ দর্শন' },

  // ── MYMENSINGH DIVISION ───────────────────────────
  { id: 17, name:'Sherpur',          nameBn:'শেরপুর',         division:'Mymensingh', divisionId:8, lat:25.02, lon:90.01, points:p(198,80,46,42),  cx:221, cy:101, season:'winter',    seasonIcon:'❄️', tip:'পাহাড়ের পাদদেশ, বন' },
  { id: 18, name:'Jamalpur',         nameBn:'জামালপুর',       division:'Mymensingh', divisionId:8, lat:24.90, lon:89.94, points:p(163,113,50,52), cx:188, cy:139, season:'winter',    seasonIcon:'❄️', tip:'ব্রহ্মপুত্র তীরবর্তী শহর' },
  { id: 19, name:'Mymensingh',       nameBn:'ময়মনসিংহ',      division:'Mymensingh', divisionId:8, lat:24.75, lon:90.40, points:p(213,113,58,55), cx:242, cy:140, season:'winter',    seasonIcon:'❄️', tip:'কৃষি বিশ্ববিদ্যালয় ক্যাম্পাস' },
  { id: 20, name:'Netrokona',        nameBn:'নেত্রকোণা',      division:'Mymensingh', divisionId:8, lat:24.87, lon:90.87, points:p(271,100,60,55), cx:301, cy:127, season:'monsoon',   seasonIcon:'🌧️', tip:'হাওর ও জলাভূমি' },

  // ── DHAKA DIVISION ────────────────────────────────
  { id: 21, name:'Tangail',          nameBn:'টাঙ্গাইল',       division:'Dhaka',      divisionId:1, lat:24.25, lon:89.92, points:p(183,158,55,55), cx:210, cy:185, season:'winter',    seasonIcon:'❄️', tip:'যমুনা সেতু, মসলিন' },
  { id: 22, name:'Kishoreganj',      nameBn:'কিশোরগঞ্জ',      division:'Dhaka',      divisionId:1, lat:24.44, lon:90.78, points:p(269,148,55,55), cx:296, cy:175, season:'monsoon',   seasonIcon:'🌧️', tip:'হাওর, নিকলি, অষ্টগ্রাম' },
  { id: 23, name:'Narsingdi',        nameBn:'নরসিংদী',        division:'Dhaka',      divisionId:1, lat:23.93, lon:90.72, points:p(278,203,50,45), cx:303, cy:225, season:'winter',    seasonIcon:'❄️', tip:'বুড়িগঙ্গা, তাঁত শিল্প' },
  { id: 24, name:'Gazipur',          nameBn:'গাজীপুর',        division:'Dhaka',      divisionId:1, lat:24.00, lon:90.43, points:p(228,193,50,45), cx:253, cy:215, season:'winter',    seasonIcon:'❄️', tip:'ভাওয়াল জাতীয় উদ্যান' },
  { id: 25, name:'Dhaka',            nameBn:'ঢাকা',           division:'Dhaka',      divisionId:1, lat:23.81, lon:90.41, points:p(228,238,55,50), cx:255, cy:263, season:'year_round', seasonIcon:'🌤️', tip:'লালবাগ কেল্লা, বুড়িগঙ্গা' },
  { id: 26, name:'Manikganj',        nameBn:'মানিকগঞ্জ',      division:'Dhaka',      divisionId:1, lat:23.86, lon:90.00, points:p(173,228,55,50), cx:200, cy:253, season:'winter',    seasonIcon:'❄️', tip:'পদ্মা নদীর পাড়' },
  { id: 27, name:'Rajbari',          nameBn:'রাজবাড়ী',       division:'Dhaka',      divisionId:1, lat:23.76, lon:89.64, points:p(143,253,50,45), cx:168, cy:275, season:'winter',    seasonIcon:'❄️', tip:'পদ্মা ফেরিঘাট' },
  { id: 28, name:'Faridpur',         nameBn:'ফরিদপুর',        division:'Dhaka',      divisionId:1, lat:23.60, lon:89.84, points:p(153,298,55,50), cx:180, cy:323, season:'winter',    seasonIcon:'❄️', tip:'পদ্মার পার্শ্ববর্তী ঐতিহাসিক শহর' },
  { id: 29, name:'Narayanganj',      nameBn:'নারায়ণগঞ্জ',    division:'Dhaka',      divisionId:1, lat:23.63, lon:90.50, points:p(283,248,50,45), cx:308, cy:270, season:'winter',    seasonIcon:'❄️', tip:'মসলিন ও বস্ত্র শিল্প' },
  { id: 30, name:'Munshiganj',       nameBn:'মুন্সীগঞ্জ',    division:'Dhaka',      divisionId:1, lat:23.55, lon:90.52, points:p(268,293,50,45), cx:293, cy:315, season:'winter',    seasonIcon:'❄️', tip:'পদ্মা-মেঘনা সংগম' },
  { id: 31, name:'Shariatpur',       nameBn:'শরীয়তপুর',      division:'Dhaka',      divisionId:1, lat:23.24, lon:90.43, points:p(263,338,50,42), cx:288, cy:359, season:'winter',    seasonIcon:'❄️', tip:'পদ্মার চর' },
  { id: 32, name:'Madaripur',        nameBn:'মাদারীপুর',      division:'Dhaka',      divisionId:1, lat:23.17, lon:90.19, points:p(213,343,55,45), cx:240, cy:365, season:'winter',    seasonIcon:'❄️', tip:'পদ্মার পারের শহর' },
  { id: 33, name:'Gopalganj',        nameBn:'গোপালগঞ্জ',      division:'Dhaka',      divisionId:1, lat:23.00, lon:89.83, points:p(183,368,55,50), cx:210, cy:393, season:'winter',    seasonIcon:'❄️', tip:'শেখ মুজিবের জন্মভূমি' },

  // ── KHULNA DIVISION ───────────────────────────────
  { id: 34, name:'Meherpur',         nameBn:'মেহেরপুর',       division:'Khulna',     divisionId:4, lat:23.76, lon:88.63, points:p(23,253,45,42),  cx:45,  cy:274, season:'winter',    seasonIcon:'❄️', tip:'মুজিবনগর, স্বাধীনতার ইতিহাস' },
  { id: 35, name:'Chuadanga',        nameBn:'চুয়াডাঙ্গা',    division:'Khulna',     divisionId:4, lat:23.64, lon:88.84, points:p(53,293,48,42),  cx:77,  cy:314, season:'winter',    seasonIcon:'❄️', tip:'সীমান্ত জেলা' },
  { id: 36, name:'Kushtia',          nameBn:'কুষ্টিয়া',      division:'Khulna',     divisionId:4, lat:23.90, lon:89.12, points:p(83,258,58,52),  cx:112, cy:284, season:'winter',    seasonIcon:'❄️', tip:'রবীন্দ্রনাথের কুঠিবাড়ি' },
  { id: 37, name:'Jhenaidah',        nameBn:'ঝিনাইদহ',       division:'Khulna',     divisionId:4, lat:23.54, lon:89.17, points:p(93,313,55,45),  cx:120, cy:335, season:'winter',    seasonIcon:'❄️', tip:'বারোবাজার ঐতিহাসিক মসজিদ' },
  { id: 38, name:'Jashore',          nameBn:'যশোর',           division:'Khulna',     divisionId:4, lat:23.17, lon:89.21, points:p(88,363,60,45),  cx:118, cy:385, season:'winter',    seasonIcon:'❄️', tip:'ফুলের শহর, বিমানবন্দর' },
  { id: 39, name:'Magura',           nameBn:'মাগুরা',         division:'Khulna',     divisionId:4, lat:23.49, lon:89.42, points:p(143,348,50,45), cx:168, cy:370, season:'winter',    seasonIcon:'❄️', tip:'শান্ত গ্রামীণ পরিবেশ' },
  { id: 40, name:'Narail',           nameBn:'নড়াইল',         division:'Khulna',     divisionId:4, lat:23.17, lon:89.50, points:p(143,393,50,45), cx:168, cy:415, season:'winter',    seasonIcon:'❄️', tip:'চিত্রশিল্পীদের শহর' },
  { id: 41, name:'Khulna',           nameBn:'খুলনা',          division:'Khulna',     divisionId:4, lat:22.80, lon:89.55, points:p(88,413,65,50),  cx:120, cy:438, season:'winter',    seasonIcon:'❄️', tip:'সুন্দরবনের প্রবেশদ্বার' },
  { id: 42, name:'Satkhira',         nameBn:'সাতক্ষীরা',      division:'Khulna',     divisionId:4, lat:22.72, lon:89.07, points:p(23,368,66,85),  cx:56,  cy:410, season:'winter',    seasonIcon:'❄️', tip:'সুন্দরবন ম্যানগ্রোভ' },
  { id: 43, name:'Bagerhat',         nameBn:'বাগেরহাট',       division:'Khulna',     divisionId:4, lat:22.66, lon:89.79, points:p(138,448,62,52), cx:169, cy:474, season:'winter',    seasonIcon:'❄️', tip:'ষাটগম্বুজ মসজিদ (ইউনেস্কো)' },
  { id: 44, name:'Pirojpur',         nameBn:'পিরোজপুর',       division:'Barisal',    divisionId:5, lat:22.58, lon:89.97, points:p(198,418,50,45), cx:223, cy:440, season:'winter',    seasonIcon:'❄️', tip:'ভাসমান পেয়ারা বাজার' },

  // ── BARISAL DIVISION ──────────────────────────────
  { id: 45, name:'Jhalokati',        nameBn:'ঝালকাঠি',       division:'Barisal',    divisionId:5, lat:22.64, lon:90.19, points:p(228,418,50,42), cx:253, cy:439, season:'winter',    seasonIcon:'❄️', tip:'ভাসমান পেয়ারা বাজার' },
  { id: 46, name:'Barishal',         nameBn:'বরিশাল',         division:'Barisal',    divisionId:5, lat:22.70, lon:90.37, points:p(248,443,60,50), cx:278, cy:468, season:'winter',    seasonIcon:'❄️', tip:'বাংলার ভেনিস' },
  { id: 47, name:'Patuakhali',       nameBn:'পটুয়াখালী',     division:'Barisal',    divisionId:5, lat:22.36, lon:90.33, points:p(238,493,65,50), cx:270, cy:518, season:'winter',    seasonIcon:'❄️', tip:'কুয়াকাটা সমুদ্র সৈকত' },
  { id: 48, name:'Barguna',          nameBn:'বরগুনা',         division:'Barisal',    divisionId:5, lat:22.09, lon:90.12, points:p(198,528,70,55), cx:233, cy:555, season:'winter',    seasonIcon:'❄️', tip:'উপকূলীয় সবুজ বন' },
  { id: 49, name:'Bhola',            nameBn:'ভোলা',           division:'Barisal',    divisionId:5, lat:22.68, lon:90.65, points:p(288,398,60,65), cx:318, cy:430, season:'winter',    seasonIcon:'❄️', tip:'বৃহত্তম উপকূলীয় দ্বীপ' },

  // ── SYLHET DIVISION ───────────────────────────────
  { id: 50, name:'Sunamganj',        nameBn:'সুনামগঞ্জ',      division:'Sylhet',     divisionId:6, lat:25.07, lon:91.40, points:p(338,83,70,60),  cx:373, cy:113, season:'monsoon',   seasonIcon:'🌧️', tip:'টাঙ্গুয়ার হাওর, জলাভূমি' },
  { id: 51, name:'Sylhet',           nameBn:'সিলেট',          division:'Sylhet',     divisionId:6, lat:24.90, lon:91.87, points:p(393,128,75,62), cx:430, cy:159, season:'year_round', seasonIcon:'🌤️', tip:'চা বাগান, জাফলং, রাতারগুল' },
  { id: 52, name:'Moulvibazar',      nameBn:'মৌলভীবাজার',    division:'Sylhet',     divisionId:6, lat:24.48, lon:91.78, points:p(363,193,70,60), cx:398, cy:223, season:'year_round', seasonIcon:'🌤️', tip:'চা বাগান, লাউয়াছড়া বন' },
  { id: 53, name:'Habiganj',         nameBn:'হবিগঞ্জ',        division:'Sylhet',     divisionId:6, lat:24.37, lon:91.42, points:p(328,198,52,55), cx:354, cy:225, season:'winter',    seasonIcon:'❄️', tip:'চা ও রাবার বাগান' },

  // ── CHITTAGONG DIVISION ───────────────────────────
  { id: 54, name:'Brahmanbaria',     nameBn:'ব্রাহ্মণবাড়িয়া',division:'Chittagong', divisionId:2, lat:23.96, lon:91.11, points:p(298,188,55,55), cx:325, cy:215, season:'winter',    seasonIcon:'❄️', tip:'শাস্ত্রীয় সঙ্গীতের শহর' },
  { id: 55, name:'Cumilla',          nameBn:'কুমিল্লা',       division:'Chittagong', divisionId:2, lat:23.46, lon:91.19, points:p(308,248,60,55), cx:338, cy:275, season:'winter',    seasonIcon:'❄️', tip:'খাদি কাপড়, রসমালাই' },
  { id: 56, name:'Chandpur',         nameBn:'চাঁদপুর',        division:'Chittagong', divisionId:2, lat:23.23, lon:90.65, points:p(283,308,52,50), cx:309, cy:333, season:'winter',    seasonIcon:'❄️', tip:'ইলিশের রাজধানী' },
  { id: 57, name:'Lakshmipur',       nameBn:'লক্ষ্মীপুর',    division:'Chittagong', divisionId:2, lat:22.94, lon:90.83, points:p(308,363,55,50), cx:335, cy:388, season:'winter',    seasonIcon:'❄️', tip:'মেঘনা তীরবর্তী' },
  { id: 58, name:'Noakhali',         nameBn:'নোয়াখালী',      division:'Chittagong', divisionId:2, lat:22.87, lon:91.10, points:p(313,413,60,50), cx:343, cy:438, season:'winter',    seasonIcon:'❄️', tip:'গান্ধী আশ্রম, উপকূল' },
  { id: 59, name:'Feni',             nameBn:'ফেনী',           division:'Chittagong', divisionId:2, lat:23.02, lon:91.40, points:p(358,323,55,50), cx:385, cy:348, season:'winter',    seasonIcon:'❄️', tip:'মুহুরী নদী, সীমান্ত' },
  { id: 60, name:'Khagrachhari',     nameBn:'খাগড়াছড়ি',     division:'Chittagong', divisionId:2, lat:23.13, lon:91.95, points:p(393,253,65,70), cx:425, cy:288, season:'winter',    seasonIcon:'❄️', tip:'পাহাড়ি আদিবাসী সংস্কৃতি' },
  { id: 61, name:'Rangamati',        nameBn:'রাঙামাটি',       division:'Chittagong', divisionId:2, lat:22.65, lon:92.20, points:p(398,323,65,75), cx:430, cy:360, season:'winter',    seasonIcon:'❄️', tip:'কাপ্তাই হ্রদ, পাহাড়' },
  { id: 62, name:'Chattogram',       nameBn:'চট্টগ্রাম',      division:'Chittagong', divisionId:2, lat:22.33, lon:91.84, points:p(368,403,70,65), cx:403, cy:435, season:'winter',    seasonIcon:'❄️', tip:'বন্দরনগরী, পাহাড়-সমুদ্র' },
  { id: 63, name:'Bandarban',        nameBn:'বান্দরবান',      division:'Chittagong', divisionId:2, lat:22.19, lon:92.22, points:p(433,408,65,88), cx:465, cy:452, season:'winter',    seasonIcon:'❄️', tip:'বাংলাদেশের সর্বোচ্চ চূড়া' },
  { id: 64, name:'Cox\'s Bazar',     nameBn:'কক্সবাজার',      division:'Chittagong', divisionId:2, lat:21.44, lon:92.01, points:p(378,493,78,95), cx:417, cy:540, season:'winter',    seasonIcon:'❄️', tip:'বিশ্বের দীর্ঘতম সমুদ্র সৈকত' },
]

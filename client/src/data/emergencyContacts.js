// Emergency Helplines & Tourist Directory for Bangladesh

export const NATIONAL_HOTLINES = [
  {
    id: '999',
    name: 'National Emergency Service',
    number: '999',
    desc: 'Police, Fire Service, Ambulance & Rescue (Toll Free, 24/7)',
    icon: '🚨',
    tone: 'red',
    badge: 'Toll Free • 24/7',
  },
  {
    id: 'tourist-police',
    name: 'Tourist Police Headquarters',
    number: '+8801320163599',
    display: '01320-163599',
    desc: 'Central Tourist Police Control Room & Complaints Helpline',
    icon: '👮‍♂️',
    tone: 'emerald',
    badge: 'Tourist Security',
  },
  {
    id: 'health-batayan',
    name: 'Shastho Batayan (Healthline)',
    number: '16263',
    desc: '24/7 Doctor consultation, hospital information & medical advice',
    icon: '🩺',
    tone: 'blue',
    badge: 'Medical Advice',
  },
  {
    id: 'fire-service',
    name: 'Fire Service Central Control',
    number: '102',
    display: '102 / 02-9555555',
    desc: 'Fire rescue, road accidents & river search operations',
    icon: '🚒',
    tone: 'amber',
    badge: 'Rescue Service',
  },
  {
    id: 'highway-police',
    name: 'Highway Police Helpline',
    number: '+8801320182555',
    display: '01320-182555',
    desc: 'Accidents, robbery or breakdowns on national highways',
    icon: '🛣️',
    tone: 'indigo',
    badge: 'Highway Safety',
  },
  {
    id: 'women-children',
    name: 'Women & Child Helpline',
    number: '109',
    desc: 'Harassment prevention & urgent protection support',
    icon: '🛡️',
    tone: 'purple',
    badge: 'Protection',
  },
]

// Tourist Zones & District Contacts
export const DISTRICT_EMERGENCY_DATA = [
  {
    district: "Cox's Bazar",
    division: 'Chittagong',
    isMajorZone: true,
    touristPolice: {
      name: "Cox's Bazar Tourist Police Zone",
      phone: '01320-177600',
      altPhone: '01769-690740',
      address: 'Laboni Point & Kolatoli Beach Outpost, Cox\'s Bazar',
    },
    hospital: {
      name: "Cox's Bazar Sadar Hospital",
      phone: '01730-324785',
      ambulance: '01819-612345',
      address: 'Hospital Road, Cox\'s Bazar Town',
    },
    fireService: {
      name: "Cox's Bazar Fire Station",
      phone: '0341-63333',
      address: 'Link Road, Cox\'s Bazar',
    },
    policeControl: {
      name: 'District Police Control Room',
      phone: '01320-108098',
    },
    tips: 'Watch for red warning flags along the sea beach. Never swim past low tide markers or after sunset.',
  },
  {
    district: 'Bandarban',
    division: 'Chittagong',
    isMajorZone: true,
    touristPolice: {
      name: 'Bandarban Tourist Police',
      phone: '01320-177603',
      altPhone: '0361-62244',
      address: 'Nilachal & Meghla Tourist Outpost, Bandarban',
    },
    hospital: {
      name: 'Bandarban District Sadar Hospital',
      phone: '0361-62524',
      ambulance: '01712-458921',
      address: 'Sadar Hospital Road, Bandarban',
    },
    fireService: {
      name: 'Bandarban Fire Station',
      phone: '0361-62222',
      address: 'Balaghata, Bandarban',
    },
    policeControl: {
      name: 'Bandarban Police Control Room',
      phone: '01320-109098',
    },
    tips: 'Foreign travelers must register at checkpoints. Ensure your Chander Gari driver is licensed by local authorities.',
  },
  {
    district: 'Rangamati',
    division: 'Chittagong',
    isMajorZone: true,
    touristPolice: {
      name: 'Rangamati Tourist Police Outpost',
      phone: '01320-177604',
      address: 'Hanging Bridge (Jhulanto Bridge) Tourist Zone, Rangamati',
    },
    hospital: {
      name: 'Rangamati General Hospital',
      phone: '0351-62325',
      ambulance: '01730-324792',
      address: 'Tabalchhari, Rangamati',
    },
    fireService: {
      name: 'Rangamati Fire & River Rescue',
      phone: '0351-62222',
      address: 'Reservoir Road, Rangamati',
    },
    policeControl: {
      name: 'Rangamati Police Control Room',
      phone: '01320-110098',
    },
    tips: 'Always wear life jackets during Kaptai Lake boat cruises, especially during rain or strong breeze.',
  },
  {
    district: 'Sylhet',
    division: 'Sylhet',
    isMajorZone: true,
    touristPolice: {
      name: 'Sylhet Tourist Police Zone (Jaflong & Ratargul)',
      phone: '01320-177602',
      altPhone: '01769-690742',
      address: 'Jaflong Zero Point & Ratargul Swamp Forest Helpdesk',
    },
    hospital: {
      name: 'Sylhet MAG Osmani Medical College Hospital',
      phone: '0821-713487',
      ambulance: '01711-382944',
      address: 'Medical Road, Kajolshah, Sylhet',
    },
    fireService: {
      name: 'Sylhet Fire Service Control Room',
      phone: '0821-714999',
      address: 'Taltola, Sylhet',
    },
    policeControl: {
      name: 'Sylhet Metropolitan Police Control Room',
      phone: '01320-067998',
    },
    tips: 'Be cautious on slippery stones in Jaflong and Bichnakandi. Avoid swimming in deep flash-flood river spots.',
  },
  {
    district: 'Moulvibazar',
    division: 'Sylhet',
    isMajorZone: true,
    touristPolice: {
      name: 'Sreemangal Tourist Police Outpost',
      phone: '01320-177606',
      address: 'Lawachara National Park & Sreemangal Tea Zone',
    },
    hospital: {
      name: 'Moulvibazar 250 Bed District Hospital',
      phone: '0861-52345',
      ambulance: '01712-893412',
      address: 'Court Road, Moulvibazar',
    },
    fireService: {
      name: 'Sreemangal Fire Station',
      phone: '08626-71222',
      address: 'College Road, Sreemangal',
    },
    policeControl: {
      name: 'Moulvibazar Police Control',
      phone: '01320-120098',
    },
    tips: 'Stick to designated forest walking tracks in Lawachara. Carry mosquito repellent and a basic first-aid kit.',
  },
  {
    district: 'Patuakhali',
    division: 'Barisal',
    isMajorZone: true,
    touristPolice: {
      name: 'Kuakata Tourist Police Zone',
      phone: '01320-177601',
      altPhone: '01769-690741',
      address: 'Zero Point Beach Road, Kuakata',
    },
    hospital: {
      name: 'Kuakata 20-Bed Hospital / Patuakhali Sadar',
      phone: '0441-62325',
      ambulance: '01718-492103',
      address: 'Kuakata Parjatan Area',
    },
    fireService: {
      name: 'Kalapara / Kuakata Fire Station',
      phone: '04425-56222',
      address: 'Kalapara Highway, Patuakhali',
    },
    policeControl: {
      name: 'Patuakhali Police Control Room',
      phone: '01320-153098',
    },
    tips: 'Kuakata beach is famous for sunrise and sunset. Avoid walking alone into secluded mangrove mudflats after dusk.',
  },
  {
    district: 'Bagerhat',
    division: 'Khulna',
    isMajorZone: true,
    touristPolice: {
      name: 'Bagerhat Heritage Tourist Police',
      phone: '01320-177608',
      address: 'Sixty Dome Mosque (Shat Gombuj) Tourist Complex',
    },
    hospital: {
      name: 'Bagerhat Sadar Hospital',
      phone: '0468-62234',
      ambulance: '01715-321456',
      address: 'Hospital Road, Bagerhat',
    },
    fireService: {
      name: 'Bagerhat Fire Station',
      phone: '0468-62222',
      address: 'Dashani, Bagerhat',
    },
    policeControl: {
      name: 'Bagerhat Police Control',
      phone: '01320-145098',
    },
    tips: 'Follow UNESCO heritage site decorum. Modest attire is required inside the Sixty Dome historic mosque.',
  },
  {
    district: 'Khulna',
    division: 'Khulna',
    isMajorZone: true,
    touristPolice: {
      name: 'Sundarbans Tourist Police Helpdesk (Mongla & Khulna)',
      phone: '01320-177605',
      address: 'Mongla Port & Khulna Launch Ghat Help Point',
    },
    hospital: {
      name: 'Khulna Medical College Hospital',
      phone: '041-760350',
      ambulance: '01730-324788',
      address: 'Boyra, Khulna',
    },
    fireService: {
      name: 'Khulna Fire Station & River Rescue',
      phone: '041-760333',
      address: 'Boyra Main Road, Khulna',
    },
    policeControl: {
      name: 'Khulna Metropolitan Police Control',
      phone: '01320-040998',
    },
    tips: 'Never venture into Sundarbans forest without an armed forest guard. Carry drinking water and antivenom info on board.',
  },
  {
    district: 'Dhaka',
    division: 'Dhaka',
    isMajorZone: true,
    touristPolice: {
      name: 'Dhaka City Tourist Police Zone',
      phone: '01320-177607',
      address: 'Lalbagh Fort, Ahsan Manzil & National Museum Outposts',
    },
    hospital: {
      name: 'Dhaka Medical College Hospital',
      phone: '02-55165088',
      ambulance: '01711-382944',
      address: 'Secretariat Road, Dhaka',
    },
    fireService: {
      name: 'Fire Service Headquarters (Dhaka)',
      phone: '02-9555555',
      address: 'Kazi Nazrul Islam Ave, Fulbaria, Dhaka',
    },
    policeControl: {
      name: 'Dhaka Metropolitan Police Control Room',
      phone: '01320-001098',
    },
    tips: 'Use registered ride apps or metered CNGs. Keep personal belongings secure in crowded historic marketplaces.',
  },
  {
    district: 'Naogaon',
    division: 'Rajshahi',
    isMajorZone: true,
    touristPolice: {
      name: 'Paharpur Buddhist Vihara Police Helpdesk',
      phone: '01320-128098',
      address: 'Somapura Mahavihara Gate, Paharpur, Badalgachhi',
    },
    hospital: {
      name: 'Naogaon 250 Bed General Hospital',
      phone: '0741-62345',
      ambulance: '01712-984512',
      address: 'Sadar Hospital Road, Naogaon',
    },
    fireService: {
      name: 'Badalgachhi / Naogaon Fire Station',
      phone: '0741-62222',
      address: 'Main Road, Naogaon',
    },
    policeControl: {
      name: 'Naogaon Police Control Room',
      phone: '01320-128099',
    },
    tips: 'Keep physical tickets handy. Tour early morning or late afternoon to avoid mid-day sun exposure.',
  },
  {
    district: 'Chittagong',
    division: 'Chittagong',
    isMajorZone: false,
    touristPolice: {
      name: 'Patenga Beach Tourist Police Outpost',
      phone: '01320-177610',
      address: 'Patenga Sea Beach Promenade, Chattogram',
    },
    hospital: {
      name: 'Chittagong Medical College Hospital (CMCH)',
      phone: '031-619400',
      ambulance: '01730-324784',
      address: 'KB Fazlul Kader Road, Chattogram',
    },
    fireService: {
      name: 'Agrabad Fire Station & Control',
      phone: '031-716326',
      address: 'Agrabad Commercial Area, Chattogram',
    },
    policeControl: {
      name: 'CMP Control Room',
      phone: '01320-050998',
    },
    tips: 'Be aware of rough water and sharp boulders near the Patenga seawall during high tide.',
  },
  {
    district: 'Bogra',
    division: 'Rajshahi',
    isMajorZone: false,
    touristPolice: {
      name: 'Mahasthangarh Historic Site Police Outpost',
      phone: '01320-126098',
      address: 'Mahasthangarh Museum & Citadel Complex, Shibganj',
    },
    hospital: {
      name: 'Shaheed Ziaur Rahman Medical College Hospital',
      phone: '051-65487',
      ambulance: '01711-456789',
      address: 'Silimpur, Bogura',
    },
    fireService: {
      name: 'Bogura Fire Station',
      phone: '051-62222',
      address: 'Jhautola, Bogura',
    },
    policeControl: {
      name: 'Bogura Police Control',
      phone: '01320-126099',
    },
    tips: 'Hire authorized tour guides with government credentials at the museum entrance.',
  },
]

export const SAFETY_GUIDES = [
  {
    title: 'Sea Beach & Tide Safety',
    icon: '🌊',
    tips: [
      'Always observe beach warning flags: Green flag = safe for swimming, Yellow flag = caution, Red flag = danger (swimming strictly prohibited).',
      'Never go into the ocean alone, intoxicated, or after sunset.',
      'If caught in a rip current, do not panic or swim against it. Swim parallel to the shore until free.',
      'Keep the local Tourist Police hotline (01320-177600) saved before stepping onto the beach.',
    ],
  },
  {
    title: 'Hill Tracts Travel & Security',
    icon: '⛰️',
    tips: [
      'Foreign tourists must carry passport copies and register at designated security checkposts in Bandarban & Rangamati.',
      'Always hire certified local guides and registered four-wheel drive (Chander Gari) vehicles for remote trail travel.',
      'Finish trekking and return to your resort/town before sunset.',
      'Maintain respectful communication with indigenous communities and obtain consent before taking portraits.',
    ],
  },
  {
    title: 'Medical Emergencies & First Aid',
    icon: '🩺',
    tips: [
      'Call 999 or 16263 (Shastho Batayan) immediately for ambulance dispatch and live doctor assistance.',
      'Carry essential prescription medications, oral rehydration salts (ORS), antiseptic wipes, and water purification tablets.',
      'During monsoon season, protect yourself against mosquito-borne dengue and malaria in hill and forest regions.',
      'Keep emergency medical contacts and blood group details in your mobile wallet.',
    ],
  },
  {
    title: 'Transport & Highway Safety',
    icon: '🚌',
    tips: [
      'Call Highway Police Helpline (01320-182555) in case of any road breakdown or harassment on national highways.',
      'Never accept open food or drink from unknown fellow travelers on long-distance buses, trains, or launches (Dhutura / Agyan party alert).',
      'Verify launch boat capacity and confirm life jackets are accessible prior to river cruising.',
    ],
  },
]

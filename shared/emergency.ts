import type { SupportedLanguage } from './types.js';

export const EMERGENCY_CATEGORY_IDS = [
  'medical_help',
  'personal_safety',
  'lost_child',
  'lost_belongings',
  'fire_smoke',
  'suspicious_item',
  'accessibility_assistance',
  'other_emergency',
] as const;

export type EmergencyCategoryId = (typeof EMERGENCY_CATEGORY_IDS)[number];

export const EMERGENCY_SITUATION_IDS = [
  'medical_emergency',
  'feeling_unwell',
  'injury_fall',
  'lost_child',
  'lost_belongings',
  'personal_safety',
  'suspicious_item',
  'fire_smoke',
  'accessibility_emergency',
  'other_emergency',
] as const;

export type EmergencySituationId = (typeof EMERGENCY_SITUATION_IDS)[number];

export type EmergencyUrgencyLevel = 'critical' | 'urgent' | 'standard';

export type EmergencyContactCategory =
  | 'emergency_services'
  | 'metro_customer_support'
  | 'station_help_desk'
  | 'metro_security'
  | 'medical_assistance';

export interface EmergencyContactItem {
  id: string;
  category: EmergencyContactCategory;
  label: Record<SupportedLanguage, string>;
  phoneNumber: string | null;
  verified: boolean;
  official: boolean;
  sourceRef?: string;
  fallbackGuidance: Record<SupportedLanguage, string>;
}

export interface EmergencySituationGuidance {
  situationId: EmergencySituationId;
  categoryId: EmergencyCategoryId;
  urgency: EmergencyUrgencyLevel;
  recommend112: boolean;
  title: Record<SupportedLanguage, string>;
  steps: Record<SupportedLanguage, string[]>;
  doNotList: Record<SupportedLanguage, string[]>;
  immediateAction: Record<SupportedLanguage, string>;
}

export const CATEGORY_DEFAULT_SITUATION: Record<EmergencyCategoryId, EmergencySituationId> = {
  medical_help: 'medical_emergency',
  personal_safety: 'personal_safety',
  lost_child: 'lost_child',
  lost_belongings: 'lost_belongings',
  fire_smoke: 'fire_smoke',
  suspicious_item: 'suspicious_item',
  accessibility_assistance: 'accessibility_emergency',
  other_emergency: 'other_emergency',
};

export const CATEGORY_SITUATIONS: Record<EmergencyCategoryId, EmergencySituationId[]> = {
  medical_help: ['medical_emergency', 'feeling_unwell', 'injury_fall'],
  personal_safety: ['personal_safety'],
  lost_child: ['lost_child'],
  lost_belongings: ['lost_belongings'],
  fire_smoke: ['fire_smoke'],
  suspicious_item: ['suspicious_item'],
  accessibility_assistance: ['accessibility_emergency'],
  other_emergency: ['other_emergency'],
};

export const EMERGENCY_SERVICE_DISCLAIMER: Record<SupportedLanguage, string> = {
  en: 'MetroMitra AI does not replace emergency services, metro staff, or professional medical care. In serious danger, call 112 or alert nearby station staff immediately.',
  mr: 'MetroMitra AI आपत्कालीन सेवा, मेट्रो कर्मचारी किंवा वैद्यकीय उपचारांची जागा घेत नाही. गंभीर परिस्थितीत तात्काळ ११२ वर कॉल करा किंवा स्थानक कर्मचाऱ्यांना कळवा.',
  hi: 'MetroMitra AI आपातकालीन सेवाओं, मेट्रो स्टाफ़ या चिकित्सा सहायता का विकल्प नहीं है। गंभीर खतरे में तुरंत 112 पर कॉल करें या नजदीकी स्टेशन स्टाफ़ को बताएं।',
};

export const EMERGENCY_STATION_UNAVAILABLE_MSG: Record<SupportedLanguage, string> = {
  en: 'Station-specific emergency information is not available. Please contact nearby metro staff or emergency services.',
  mr: 'या स्थानकाची विशिष्ट आपत्कालीन माहिती उपलब्ध नाही. कृपया जवळच्या मेट्रो कर्मचाऱ्यांशी किंवा आपत्कालीन सेवेशी संपर्क साधा.',
  hi: 'स्टेशन-विशिष्ट आपातकालीन जानकारी उपलब्ध नहीं है। कृपया नजदीकी मेट्रो स्टाफ़ या आपातकालीन सेवाओं से संपर्क करें।',
};

export const EMERGENCY_REPORT_DISCLAIMER: Record<SupportedLanguage, string> = {
  en: 'Submitting this report does not guarantee an immediate emergency response. For urgent situations, contact emergency services or station staff directly.',
  mr: 'हा अहवाल सबमिट केल्याने तात्काळ आपत्कालीन मदत मिळेलच याची खात्री नाही. तातडीच्या मदतीसाठी थेट ११२ किंवा स्थानक कर्मचाऱ्यांशी संपर्क साधा.',
  hi: 'यह रिपोर्ट सबमिट करने से तत्काल आपातकालीन सहायता की गारंटी नहीं मिलती। तुरंत मदद के लिए सीधे 112 या स्टेशन स्टाफ़ से संपर्क करें।',
};

export const EMERGENCY_OFFLINE_REPORT_NOTICE: Record<SupportedLanguage, string> = {
  en: 'You are offline. Online report submission cannot reach metro staff right now — call 112 or speak directly with nearby station staff.',
  mr: 'इंटरनेट बंद आहे. ऑनलाइन तक्रार सध्या पाठवता येत नाही — कृपया ११२ वर कॉल करा किंवा जवळच्या स्थानक कर्मचाऱ्यांना भेटा.',
  hi: 'आप ऑफ़लाइन हैं। ऑनलाइन रिपोर्ट अभी भेजी नहीं जा सकती — कृपया 112 पर कॉल करें या नजदीकी स्टेशन स्टाफ़ से सीधे मदद लें।',
};

export const VERIFIED_STATIC_EMERGENCY_CONTACTS: EmergencyContactItem[] = [
  {
    id: 'india-emergency-112',
    category: 'emergency_services',
    label: {
      en: 'National Emergency Helpline (Police, Fire & Ambulance)',
      mr: 'राष्ट्रीय आपत्कालीन मदत क्रमांक (पोलीस, अग्निशमन, रुग्णवाहिका)',
      hi: 'राष्ट्रीय आपातकालीन हेल्पलाइन (पुलिस, अग्निशमन और एम्बुलेंस)',
    },
    phoneNumber: '112',
    verified: true,
    official: true,
    sourceRef: 'india:erms:112',
    fallbackGuidance: {
      en: 'Call 112 immediately for Police, Fire, or Medical Emergency anywhere in India.',
      mr: 'भारतात कोठेही पोलीस, अग्निशमन किंवा वैद्यकीय मदतीसाठी ११२ वर कॉल करा.',
      hi: 'भारत में कहीं भी पुलिस, अग्निशमन या चिकित्सा सहायता के लिए तुरंत 112 पर कॉल करें।',
    },
  },
  {
    id: 'station-help-desk',
    category: 'station_help_desk',
    label: {
      en: 'Station Help Desk / Concourse Staff',
      mr: 'स्थानक मदत कक्ष / कर्मचारी',
      hi: 'स्टेशन हेल्प डेस्क / कॉनकोर्स स्टाफ़',
    },
    phoneNumber: null,
    verified: false,
    official: true,
    fallbackGuidance: {
      en: 'Go to the nearest staffed ticket gate, customer care counter, or platform attendant.',
      mr: 'जवळचे तिकीट गेट, ग्राहक सेवा केंद्र किंवा प्लॅटफॉर्म कर्मचाऱ्यांशी संपर्क साधा.',
      hi: 'निकटतम टिकट गेट, ग्राहक सेवा काउंटर या प्लेटफ़ॉर्म स्टाफ़ के पास जाएं।',
    },
  },
  {
    id: 'metro-security',
    category: 'metro_security',
    label: {
      en: 'Station Security Personnel',
      mr: 'स्थानक सुरक्षा रक्षक',
      hi: 'स्टेशन सुरक्षा कर्मी',
    },
    phoneNumber: null,
    verified: false,
    official: true,
    fallbackGuidance: {
      en: 'Alert uniformed security personnel at bag screening checkpoints or call 112.',
      mr: 'सुरक्षा तपासणी केंद्रावरील रक्षकांना कळवा किंवा ११२ वर कॉल करा.',
      hi: 'सुरक्षा जांच बिंदु पर सुरक्षा कर्मियों को बताएं या 112 पर कॉल करें।',
    },
  },
];

export const EMERGENCY_GUIDANCE_LIBRARY: Record<
  EmergencySituationId,
  EmergencySituationGuidance
> = {
  medical_emergency: {
    situationId: 'medical_emergency',
    categoryId: 'medical_help',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Medical Emergency',
      mr: 'वैद्यकीय आणीबाणी',
      hi: 'चिकित्सा आपातकाल',
    },
    immediateAction: {
      en: 'Call 112 immediately and alert nearby metro staff.',
      mr: 'तात्काळ ११२ वर कॉल करा आणि जवळच्या मेट्रो कर्मचाऱ्यांना कळवा.',
      hi: 'तुरंत 112 पर कॉल करें और नजदीकी मेट्रो स्टाफ़ को बताएं।',
    },
    steps: {
      en: [
        'Seek immediate help from nearby metro staff.',
        "Use the station's official emergency assistance facility if available.",
        'If the situation is serious, contact emergency services (112) immediately.',
        'Do not delay urgent help while using the application.',
      ],
      mr: [
        'जवळच्या मेट्रो कर्मचाऱ्यांची तात्काळ मदत घ्या.',
        'स्थानकातील अधिकृत आपत्कालीन मदत कक्ष किंवा इंटरकॉम उपलब्ध असल्यास वापरा.',
        'परिस्थिती गंभीर असल्यास तात्काळ ११२ (रुग्णवाहिका/आपत्कालीन सेवा) वर संपर्क साधा.',
        'अॅप वापरताना तातडीच्या मदतीला उशीर करू नका.',
      ],
      hi: [
        'नजदीकी मेट्रो स्टाफ़ से तुरंत मदद मांगें।',
        'यदि उपलब्ध हो तो स्टेशन की आधिकारिक आपातकालीन सहायता सुविधा का उपयोग करें।',
        'स्थिति गंभीर होने पर तुरंत आपातकालीन सेवाओं (112) को कॉल करें।',
        'ऐप का उपयोग करते समय तत्काल मदद में देरी न करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not rely on this app for medical diagnosis or treatment advice.',
        'Do not board a moving train if the passenger needs urgent care.',
      ],
      mr: [
        'वैद्यकीय निदान किंवा उपचारांसाठी अॅपवर अवलंबून राहू नका.',
        'प्रवाशाला तातडीची गरज असताना चालत्या ट्रेनमध्ये चढण्याचा प्रयत्न करू नका.',
      ],
      hi: [
        'चिकित्सा जांच या इलाज की सलाह के लिए ऐप पर निर्भर न रहें।',
        'तुरंत देखभाल की ज़रूरत होने पर ट्रेन में न चढ़ें।',
      ],
    },
  },
  feeling_unwell: {
    situationId: 'feeling_unwell',
    categoryId: 'medical_help',
    urgency: 'urgent',
    recommend112: true,
    title: {
      en: 'Passenger Feeling Unwell',
      mr: 'प्रवाशाला अस्वस्थ वाटणे',
      hi: 'यात्री की तबीयत खराब लगना',
    },
    immediateAction: {
      en: 'Sit in a safe place away from platform edges and inform metro staff.',
      mr: 'प्लॅटफॉर्मच्या कडेपासून दूर सुरक्षित ठिकाणी बसा आणि मेट्रो कर्मचाऱ्यांना कळवा.',
      hi: 'प्लेटफ़ॉर्म के किनारे से दूर सुरक्षित स्थान पर बैठें और मेट्रो स्टाफ़ को बताएं।',
    },
    steps: {
      en: [
        'Step away from the platform edge or crowded doorway and sit calmly.',
        'Inform the nearest metro staff member, guard, or fellow passenger for help.',
        'Ask station staff for drinking water or official first-aid support.',
        'Call 112 right away if symptoms worsen, such as dizziness, chest pain, or fainting.',
      ],
      mr: [
        'प्लॅटफॉर्मच्या कडेपासून आणि गर्दीपासून दूर सरकून शांतपणे बसा.',
        'जवळच्या मेट्रो कर्मचाऱ्याला किंवा सुरक्षारक्षकाला मदतीसाठी सांगा.',
        'पिण्याचे पाणी किंवा प्राथमिक वैद्यकीय मदतीसाठी कर्मचाऱ्यांशी संपर्क साधा.',
        'चक्कर येणे, छातीत दुखणे किंवा बेशुद्ध होणे असे जाणवल्यास तात्काळ ११२ वर कॉल करा.',
      ],
      hi: [
        'प्लेटफ़ॉर्म के किनारे या भीड़ से दूर हटकर सुरक्षित जगह बैठ जाएं।',
        'नजदीकी मेट्रो स्टाफ़, सुरक्षा कर्मी या सहयात्री को मदद के लिए बताएं।',
        'स्टेशन स्टाफ़ से पीने का पानी या प्राथमिक चिकित्सा सहायता मांगें।',
        'चक्कर आने, सीने में दर्द या स्थिति बिगड़ने पर तुरंत 112 पर कॉल करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not stand close to the yellow tactile edge if feeling dizzy.',
        'Do not attempt to use stairs alone if feeling weak.',
      ],
      mr: [
        'चक्कर येत असल्यास प्लॅटफॉर्मच्या कडेजवळ उभे राहू नका.',
        'अशक्तपणा असताना एकट्याने पायऱ्या उतरू नका.',
      ],
      hi: [
        'चक्कर आने पर प्लेटफ़ॉर्म के किनारे के पास खड़े न रहें।',
        'कमज़ोरी महसूस होने पर अकेले सीढ़ियों का उपयोग न करें।',
      ],
    },
  },
  injury_fall: {
    situationId: 'injury_fall',
    categoryId: 'medical_help',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Passenger Injury or Fall',
      mr: 'प्रवासी पडणे किंवा दुखापत होणे',
      hi: 'यात्री का गिरना या चोट लगना',
    },
    immediateAction: {
      en: 'Alert nearby metro staff and call 112 if the injury is serious.',
      mr: 'जवळच्या मेट्रो कर्मचाऱ्यांची मदत घ्या आणि गंभीर दुखापत असल्यास ११२ वर कॉल करा.',
      hi: 'नजदीकी मेट्रो स्टाफ़ को बुलाएं और गंभीर चोट होने पर 112 पर कॉल करें।',
    },
    steps: {
      en: [
        'Ask nearby station staff for immediate assistance.',
        'Avoid moving an injured person unnecessarily if a serious injury is suspected.',
        'Contact emergency services (112) when required.',
        'Follow instructions from trained responders and station personnel.',
      ],
      mr: [
        'जवळच्या स्थानक कर्मचाऱ्यांना तात्काळ मदतीसाठी बोलवा.',
        'गंभीर दुखापतीची शक्यता असल्यास जखमी व्यक्तीला विनाकारण हलवू नका.',
        'गरज असल्यास तात्काळ आपत्कालीन सेवेशी (११२) संपर्क साधा.',
        'प्रशिक्षित बचाव कर्मचारी आणि स्थानक अधिकाऱ्यांच्या सूचनांचे पालन करा.',
      ],
      hi: [
        'तुरंत सहायता के लिए नजदीकी स्टेशन स्टाफ़ से कहें।',
        'गंभीर चोट की आशंका होने पर घायल व्यक्ति को अनावश्यक रूप से न हिलाएं।',
        'आवश्यकता पड़ने पर तुरंत आपातकालीन सेवा (112) पर कॉल करें।',
        'प्रशिक्षित बचाव कर्मियों और स्टेशन स्टाफ़ के निर्देशों का पालन करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not move a person with suspected neck, back, or head injury unless in immediate danger.',
        'Do not block staff or responder access around the injured person.',
      ],
      mr: [
        'तात्काळ धोका नसल्यास मान, पाठ किंवा डोक्याला इजा झालेल्या व्यक्तीला हलवू नका.',
        'जखमी व्यक्तीभोवती गर्दी करून मदत मार्गात अडथळा आणू नका.',
      ],
      hi: [
        'यदि तत्काल खतरा न हो तो गर्दन, पीठ या सिर की चोट वाले व्यक्ति को न हिलाएं।',
        'घायल व्यक्ति के आसपास भीड़ लगाकर बचाव कार्य में बाधा न डालें।',
      ],
    },
  },
  lost_child: {
    situationId: 'lost_child',
    categoryId: 'lost_child',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Lost Child or Separated Person',
      mr: 'हरवलेले मूल किंवा वेगळी झालेली व्यक्ती',
      hi: 'खोया हुआ बच्चा या बिछड़ा हुआ व्यक्ति',
    },
    immediateAction: {
      en: 'Contact station staff immediately and stay at a staffed location.',
      mr: 'तात्काळ मेट्रो कर्मचाऱ्यांशी संपर्क साधा आणि कर्मचारी असलेल्या सुरक्षित ठिकाणी थांबा.',
      hi: 'तुरंत मेट्रो स्टाफ़ से संपर्क करें और स्टाफ़ वाले सुरक्षित स्थान पर रुकें।',
    },
    steps: {
      en: [
        'Contact metro staff or security personnel immediately.',
        'Move to a safe, staffed location such as the ticket counter or help desk if possible.',
        'Provide the last known station, time, and clothing description to staff only.',
        'Do not leave the station to search alone if doing so could create additional risk.',
      ],
      mr: [
        'तात्काळ मेट्रो कर्मचारी किंवा सुरक्षा रक्षकांशी संपर्क साधा.',
        'शक्य असल्यास तिकीट खिडकी किंवा मदत कक्षासारख्या कर्मचारी असलेल्या सुरक्षित ठिकाणी थांबा.',
        'शेवटचे माहित असलेले स्थानक, वेळ आणि कपड्यांचे वर्णन केवळ अधिकृत कर्मचाऱ्यांना द्या.',
        'अधिक धोका निर्माण होऊ शकतो म्हणून एकट्याने शोधण्यासाठी स्थानक सोडून बाहेर जाऊ नका.',
      ],
      hi: [
        'तुरंत मेट्रो स्टाफ़ या सुरक्षा कर्मियों से संपर्क करें।',
        'संभव हो तो टिकट काउंटर या हेल्प डेस्क जैसे स्टाफ़ वाले सुरक्षित स्थान पर जाएं।',
        'अंतिम ज्ञात स्टेशन, समय और कपड़ों का विवरण केवल अधिकृत स्टाफ़ को दें।',
        'अतिरिक्त जोखिम से बचने के लिए अकेले खोजने स्टेशन से बाहर न निकलें।',
      ],
    },
    doNotList: {
      en: [
        "Do not share or post a child's personal details publicly.",
        'Do not ask unverified strangers to search outside the station.',
      ],
      mr: [
        'मुलाची वैयक्तिक माहिती सार्वजनिक ठिकाणी किंवा ऑनलाइन उघड करू नका.',
        'स्थानकाबाहेर शोधण्यासाठी अनोळखी व्यक्तींवर अवलंबून राहू नका.',
      ],
      hi: [
        'बच्चे की व्यक्तिगत जानकारी सार्वजनिक रूप से साझा न करें।',
        'स्टेशन के बाहर खोजने के लिए अनजान लोगों पर भरोसा न करें।',
      ],
    },
  },
  lost_belongings: {
    situationId: 'lost_belongings',
    categoryId: 'lost_belongings',
    urgency: 'standard',
    recommend112: false,
    title: {
      en: 'Lost Belongings',
      mr: 'हरवलेले सामान',
      hi: 'खोया हुआ सामान',
    },
    immediateAction: {
      en: 'Report immediately at the Station Help Desk / Customer Care counter.',
      mr: 'तात्काळ स्थानकातील मदत कक्ष / ग्राहक सेवा केंद्रात नोंदवा.',
      hi: 'तुरंत स्टेशन हेल्प डेस्क / ग्राहक सेवा काउंटर पर सूचना दें।',
    },
    steps: {
      en: [
        'Approach the Station Help Desk or customer care counter immediately.',
        'Share the train direction, approximate time, station name, and item description.',
        'If personal documents, wallet, or phone were stolen, call 112 or file an official police report.',
      ],
      mr: [
        'तात्काळ स्थानकातील मदत कक्ष किंवा ग्राहक सेवा केंद्रावर जा.',
        'ट्रेनची दिशा, अंदाजे वेळ, स्थानकाचे नाव आणि वस्तूचे वर्णन कर्मचाऱ्यांना सांगा.',
        'महत्त्वाची कागदपत्रे, पाकीट किंवा फोन चोरीला गेल्यास ११२ किंवा पोलिसांकडे तक्रार नोंदवा.',
      ],
      hi: [
        'तुरंत स्टेशन हेल्प डेस्क या ग्राहक सेवा काउंटर पर जाएं।',
        'स्टाफ़ को ट्रेन की दिशा, अनुमानित समय, स्टेशन का नाम और सामान का विवरण बताएं।',
        'यदि पहचान पत्र, बटुआ या फ़ोन चोरी हुआ है, तो 112 पर कॉल करें या पुलिस रिपोर्ट दर्ज कराएं।',
      ],
    },
    doNotList: {
      en: [
        'Do not re-enter track areas or cross safety gates to retrieve dropped items — ask station staff.',
      ],
      mr: [
        'पडलेली वस्तू उचलण्यासाठी रेल्वे रूळ किंवा सुरक्षा रेषेपलीकडे जाऊ नका — कर्मचाऱ्यांना सांगा.',
      ],
      hi: [
        'गिरे हुए सामान को उठाने के लिए ट्रैक या प्रतिबंधित क्षेत्र में न जाएं — स्टाफ़ से मदद लें।',
      ],
    },
  },
  personal_safety: {
    situationId: 'personal_safety',
    categoryId: 'personal_safety',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Personal Safety or Harassment',
      mr: 'वैयक्तिक सुरक्षा किंवा त्रास',
      hi: 'व्यक्तिगत सुरक्षा या उत्पीड़न',
    },
    immediateAction: {
      en: 'Move to a staffed or well-lit populated area and contact staff or 112.',
      mr: 'कर्मचारी किंवा इतर प्रवासी असलेल्या सुरक्षित भागात जा आणि कर्मचाऱ्यांना किंवा ११२ ला कळवा.',
      hi: 'स्टाफ़ या भीड़ वाले सुरक्षित स्थान पर जाएं और स्टाफ़ या 112 से संपर्क करें।',
    },
    steps: {
      en: [
        'Move towards a staffed or populated area (ticket counter, security checkpoint, or illuminated concourse) if safe.',
        'Contact metro staff, uniformed security, or emergency services (112) immediately.',
        'Avoid confronting a threatening person directly.',
        'Use official station reporting and police channels where available.',
      ],
      mr: [
        'सुरक्षित असल्यास कर्मचारी किंवा इतर प्रवासी असलेल्या ठिकाणी (तिकीट खिडकी, सुरक्षा केंद्र) जा.',
        'तात्काळ मेट्रो कर्मचारी, सुरक्षा रक्षक किंवा ११२ आपत्कालीन क्रमांकाशी संपर्क साधा.',
        'धमकी देणाऱ्या किंवा त्रास देणाऱ्या व्यक्तीशी थेट वाद किंवा संघर्ष टाळा.',
        'अधिकृत स्थानक तक्रार आणि पोलीस मदतीचा वापर करा.',
      ],
      hi: [
        'सुरक्षित होने पर स्टाफ़ या अन्य यात्रियों वाले स्थान (टिकट काउंटर, सुरक्षा चौकी) की ओर जाएं।',
        'तुरंत मेट्रो स्टाफ़, सुरक्षा कर्मियों या आपातकालीन सेवा 112 से संपर्क करें।',
        'खतरनाक या परेशान करने वाले व्यक्ति से सीधे टकराव से बचें।',
        'उपलब्ध होने पर आधिकारिक स्टेशन या पुलिस शिकायत चैनल का उपयोग करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not stay in an isolated corner or confront an aggressive person alone.',
      ],
      mr: [
        'निर्जन कोपऱ्यात थांबू नका किंवा एकट्याने समोरच्याशी भांडू नका.',
      ],
      hi: [
        'सुनसान कोने में न रुकें और न ही किसी आक्रामक व्यक्ति से अकेले उलझें।',
      ],
    },
  },
  fire_smoke: {
    situationId: 'fire_smoke',
    categoryId: 'fire_smoke',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Fire or Smoke Concern',
      mr: 'आग किंवा धूर दिसणे',
      hi: 'आग या धुएं की स्थिति',
    },
    immediateAction: {
      en: 'Move away from smoke, alert station staff immediately, and follow evacuation signs.',
      mr: 'धुरापासून दूर सुरक्षित ठिकाणी जा, तात्काळ कर्मचाऱ्यांना कळवा आणि बाहेर पडण्याच्या सूचना पाळा.',
      hi: 'धुएं से दूर हटें, तुरंत स्टेशन स्टाफ़ को बताएं और निकासी निर्देशों का पालन करें।',
    },
    steps: {
      en: [
        'Follow official station evacuation instructions and personnel directions.',
        'Move calmly away from immediate smoke or heat if safe to do so.',
        'Alert nearby station staff or call 112 if safe.',
        'Stay low if smoke is heavy and cover your nose and mouth with cloth if needed.',
      ],
      mr: [
        'स्थानकातील अधिकृत बाहेर पडण्याच्या सूचना आणि कर्मचाऱ्यांच्या मार्गदर्शनाचे पालन करा.',
        'सुरक्षित असल्यास आग किंवा धुरापासून शांतपणे दूर जा.',
        'जवळच्या स्थानक कर्मचाऱ्यांना कळवा किंवा ११२ वर कॉल करा.',
        'धूर जास्त असल्यास खाली वाकून चाला आणि आवश्यक असल्यास नाकातोंडावर कापड ठेवा.',
      ],
      hi: [
        'आधिकारिक स्टेशन निकासी निर्देशों और कर्मियों के मार्गदर्शन का पालन करें।',
        'सुरक्षित होने पर आग या धुएं से शांत रहते हुए दूर हटें।',
        'नजदीकी स्टेशन स्टाफ़ को तुरंत बताएं या 112 पर कॉल करें।',
        'धुआं अधिक होने पर झुककर चलें और जरूरत पड़ने पर मुंह व नाक कपड़े से ढकें।',
      ],
    },
    doNotList: {
      en: [
        'Do not use lifts during a fire evacuation unless official emergency personnel instruct otherwise.',
        'Do not stop to collect heavy bags during an evacuation.',
      ],
      mr: [
        'अधिकृत आपत्कालीन कर्मचाऱ्यांनी सांगितल्याशिवाय आगीच्या वेळी लिफ्ट वापरू नका.',
        'बाहेर पडताना जड बॅगा उचलण्यासाठी थांबू नका.',
      ],
      hi: [
        'आधिकारिक आपातकालीन कर्मियों के निर्देश के बिना आग की निकासी में लिफ़्ट का उपयोग न करें।',
        'निकासी के समय भारी सामान उठाने के लिए न रुकें।',
      ],
    },
  },
  suspicious_item: {
    situationId: 'suspicious_item',
    categoryId: 'suspicious_item',
    urgency: 'critical',
    recommend112: true,
    title: {
      en: 'Suspicious or Unattended Item',
      mr: 'संशयास्पद किंवा बेवारस वस्तू',
      hi: 'संदिग्ध या लावारिस वस्तु',
    },
    immediateAction: {
      en: 'Do NOT touch or move it. Move away and inform station staff or security immediately.',
      mr: 'वस्तूला हात लावू नका किंवा हलवू नका. दूर जा आणि तात्काळ कर्मचारी किंवा सुरक्षारक्षकांना कळवा.',
      hi: 'वस्तु को न छुएं और न हिलाएं। दूर हटें और तुरंत स्टाफ़ या सुरक्षा को सूचित करें।',
    },
    steps: {
      en: [
        'Do not touch, open, shake, or move the item.',
        'Move yourself and others calmly away from the area.',
        'Inform metro staff or security personnel immediately.',
        'Follow official instructions from security responders and call 112 if staff are not nearby.',
      ],
      mr: [
        'संशयास्पद वस्तूला हात लावू नका, उघडू नका किंवा हलवू नका.',
        'स्वतः आणि इतरांना त्या भागातून शांतपणे दूर न्या.',
        'मेट्रो कर्मचारी किंवा सुरक्षा रक्षकांना तात्काळ कळवा.',
        'सुरक्षा कर्मचाऱ्यांच्या अधिकृत सूचना पाळा आणि जवळ कर्मचारी नसल्यास ११२ वर कॉल करा.',
      ],
      hi: [
        'संदिग्ध वस्तु को न छुएं, न खोलें और न ही हिलाएं।',
        'स्वयं और आसपास के लोगों को शांत रहकर वहां से दूर ले जाएं।',
        'मेट्रो स्टाफ़ या सुरक्षा कर्मियों को तुरंत सूचित करें।',
        'सुरक्षा बलों के आधिकारिक निर्देशों का पालन करें और पास स्टाफ़ न होने पर 112 पर कॉल करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not touch or move the unattended item under any circumstance.',
        'Do not gather or take close-up photos next to the suspicious object.',
      ],
      mr: [
        'कोणत्याही परिस्थितीत बेवारस वस्तूला स्पर्श करू नका किंवा हलवू नका.',
        'वस्तूजवळ गर्दी करू नका किंवा जवळून फोटो काढू नका.',
      ],
      hi: [
        'किसी भी स्थिति में लावारिस वस्तु को न छुएं और न हिलाएं।',
        'संदिग्ध वस्तु के पास भीड़ न लगाएं या करीब से फ़ोटो न लें।',
      ],
    },
  },
  accessibility_emergency: {
    situationId: 'accessibility_emergency',
    categoryId: 'accessibility_assistance',
    urgency: 'urgent',
    recommend112: true,
    title: {
      en: 'Accessibility Assistance Emergency',
      mr: 'सुलभता / व्हीलचेअर तातडीची मदत',
      hi: 'सुगम्यता / व्हीलचेयर आपातकालीन सहायता',
    },
    immediateAction: {
      en: 'Stay clear of platform edges and ask station staff for urgent lift or wheelchair help.',
      mr: 'प्लॅटफॉर्मच्या कडेपासून सुरक्षित अंतरावर थांबा आणि तातडीच्या लिफ्ट किंवा व्हीलचेअर मदतीसाठी कर्मचाऱ्यांना कळवा.',
      hi: 'प्लेटफ़ॉर्म के किनारे से सुरक्षित दूरी पर रुकें और तुरंत लिफ़्ट या व्हीलचेयर मदद के लिए स्टाफ़ को बताएं।',
    },
    steps: {
      en: [
        'Move to a flat, visible area away from the platform edge or lift doors.',
        'Ask nearby station staff, security personnel, or passengers to alert the station controller.',
        'If trapped inside a lift, stay calm and press the cabin emergency intercom/alarm button or call 112 if unresponsive.',
        'You can also show the Smart Staff Assistance Card in your preferred language.',
      ],
      mr: [
        'प्लॅटफॉर्मच्या कडेपासून किंवा लिफ्ट दरवाजांपासून सुरक्षित, समतल व स्पष्ट दिसणाऱ्या जागी थांबा.',
        'जवळच्या मेट्रो कर्मचाऱ्याला किंवा सुरक्षारक्षकाला स्टेशन कंट्रोलरला कळवण्यास सांगा.',
        'लिफ्टमध्ये अडकल्यास शांत राहा आणि लिफ्टमधील आपत्कालीन अलार्म/इंटरकॉम बटण दाबा किंवा प्रतिसाद न मिळाल्यास ११२ वर कॉल करा.',
        'कर्मचाऱ्यांना दाखवण्यासाठी तुम्ही स्मार्ट मदत कार्ड देखील वापरू शकता.',
      ],
      hi: [
        'प्लेटफ़ॉर्म के किनारे या लिफ़्ट दरवाज़ों से दूर समतल और स्पष्ट दिखने वाले स्थान पर रुकें।',
        'नजदीकी स्टेशन स्टाफ़ या सुरक्षा कर्मी से स्टेशन कंट्रोलर को सूचित करने का अनुरोध करें।',
        'लिफ़्ट में फंसने पर शांत रहें, केबिन में आपातकालीन अलार्म/इंटरकॉम बटन दबाएं या मदद न मिलने पर 112 पर कॉल करें।',
        'आप स्टाफ़ को दिखाने के लिए स्मार्ट सहायता कार्ड का भी उपयोग कर सकते हैं।',
      ],
    },
    doNotList: {
      en: [
        'Do not attempt to force open lift doors or use escalators with a wheelchair.',
      ],
      mr: [
        'लिफ्टचे दरवाजे जबरदस्ती उघडण्याचा प्रयत्न करू नका किंवा व्हीलचेअरसह एस्कलेटर वापरू नका.',
      ],
      hi: [
        'लिफ़्ट के दरवाज़े जबरदस्ती खोलने की कोशिश न करें और व्हीलचेयर के साथ एस्केलेटर का उपयोग न करें।',
      ],
    },
  },
  other_emergency: {
    situationId: 'other_emergency',
    categoryId: 'other_emergency',
    urgency: 'urgent',
    recommend112: true,
    title: {
      en: 'Other Urgent Station Situation',
      mr: 'इतर तातडीची स्थानक परिस्थिती',
      hi: 'अन्य तत्काल स्टेशन स्थिति',
    },
    immediateAction: {
      en: 'Move to a safe staffed area and contact station staff or 112.',
      mr: 'सुरक्षित कर्मचारी असलेल्या ठिकाणी जा आणि स्थानक कर्मचारी किंवा ११२ शी संपर्क साधा.',
      hi: 'सुरक्षित स्टाफ़ वाले क्षेत्र में जाएं और स्टेशन स्टाफ़ या 112 से संपर्क करें।',
    },
    steps: {
      en: [
        'Move away from any hazard and go toward a staffed ticket counter or help desk.',
        'Inform the nearest metro staff member or security officer clearly about what happened.',
        'Call 112 immediately if anyone is in danger or urgent emergency response is needed.',
      ],
      mr: [
        'धोक्याच्या जागेपासून दूर जा आणि कर्मचारी असलेल्या तिकीट खिडकी किंवा मदत कक्षाकडे जा.',
        'जवळच्या मेट्रो कर्मचाऱ्याला किंवा सुरक्षा अधिकाऱ्याला नेमकी परिस्थिती सांगा.',
        'कोणालाही धोका असल्यास किंवा तातडीची मदत हवी असल्यास ११२ वर कॉल करा.',
      ],
      hi: [
        'किसी भी खतरे से दूर हटकर स्टाफ़ वाले टिकट काउंटर या हेल्प डेस्क की ओर जाएं।',
        'नजदीकी मेट्रो स्टाफ़ या सुरक्षा अधिकारी को स्पष्ट रूप से स्थिति बताएं।',
        'किसी के खतरे में होने या तत्काल मदद की ज़रूरत पर तुरंत 112 पर कॉल करें।',
      ],
    },
    doNotList: {
      en: [
        'Do not enter restricted railway tracks, tunnels, or staff-only equipment rooms.',
      ],
      mr: [
        'प्रतिबंधित रेल्वे रूळ, बोगदे किंवा कर्मचारी कक्षांमध्ये प्रवेश करू नका.',
      ],
      hi: [
        'प्रतिबंधित रेलवे ट्रैक, सुरंगों या केवल-स्टाफ़ कक्षों में प्रवेश न करें।',
      ],
    },
  },
};

export function classifyEmergencyMessage(rawMessage: string): {
  categoryId: EmergencyCategoryId;
  situationId: EmergencySituationId;
} {
  const msg = rawMessage.toLowerCase();

  if (
    /\b(?:fire|smoke|burn|burning|flames)\b/i.test(msg) ||
    /(?:आग|धूर|धुआं|जळ|जलने)/u.test(rawMessage)
  ) {
    return { categoryId: 'fire_smoke', situationId: 'fire_smoke' };
  }

  if (
    /\b(?:suspicious|unattended|abandoned|unknown bag|unclaimed|bomb|package left)\b/i.test(msg) ||
    /(?:संशयास्पद|बेवारस|लावारिस|संदिग्ध|बॅग सापडली|बैग मिला)/u.test(rawMessage)
  ) {
    return { categoryId: 'suspicious_item', situationId: 'suspicious_item' };
  }

  if (
    /\b(?:lost my child|lost child|missing child|separated|cannot find my|lost my kid|lost son|lost daughter|lost mother|lost father)\b/i.test(
      msg,
    ) ||
    /(?:मूल हरवले|मुलगा हरवला|मुलगी हरवली|बच्चा खो|बिछड़|हरवलेली व्यक्ती)/u.test(rawMessage)
  ) {
    return { categoryId: 'lost_child', situationId: 'lost_child' };
  }

  if (
    /\b(?:harass|harassing|stalk|threaten|unsafe|grop|assault|abuse|following me|molest|eve teas)\b/i.test(
      msg,
    ) ||
    /(?:त्रास देत|छेडछाड|सुरक्षा|धमकी|उत्पीड़न|परेशान कर|पीछा)/u.test(rawMessage)
  ) {
    return { categoryId: 'personal_safety', situationId: 'personal_safety' };
  }

  if (
    /\b(?:fallen|fell down|injury|injured|bleeding|fracture|hurt|sprain|accident|collapsed)\b/i.test(
      msg,
    ) ||
    /(?:पडले|पडला|पडली|दुखापत|रक्त|चोट|गिर गया|गिर गई|अपघात|दुर्घटना)/u.test(rawMessage)
  ) {
    return { categoryId: 'medical_help', situationId: 'injury_fall' };
  }

  if (
    /\b(?:unwell|dizzy|faint|fainting|nausea|chest pain|breathless|sick|vomiting|weak|headache)\b/i.test(
      msg,
    ) ||
    /(?:अस्वस्थ|चक्कर|बेशुद्ध|उलटी|मळमळ|तबीयत|घबराहट|बेहोश)/u.test(rawMessage)
  ) {
    return { categoryId: 'medical_help', situationId: 'feeling_unwell' };
  }

  if (
    /\b(?:medical|ambulance|heart|seizure|unconscious|stroke|emergency room|doctor|paramedic)\b/i.test(
      msg,
    ) ||
    /(?:वैद्यकीय|रुग्णवाहिका|चिकित्सा|एम्बुलेंस|डॉक्टर)/u.test(rawMessage)
  ) {
    return { categoryId: 'medical_help', situationId: 'medical_emergency' };
  }

  if (
    /\b(?:wheelchair|stuck in lift|lift stuck|elevator stuck|accessibility help|need ramp|disabled assistance)\b/i.test(
      msg,
    ) ||
    /(?:व्हीलचेअर|व्हीलचेयर|लिफ्टमध्ये अडक|लिफ़्ट में फंस|दिव्यांग मदद)/u.test(rawMessage)
  ) {
    return {
      categoryId: 'accessibility_assistance',
      situationId: 'accessibility_emergency',
    };
  }

  if (
    /\b(?:lost|missing|left|forgot|dropped|stolen)\b.*\b(?:bag|wallet|purse|phone|laptop|luggage|item|belongings|keys)\b|\b(?:bag|wallet|purse|phone|laptop|luggage|belongings|keys)\b.*\b(?:lost|missing|stolen|dropped)\b|\b(?:theft|belongings)\b/i.test(
      msg,
    ) ||
    /(?:सामान हरव|बॅग हरव|पाकीट|फोन हरव|सामान खो|चोरी)/u.test(rawMessage)
  ) {
    return { categoryId: 'lost_belongings', situationId: 'lost_belongings' };
  }

  return { categoryId: 'other_emergency', situationId: 'other_emergency' };
}

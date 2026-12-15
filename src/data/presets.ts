import { CardTemplate, IdCardData, PresetLogoId } from '../types/idCard';
import { ReceiptData } from '../types/receipt';

export interface TemplateTheme {
  id: CardTemplate;
  nameEn: string;
  nameBn: string;
  primary: string;
  secondary: string;
  accent: string;
  surfaceTint: string;
  headerText: string;
}

export const CARD_TEMPLATES: Record<CardTemplate, TemplateTheme> = {
  'classic-navy': {
    id: 'classic-navy',
    nameEn: 'Classic Navy',
    nameBn: 'ক্লাসিক নেভি',
    primary: '#0F294A',
    secondary: '#1E3A5F',
    accent: '#C89B3C',
    surfaceTint: '#F8FAFC',
    headerText: '#FFFFFF',
  },
  'academic-emerald': {
    id: 'academic-emerald',
    nameEn: 'Emerald Crest',
    nameBn: 'এমেরাল্ড ক্রেস্ট',
    primary: '#064E3B',
    secondary: '#065F46',
    accent: '#D97706',
    surfaceTint: '#F7FBF9',
    headerText: '#FFFFFF',
  },
  'crimson-crest': {
    id: 'crimson-crest',
    nameEn: 'Official Crimson',
    nameBn: 'অফিশিয়াল লাল',
    primary: '#A10E14',
    secondary: '#7F1D1D',
    accent: '#D97706',
    surfaceTint: '#FFFFFF',
    headerText: '#FFFFFF',
  },
  'modern-slate': {
    id: 'modern-slate',
    nameEn: 'Modern Slate',
    nameBn: 'মডার্ন স্লেট',
    primary: '#1E293B',
    secondary: '#334155',
    accent: '#1D4ED8',
    surfaceTint: '#F8FAFC',
    headerText: '#FFFFFF',
  },
};

export function getPresetLogoSvgDataUrl(
  preset: PresetLogoId,
  color: string = '#0F294A',
  accent: string = '#C89B3C'
): string | null {
  if (preset === 'none') return null;

  let svg = '';
  if (preset === 'debiganj') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
      <defs>
        <path id="topArc" d="M 24,80 A 56,56 0 1,1 136,80" />
        <path id="botArc" d="M 138,84 A 58,58 0 0,1 22,84" />
      </defs>
      <circle cx="80" cy="80" r="76" fill="#FFFFFF" stroke="${color}" stroke-width="5"/>
      <circle cx="80" cy="80" r="68" fill="none" stroke="${accent}" stroke-width="2"/>
      <circle cx="80" cy="80" r="44" fill="#F8FAFC" stroke="${color}" stroke-width="2"/>
      <text font-family="sans-serif" font-size="10.2" font-weight="700" fill="${color}" letter-spacing="0.8">
        <textPath href="#topArc" startOffset="50%" text-anchor="middle">DEBIGANJ GOVT. COLLEGE</textPath>
      </text>
      <text font-family="sans-serif" font-size="9.2" font-weight="700" fill="#065F46" letter-spacing="0.9">
        <textPath href="#botArc" startOffset="50%" text-anchor="middle">EST. 1972 · PANCHAGARH</textPath>
      </text>
      <path d="M80 46 L84 55 L94 56 L86 62 L88 72 L80 67 L72 72 L74 62 L66 56 L76 55 Z" fill="${accent}"/>
      <path d="M52 78 C62 72 72 74 80 81 C88 74 98 72 108 78 V105 C98 99 88 101 80 108 C72 101 62 99 52 105 Z" fill="${color}"/>
      <path d="M80 81 V108" stroke="#FFFFFF" stroke-width="2.5"/>
      <path d="M57 84 C65 80 72 82 77 86 M57 91 C65 87 72 89 77 93 M103 84 C95 80 88 82 83 86 M103 91 C95 87 88 89 83 93" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    </svg>`;
  } else if (preset === 'crest') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="56" fill="#FFFFFF" stroke="${color}" stroke-width="5"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M60 22 L92 36 L86 72 C83 86 71 96 60 100 C49 96 37 86 34 72 L28 36 Z" fill="${color}"/>
      <path d="M44 48 L60 40 L76 48 L60 56 Z" fill="${accent}"/>
      <path d="M46 56 L60 63 L74 56 L74 74 C67 79 60 82 60 82 C60 82 53 79 46 74 Z" fill="#FFFFFF"/>
      <rect x="58" y="61" width="4" height="20" fill="${color}"/>
    </svg>`;
  } else if (preset === 'shield') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect x="8" y="8" width="104" height="104" rx="22" fill="#FFFFFF" stroke="${color}" stroke-width="4"/>
      <path d="M60 20 L94 32 V62 C94 82 78 96 60 102 C42 96 26 82 26 62 V32 Z" fill="${color}"/>
      <path d="M60 28 L86 38 V61 C86 77 73 88 60 93 V28 Z" fill="${accent}" opacity="0.9"/>
      <circle cx="60" cy="56" r="14" fill="#FFFFFF"/>
      <path d="M52 56 L58 62 L70 50" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="56" fill="#FFFFFF" stroke="${color}" stroke-width="5"/>
      <path d="M26 42 C38 36 50 38 60 46 C70 38 82 36 94 42 V82 C82 76 70 78 60 86 C50 78 38 76 26 82 Z" fill="${color}"/>
      <path d="M60 46 V86" stroke="#FFFFFF" stroke-width="3"/>
      <circle cx="60" cy="28" r="7" fill="${accent}"/>
      <path d="M40 34 L60 24 L80 34" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getInitialCardData(): IdCardData {
  const today = new Date();
  const nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  const currentYear = today.getFullYear();

  return {
    institutionName: 'Debiganj Government College',
    institutionSubtitle: 'Debiganj, Panchagarh',
    institutionLogo: null,
    presetLogoId: 'debiganj',

    fullName: 'Tanvir Ahmed Chowdhury',
    studentId: `${currentYear}-DGC-0418`,
    department: 'B.Sc. / Science',
    studentPhoto: null,
    photoZoom: 1,
    photoOffsetX: 0,
    photoOffsetY: 0,

    academicYear: `${currentYear}–${currentYear + 1}`,
    issueDate: formatIsoDate(today),
    expiryDate: formatIsoDate(nextYear),

    dateOfBirth: '2005-08-15',
    bloodGroup: 'O +',
    campusAddress: 'College Para, Debiganj, Panchagarh - 5020',
    campusWebsite: 'www.debiganjcollege.edu.bd',
    emergencyContact: '+880 1700-000000',

    authorityTitle: 'Principal',
    authoritySignatureText: '',
    authoritySignatureImage: null,

    template: 'crimson-crest',
    customAccentColor: null,
    orientation: 'portrait',
    cardLabelLang: 'en',
    showQrCode: false,
    showBarcode: false,
  };
}

export function getBengaliSampleData(): Partial<IdCardData> {
  const today = new Date();
  const nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  const currentYear = today.getFullYear();

  return {
    institutionName: 'দেবীগঞ্জ সরকারি কলেজ',
    institutionSubtitle: 'দেবীগঞ্জ, পঞ্চগড়',
    presetLogoId: 'debiganj',
    fullName: 'তানভীর আহমেদ চৌধুরী',
    studentId: `${currentYear}-DGC-0418`,
    department: 'বিজ্ঞান বিভাগ',
    academicYear: `${currentYear}–${currentYear + 1}`,
    issueDate: formatIsoDate(today),
    expiryDate: formatIsoDate(nextYear),
    authorityTitle: 'অধ্যক্ষ',
    authoritySignatureText: '',
    campusAddress: 'কলেজ পাড়া, দেবীগঞ্জ, পঞ্চগড় - ৫০২০',
    campusWebsite: 'www.debiganjcollege.edu.bd',
    cardLabelLang: 'bn',
    template: 'crimson-crest',
    orientation: 'portrait',
  };
}

export function getInitialReceiptData(fromCard?: IdCardData): ReceiptData {
  const today = new Date();
  const currentYear = today.getFullYear();

  return {
    institutionName: fromCard?.institutionName || 'Debiganj Government College',
    institutionSubtitle: fromCard?.institutionSubtitle || 'Debiganj, Panchagarh',
    institutionLogo: fromCard?.institutionLogo ?? null,
    presetLogoId: fromCard?.presetLogoId || 'debiganj',
    campusAddress: fromCard?.campusAddress || 'College Para, Debiganj, Panchagarh - 5020',
    campusWebsite: fromCard?.campusWebsite || 'www.debiganjcollege.edu.bd',

    receiptNo: `DGC-${currentYear}-1042`,
    paymentDate: formatIsoDate(today),
    academicYear: fromCard?.academicYear || `${currentYear}–${currentYear + 1}`,
    studentName: fromCard?.fullName || 'Tanvir Ahmed Chowdhury',
    studentId: fromCard?.studentId || `${currentYear}-DGC-0418`,
    department: fromCard?.department || 'B.Sc. / Science',
    semesterOrTerm: `Current Term (${currentYear})`,
    paymentMethod: 'Bank Deposit',
    transactionRef: `TXN-${currentYear}8491`,
    currency: 'BDT',

    items: [
      { id: 'item-1', description: 'Tuition Fee (Current Semester)', amount: 2400 },
      { id: 'item-2', description: 'Session & Registration Fee', amount: 850 },
      { id: 'item-3', description: 'Laboratory & Library Fee', amount: 500 },
      { id: 'item-4', description: 'Examination & Development Fee', amount: 750 },
    ],
    showPaidStamp: true,
    remarks: 'Official tuition & academic fee acknowledgment.',

    cashierTitle: 'Accounts Officer',
    cashierSignatureText: '',
    cashierSignatureImage: null,

    template: fromCard?.template || 'crimson-crest',
    labelLang: fromCard?.cardLabelLang || 'en',
    showQrCode: true,
  };
}

export function getBengaliReceiptSampleData(): Partial<ReceiptData> {
  const today = new Date();
  const currentYear = today.getFullYear();

  return {
    institutionName: 'দেবীগঞ্জ সরকারি কলেজ',
    institutionSubtitle: 'দেবীগঞ্জ, পঞ্চগড়',
    campusAddress: 'কলেজ পাড়া, দেবীগঞ্জ, পঞ্চগড় - ৫০২০',
    campusWebsite: 'www.debiganjcollege.edu.bd',
    studentName: 'তানভীর আহমেদ চৌধুরী',
    studentId: `${currentYear}-DGC-0418`,
    department: 'বিজ্ঞান বিভাগ',
    academicYear: `${currentYear}–${currentYear + 1}`,
    semesterOrTerm: `চলমান সেমিস্টার (${currentYear})`,
    items: [
      { id: 'item-1', description: 'মাসিক বেতন / টিউশন ফি', amount: 2400 },
      { id: 'item-2', description: 'সেশন ও রেজিস্ট্রেশন ফি', amount: 850 },
      { id: 'item-3', description: 'বিজ্ঞানাগার ও গ্রন্থাগার ফি', amount: 500 },
      { id: 'item-4', description: 'পরীক্ষা ও উন্নয়ন ফি', amount: 750 },
    ],
    cashierTitle: 'হিসাবরক্ষক / অধ্যক্ষ',
    remarks: 'শিক্ষার্থীর চলমান শিক্ষাবর্ষের বেতন ও ফি পরিশোধ রশিদ।',
    labelLang: 'bn',
  };
}


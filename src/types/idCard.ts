export type CardOrientation = 'landscape' | 'portrait';

export type CardTemplate =
  | 'classic-navy'
  | 'academic-emerald'
  | 'crimson-crest'
  | 'modern-slate';

export type UiLanguage = 'bn' | 'en';
export type CardLabelLanguage = 'en' | 'bn';
export type PresetLogoId = 'debiganj' | 'crest' | 'shield' | 'book' | 'none';
export type PdfLayoutMode = 'a4-front-back' | 'a4-4up' | 'cr80-card';

export interface IdCardData {
  // Institution
  institutionName: string;
  institutionSubtitle: string;
  institutionLogo: string | null;
  presetLogoId: PresetLogoId;

  // Student
  fullName: string;
  studentId: string;
  department: string;
  studentPhoto: string | null;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;

  // Enrollment Proof (required for academic verification)
  academicYear: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD

  // Optional Personal & Card Back Info
  dateOfBirth: string;
  bloodGroup: string;
  campusAddress: string;
  campusWebsite: string;
  emergencyContact: string;

  // Authority & Verification
  authorityTitle: string;
  authoritySignatureText: string;
  authoritySignatureImage: string | null;

  // Appearance & Output Options
  template: CardTemplate;
  customAccentColor: string | null;
  orientation: CardOrientation;
  cardLabelLang: CardLabelLanguage;
  showQrCode: boolean;
  showBarcode: boolean;
}

export interface VerificationCheck {
  id: string;
  passed: boolean;
  labelEn: string;
  labelBn: string;
  detailEn: string;
  detailBn: string;
}

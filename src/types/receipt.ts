import { CardLabelLanguage, CardTemplate, PresetLogoId } from './idCard';

export type ReceiptPaymentMethod = 'Cash' | 'Bank Deposit' | 'Mobile Banking (bKash/Nagad)' | 'Card / Online';
export type ReceiptCurrency = 'BDT' | 'USD';
export type ReceiptPdfMode = 'a4-dual' | 'a5-single';

export interface FeeLineItem {
  id: string;
  description: string;
  amount: number;
}

export interface ReceiptData {
  institutionName: string;
  institutionSubtitle: string;
  institutionLogo: string | null;
  presetLogoId: PresetLogoId;
  campusAddress: string;
  campusWebsite: string;

  receiptNo: string;
  paymentDate: string; // YYYY-MM-DD
  academicYear: string;
  studentName: string;
  studentId: string;
  department: string;
  semesterOrTerm: string;
  paymentMethod: ReceiptPaymentMethod;
  transactionRef: string;
  currency: ReceiptCurrency;

  items: FeeLineItem[];
  showPaidStamp: boolean;
  remarks: string;

  cashierTitle: string;
  cashierSignatureText: string;
  cashierSignatureImage: string | null;

  template: CardTemplate;
  labelLang: CardLabelLanguage;
  showQrCode: boolean;
}

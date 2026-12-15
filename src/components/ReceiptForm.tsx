import { ChangeEvent, useRef } from 'react';
import {
  Building2,
  Copy,
  FileSpreadsheet,
  Plus,
  Receipt,
  Stamp,
  Trash2,
  Upload,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import {
  CARD_TEMPLATES,
  formatIsoDate,
  getPresetLogoSvgDataUrl,
} from '../data/presets';
import { CardTemplate, PresetLogoId, UiLanguage } from '../types/idCard';
import {
  FeeLineItem,
  ReceiptCurrency,
  ReceiptData,
  ReceiptPaymentMethod,
} from '../types/receipt';
import { getDaysDifference } from '../utils/validation';

interface ReceiptFormProps {
  data: ReceiptData;
  uiLang: UiLanguage;
  onChange: (patch: Partial<ReceiptData>) => void;
  onSyncFromCard: () => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15';

const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

const PAYMENT_METHODS: ReceiptPaymentMethod[] = [
  'Cash',
  'Bank Deposit',
  'Mobile Banking (bKash/Nagad)',
  'Card / Online',
];

export function ReceiptForm({
  data,
  uiLang,
  onChange,
  onSyncFromCard,
}: ReceiptFormProps) {
  const copy = UI_COPY[uiLang];
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);

  const readFileAsDataUrl = (
    e: ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const presetLogos: PresetLogoId[] = ['debiganj', 'crest', 'shield', 'book', 'none'];
  const activeTheme = CARD_TEMPLATES[data.template];
  const paymentDaysAgo = getDaysDifference(data.paymentDate, new Date());

  const totalAmount = data.items.reduce(
    (sum, item) => sum + (Number.isFinite(Number(item.amount)) ? Number(item.amount) : 0),
    0
  );

  const updateItem = (id: string, patch: Partial<FeeLineItem>) => {
    onChange({
      items: data.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const addItem = () => {
    if (data.items.length >= 7) return;
    onChange({
      items: [
        ...data.items,
        {
          id: `item-${Date.now()}`,
          description: uiLang === 'bn' ? 'অন্যান্য একাডেমিক ফি' : 'Other Academic Fee',
          amount: 500,
        },
      ],
    });
  };

  const removeItem = (id: string) => {
    if (data.items.length <= 1) return;
    onChange({
      items: data.items.filter((item) => item.id !== id),
    });
  };

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      {/* Sync from ID Card Banner Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-2 text-slate-900">
          <Building2 className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secInstitution}</h2>
        </div>

        <button
          type="button"
          onClick={onSyncFromCard}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
        >
          <Copy className="h-3.5 w-3.5" />
          {copy.syncFromIdCard}
        </button>
      </div>

      {/* 1. INSTITUTION & LOGO */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="recInstName" className={labelCls}>
              {copy.institutionName}
            </label>
            <input
              id="recInstName"
              type="text"
              value={data.institutionName}
              onChange={(e) => onChange({ institutionName: e.target.value })}
              placeholder={copy.institutionNamePlaceholder}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recAddress" className={labelCls}>
              {copy.campusAddress}
            </label>
            <input
              id="recAddress"
              type="text"
              value={data.campusAddress}
              onChange={(e) => onChange({ campusAddress: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recWebsite" className={labelCls}>
              {copy.campusWebsite}
            </label>
            <input
              id="recWebsite"
              type="text"
              value={data.campusWebsite}
              onChange={(e) => onChange({ campusWebsite: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="pt-1">
          <span className={labelCls}>{copy.uploadLogo}</span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-1.5">
              {data.institutionLogo ? (
                <img
                  src={data.institutionLogo}
                  alt="Institution logo preview"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              ) : getPresetLogoSvgDataUrl(
                  data.presetLogoId,
                  activeTheme.primary,
                  activeTheme.accent
                ) ? (
                <img
                  src={
                    getPresetLogoSvgDataUrl(
                      data.presetLogoId,
                      activeTheme.primary,
                      activeTheme.accent
                    ) || ''
                  }
                  alt="Academic crest"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Building2 className="h-6 w-6 text-slate-400" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) =>
                  readFileAsDataUrl(e, (url) => onChange({ institutionLogo: url }))
                }
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                {copy.uploadLogo}
              </button>

              {data.institutionLogo && (
                <button
                  type="button"
                  onClick={() => onChange({ institutionLogo: null })}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.removeLogo}
                </button>
              )}
            </div>
          </div>

          {!data.institutionLogo && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-slate-500">{copy.builtInCrest}</p>
              <div className="flex flex-wrap items-center gap-2">
                {presetLogos.map((preset) => {
                  const previewUrl = getPresetLogoSvgDataUrl(
                    preset,
                    activeTheme.primary,
                    activeTheme.accent
                  );
                  const active = data.presetLogoId === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChange({ presetLogoId: preset })}
                      className={`inline-flex h-11 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={preset}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 object-contain"
                        />
                      ) : null}
                      <span className="capitalize">
                        {preset === 'debiganj'
                          ? uiLang === 'bn'
                            ? 'দেবীগঞ্জ কলেজ'
                            : 'Debiganj College'
                          : preset === 'none'
                            ? uiLang === 'bn'
                              ? 'লোগো ছাড়া'
                              : 'No Crest'
                            : preset}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. RECEIPT & STUDENT INFORMATION */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex items-center gap-2 text-slate-900">
          <Receipt className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secReceiptInfo}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="receiptNo" className={labelCls}>
              {copy.receiptNo}
            </label>
            <input
              id="receiptNo"
              type="text"
              value={data.receiptNo}
              onChange={(e) => onChange({ receiptNo: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="paymentDate" className="text-xs font-semibold text-slate-700">
                {copy.paymentDate}
              </label>
              <button
                type="button"
                onClick={() => onChange({ paymentDate: formatIsoDate(new Date()) })}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                {copy.setToday}
              </button>
            </div>
            <input
              id="paymentDate"
              type="date"
              value={data.paymentDate}
              onChange={(e) => onChange({ paymentDate: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
            {paymentDaysAgo !== null && (
              <p
                className={`mt-1 text-xs tabular-nums ${
                  paymentDaysAgo >= 0 && paymentDaysAgo <= 90
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {paymentDaysAgo >= 0 && paymentDaysAgo <= 90
                  ? uiLang === 'bn'
                    ? `সঠিক: ${paymentDaysAgo} দিন আগে ইস্যু হয়েছে (৯০ দিনের মধ্যে)`
                    : `Valid: Issued ${paymentDaysAgo} days ago (within 90 days)`
                  : uiLang === 'bn'
                    ? 'সতর্কতা: তারিখ আজ থেকে গত ৯০ দিনের মধ্যে রাখুন'
                    : 'Note: Keep issue date within the last 90 days'}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="recStudentName" className={labelCls}>
              {copy.fullName}
            </label>
            <input
              id="recStudentName"
              type="text"
              value={data.studentName}
              onChange={(e) => onChange({ studentName: e.target.value })}
              placeholder={copy.fullNamePlaceholder}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recStudentId" className={labelCls}>
              {copy.studentId}
            </label>
            <input
              id="recStudentId"
              type="text"
              value={data.studentId}
              onChange={(e) => onChange({ studentId: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>

          <div>
            <label htmlFor="recDept" className={labelCls}>
              {copy.department}
            </label>
            <input
              id="recDept"
              type="text"
              value={data.department}
              onChange={(e) => onChange({ department: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recAcademicYear" className={labelCls}>
              {copy.academicYear}
            </label>
            <input
              id="recAcademicYear"
              type="text"
              value={data.academicYear}
              onChange={(e) => onChange({ academicYear: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recTerm" className={labelCls}>
              {copy.semesterOrTerm}
            </label>
            <input
              id="recTerm"
              type="text"
              value={data.semesterOrTerm}
              onChange={(e) => onChange({ semesterOrTerm: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="recMethod" className={labelCls}>
              {copy.paymentMethod}
            </label>
            <select
              id="recMethod"
              value={data.paymentMethod}
              onChange={(e) =>
                onChange({ paymentMethod: e.target.value as ReceiptPaymentMethod })
              }
              className={inputCls}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="recTxnRef" className={labelCls}>
              {copy.transactionRef}
            </label>
            <input
              id="recTxnRef"
              type="text"
              value={data.transactionRef}
              onChange={(e) => onChange({ transactionRef: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>
        </div>
      </section>

      {/* 3. FEE LINE ITEMS */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900">
            <FileSpreadsheet className="h-4 w-4 text-blue-700 shrink-0" />
            <h2 className="text-base font-semibold">{copy.secFeeItems}</h2>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['BDT', 'USD'] as ReceiptCurrency[]).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => onChange({ currency: cur })}
                className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  data.currency === cur
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cur === 'BDT' ? 'BDT (৳)' : 'USD ($)'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {data.items.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-12 items-center gap-2.5"
            >
              <div className="col-span-7 sm:col-span-8">
                <input
                  type="text"
                  aria-label={`${copy.feeDescription} ${idx + 1}`}
                  value={item.description}
                  onChange={(e) =>
                    updateItem(item.id, { description: e.target.value })
                  }
                  placeholder={copy.feeDescription}
                  className={inputCls}
                />
              </div>

              <div className="col-span-4 sm:col-span-3">
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label={`${copy.feeAmount} ${idx + 1}`}
                  value={item.amount}
                  onChange={(e) =>
                    updateItem(item.id, { amount: Number(e.target.value) })
                  }
                  className={`${inputCls} text-right font-mono-tabular`}
                />
              </div>

              <div className="col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={data.items.length <= 1}
                  aria-label="Remove fee row"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={addItem}
            disabled={data.items.length >= 7}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {copy.addFeeItem}
          </button>

          <div className="text-sm font-semibold text-slate-900 tabular-nums">
            <span className="text-slate-500 font-medium mr-2">{copy.totalAmount}:</span>
            <span className="font-mono-tabular text-base text-blue-800">
              {data.currency === 'BDT' ? '৳ ' : '$ '}
              {totalAmount.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      </section>

      {/* 4. STAMP, SIGNATURE & THEME */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex items-center gap-2 text-slate-900">
          <Stamp className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secReceiptFooter}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cashierTitle" className={labelCls}>
              {copy.cashierTitle}
            </label>
            <input
              id="cashierTitle"
              type="text"
              value={data.cashierTitle}
              onChange={(e) => onChange({ cashierTitle: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="cashierSigText" className={labelCls}>
              {copy.authoritySignatureText}
            </label>
            <input
              id="cashierSigText"
              type="text"
              value={data.cashierSignatureText}
              onChange={(e) => onChange({ cashierSignatureText: e.target.value })}
              placeholder={
                uiLang === 'bn'
                  ? 'খালি রাখলে হাতে লেখা স্বাক্ষর থাকবে'
                  : 'Leave blank for handwritten signature'
              }
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <input
              ref={sigInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) =>
                readFileAsDataUrl(e, (url) => onChange({ cashierSignatureImage: url }))
              }
            />
            <button
              type="button"
              onClick={() => sigInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              {copy.uploadSignature}
            </button>
            {data.cashierSignatureImage && (
              <button
                type="button"
                onClick={() => onChange({ cashierSignatureImage: null })}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {copy.removeSignature}
              </button>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="recRemarks" className={labelCls}>
              {copy.remarks}
            </label>
            <input
              id="recRemarks"
              type="text"
              value={data.remarks}
              onChange={(e) => onChange({ remarks: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        {/* Theme Swatches */}
        <div>
          <span className={labelCls}>{copy.template}</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(Object.keys(CARD_TEMPLATES) as CardTemplate[]).map((key) => {
              const t = CARD_TEMPLATES[key];
              const active = data.template === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ template: key })}
                  className={`flex min-h-[42px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-sm border border-black/10"
                    style={{ backgroundColor: t.primary }}
                  />
                  <span className="truncate">{uiLang === 'bn' ? t.nameBn : t.nameEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['en', 'bn'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChange({ labelLang: lang })}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  data.labelLang === lang
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'en' ? copy.cardLangEn : copy.cardLangBn}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={data.showPaidStamp}
                onChange={(e) => onChange({ showPaidStamp: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              {copy.showPaidStamp}
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={data.showQrCode}
                onChange={(e) => onChange({ showQrCode: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              QR Code
            </label>
          </div>
        </div>
      </section>
    </form>
  );
}

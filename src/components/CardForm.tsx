import { ChangeEvent, useRef } from 'react';
import {
  Building2,
  Calendar,
  ImagePlus,
  RotateCcw,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import {
  CARD_TEMPLATES,
  formatIsoDate,
  getPresetLogoSvgDataUrl,
} from '../data/presets';
import {
  CardOrientation,
  CardTemplate,
  IdCardData,
  PresetLogoId,
  UiLanguage,
} from '../types/idCard';
import { getDaysDifference } from '../utils/validation';

interface CardFormProps {
  data: IdCardData;
  uiLang: UiLanguage;
  onChange: (patch: Partial<IdCardData>) => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15';

const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

export function CardForm({ data, uiLang, onChange }: CardFormProps) {
  const copy = UI_COPY[uiLang];
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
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

  const today = new Date();
  const issueDaysAgo = getDaysDifference(data.issueDate, today);
  const expiryDaysAgo = getDaysDifference(data.expiryDate, today);

  const presetLogos: PresetLogoId[] = ['debiganj', 'crest', 'shield', 'book', 'none'];
  const activeTheme = CARD_TEMPLATES[data.template];
  const activePrimary = data.customAccentColor || activeTheme.primary;

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="space-y-8 bg-white p-6 sm:p-8 rounded-xl border border-slate-200"
    >
      {/* 1. INSTITUTION & LOGO */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Building2 className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secInstitution}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="institutionName" className={labelCls}>
              {copy.institutionName}
            </label>
            <input
              id="institutionName"
              type="text"
              value={data.institutionName}
              onChange={(e) => onChange({ institutionName: e.target.value })}
              placeholder={copy.institutionNamePlaceholder}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="institutionSubtitle" className={labelCls}>
              {copy.institutionSubtitle}
            </label>
            <input
              id="institutionSubtitle"
              type="text"
              value={data.institutionSubtitle}
              onChange={(e) => onChange({ institutionSubtitle: e.target.value })}
              placeholder={copy.institutionSubtitlePlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        {/* College Logo Upload & Built-in Emblems */}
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
              ) : getPresetLogoSvgDataUrl(data.presetLogoId, activePrimary, activeTheme.accent) ? (
                <img
                  src={
                    getPresetLogoSvgDataUrl(
                      data.presetLogoId,
                      activePrimary,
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
                    activePrimary,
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

      {/* 2. STUDENT DETAILS & PHOTO */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex items-center gap-2 text-slate-900">
          <UserCheck className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secStudent}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="fullName" className={labelCls}>
              {copy.fullName}
            </label>
            <input
              id="fullName"
              type="text"
              value={data.fullName}
              onChange={(e) => onChange({ fullName: e.target.value })}
              placeholder={copy.fullNamePlaceholder}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="studentId" className={labelCls}>
              {copy.studentId}
            </label>
            <input
              id="studentId"
              type="text"
              value={data.studentId}
              onChange={(e) => onChange({ studentId: e.target.value })}
              placeholder={copy.studentIdPlaceholder}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>

          <div>
            <label htmlFor="department" className={labelCls}>
              {copy.department}
            </label>
            <input
              id="department"
              type="text"
              value={data.department}
              onChange={(e) => onChange({ department: e.target.value })}
              placeholder={copy.departmentPlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        {/* Student Photo Upload & Crop Adjusters */}
        <div className="pt-1">
          <span className={labelCls}>{copy.uploadPhoto}</span>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {data.studentPhoto ? (
                <img
                  src={data.studentPhoto}
                  alt="Student portrait preview"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-7 w-7 text-slate-400" />
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    readFileAsDataUrl(e, (url) =>
                      onChange({
                        studentPhoto: url,
                        photoZoom: 1,
                        photoOffsetX: 0,
                        photoOffsetY: 0,
                      })
                    )
                  }
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {data.studentPhoto ? copy.changePhoto : copy.uploadPhoto}
                </button>

                {data.studentPhoto && (
                  <button
                    type="button"
                    onClick={() => onChange({ studentPhoto: null })}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {copy.removePhoto}
                  </button>
                )}
              </div>

              {data.studentPhoto && (
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>{copy.photoZoom}</span>
                      <span>{data.photoZoom.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.05}
                      value={data.photoZoom}
                      onChange={(e) => onChange({ photoZoom: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>{copy.photoPosX}</span>
                      <span>{data.photoOffsetX}%</span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={data.photoOffsetX}
                      onChange={(e) => onChange({ photoOffsetX: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>{copy.photoPosY}</span>
                      <span>{data.photoOffsetY}%</span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={data.photoOffsetY}
                      onChange={(e) => onChange({ photoOffsetY: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ photoZoom: 1, photoOffsetX: 0, photoOffsetY: 0 })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {copy.resetCrop}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROOF OF CURRENT ENROLLMENT */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex items-center gap-2 text-slate-900">
          <Calendar className="h-4 w-4 text-blue-700 shrink-0" />
          <h2 className="text-base font-semibold">{copy.secEnrollment}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="academicYear" className={labelCls}>
              {copy.academicYear}
            </label>
            <input
              id="academicYear"
              type="text"
              value={data.academicYear}
              onChange={(e) => onChange({ academicYear: e.target.value })}
              placeholder={copy.academicYearPlaceholder}
              className={inputCls}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="issueDate" className="text-xs font-semibold text-slate-700">
                {copy.issueDate}
              </label>
              <button
                type="button"
                onClick={() => onChange({ issueDate: formatIsoDate(new Date()) })}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                {copy.setToday}
              </button>
            </div>
            <input
              id="issueDate"
              type="date"
              value={data.issueDate}
              onChange={(e) => onChange({ issueDate: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
            {issueDaysAgo !== null && (
              <p
                className={`mt-1 text-xs tabular-nums ${
                  issueDaysAgo >= 0 && issueDaysAgo <= 90
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {issueDaysAgo >= 0 && issueDaysAgo <= 90
                  ? uiLang === 'bn'
                    ? `সঠিক: ${issueDaysAgo} দিন আগে ইস্যু হয়েছে (৯০ দিনের মধ্যে)`
                    : `Valid: Issued ${issueDaysAgo} days ago (within 90 days)`
                  : uiLang === 'bn'
                    ? 'সতর্কতা: ইস্যু তারিখ আজ থেকে গত ৯০ দিনের মধ্যে হতে হবে'
                    : 'Warning: Issue date must be within the last 90 days'}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="expiryDate" className="text-xs font-semibold text-slate-700">
                {copy.expiryDate}
              </label>
              <button
                type="button"
                onClick={() => {
                  const base = data.issueDate
                    ? new Date(`${data.issueDate}T00:00:00`)
                    : new Date();
                  const next = new Date(
                    base.getFullYear() + 1,
                    base.getMonth(),
                    base.getDate()
                  );
                  onChange({ expiryDate: formatIsoDate(next) });
                }}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                {copy.setPlus1Year}
              </button>
            </div>
            <input
              id="expiryDate"
              type="date"
              value={data.expiryDate}
              onChange={(e) => onChange({ expiryDate: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
            {expiryDaysAgo !== null && (
              <p
                className={`mt-1 text-xs tabular-nums ${
                  expiryDaysAgo < 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {expiryDaysAgo < 0
                  ? uiLang === 'bn'
                    ? `সক্রিয়: আরও ${Math.abs(expiryDaysAgo)} দিন মেয়াদ আছে`
                    : `Valid: ${Math.abs(expiryDaysAgo)} days remaining`
                  : uiLang === 'bn'
                    ? 'সতর্কতা: মেয়াদ উত্তীর্ণের তারিখ ভবিষ্যতের হতে হবে'
                    : 'Warning: Expiration date has already passed'}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 4. AUTHORITY SIGNATURE & OPTIONAL DETAILS */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <h2 className="text-base font-semibold text-slate-900">{copy.secOptional}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="authorityTitle" className={labelCls}>
              {copy.authorityTitle}
            </label>
            <input
              id="authorityTitle"
              type="text"
              value={data.authorityTitle}
              onChange={(e) => onChange({ authorityTitle: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="authoritySignatureText" className={labelCls}>
              {copy.authoritySignatureText}
            </label>
            <input
              id="authoritySignatureText"
              type="text"
              value={data.authoritySignatureText}
              onChange={(e) => onChange({ authoritySignatureText: e.target.value })}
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
                readFileAsDataUrl(e, (url) => onChange({ authoritySignatureImage: url }))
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
            {data.authoritySignatureImage && (
              <button
                type="button"
                onClick={() => onChange({ authoritySignatureImage: null })}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {copy.removeSignature}
              </button>
            )}
          </div>

          <div>
            <label htmlFor="dateOfBirth" className={labelCls}>
              {copy.dateOfBirth}
            </label>
            <input
              id="dateOfBirth"
              type="date"
              value={data.dateOfBirth}
              onChange={(e) => onChange({ dateOfBirth: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>

          <div>
            <label htmlFor="bloodGroup" className={labelCls}>
              {copy.bloodGroup}
            </label>
            <input
              id="bloodGroup"
              type="text"
              value={data.bloodGroup}
              onChange={(e) => onChange({ bloodGroup: e.target.value })}
              placeholder="e.g., O+"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="campusAddress" className={labelCls}>
              {copy.campusAddress}
            </label>
            <input
              id="campusAddress"
              type="text"
              value={data.campusAddress}
              onChange={(e) => onChange({ campusAddress: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="campusWebsite" className={labelCls}>
              {copy.campusWebsite}
            </label>
            <input
              id="campusWebsite"
              type="text"
              value={data.campusWebsite}
              onChange={(e) => onChange({ campusWebsite: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="emergencyContact" className={labelCls}>
              {copy.emergencyContact}
            </label>
            <input
              id="emergencyContact"
              type="text"
              value={data.emergencyContact}
              onChange={(e) => onChange({ emergencyContact: e.target.value })}
              className={`${inputCls} font-mono-tabular`}
            />
          </div>
        </div>
      </section>

      {/* 5. CARD DESIGN & LAYOUT */}
      <section className="space-y-4 border-t border-slate-200 pt-7">
        <h2 className="text-base font-semibold text-slate-900">{copy.secDesign}</h2>

        {/* Theme Swatches */}
        <div>
          <span className={labelCls}>{copy.template}</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(Object.keys(CARD_TEMPLATES) as CardTemplate[]).map((key) => {
              const t = CARD_TEMPLATES[key];
              const active = data.template === key && !data.customAccentColor;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ template: key, customAccentColor: null })}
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

        {/* Orientation & Card Language */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className={labelCls}>{copy.orientation}</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(['landscape', 'portrait'] as CardOrientation[]).map((orient) => {
                const active = data.orientation === orient;
                return (
                  <button
                    key={orient}
                    type="button"
                    onClick={() => onChange({ orientation: orient })}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {orient === 'landscape' ? copy.landscape : copy.portrait}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className={labelCls}>{copy.cardLanguage}</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(['en', 'bn'] as const).map((lang) => {
                const active = data.cardLabelLang === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onChange({ cardLabelLang: lang })}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang === 'en' ? copy.cardLangEn : copy.cardLangBn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* QR & Barcode toggles */}
        <div className="flex flex-wrap items-center gap-6 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={data.showQrCode}
              onChange={(e) => onChange({ showQrCode: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            {copy.showQr}
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={data.showBarcode}
              onChange={(e) => onChange({ showBarcode: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            {copy.showBarcode}
          </label>
        </div>
      </section>
    </form>
  );
}

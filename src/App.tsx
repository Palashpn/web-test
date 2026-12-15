import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  FlipHorizontal2,
  Image as ImageIcon,
  Printer,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import { CardForm } from './components/CardForm';
import { CardPreviewCanvas } from './components/CardPreviewCanvas';
import { ReceiptForm } from './components/ReceiptForm';
import { ReceiptPreviewCanvas } from './components/ReceiptPreviewCanvas';
import { VerificationChecklist } from './components/VerificationChecklist';
import { UI_COPY } from './data/i18n';
import {
  getBengaliReceiptSampleData,
  getBengaliSampleData,
  getInitialCardData,
  getInitialReceiptData,
} from './data/presets';
import { IdCardData, PdfLayoutMode, UiLanguage } from './types/idCard';
import { ReceiptData, ReceiptPdfMode } from './types/receipt';
import { exportCardJpg, exportCardPdf } from './utils/exportCard';
import { exportReceiptJpg, exportReceiptPdf } from './utils/exportReceipt';

type StudioMode = 'id-card' | 'receipt';

const CARD_STORAGE_KEY = 'campuscard_studio_data_v3';
const RECEIPT_STORAGE_KEY = 'campuscard_receipt_data_v1';

export default function App() {
  const [uiLang, setUiLang] = useState<UiLanguage>('bn');
  const [mode, setMode] = useState<StudioMode>('id-card');

  const [data, setData] = useState<IdCardData>(() => {
    try {
      const saved = localStorage.getItem(CARD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<IdCardData>;
        return { ...getInitialCardData(), ...parsed };
      }
    } catch {
      // Ignore storage read errors
    }
    return getInitialCardData();
  });

  const [receiptData, setReceiptData] = useState<ReceiptData>(() => {
    try {
      const saved = localStorage.getItem(RECEIPT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ReceiptData>;
        return { ...getInitialReceiptData(), ...parsed };
      }
    } catch {
      // Ignore storage read errors
    }
    return getInitialReceiptData();
  });

  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const [pdfLayout, setPdfLayout] = useState<PdfLayoutMode>('a4-front-back');
  const [receiptPdfMode, setReceiptPdfMode] = useState<ReceiptPdfMode>('a4-dual');
  const [exporting, setExporting] = useState<'jpg' | 'pdf' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copy = UI_COPY[uiLang];

  useEffect(() => {
    try {
      localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota exceeded
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(receiptData));
    } catch {
      // Ignore quota exceeded
    }
  }, [receiptData]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleCardChange = (patch: Partial<IdCardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleReceiptChange = (patch: Partial<ReceiptData>) => {
    setReceiptData((prev) => ({ ...prev, ...patch }));
  };

  const handleSyncReceiptFromCard = () => {
    setReceiptData((prev) => ({
      ...prev,
      institutionName: data.institutionName,
      institutionSubtitle: data.institutionSubtitle,
      institutionLogo: data.institutionLogo,
      presetLogoId: data.presetLogoId,
      campusAddress: data.campusAddress,
      campusWebsite: data.campusWebsite,
      studentName: data.fullName,
      studentId: data.studentId,
      department: data.department,
      academicYear: data.academicYear,
      template: data.template,
      labelLang: data.cardLabelLang,
    }));
  };

  const handleLoadEnglishPreset = () => {
    if (mode === 'id-card') {
      const fresh = getInitialCardData();
      setData((prev) => ({
        ...fresh,
        institutionLogo: prev.institutionLogo,
        studentPhoto: prev.studentPhoto,
        authoritySignatureImage: prev.authoritySignatureImage,
      }));
    } else {
      const fresh = getInitialReceiptData(data);
      setReceiptData((prev) => ({
        ...fresh,
        institutionLogo: prev.institutionLogo,
        cashierSignatureImage: prev.cashierSignatureImage,
        labelLang: 'en',
      }));
    }
  };

  const handleLoadBengaliPreset = () => {
    if (mode === 'id-card') {
      const bnSample = getBengaliSampleData();
      setData((prev) => ({
        ...prev,
        ...bnSample,
      }));
    } else {
      const bnSample = getBengaliReceiptSampleData();
      setReceiptData((prev) => ({
        ...prev,
        ...bnSample,
      }));
    }
  };

  const handleClearForm = () => {
    if (mode === 'id-card') {
      const base = getInitialCardData();
      setData({
        ...base,
        institutionName: '',
        institutionSubtitle: '',
        institutionLogo: null,
        fullName: '',
        studentId: '',
        department: '',
        studentPhoto: null,
        dateOfBirth: '',
        bloodGroup: '',
        authoritySignatureText: '',
        authoritySignatureImage: null,
      });
    } else {
      const base = getInitialReceiptData();
      setReceiptData({
        ...base,
        institutionName: '',
        institutionSubtitle: '',
        institutionLogo: null,
        campusAddress: '',
        campusWebsite: '',
        receiptNo: '',
        studentName: '',
        studentId: '',
        department: '',
        semesterOrTerm: '',
        transactionRef: '',
        items: [{ id: 'item-1', description: '', amount: 0 }],
        cashierSignatureText: '',
        cashierSignatureImage: null,
        remarks: '',
      });
    }
  };

  const handleExportCardJpg = async (jpgMode: 'front' | 'both') => {
    try {
      setExporting('jpg');
      await exportCardJpg(data, jpgMode);
      setNotice(copy.exportSuccessJpg);
    } finally {
      setExporting(null);
    }
  };

  const handleExportCardPdf = async () => {
    try {
      setExporting('pdf');
      await exportCardPdf(data, pdfLayout);
      setNotice(copy.exportSuccessPdf);
    } finally {
      setExporting(null);
    }
  };

  const handleExportReceiptJpg = async () => {
    try {
      setExporting('jpg');
      await exportReceiptJpg(receiptData);
      setNotice(copy.exportSuccessJpg);
    } finally {
      setExporting(null);
    }
  };

  const handleExportReceiptPdf = async () => {
    try {
      setExporting('pdf');
      await exportReceiptPdf(receiptData, receiptPdfMode);
      setNotice(copy.exportSuccessPdf);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {copy.brand}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#editor"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navEditor}
            </a>
            <a
              href="#preview"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navPreview}
            </a>
            {mode === 'id-card' && (
              <a
                href="#verification"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navChecklist}
              </a>
            )}
            <a
              href="#export"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navExport}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={mode === 'id-card' ? handleExportCardPdf : handleExportReceiptPdf}
              disabled={exporting !== null}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              {copy.primaryAction}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
        {/* Workspace Hero & Toolbar */}
        <div className="mb-8 space-y-5 border-b border-slate-200 pb-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                {copy.workspaceTitle}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {copy.workspaceSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* UI Language Switch */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setUiLang('bn')}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    uiLang === 'bn'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setUiLang('en')}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    uiLang === 'en'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadEnglishPreset}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copy.presetEnglish}
              </button>

              <button
                type="button"
                onClick={handleLoadBengaliPreset}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copy.presetBengali}
              </button>

              <button
                type="button"
                onClick={handleClearForm}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.clearForm}
              </button>
            </div>
          </div>

          {/* Document Mode Switcher (ID Card Maker vs Tuition Fee Receipt) */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1">
            <button
              type="button"
              onClick={() => setMode('id-card')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'id-card'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              {copy.modeIdCard}
            </button>
            <button
              type="button"
              onClick={() => setMode('receipt')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'receipt'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              {copy.modeReceipt}
            </button>
          </div>
        </div>

        {/* Main Two-Column Studio */}
        {mode === 'id-card' ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left Column: ID Card Form */}
            <div id="editor" className="lg:col-span-6">
              <CardForm data={data} uiLang={uiLang} onChange={handleCardChange} />
            </div>

            {/* Right Column: Live Card Preview + Export + Verification */}
            <div id="preview" className="space-y-6 lg:sticky lg:top-6 lg:col-span-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setPreviewSide('front')}
                      className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        previewSide === 'front'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {copy.frontSide}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSide('back')}
                      className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        previewSide === 'back'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {copy.backSide}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewSide((s) => (s === 'front' ? 'back' : 'front'))
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    {previewSide === 'front' ? copy.backSide : copy.frontSide}
                  </button>
                </div>

                <div className="rounded-xl bg-slate-100/80 p-4 sm:p-6">
                  <CardPreviewCanvas data={data} side={previewSide} />
                </div>

                <div id="export" className="mt-6 space-y-5 border-t border-slate-200 pt-6">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleExportCardJpg('front')}
                      disabled={exporting !== null}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <ImageIcon className="h-4 w-4" />
                      {copy.downloadJpgFront}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCardJpg('both')}
                      disabled={exporting !== null}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Download className="h-4 w-4" />
                      {copy.downloadJpgBoth}
                    </button>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor="pdfLayout"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        {copy.pdfLayoutLabel}
                      </label>
                      <select
                        id="pdfLayout"
                        value={pdfLayout}
                        onChange={(e) => setPdfLayout(e.target.value as PdfLayoutMode)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      >
                        <option value="a4-front-back">{copy.pdfA4FrontBack}</option>
                        <option value="a4-4up">{copy.pdfA4FourUp}</option>
                        <option value="cr80-card">{copy.pdfCr80Card}</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportCardPdf}
                      disabled={exporting !== null}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <FileText className="h-4 w-4" />
                      {copy.downloadPdf}
                    </button>
                  </div>

                  {notice && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{notice}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <VerificationChecklist data={data} uiLang={uiLang} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left Column: Tuition Fee Receipt Form */}
            <div id="editor" className="lg:col-span-6">
              <ReceiptForm
                data={receiptData}
                uiLang={uiLang}
                onChange={handleReceiptChange}
                onSyncFromCard={handleSyncReceiptFromCard}
              />
            </div>

            {/* Right Column: Live Receipt Preview + JPG/PDF Export */}
            <div id="preview" className="space-y-6 lg:sticky lg:top-6 lg:col-span-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {copy.receiptPreviewTitle}
                  </h2>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    A5 Landscape · 210 × 148 mm
                  </span>
                </div>

                <div className="rounded-xl bg-slate-100/80 p-3 sm:p-5">
                  <ReceiptPreviewCanvas data={receiptData} />
                </div>

                <div id="export" className="mt-6 space-y-5 border-t border-slate-200 pt-6">
                  <button
                    type="button"
                    onClick={handleExportReceiptJpg}
                    disabled={exporting !== null}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="h-4 w-4" />
                    {copy.downloadReceiptJpg}
                  </button>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor="receiptPdfMode"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        {copy.receiptPdfLayoutLabel}
                      </label>
                      <select
                        id="receiptPdfMode"
                        value={receiptPdfMode}
                        onChange={(e) =>
                          setReceiptPdfMode(e.target.value as ReceiptPdfMode)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      >
                        <option value="a4-dual">{copy.receiptPdfA4Dual}</option>
                        <option value="a5-single">{copy.receiptPdfA5Single}</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportReceiptPdf}
                      disabled={exporting !== null}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <FileText className="h-4 w-4" />
                      {copy.downloadReceiptPdf}
                    </button>
                  </div>

                  {notice && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{notice}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

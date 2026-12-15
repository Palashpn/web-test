import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { IdCardData, UiLanguage } from '../types/idCard';
import { evaluateCardRequirements } from '../utils/validation';

interface VerificationChecklistProps {
  data: IdCardData;
  uiLang: UiLanguage;
}

export function VerificationChecklist({ data, uiLang }: VerificationChecklistProps) {
  const copy = UI_COPY[uiLang];
  const checks = evaluateCardRequirements(data);
  const allPassed = checks.every((c) => c.passed);
  const passedCount = checks.filter((c) => c.passed).length;

  return (
    <section id="verification" className="border-t border-slate-200 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{copy.verificationTitle}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{copy.verificationSubtitle}</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums">
          {allPassed ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          )}
          <span className={allPassed ? 'text-emerald-700' : 'text-amber-700'}>
            {allPassed ? copy.readyLabel : copy.pendingLabel} · {passedCount}/{checks.length}
          </span>
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {checks.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-2.5 border-b border-slate-100 pb-2.5 last:border-b-0"
          >
            {item.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">
                {uiLang === 'bn' ? item.labelBn : item.labelEn}
              </p>
              <p
                className={`truncate text-xs ${
                  item.passed ? 'text-slate-500' : 'text-amber-700'
                }`}
              >
                {uiLang === 'bn' ? item.detailBn : item.detailEn}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

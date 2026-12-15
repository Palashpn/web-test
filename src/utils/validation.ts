import { IdCardData, VerificationCheck } from '../types/idCard';

export function getDaysDifference(fromIso: string, toDate: Date): number | null {
  if (!fromIso) return null;
  const parsed = new Date(`${fromIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const target = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
  const diffMs = target.getTime() - parsed.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function evaluateCardRequirements(
  data: IdCardData,
  referenceDate: Date = new Date()
): VerificationCheck[] {
  const hasFullName = data.fullName.trim().length >= 2;
  const hasInstitution =
    data.institutionName.trim().length >= 2 ||
    Boolean(data.institutionLogo) ||
    data.presetLogoId !== 'none';
  const hasPhoto = Boolean(data.studentPhoto);
  const hasAcademicYear = data.academicYear.trim().length >= 4;

  const issueDaysAgo = getDaysDifference(data.issueDate, referenceDate);
  const issueValid = issueDaysAgo !== null && issueDaysAgo >= 0 && issueDaysAgo <= 90;

  const expiryDaysAgo = getDaysDifference(data.expiryDate, referenceDate);
  const expiryValid = expiryDaysAgo !== null && expiryDaysAgo < 0; // expiry is in the future

  return [
    {
      id: 'fullName',
      passed: hasFullName,
      labelEn: 'Full Name (School Records)',
      labelBn: 'পূর্ণ নাম (শিক্ষা প্রতিষ্ঠানের রেকর্ড অনুযায়ী)',
      detailEn: hasFullName ? data.fullName.trim() : 'Enter student full name',
      detailBn: hasFullName ? data.fullName.trim() : 'শিক্ষার্থীর পূর্ণ নাম লিখুন',
    },
    {
      id: 'institution',
      passed: hasInstitution,
      labelEn: 'Institution Name & Logo',
      labelBn: 'প্রতিষ্ঠানের নাম ও লোগো',
      detailEn:
        data.institutionName.trim() || (data.institutionLogo ? 'Logo attached' : 'Add college name or logo'),
      detailBn:
        data.institutionName.trim() || (data.institutionLogo ? 'লোগো যুক্ত হয়েছে' : 'কলেজের নাম বা লোগো দিন'),
    },
    {
      id: 'studentPhoto',
      passed: hasPhoto,
      labelEn: 'Student Photo',
      labelBn: 'শিক্ষার্থীর ছবি',
      detailEn: hasPhoto ? 'Photo ready for card' : 'Upload a passport-style photo',
      detailBn: hasPhoto ? 'ছবি যুক্ত হয়েছে' : 'শিক্ষার্থীর ছবি আপলোড করুন',
    },
    {
      id: 'academicYear',
      passed: hasAcademicYear,
      labelEn: 'Current Academic Year / Term',
      labelBn: 'বর্তমান শিক্ষাবর্ষ / সেমিস্টার',
      detailEn: hasAcademicYear ? data.academicYear.trim() : 'Specify current term or academic year',
      detailBn: hasAcademicYear ? data.academicYear.trim() : 'চলতি শিক্ষাবর্ষ বা টার্ম উল্লেখ করুন',
    },
    {
      id: 'issueDate',
      passed: issueValid,
      labelEn: 'Issue Date (Within 90 Days)',
      labelBn: 'ইস্যু তারিখ (গত ৯০ দিনের মধ্যে)',
      detailEn:
        issueDaysAgo === null
          ? 'Select an issue date'
          : issueDaysAgo < 0
            ? 'Issue date is in the future'
            : issueDaysAgo <= 90
              ? `${issueDaysAgo} day${issueDaysAgo === 1 ? '' : 's'} ago`
              : `${issueDaysAgo} days ago (exceeds 90 days)`,
      detailBn:
        issueDaysAgo === null
          ? 'ইস্যু তারিখ নির্বাচন করুন'
          : issueDaysAgo < 0
            ? 'ইস্যু তারিখ ভবিষ্যতের হতে পারবে না'
            : issueDaysAgo <= 90
              ? `${issueDaysAgo} দিন আগে ইস্যুকৃত`
              : `${issueDaysAgo} দিন আগে (৯০ দিনের বেশি)`,
    },
    {
      id: 'expiryDate',
      passed: expiryValid,
      labelEn: 'Expiration Date (Not Passed)',
      labelBn: 'মেয়াদ উত্তীর্ণের তারিখ (সক্রিয়)',
      detailEn:
        expiryDaysAgo === null
          ? 'Select an expiration date'
          : expiryDaysAgo < 0
            ? `Valid for ${Math.abs(expiryDaysAgo)} more days`
            : 'Expiration date has passed',
      detailBn:
        expiryDaysAgo === null
          ? 'মেয়াদ শেষের তারিখ নির্বাচন করুন'
          : expiryDaysAgo < 0
            ? `আরও ${Math.abs(expiryDaysAgo)} দিন মেয়াদ আছে`
            : 'কার্ডের মেয়াদ উত্তীর্ণ হয়ে গেছে',
    },
  ];
}

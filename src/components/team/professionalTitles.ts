export const PREDEFINED_PROFESSIONAL_TITLES = [
  'Brand Designer',
  'Graphic Designer',
  'UI/UX Designer',
  'Web Developer',
  'Content Creator',
  'Content Manager',
  'Creative Director',
  'Project Manager',
  'Virtual Assistant',
] as const;

export const PROFESSIONAL_TITLE_SELECT_OPTIONS = [
  ...PREDEFINED_PROFESSIONAL_TITLES.map((title) => ({ label: title, value: title })),
  { label: 'Other', value: 'Other' },
];

export function resolveTitleSelection(jobTitle?: string): {
  selectedOption: string;
  customTitle: string;
} {
  const trimmed = (jobTitle ?? '').trim();
  if (!trimmed) {
    return { selectedOption: PREDEFINED_PROFESSIONAL_TITLES[0], customTitle: '' };
  }
  if ((PREDEFINED_PROFESSIONAL_TITLES as readonly string[]).includes(trimmed)) {
    return { selectedOption: trimmed, customTitle: '' };
  }
  return { selectedOption: 'Other', customTitle: trimmed };
}

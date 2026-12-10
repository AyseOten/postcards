/**
 * Intl features that Node and browsers have but Hermes, the phone's engine, lacks (2026-12-10:
 * formatRange crashed the trip page when dates were saved). Tests run in Node, so only this
 * rule catches them before the phone does. Used for code that runs on the phone.
 */
export const HERMES_SYNTAX = [
  {
    selector: 'MemberExpression[property.name=/^formatRange(ToParts)?$/]',
    message:
      'Hermes (the phone) has no Intl formatRange; check it exists and fall back (see formatDateRange).',
  },
  {
    selector: "Property[key.name='timeZoneName'][value.value=/^(long|short)(Offset|Generic)$/]",
    message: 'Hermes (the phone) may lack this timeZoneName; see utcOffsetMinutes.',
  },
  {
    selector:
      "NewExpression[callee.object.name='Intl'][callee.property.name=/^(Segmenter|DisplayNames|ListFormat|RelativeTimeFormat|DurationFormat)$/]",
    message: 'Hermes (the phone) lacks this Intl API; write the text with i18n instead.',
  },
];

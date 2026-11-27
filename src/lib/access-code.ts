export const WORKSHOP_CODE_LENGTH = 6;

export const WORKSHOP_CODE_PATTERN = new RegExp(
  `^\\d{${WORKSHOP_CODE_LENGTH}}$`,
);

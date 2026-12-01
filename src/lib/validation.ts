/**
 * Shared field validators used by the CSV/JSON ingestion pipeline and the
 * add-patient form. All date logic is strict: real calendar dates only,
 * never in the future (unless explicitly allowed), normalised to ISO.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

export function todayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Round-trips the ISO string through Date to reject 2023-02-30 style values. */
export function isRealCalendarDate(iso: string): boolean {
  if (!ISO_DATE.test(iso)) return false;
  const [year, month, day] = iso.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export interface DateCheck {
  ok: boolean;
  iso?: string;
  error?: string;
}

/**
 * Validates a free-form date string and normalises it to ISO (YYYY-MM-DD).
 * Accepted shapes: YYYY-MM-DD, YYYY/MM/DD, YYYY-MM-DDTHH:mm,
 * DD-MM-YYYY / DD/MM/YYYY (day-first, auto-disambiguated) and "12 Apr 2024".
 */
export function validateDateString(
  raw: string,
  options: { allowFuture?: boolean; fieldLabel?: string } = {}
): DateCheck {
  const label = options.fieldLabel ?? "Date";
  const allowFuture = options.allowFuture ?? false;
  const value = (raw ?? "").trim();
  if (!value) {
    return { ok: false, error: `${label} is required` };
  }

  // Strip a trailing time component ("T10:30", " 10:30:00", "T10:30:00Z")
  // without breaking textual dates like "12 Apr 2024".
  const datePart = value
    .replace(/[T\s]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/i, "")
    .trim();
  let iso: string | null = null;

  if (ISO_DATE.test(datePart)) {
    iso = datePart;
  } else {
    const slashed = datePart.replace(/\./g, "/");
    const ymd = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(slashed);
    if (ymd) {
      iso = `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
    } else {
      const dmy = /^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/.exec(slashed);
      if (dmy) {
        const first = Number(dmy[1]);
        const second = Number(dmy[2]);
        let day = first;
        let month = second;
        if (first > 12 && second <= 12) {
          day = first;
          month = second;
        } else if (second > 12 && first <= 12) {
          month = first;
          day = second;
        }
        iso = `${dmy[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      } else {
        const textual = /^(\d{1,2})[\s-]([A-Za-z]{3,})[\s-](\d{4})$/.exec(datePart);
        if (textual) {
          const month = MONTHS[textual[2].slice(0, 3).toLowerCase()];
          if (month) {
            iso = `${textual[3]}-${String(month).padStart(2, "0")}-${textual[1].padStart(2, "0")}`;
          }
        }
      }
    }
  }

  if (!iso || !isRealCalendarDate(iso)) {
    return {
      ok: false,
      error: `${label} "${value}" is not a valid calendar date — use YYYY-MM-DD (e.g. 2024-03-15)`,
    };
  }
  if (iso < "1900-01-01") {
    return { ok: false, error: `${label} must be 1900-01-01 or later` };
  }
  if (!allowFuture && iso > todayIso()) {
    return { ok: false, error: `${label} cannot be in the future` };
  }
  return { ok: true, iso };
}

export function validateDiagnosisDate(raw: string, allowFuture = false): DateCheck {
  return validateDateString(raw, { allowFuture, fieldLabel: "Diagnosis date" });
}

export interface NumberCheck {
  ok: boolean;
  value?: number;
  error?: string;
}

export function validateAge(raw: string | number): NumberCheck {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: false, error: "Age is required" };
  const age = Number(text);
  if (!Number.isInteger(age) || age < 1 || age > 110) {
    return { ok: false, error: "Age must be a whole number between 1 and 110" };
  }
  return { ok: true, value: age };
}

export function validateSurvival(raw: string | number): NumberCheck {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: true, value: undefined };
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    return { ok: false, error: "Survival rate must be a number between 0 and 100" };
  }
  return { ok: true, value: Math.round(value * 10) / 10 };
}

export function validateName(raw: string): { ok: boolean; value?: string; error?: string } {
  const value = (raw ?? "").trim();
  if (value.length < 2) {
    return { ok: false, error: "Name must be at least 2 characters" };
  }
  if (value.length > 80) {
    return { ok: false, error: "Name must be 80 characters or fewer" };
  }
  return { ok: true, value };
}

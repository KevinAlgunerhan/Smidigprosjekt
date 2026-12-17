// Felles regler som brukes av flere steder (registrering, «Meld interesse», admin).
const MIN_PHONE_DIGITS = 8;
const MAX_PHONE_DIGITS = 15;
const MAX_PHONE_LENGTH = 25;
const PHONE_PATTERN = /^\+?[0-9 ()\-.]+$/;

const PHONE_ERROR_MESSAGE = "Skriv inn et gyldig telefonnummer (8–15 sifre).";

// Returnerer telefonnummeret uten omkringliggende mellomrom, eller null hvis det
// ikke er gyldig. Tillater +, sifre, mellomrom, parenteser, bindestrek og punktum.
function normalizePhone(value) {
  if (typeof value !== "string") return null;
  const phone = value.trim();
  const digits = phone.replace(/\D/g, "").length;

  if (
    phone.length > MAX_PHONE_LENGTH ||
    !PHONE_PATTERN.test(phone) ||
    digits < MIN_PHONE_DIGITS ||
    digits > MAX_PHONE_DIGITS
  ) {
    return null;
  }
  return phone;
}

module.exports = { normalizePhone, PHONE_ERROR_MESSAGE };

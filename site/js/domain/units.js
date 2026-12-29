/** Weights are always stored in kg and heights in cm. Only what people see and type changes with the setting. */
export const UNITS = { metric: { weight: 'kg', height: 'cm', perKg: 1, perCm: 1, distance: 'km', metres: 1000 }, imperial: { weight: 'lb', height: 'in', perKg: 2.2046226, perCm: 0.3937008, distance: 'mi', metres: 1609.344 } };
const of = (units) => UNITS[units] ?? UNITS.metric, factor = (kind, units) => of(units)[kind === 'weight' ? 'perKg' : 'perCm'];
export const unitName = (kind, units) => of(units)[kind];
export const shown = (kind, stored, units) => (stored === null || stored === undefined ? null : Math.round(stored * factor(kind, units) * 10) / 10);
/** Exact for metric. Otherwise kept to a thousandth, so showing it again gives the number that was typed. */
export const stored = (kind, typed, units) => (factor(kind, units) === 1 ? typed : Math.round((typed / factor(kind, units)) * 1000) / 1000);
export const withUnit = (kind, value, units) => `${shown(kind, value, units)} ${unitName(kind, units)}`;
/** Distances are stored in whole metres. */
export const fromDistance = (typed, units) => typed * of(units).metres;
export const distance = (metres, units) => `${Math.round((metres / of(units).metres) * 100) / 100} ${of(units).distance}`;

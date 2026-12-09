import { z } from 'zod';

import { countryCodeSchema, type RegionCode, REGIONS } from '@/shared/country-region/countries';

type Region = (typeof REGIONS)[number];

const regionByCode = new Map<string, Region>(REGIONS.map((region) => [region.code, region]));
const regionByCountries = new Map<string, Region>(
   REGIONS.flatMap((region): [string, Region][] => [
      [region.countries, region],
      ...(region.legacyCountries ?? []).map((countries): [string, Region] => [countries, region])
   ])
);
const regionCodeSchema = z.string().refine((value): value is RegionCode => regionByCode.has(value));

const countryRegionFilterSchema = z.union([
   z.object({
      kind: z.literal('countries'),
      countries: z.array(countryCodeSchema).min(1)
   }),
   z.object({
      kind: z.literal('region'),
      region: regionCodeSchema
   })
]);

export type CountryRegionFilterValue = z.infer<typeof countryRegionFilterSchema>;

export const countryRegionSearchSchema = z
   .union([countryRegionFilterSchema, z.string().transform(parseCountryRegionCsv)])
   .optional()
   .catch(undefined);

export const parseCountryRegionParam = countryRegionSearchSchema.parse.bind(countryRegionSearchSchema);

export function formatCountryRegionParam(value: CountryRegionFilterValue | null | undefined) {
   if (!value) return undefined;

   if (value.kind === 'region') {
      return regionByCode.get(value.region)?.countries;
   }

   return value.countries.length > 0 ? value.countries.join(',') : undefined;
}

export function getCountryRegionRegion(value?: CountryRegionFilterValue) {
   if (value?.kind !== 'region') return null;
   return regionByCode.get(value.region) ?? null;
}

export function getCountryRegionCountries(value?: CountryRegionFilterValue) {
   return value?.kind === 'countries' ? value.countries : [];
}

function parseCountryRegionCsv(value: string): CountryRegionFilterValue | undefined {
   const raw = value
      .split(',')
      .map((part) => part.trim().toUpperCase())
      .filter(Boolean);
   if (raw.length === 0) return undefined;

   const region =
      regionByCountries.get(raw.join(',')) ??
      (raw.length === 1 && !countryCodeSchema.safeParse(raw[0]).success ? regionByCode.get(raw[0]) : undefined);
   if (region) return { kind: 'region', region: region.code };

   const countries = raw.flatMap((code) => {
      const result = countryCodeSchema.safeParse(code);
      return result.success ? [result.data] : [];
   });
   return countries.length > 0 ? { kind: 'countries', countries: [...new Set(countries)] } : undefined;
}

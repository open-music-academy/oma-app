declare module '@unly/iso3166-1' {
  const iso3166: {
    to2(countryCode: string | null): string;
    fromLocale(locale: string): string | null;
  };
  export default iso3166;
}

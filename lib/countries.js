'use client';

import { useEffect, useState } from 'react';

const FALLBACK = [
  { name: 'Bangladesh', cca2: 'BD', dial: '+880' },
  { name: 'United States', cca2: 'US', dial: '+1' },
  { name: 'United Kingdom', cca2: 'GB', dial: '+44' },
  { name: 'India', cca2: 'IN', dial: '+91' },
];

export function flagEmoji(cca2) {
  if (!cca2 || cca2.length !== 2) return '';
  const points = [...cca2.toUpperCase()].map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...points);
}

export function useCountries() {
  const [countries, setCountries] = useState(FALLBACK);

  useEffect(() => {
    let active = true;
    fetch('https://restcountries.com/v3.1/all?fields=name,cca2,idd,flags')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('bad response'))))
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        const list = data
          .map((c) => {
            const root = c.idd?.root || '';
            const suffix = c.idd?.suffixes?.[0] || '';
            return {
              name: c.name?.common || '',
              cca2: c.cca2,
              dial: `${root}${suffix}`,
            };
          })
          .filter((c) => c.name && c.cca2 && c.dial)
          .sort((a, b) => a.name.localeCompare(b.name));
        if (list.length) setCountries(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return countries;
}
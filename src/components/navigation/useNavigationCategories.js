import { useEffect, useState } from 'react';
import catalogService from '../../services/catalogService';

const fallback = [
  { id: 1, name: 'Cleansers & Washes' },
  { id: 3, name: 'Serums & Ampoules' },
  { id: 4, name: 'Moisturizers & Creams' },
  { id: 5, name: 'Sunscreens & UV Shields' },
  { id: 8, name: 'Masks & Treatments' },
  { id: 2, name: 'Toners & Essences' },
];

function visibleCategories(response) {
  return Array.isArray(response?.data)
    ? response.data.filter(category => !/TEST|BULK|DEMO|SAMPLE/i.test(category.name))
    : [];
}

export default function useNavigationCategories() {
  const [categories, setCategories] = useState(() => visibleCategories(catalogService.getInitialCategories()));
  useEffect(() => {
    let active = true;
    catalogService.getCategories().then(response => {
      if (active) setCategories(visibleCategories(response));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return categories.length ? categories : fallback;
}

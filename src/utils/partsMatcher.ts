import type { InventoryItem, PartCategory } from '../types';

export interface SuggestedPart {
  item: InventoryItem;
  availability: 'disponible' | 'bajo' | 'sin_stock';
}

const SERVICE_CATEGORY_MAP: Array<{ keywords: string[]; categories: PartCategory[] }> = [
  {
    keywords: ['aceite', 'mantención', 'mantencion', 'filtro', 'servicio'],
    categories: ['Aceites y Lubricantes', 'Filtros'],
  },
  {
    keywords: ['freno', 'pastilla', 'disco', 'balata'],
    categories: ['Frenos'],
  },
  {
    keywords: ['bujía', 'bujia', 'encendido', 'afinamiento', 'mantención', 'mantencion'],
    categories: ['Encendido'],
  },
  {
    keywords: ['suspensión', 'suspension', 'amortiguador', 'tren delantero', 'alineación', 'alineacion'],
    categories: ['Suspensión'],
  },
  {
    keywords: ['eléctrico', 'electrico', 'batería', 'bateria', 'scanner', 'check engine'],
    categories: ['Eléctrico', 'Encendido'],
  },
];

export function matchPartsForService(
  serviceType: string,
  notes: string | undefined,
  inventory: InventoryItem[]
): SuggestedPart[] {
  const text = `${serviceType} ${notes || ''}`.toLowerCase();
  const matchedCategories = new Set<PartCategory>();

  for (const rule of SERVICE_CATEGORY_MAP) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      rule.categories.forEach((c) => matchedCategories.add(c));
    }
  }

  if (matchedCategories.size === 0) {
    return [];
  }

  return inventory
    .filter((item) => matchedCategories.has(item.category as PartCategory))
    .map((item) => ({
      item,
      availability:
        item.stock === 0
          ? 'sin_stock'
          : item.stock <= item.minStock
          ? 'bajo'
          : 'disponible',
    }));
}

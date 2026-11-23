import type { TrustedContact } from '../types.ts';

export interface BillerPreset {
  id: string;
  title: string;
  subtitle: string;
  suggestedAmount: number;
  category: 'electricity' | 'water' | 'mobile' | 'pharmacy';
  contact: TrustedContact;
}

export const BILLER_PRESETS: BillerPreset[] = [
  {
    id: 'bill-electricity',
    title: 'BESCOM Electricity Bill',
    subtitle: 'Home meter · Monthly due ~₹850',
    suggestedAmount: 850,
    category: 'electricity',
    contact: {
      id: 'c-bescom',
      name: 'BESCOM Electricity',
      relation: 'Electricity Bill',
      upiId: 'bescom.bills@sbi',
      phoneLast4: '1001',
      aliases: ['bescom', 'electricity', 'power', 'current', 'light'],
      isBiller: true,
      billerCategory: 'electricity',
    },
  },
  {
    id: 'bill-water',
    title: 'BWSSB Water Supply',
    subtitle: 'Municipal water connection · ~₹320',
    suggestedAmount: 320,
    category: 'water',
    contact: {
      id: 'c-bwssb',
      name: 'BWSSB Water Board',
      relation: 'Water Bill',
      upiId: 'bwssb.water@okaxis',
      phoneLast4: '1002',
      aliases: ['bwssb', 'water'],
      isBiller: true,
      billerCategory: 'water',
    },
  },
  {
    id: 'bill-mobile',
    title: 'Mobile Prepaid Recharge',
    subtitle: '28-day senior voice & data plan',
    suggestedAmount: 299,
    category: 'mobile',
    contact: {
      id: 'c-mobile',
      name: 'Mobile Prepaid Recharge',
      relation: 'Telecom Biller',
      upiId: 'prepaid.recharge@okicici',
      phoneLast4: '4821',
      aliases: ['mobile', 'recharge', 'prepaid', 'phone'],
      isBiller: true,
      billerCategory: 'mobile',
    },
  },
  {
    id: 'bill-pharmacy',
    title: 'Apollo Neighbourhood Pharmacy',
    subtitle: 'Monthly prescription order',
    suggestedAmount: 640,
    category: 'pharmacy',
    contact: {
      id: 'c-pharmacy',
      name: 'Neighbourhood Pharmacy',
      relation: 'Medical Store',
      upiId: 'carepharmacy@okhdfcbank',
      phoneLast4: '7740',
      aliases: ['pharmacy', 'medicine', 'apollo', 'chemist'],
      isBiller: true,
      billerCategory: 'pharmacy',
    },
  },
];

export function findBillerByCategory(
  category: 'electricity' | 'water' | 'mobile' | 'pharmacy' | null
): BillerPreset | null {
  if (!category) return null;
  return BILLER_PRESETS.find((b) => b.category === category) ?? null;
}

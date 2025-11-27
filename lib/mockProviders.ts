// lib/mockProviders.ts

export type MockProvider = {
  name: string;
  category: string;
  phone: string;
  website: string;
  rating: number;
  address: string;
};

export const MOCK_PROVIDERS: Record<string, MockProvider[]> = {
  plumbing: [
    {
      name: 'Riverbend Plumbing Co.',
      category: 'plumbing',
      phone: '(555) 123-4567',
      website: 'https://example.com/riverbend',
      rating: 4.8,
      address: '123 Main St, YourTown, ST',
    },
    {
      name: 'Evergreen Pipe & Drain',
      category: 'plumbing',
      phone: '(555) 987-6543',
      website: 'https://example.com/evergreen',
      rating: 4.6,
      address: '45 Oak Ave, YourTown, ST',
    },
  ],
  electrical: [
    {
      name: 'BrightLine Electric',
      category: 'electrical',
      phone: '(555) 222-3344',
      website: 'https://example.com/brightline',
      rating: 4.9,
      address: '90 Elm St, YourTown, ST',
    },
  ],
  hvac: [
    {
      name: 'Northwind Heating & Cooling',
      category: 'hvac',
      phone: '(555) 333-7788',
      website: 'https://example.com/northwind',
      rating: 4.7,
      address: '777 Maple Rd, YourTown, ST',
    },
  ],
  default: [
    {
      name: 'Homely Recommended Services',
      category: 'general',
      phone: '(555) 000-0000',
      website: 'https://example.com/homely-services',
      rating: 4.7,
      address: 'Somewhere in YourTown, ST',
    },
  ],
};

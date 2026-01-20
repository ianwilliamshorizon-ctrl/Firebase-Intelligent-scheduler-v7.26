
import { setItem } from './index';
import { Customer, Vehicle } from '../../types';

const seedDatabase = async () => {
  console.log('Seeding database with initial data...');

  // --- Customers and Vehicles ---
  const customers: Customer[] = [
    {
      id: 'customer-123',
      forename: 'John',
      surname: 'Doe',
      email: 'john.doe@example.com',
      phone: '07123456789',
      addressLine1: '123 Main Street',
      city: 'Anytown',
      postcode: 'AN1 2BC',
      marketingConsent: true,
      serviceReminderConsent: true,
      communicationPreference: 'Email',
      createdDate: new Date().toISOString(),
    },
    {
      id: 'customer-456',
      forename: 'Jane',
      surname: 'Smith',
      email: 'jane.smith@example.com',
      phone: '07987654321',
      addressLine1: '456 Oak Avenue',
      city: 'Someplace',
      postcode: 'SP4 5FG',
      marketingConsent: false,
      serviceReminderConsent: true,
      communicationPreference: 'SMS',
      createdDate: new Date().toISOString(),
    }
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'vehicle-abc',
      customerId: 'customer-123',
      registration: 'AB21 CDE',
      make: 'Ford',
      model: 'Focus',
      vin: '1234567890ABCDEFG',
      transmissionType: 'Manual',
      nextServiceDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
      nextMotDate: new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString(),
      manufactureDate: new Date('2021-01-01').toISOString(),
    },
    {
      id: 'vehicle-xyz',
      customerId: 'customer-456',
      registration: 'XY68 ZWX',
      make: 'Audi',
      model: 'A4',
      vin: '9876543210HGFEDCBA',
      transmissionType: 'Automatic',
      nextServiceDate: new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString(),
      nextMotDate: new Date(new Date().setMonth(new Date().getMonth() + 9)).toISOString(),
      manufactureDate: new Date('2018-06-01').toISOString(),
    }
  ];

  try {
    console.log('Seeding customers...');
    for (const customer of customers) {
      // NOTE: In your live app, you use `customer_${customer.id}` but your initialData.ts uses IDs like 'OCON0001'.
      // Using a prefix for simplicity here.
      await setItem(`customer_${customer.id}`, customer);
    }

    console.log('Seeding vehicles...');
    for (const vehicle of vehicles) {
      await setItem(`vehicle_${vehicle.id}`, vehicle);
    }

    console.log('\nDatabase seeded successfully!\n');

  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

// Automatically run the seed function if the file is executed directly
seedDatabase();

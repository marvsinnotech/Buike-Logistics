export interface LogisticsImageAsset {
  src: string;
  alt: string;
  caption: string;
}

export const LOGISTICS_IMAGES = {
  heroFleet: {
    src: '/src/assets/images/hero_logistics_fleet_1796448660055.jpg',
    alt: 'Buike Logistics fleet of modern white and navy delivery vans parked outside a contemporary dispatch facility',
    caption: 'Fleet Operations & Morning Dispatch Hub',
  },
  courierPickup: {
    src: '/src/assets/images/courier_parcel_pickup_1796448659109.jpg',
    alt: 'Uniformed courier scanning and collecting a sealed cardboard parcel at an office reception desk',
    caption: 'Scheduled Office & Reception Collection',
  },
  sortingFacility: {
    src: '/src/assets/images/parcel_sorting_facility_1796448660070.jpg',
    alt: 'Clean modern parcel sorting warehouse with organized steel shelving and labeled packages ready for dispatch',
    caption: 'Organized Sorting & Staging Facility',
  },
  customerHandoff: {
    src: '/src/assets/images/courier_customer_handoff_1796448660445.jpg',
    alt: 'Courier in navy uniform handing a carefully packaged shipment to a retail business owner outside a storefront',
    caption: 'Dependable Doorstep & Storefront Handoff',
  },
  dispatchPrep: {
    src: '/src/assets/images/business_dispatch_prep_1796448660061.jpg',
    alt: 'Business dispatch staging workstation with route-sorted parcel bins and document envelopes',
    caption: 'Route-Sorted Business Dispatch Staging',
  },
} as const satisfies Record<string, LogisticsImageAsset>;

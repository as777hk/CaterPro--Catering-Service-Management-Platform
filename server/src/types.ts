export type Role="customer"|"manager"|"admin";
export type BookingStatus="pending"|"confirmed"|"preparation"|"in_progress"|"completed"|"rejected"|"cancelled";
export type EventStatus="confirmed"|"preparation"|"in_progress"|"completed";
export type PaymentStatus="unpaid"|"awaiting_payment"|"paid";
export type MenuItem={name:string;description?:string;image?:string;foodCategory:"Main Course"|"Appetizer"|"Dessert"|"Beverage"};
export type PackageRecord={_id:string;managerId:string;categoryId:string;name:string;description:string;image?:string;pricePerPerson:number;minGuests:number;menuItems:MenuItem[];status:"published"|"hidden";isAvailable:boolean;createdAt:Date;updatedAt:Date};
export type BookingRecord={_id:string;customerId:string;managerId:string;packageId:string;packageSnapshot:any;packageName:string;pricePerPerson:number;guestCount:number;totalAmount:number;eventType:string;eventDate:Date;location:string;specialInstructions?:string;bookingStatus:BookingStatus;eventStatus?:EventStatus;paymentStatus:PaymentStatus;createdAt:Date;updatedAt:Date};

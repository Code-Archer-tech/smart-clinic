import type {
  Appointment,
  AuditLog,
  BackupRecord,
  ClinicHoliday,
  ClinicSettings,
  ClinicState,
  ConsultationRecord,
  CreditNote,
  DailyStatPoint,
  Doctor,
  DoctorLeave,
  Invoice,
  Patient,
  PaymentMode,
  PaymentRecord,
  QueueToken,
  RateCardItem,
  RefundRecord,
  SiteContent,
  StaffMember,
  TourStep,
} from '../types';
import { formatTokenLabel, getTodayIST } from '../utils/clinicLogic';

export const HERO_CLINIC_IMAGE = '/src/assets/images/hero_clinic_interior_1798349250989.jpg';
export const CONSULTATION_ROOM_IMAGE = '/src/assets/images/clinic_consultation_room_1798349255836.jpg';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const TOUR_STEPS: TourStep[] = [
  { step: 1, title: 'Explore Clinic Website', description: 'Preview the white-label Nexus Polyclinic public website with 14 doctors, departments, and multilingual rate cards (English, Hindi, Marathi).', targetView: 'public', targetSubTab: 'home', ctaLabel: 'Open Clinic Website' },
  { step: 2, title: 'Book Appointment via Demo OTP', description: 'Try the simulated online appointment flow. Enter a fictional mobile number, use demo OTP 123456, select a slot, and get a booking reference.', targetView: 'public', targetSubTab: 'booking', ctaLabel: 'Open Booking Form' },
  { step: 3, title: 'Open Receptionist Dashboard', description: 'Switch to the unified front-desk workflow connecting registration, appointments, token queue, prescription slips, and billing.', targetView: 'reception', targetSubTab: 'overview', ctaLabel: 'Open Reception Desk' },
  { step: 4, title: 'Register a Patient', description: 'Add a synthetic patient with auto-generated UHID. You can also register multiple family members sharing a single mobile number.', targetView: 'reception', targetSubTab: 'patients', ctaLabel: 'Go to Registration' },
  { step: 5, title: 'Assign Doctor & Book', description: 'Select department, doctor, and consultation slot while checking real-time availability and preventing double bookings.', targetView: 'reception', targetSubTab: 'journey', ctaLabel: 'Open Patient Journey' },
  { step: 6, title: 'Generate Consultation Token', description: 'Generate an independent doctor-wise daily token and control the live queue: Call Next, Start, Complete, Skip, or Requeue.', targetView: 'reception', targetSubTab: 'queue', ctaLabel: 'Manage Live Queue' },
  { step: 7, title: 'Open Live Token Tracker', description: 'See the privacy-safe patient view showing token number, now serving, patients ahead, and estimated waiting time without exposing other patients.', targetView: 'patient', targetSubTab: 'tracking', ctaLabel: 'Open Patient Tracker' },
  { step: 8, title: 'Open Waiting Room TV Display', description: 'Launch the fullscreen waiting room screen with live IST clock, room assignments, and English/Hindi/Marathi voice announcements.', targetView: 'display', ctaLabel: 'Open TV Display' },
  { step: 9, title: 'Print OPD Prescription Sheet', description: 'Preview and print a clean A4 OPD prescription letterhead marked "DEMO - NOT VALID FOR CLINICAL USE" with generous blank Rx space.', targetView: 'reception', targetSubTab: 'queue', ctaLabel: 'Open Queue & Print' },
  { step: 10, title: 'Generate Itemised Invoice', description: 'Build an invoice in Indian Rupees (stored as integer paise) with doctor consultation fees and diagnostic charges.', targetView: 'reception', targetSubTab: 'billing', ctaLabel: 'Open Billing Desk' },
  { step: 11, title: 'Record Simulated Payment', description: 'Record Cash, UPI, Card, or Bank Transfer payments (including partial payments) and print the payment receipt.', targetView: 'reception', targetSubTab: 'billing', ctaLabel: 'Record Payment' },
  { step: 12, title: 'Explore Doctor Dashboard', description: 'Switch to the doctor workspace restricted to assigned patients with clinician-entered notes, diagnosis, and prescription builder.', targetView: 'doctor', targetSubTab: 'queue', ctaLabel: 'Open Doctor Workspace' },
  { step: 13, title: 'Complete Consultation', description: 'Finish a patient consultation from the doctor panel with optional follow-up date and instant prescription printing.', targetView: 'doctor', targetSubTab: 'queue', ctaLabel: 'View Consultation Panel' },
  { step: 14, title: 'Explore Administrator Reports', description: 'Inspect revenue graphs, doctor statistics, refund/credit audit trail, backup simulation, and CSV/Excel exports.', targetView: 'admin', targetSubTab: 'reports', ctaLabel: 'Open Admin Reports' },
];

export const DEPARTMENTS = [
  'General Medicine',
  'Cardiology',
  'Gynaecology',
  'Dermatology',
  'Urology',
  'Orthopaedics',
  'Nephrology',
  'Pediatrics',
  'ENT',
  'Diabetology',
  'Spine Surgery',
  'Endocrinology',
] as const;

export function createSeedState(): ClinicState {
  const today = getTodayIST();
  const dateOffset = (daysBack: number): string => {
    const dt = new Date(Date.now() - daysBack * 86_400_000);
    return getTodayIST(dt);
  };

  const doctors: Doctor[] = [
    {
      id: 'doc-1',
      name: 'Dr. Rajesh Kulkarni',
      department: 'Cardiology',
      qualifications: 'MBBS, MD (Medicine), DM (Cardiology)',
      specialisation: 'Non-Invasive Cardiology & Preventive Heart Care',
      registrationNumber: 'DEMO-MH-40211',
      room: 'Room 101',
      feePaise: 120000,
      followUpFeePaise: 70000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 18,
      languages: ['English', 'Hindi', 'Marathi'],
      portraitUrl: '/src/assets/images/doc_portrait_1_1798349253751.jpg',
      avatarAccent: '#0f766e',
      bio: 'Senior cardiologist focused on hypertension management, echocardiography review, and preventive cardiac screening.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Morning', start: '09:00', end: '13:00', maxSlots: 16 })),
    },
    {
      id: 'doc-2',
      name: 'Dr. Ananya Deshmukh',
      department: 'Gynaecology',
      qualifications: 'MBBS, MS (OBG), DNB',
      specialisation: 'Obstetrics, Gynaecology & Women’s Wellness',
      registrationNumber: 'DEMO-MH-45822',
      room: 'Room 102',
      feePaise: 100000,
      followUpFeePaise: 60000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 13,
      languages: ['English', 'Hindi', 'Marathi'],
      portraitUrl: '/src/assets/images/doc_portrait_2_1798349255660.jpg',
      avatarAccent: '#059669',
      bio: 'Dedicated to comprehensive maternal care, adolescent health, and routine gynaecological consultations.',
      schedule: [
        ...ALL_DAYS.map((day) => ({ day, shift: 'Morning' as const, start: '09:30', end: '13:00', maxSlots: 14 })),
        { day: 'Mon', shift: 'Evening', start: '17:00', end: '20:00', maxSlots: 12 },
        { day: 'Wed', shift: 'Evening', start: '17:00', end: '20:00', maxSlots: 12 },
        { day: 'Fri', shift: 'Evening', start: '17:00', end: '20:00', maxSlots: 12 },
      ],
    },
    {
      id: 'doc-3',
      name: 'Dr. Vikramaditya Patil',
      department: 'Orthopaedics',
      qualifications: 'MBBS, MS (Orthopaedics)',
      specialisation: 'Joint Care, Sports Injuries & Fracture OPD',
      registrationNumber: 'DEMO-MH-39104',
      room: 'Room 103',
      feePaise: 90000,
      followUpFeePaise: 50000,
      avgConsultMinutes: 12,
      available: true,
      experienceYears: 15,
      languages: ['English', 'Hindi', 'Marathi'],
      portraitUrl: '/src/assets/images/doc_portrait_3_1798349255054.jpg',
      avatarAccent: '#1e3a5f',
      bio: 'Specialises in osteoarthritis care, ligament rehabilitation, and outpatient orthopaedic evaluation.',
      schedule: [
        ...ALL_DAYS.map((day) => ({ day, shift: 'Afternoon' as const, start: '13:30', end: '17:00', maxSlots: 14 })),
        { day: 'Tue', shift: 'Evening', start: '17:30', end: '20:30', maxSlots: 12 },
        { day: 'Thu', shift: 'Evening', start: '17:30', end: '20:30', maxSlots: 12 },
      ],
    },
    {
      id: 'doc-4',
      name: 'Dr. Priya Sharma',
      department: 'Dermatology',
      qualifications: 'MBBS, MD (Dermatology, Venereology & Leprology)',
      specialisation: 'Clinical Dermatology, Hair & Allergy Care',
      registrationNumber: 'DEMO-MH-51209',
      room: 'Room 104',
      feePaise: 85000,
      followUpFeePaise: 50000,
      avgConsultMinutes: 12,
      available: true,
      experienceYears: 10,
      languages: ['English', 'Hindi'],
      portraitUrl: '/src/assets/images/doc_portrait_4_1798349256090.jpg',
      avatarAccent: '#0d9488',
      bio: 'Experienced in eczema, acne, psoriasis, scalp disorders, and diagnostic dermatoscopy.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Evening', start: '16:00', end: '20:30', maxSlots: 18 })),
    },
    {
      id: 'doc-5',
      name: 'Dr. Arvind Joshi',
      department: 'General Medicine',
      qualifications: 'MBBS, MD (Internal Medicine)',
      specialisation: 'Adult Internal Medicine & Preventive Health',
      registrationNumber: 'DEMO-MH-28419',
      room: 'Room 105',
      feePaise: 60000,
      followUpFeePaise: 35000,
      avgConsultMinutes: 10,
      available: true,
      experienceYears: 20,
      languages: ['English', 'Hindi', 'Marathi'],
      avatarAccent: '#0f766e',
      bio: 'Primary care physician managing acute infections, lifestyle disorders, and adult immunisation schedules.',
      schedule: [
        ...ALL_DAYS.map((day) => ({ day, shift: 'Morning' as const, start: '08:30', end: '12:30', maxSlots: 20 })),
        ...ALL_DAYS.map((day) => ({ day, shift: 'Evening' as const, start: '17:00', end: '20:30', maxSlots: 18 })),
      ],
    },
    {
      id: 'doc-6',
      name: 'Dr. Meera Nair',
      department: 'Pediatrics',
      qualifications: 'MBBS, MD (Pediatrics)',
      specialisation: 'Child Health, Growth & Immunisation Clinic',
      registrationNumber: 'DEMO-MH-47310',
      room: 'Room 106',
      feePaise: 70000,
      followUpFeePaise: 40000,
      avgConsultMinutes: 12,
      available: true,
      experienceYears: 12,
      languages: ['English', 'Hindi', 'Malayalam'],
      avatarAccent: '#047857',
      bio: 'Caring pediatrician guiding newborn checkups, vaccination schedules, and childhood nutrition.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Morning', start: '09:30', end: '13:30', maxSlots: 16 })),
    },
    {
      id: 'doc-7',
      name: 'Dr. Siddharth Rao',
      department: 'Urology',
      qualifications: 'MBBS, MS (Surgery), MCh (Urology)',
      specialisation: 'Renal Stone, Prostate & Urinary Tract Care',
      registrationNumber: 'DEMO-MH-36741',
      room: 'Room 201',
      feePaise: 110000,
      followUpFeePaise: 65000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 14,
      languages: ['English', 'Hindi'],
      avatarAccent: '#0b192c',
      bio: 'Consultant urologist offering outpatient assessment for kidney stones and urological screening.',
      schedule: (['Mon', 'Tue', 'Thu', 'Sat'] as const).map((day) => ({ day, shift: 'Evening', start: '17:00', end: '20:00', maxSlots: 12 })),
    },
    {
      id: 'doc-8',
      name: 'Dr. Kavita Iyer',
      department: 'Nephrology',
      qualifications: 'MBBS, MD, DM (Nephrology)',
      specialisation: 'Chronic Kidney Care & Hypertension',
      registrationNumber: 'DEMO-MH-42908',
      room: 'Room 202',
      feePaise: 120000,
      followUpFeePaise: 70000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 11,
      languages: ['English', 'Hindi', 'Tamil'],
      avatarAccent: '#115e59',
      bio: 'Focused on early kidney function preservation, proteinuria assessment, and electrolyte balance.',
      schedule: (['Mon', 'Wed', 'Fri', 'Sat'] as const).map((day) => ({ day, shift: 'Morning', start: '10:00', end: '13:30', maxSlots: 12 })),
    },
    {
      id: 'doc-9',
      name: 'Dr. Rohan Gokhale',
      department: 'ENT',
      qualifications: 'MBBS, MS (ENT)',
      specialisation: 'Ear, Nose, Throat & Sinus Endoscopy OPD',
      registrationNumber: 'DEMO-MH-38901',
      room: 'Room 203',
      feePaise: 75000,
      followUpFeePaise: 45000,
      avgConsultMinutes: 10,
      available: true,
      experienceYears: 10,
      languages: ['English', 'Hindi', 'Marathi'],
      avatarAccent: '#0f766e',
      bio: 'Treats allergic rhinitis, sinusitis, vertigo, tonsillitis, and hearing evaluations.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Evening', start: '16:30', end: '20:00', maxSlots: 16 })),
    },
    {
      id: 'doc-10',
      name: 'Dr. Neha Bhosale',
      department: 'Diabetology',
      qualifications: 'MBBS, MD (Medicine), Fellowship in Diabetology',
      specialisation: 'Diabetes Reversal Support & Metabolic Health',
      registrationNumber: 'DEMO-MH-49823',
      room: 'Room 204',
      feePaise: 85000,
      followUpFeePaise: 50000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 9,
      languages: ['English', 'Hindi', 'Marathi'],
      avatarAccent: '#059669',
      bio: 'Manages Type 1, Type 2, and gestational diabetes with structured HbA1c and nutrition tracking.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Morning', start: '09:00', end: '13:00', maxSlots: 15 })),
    },
    {
      id: 'doc-11',
      name: 'Dr. Sameer Chatterjee',
      department: 'Spine Surgery',
      qualifications: 'MBBS, MS (Ortho), FNB (Spine Surgery)',
      specialisation: 'Disc Disorders, Back Pain & Posture Clinic',
      registrationNumber: 'DEMO-MH-31592',
      room: 'Room 205',
      feePaise: 140000,
      followUpFeePaise: 80000,
      avgConsultMinutes: 20,
      available: true,
      experienceYears: 16,
      languages: ['English', 'Hindi', 'Bengali'],
      avatarAccent: '#1e3a5f',
      bio: 'Conservative and surgical spine specialist evaluating sciatica, cervical spondylosis, and spinal alignment.',
      schedule: (['Tue', 'Thu', 'Sat'] as const).map((day) => ({ day, shift: 'Afternoon', start: '14:00', end: '17:30', maxSlots: 10 })),
    },
    {
      id: 'doc-12',
      name: 'Dr. Shalini Verma',
      department: 'Endocrinology',
      qualifications: 'MBBS, MD, DM (Endocrinology)',
      specialisation: 'Thyroid, PCOS & Hormonal Wellness',
      registrationNumber: 'DEMO-MH-52611',
      room: 'Room 206',
      feePaise: 110000,
      followUpFeePaise: 65000,
      avgConsultMinutes: 15,
      available: true,
      experienceYears: 11,
      languages: ['English', 'Hindi'],
      avatarAccent: '#0d9488',
      bio: 'Specialist in thyroid disorders, adrenal and pituitary conditions, osteoporosis, and metabolic balance.',
      schedule: (['Mon', 'Wed', 'Fri'] as const).map((day) => ({ day, shift: 'Afternoon', start: '13:00', end: '16:30', maxSlots: 12 })),
    },
    {
      id: 'doc-13',
      name: 'Dr. Harshad Sawant',
      department: 'General Medicine',
      qualifications: 'MBBS, DNB (Family Medicine)',
      specialisation: 'Family Medicine & Senior Citizen Checkups',
      registrationNumber: 'DEMO-MH-55102',
      room: 'Room 107',
      feePaise: 55000,
      followUpFeePaise: 30000,
      avgConsultMinutes: 10,
      available: true,
      experienceYears: 8,
      languages: ['English', 'Hindi', 'Marathi'],
      avatarAccent: '#047857',
      bio: 'Accessible family physician coordinating annual health checks and chronic care continuity.',
      schedule: ALL_DAYS.map((day) => ({ day, shift: 'Afternoon', start: '13:00', end: '17:00', maxSlots: 18 })),
    },
    {
      id: 'doc-14',
      name: 'Dr. Tanvi Kulkarni',
      department: 'Pediatrics',
      qualifications: 'MBBS, DCH, DNB (Pediatrics)',
      specialisation: 'Infant Nutrition & Adolescent Counselling',
      registrationNumber: 'DEMO-MH-56940',
      room: 'Room 108',
      feePaise: 65000,
      followUpFeePaise: 35000,
      avgConsultMinutes: 12,
      available: false,
      experienceYears: 7,
      languages: ['English', 'Hindi', 'Marathi'],
      avatarAccent: '#115e59',
      bio: 'Currently on academic fellowship leave; back soon for evening pediatric consultations.',
      schedule: (['Mon', 'Wed', 'Fri'] as const).map((day) => ({ day, shift: 'Evening', start: '17:00', end: '20:00', maxSlots: 12 })),
    },
  ];

  // Generate 100 deterministic synthetic patients (including family groups sharing mobile numbers)
  const firstNames = [
    'Aarav', 'Riya', 'Suresh', 'Sunita', 'Prashant', 'Sneha', 'Mahesh', 'Pooja', 'Nitin', 'Swati',
    'Amit', 'Komal', 'Ganesh', 'Anjali', 'Deepak', 'Neha', 'Vivek', 'Kavita', 'Rahul', 'Shraddha',
    'Kiran', 'Manisha', 'Sanjay', 'Vandana', 'Ashish', 'Meghna', 'Sandeep', 'Archana', 'Tushar', 'Pallavi',
    'Omkar', 'Gauri', 'Pranav', 'Divya', 'Nikhil', 'Sonal', 'Ajay', 'Bharti', 'Ramesh', 'Lata',
    'Varun', 'Aishwarya', 'Kunal', 'Trisha', 'Chetan', 'Sheetal', 'Mitesh', 'Rekha', 'Pankaj', 'Jaya',
  ];
  const lastNames = [
    'Kadam', 'Jadhav', 'Shinde', 'More', 'Pawar', 'Desai', 'Bhosale', 'Patel', 'Gupta', 'Mehta',
    'Chavan', 'Kale', 'Rane', 'Sawant', 'Ghorpade', 'Bhat', 'Agarwal', 'Jain', 'Tiwari', 'Mishra',
  ];
  const bloodGroups = ['A+', 'B+', 'O+', 'AB+', 'O-', 'A-', 'B-'];

  const patients: Patient[] = [];
  // Family cluster 1 sharing 9820011223
  patients.push(
    { id: 'pat-1', uhid: 'NXP-UHID-0001', fullName: 'Suresh Kadam', age: 46, gender: 'Male', mobile: '9820011223', relationLabel: 'Primary', bloodGroup: 'O+', address: 'Kothrud, Pune (Demo Address)', registrationDate: dateOffset(42) },
    { id: 'pat-2', uhid: 'NXP-UHID-0002', fullName: 'Sunita Kadam', age: 42, gender: 'Female', mobile: '9820011223', relationLabel: 'Spouse', bloodGroup: 'B+', address: 'Kothrud, Pune (Demo Address)', registrationDate: dateOffset(42) },
    { id: 'pat-3', uhid: 'NXP-UHID-0003', fullName: 'Aarav Kadam', age: 12, gender: 'Male', mobile: '9820011223', relationLabel: 'Child', bloodGroup: 'O+', address: 'Kothrud, Pune (Demo Address)', registrationDate: dateOffset(40) },
    // Family cluster 2 sharing 9820099887
    { id: 'pat-4', uhid: 'NXP-UHID-0004', fullName: 'Prashant Shinde', age: 38, gender: 'Male', mobile: '9820099887', relationLabel: 'Primary', bloodGroup: 'A+', address: 'Baner, Pune (Demo Address)', registrationDate: dateOffset(28) },
    { id: 'pat-5', uhid: 'NXP-UHID-0005', fullName: 'Sneha Shinde', age: 35, gender: 'Female', mobile: '9820099887', relationLabel: 'Spouse', bloodGroup: 'A+', address: 'Baner, Pune (Demo Address)', registrationDate: dateOffset(28) }
  );

  for (let i = 6; i <= 100; i++) {
    const fn = firstNames[(i * 7 + 3) % firstNames.length];
    const ln = lastNames[(i * 5 + 1) % lastNames.length];
    const isFemale = i % 2 === 0;
    const sharePrev = i % 19 === 0 && i > 10;
    const mobile = sharePrev ? patients[i - 2].mobile : `98${String(10000000 + i * 7919).slice(0, 8)}`;
    patients.push({
      id: `pat-${i}`,
      uhid: `NXP-UHID-${String(i).padStart(4, '0')}`,
      fullName: `${fn} ${ln}`,
      age: 6 + ((i * 11) % 68),
      gender: isFemale ? 'Female' : 'Male',
      mobile,
      relationLabel: sharePrev ? 'Family Member' : 'Primary',
      bloodGroup: bloodGroups[i % bloodGroups.length],
      address: `${['Aundh', 'Viman Nagar', 'Hadapsar', 'Wakad', 'Shivajinagar', 'Deccan'][i % 6]}, Pune (Demo)`,
      registrationDate: dateOffset(i % 29),
    });
  }

  // Generate 50 realistic appointments
  const reasons = [
    'Routine blood pressure check',
    'Persistent mild cough for 4 days',
    'Follow-up HbA1c review',
    'Seasonal skin rash consultation',
    'Right knee pain while walking',
    'Annual preventive health checkup',
    'Childhood vaccination consultation',
    'Thyroid report review',
    'Ear fullness and mild discomfort',
    'Lower back stiffness review',
  ];
  const slots = ['09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '11:00', '11:30', '14:00', '14:30', '17:00', '17:30', '18:00'];

  const appointments: Appointment[] = [];
  for (let i = 1; i <= 50; i++) {
    const doc = doctors[(i - 1) % 13];
    const pat = patients[(i - 1) % 50];
    const isToday = i <= 18;
    const date = isToday ? today : dateOffset(i % 14 + 1);
    let status: Appointment['status'] = 'Confirmed';
    if (!isToday) {
      status = i % 9 === 0 ? 'Cancelled' : 'Completed';
    } else {
      if (i <= 3) status = 'Completed';
      else if (i <= 5) status = 'In Consultation';
      else if (i <= 11) status = 'Checked In';
      else if (i === 18) status = 'Cancelled';
      else status = 'Confirmed';
    }
    appointments.push({
      id: `apt-${i}`,
      reference: `NXP-APT-${1000 + i}`,
      patientId: pat.id,
      doctorId: doc.id,
      department: doc.department,
      date,
      timeSlot: slots[i % slots.length],
      source: i % 3 === 0 ? 'Online' : i % 3 === 1 ? 'Reception' : 'Walk-In',
      reason: reasons[i % reasons.length],
      status,
      otpVerified: i % 3 === 0,
      createdAt: new Date(Date.now() - i * 3600_000).toISOString(),
    });
  }

  // 10+ active consultation tokens across doctors for today
  const tokens: QueueToken[] = [
    // Dr. Rajesh Kulkarni (doc-1) - Cardiology
    { id: 'tok-1', tokenNumber: 1, tokenLabel: '001', doctorId: 'doc-1', patientId: 'pat-1', appointmentId: 'apt-1', date: today, room: 'Room 101', status: 'Completed', reason: 'Routine blood pressure check', createdAt: new Date(Date.now() - 5400_000).toISOString(), updatedAt: new Date(Date.now() - 3600_000).toISOString(), completedAt: new Date(Date.now() - 3600_000).toISOString() },
    { id: 'tok-2', tokenNumber: 2, tokenLabel: '002', doctorId: 'doc-1', patientId: 'pat-4', appointmentId: 'apt-4', date: today, room: 'Room 101', status: 'Consulting', reason: 'Chest discomfort evaluation', createdAt: new Date(Date.now() - 4200_000).toISOString(), updatedAt: new Date(Date.now() - 900_000).toISOString(), startedAt: new Date(Date.now() - 900_000).toISOString() },
    { id: 'tok-3', tokenNumber: 3, tokenLabel: '003', doctorId: 'doc-1', patientId: 'pat-14', date: today, room: 'Room 101', status: 'Called', reason: 'ECG report review', createdAt: new Date(Date.now() - 3200_000).toISOString(), updatedAt: new Date(Date.now() - 300_000).toISOString(), calledAt: new Date(Date.now() - 300_000).toISOString() },
    { id: 'tok-4', tokenNumber: 4, tokenLabel: '004', doctorId: 'doc-1', patientId: 'pat-15', date: today, room: 'Room 101', status: 'Waiting', reason: 'Annual cardiac check', createdAt: new Date(Date.now() - 2400_000).toISOString(), updatedAt: new Date(Date.now() - 2400_000).toISOString() },
    { id: 'tok-5', tokenNumber: 5, tokenLabel: '005', doctorId: 'doc-1', patientId: 'pat-16', date: today, room: 'Room 101', status: 'Waiting', reason: 'Hypertension follow-up', createdAt: new Date(Date.now() - 1800_000).toISOString(), updatedAt: new Date(Date.now() - 1800_000).toISOString() },

    // Dr. Ananya Deshmukh (doc-2) - Gynaecology
    { id: 'tok-6', tokenNumber: 1, tokenLabel: '001', doctorId: 'doc-2', patientId: 'pat-2', appointmentId: 'apt-2', date: today, room: 'Room 102', status: 'Consulting', reason: 'Routine wellness consultation', createdAt: new Date(Date.now() - 3000_000).toISOString(), updatedAt: new Date(Date.now() - 600_000).toISOString(), startedAt: new Date(Date.now() - 600_000).toISOString() },
    { id: 'tok-7', tokenNumber: 2, tokenLabel: '002', doctorId: 'doc-2', patientId: 'pat-5', appointmentId: 'apt-5', date: today, room: 'Room 102', status: 'Waiting', reason: 'Antenatal checkup', createdAt: new Date(Date.now() - 2100_000).toISOString(), updatedAt: new Date(Date.now() - 2100_000).toISOString() },
    { id: 'tok-8', tokenNumber: 3, tokenLabel: '003', doctorId: 'doc-2', patientId: 'pat-18', date: today, room: 'Room 102', status: 'Waiting', reason: 'Ultrasound review', createdAt: new Date(Date.now() - 1200_000).toISOString(), updatedAt: new Date(Date.now() - 1200_000).toISOString() },

    // Dr. Vikramaditya Patil (doc-3) - Orthopaedics
    { id: 'tok-9', tokenNumber: 1, tokenLabel: '001', doctorId: 'doc-3', patientId: 'pat-6', appointmentId: 'apt-6', date: today, room: 'Room 103', status: 'Consulting', reason: 'Knee stiffness review', createdAt: new Date(Date.now() - 2600_000).toISOString(), updatedAt: new Date(Date.now() - 400_000).toISOString(), startedAt: new Date(Date.now() - 400_000).toISOString() },
    { id: 'tok-10', tokenNumber: 2, tokenLabel: '002', doctorId: 'doc-3', patientId: 'pat-19', date: today, room: 'Room 103', status: 'Waiting', reason: 'Wrist sprain follow-up', createdAt: new Date(Date.now() - 1400_000).toISOString(), updatedAt: new Date(Date.now() - 1400_000).toISOString() },

    // Dr. Priya Sharma (doc-4) - Dermatology
    { id: 'tok-11', tokenNumber: 1, tokenLabel: '001', doctorId: 'doc-4', patientId: 'pat-7', appointmentId: 'apt-7', date: today, room: 'Room 104', status: 'Called', reason: 'Skin allergy consultation', createdAt: new Date(Date.now() - 1600_000).toISOString(), updatedAt: new Date(Date.now() - 200_000).toISOString(), calledAt: new Date(Date.now() - 200_000).toISOString() },
    { id: 'tok-12', tokenNumber: 2, tokenLabel: '002', doctorId: 'doc-4', patientId: 'pat-20', date: today, room: 'Room 104', status: 'Waiting', reason: 'Hair fall evaluation', createdAt: new Date(Date.now() - 800_000).toISOString(), updatedAt: new Date(Date.now() - 800_000).toISOString() },

    // Dr. Arvind Joshi (doc-5) - General Medicine
    { id: 'tok-13', tokenNumber: 1, tokenLabel: '001', doctorId: 'doc-5', patientId: 'pat-3', appointmentId: 'apt-3', date: today, room: 'Room 105', status: 'Completed', reason: 'Seasonal viral fever', createdAt: new Date(Date.now() - 6000_000).toISOString(), updatedAt: new Date(Date.now() - 4000_000).toISOString() },
    { id: 'tok-14', tokenNumber: 2, tokenLabel: '002', doctorId: 'doc-5', patientId: 'pat-21', date: today, room: 'Room 105', status: 'Waiting', reason: 'Mild headache & fatigue', createdAt: new Date(Date.now() - 1000_000).toISOString(), updatedAt: new Date(Date.now() - 1000_000).toISOString() },
  ];

  // Sample completed consultations (fictional demo records only)
  const consultations: ConsultationRecord[] = [
    {
      id: 'con-1',
      patientId: 'pat-1',
      doctorId: 'doc-1',
      appointmentId: 'apt-1',
      tokenId: 'tok-1',
      date: today,
      reason: 'Routine blood pressure check',
      clinicianNotes: 'Sample demo entry entered by clinician: patient reports regular morning walks and home BP log.',
      diagnosis: 'Sample Demo Observation — Mild Essential BP Monitoring',
      vitals: { bp: '128/82', pulse: '74 bpm', temp: '98.4°F', weight: '72 kg' },
      medicines: [
        {
          id: 'med-1',
          name: 'Sample Demo Tablet A',
          strength: '40 mg',
          dosage: '1 tablet',
          frequency: 'Once daily (Morning)',
          duration: '30 days',
          instructions: 'Fictional demo entry only — not a real prescription',
        },
      ],
      investigations: 'Fasting lipid profile (demo sample order)',
      followUpDate: dateOffset(-30),
      followUpAdvice: 'Continue demo home log and review after 4 weeks.',
      createdAt: new Date(Date.now() - 3600_000).toISOString(),
    },
    {
      id: 'con-2',
      patientId: 'pat-3',
      doctorId: 'doc-5',
      appointmentId: 'apt-3',
      tokenId: 'tok-13',
      date: today,
      reason: 'Seasonal viral fever',
      clinicianNotes: 'Sample demo note: mild fever for 2 days, hydration encouraged.',
      diagnosis: 'Sample Demo Entry — Acute Upper Respiratory Tract Evaluation',
      vitals: { temp: '99.2°F', pulse: '86 bpm', weight: '38 kg' },
      medicines: [],
      investigations: 'None advised today',
      followUpDate: dateOffset(-5),
      followUpAdvice: 'Return if symptoms persist beyond 3 days.',
      createdAt: new Date(Date.now() - 4000_000).toISOString(),
    },
  ];

  // Generate 40 realistic invoices, payments (including partial), credits, and refunds
  const paymentModes: PaymentMode[] = ['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Bank Transfer'];
  const invoices: Invoice[] = [];
  const payments: PaymentRecord[] = [];
  const refunds: RefundRecord[] = [];
  const creditNotes: CreditNote[] = [];

  for (let i = 1; i <= 40; i++) {
    const doc = doctors[(i - 1) % 13];
    const pat = patients[(i - 1) % 40];
    const invDate = i <= 10 ? today : dateOffset(i % 26);
    const addDiag = i % 3 === 0;
    const items: Invoice['items'] = [
      {
        id: `inv-${i}-item-1`,
        description: `${doc.department} Consultation (${doc.name})`,
        category: 'Consultation',
        quantity: 1,
        ratePaise: doc.feePaise,
      },
    ];
    if (addDiag) {
      items.push({
        id: `inv-${i}-item-2`,
        description: i % 6 === 0 ? '12-Lead ECG Screening' : 'Basic Blood Glucose & Vitals Panel',
        category: 'Diagnostic',
        quantity: 1,
        ratePaise: i % 6 === 0 ? 45000 : 30000,
      });
    }
    const subtotal = items.reduce((s, x) => s + x.quantity * x.ratePaise, 0);
    const invId = `inv-${i}`;
    invoices.push({
      id: invId,
      invoiceNumber: `INV-2026-${String(i).padStart(4, '0')}`,
      patientId: pat.id,
      doctorId: doc.id,
      appointmentId: i <= 18 ? `apt-${i}` : undefined,
      date: invDate,
      items,
      status: 'Paid', // dynamically recomputed via calculateInvoiceSummary in UI
      createdAt: new Date(Date.now() - (i % 26) * 86_400_000).toISOString(),
    });

    // Partial payments for i in [3, 9, 15, 22, 29]
    const isUnpaid = i === 12 || i === 19 || i === 27 || i === 35;
    const isPartial = i === 3 || i === 9 || i === 15 || i === 22 || i === 29;
    const isRefunded = i === 4 || i === 14 || i === 25;
    const isCredited = i === 8 || i === 20;

    if (!isUnpaid) {
      const paidAmt = isPartial ? Math.round(subtotal * 0.5) : subtotal;
      const payId = `pay-${i}`;
      const mode = paymentModes[i % paymentModes.length];
      const ref = `${mode === 'UPI' ? 'UPI' : mode === 'Cash' ? 'CSH' : 'TXN'}-${202600 + i * 17}`;
      payments.push({
        id: payId,
        receiptNumber: `RCPT-2026-${String(i).padStart(4, '0')}`,
        invoiceId: invId,
        patientId: pat.id,
        amountPaise: paidAmt,
        mode,
        reference: ref,
        date: invDate,
        recordedBy: 'Priya Menon (Reception)',
        createdAt: new Date(Date.now() - (i % 26) * 86_400_000 + 600_000).toISOString(),
      });

      if (isRefunded) {
        const refAmt = i === 14 ? Math.round(paidAmt * 0.5) : paidAmt;
        refunds.push({
          id: `ref-${refunds.length + 1}`,
          voucherNumber: `REF-2026-${String(refunds.length + 1).padStart(4, '0')}`,
          invoiceId: invId,
          paymentId: payId,
          patientId: pat.id,
          amountPaise: refAmt,
          reason: i === 14 ? 'Diagnostic test cancelled by patient' : 'Appointment cancelled prior to visit',
          originalPaymentRef: ref,
          date: invDate,
          processedBy: 'Dr. Kavita Rao (Admin)',
          idempotencyKey: `seed-refund-${i}`,
          createdAt: new Date(Date.now() - (i % 26) * 86_400_000 + 1800_000).toISOString(),
        });
      }
    }

    if (isCredited) {
      creditNotes.push({
        id: `crn-${creditNotes.length + 1}`,
        creditNoteNumber: `CRN-2026-${String(creditNotes.length + 1).padStart(4, '0')}`,
        invoiceId: invId,
        patientId: pat.id,
        amountPaise: 20000,
        reason: 'Follow-up goodwill concession approved by clinic admin',
        date: invDate,
        issuedBy: 'Dr. Kavita Rao (Admin)',
        createdAt: new Date(Date.now() - (i % 26) * 86_400_000 + 2400_000).toISOString(),
      });
    }
  }

  // 30-day trend statistics for dashboards & reports
  const dailyStats: DailyStatPoint[] = [];
  for (let d = 29; d >= 0; d--) {
    const dt = new Date(Date.now() - d * 86_400_000);
    const iso = getTodayIST(dt);
    const label = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' }).format(dt);
    const wave = Math.sin(d * 0.45) * 6;
    const isWeekend = dt.getDay() === 0;
    const appts = isWeekend ? 14 : Math.max(18, Math.round(34 + wave));
    const cancelled = Math.max(1, Math.round(appts * 0.08));
    const consults = Math.max(10, appts - cancelled - (d === 0 ? 5 : 0));
    const rev = consults * 88000 + (d % 4) * 145000;
    const ref = d % 5 === 0 ? 85000 : d % 7 === 0 ? 45000 : 0;
    dailyStats.push({
      date: iso,
      label,
      appointments: appts,
      consultations: consults,
      cancelled,
      revenuePaise: rev,
      refundsPaise: ref,
      newPatients: isWeekend ? 3 : 6 + (d % 5),
    });
  }

  // Multilingual Rate Card (English, Hindi, Marathi)
  const rateCard: RateCardItem[] = [
    {
      id: 'rc-1',
      category: 'Consultation',
      name: {
        en: 'General Medicine Consultation',
        hi: 'सामान्य चिकित्सा परामर्श',
        mr: 'सामान्य वैद्यकीय सल्लामसलत',
      },
      description: {
        en: 'OPD evaluation by General Physician (first visit)',
        hi: 'सामान्य चिकित्सक द्वारा ओपीडी जांच (प्रथम परामर्श)',
        mr: 'जनरल फिजिशियनकडून ओपीडी तपासणी (पहिली भेट)',
      },
      feePaise: 60000,
      durationLabel: '10–15 min',
      status: 'Published',
    },
    {
      id: 'rc-2',
      category: 'Consultation',
      name: {
        en: 'Cardiology Specialist Consultation',
        hi: 'हृदय रोग विशेषज्ञ परामर्श',
        mr: 'हृदयरोग तज्ज्ञ सल्लामसलत',
      },
      description: {
        en: 'Comprehensive heart health & BP evaluation',
        hi: 'संपूर्ण हृदय स्वास्थ्य और रक्तचाप परीक्षण',
        mr: 'संपूर्ण हृदय आरोग्य आणि रक्तदाब तपासणी',
      },
      feePaise: 120000,
      durationLabel: '15–20 min',
      status: 'Published',
    },
    {
      id: 'rc-3',
      category: 'Consultation',
      name: {
        en: 'Gynaecology Consultation',
        hi: 'स्त्री रोग परामर्श',
        mr: 'स्त्रीरोग सल्लामसलत',
      },
      description: {
        en: 'Women’s health & antenatal OPD review',
        hi: 'महिला स्वास्थ्य एवं प्रसवपूर्व ओपीडी जांच',
        mr: 'महिला आरोग्य आणि प्रसूतीपूर्व ओपीडी तपासणी',
      },
      feePaise: 100000,
      durationLabel: '15 min',
      status: 'Published',
    },
    {
      id: 'rc-4',
      category: 'Consultation',
      name: {
        en: 'Orthopaedics & Spine OPD',
        hi: 'अस्थि रोग एवं रीढ़ परामर्श',
        mr: 'अस्थिरोग व मणका सल्लामसलत',
      },
      description: {
        en: 'Joint, bone, sports injury & posture assessment',
        hi: 'जोड़, हड्डी, खेल चोट और मुद्रा परीक्षण',
        mr: 'सांधे, हाडे, क्रीडा दुखापत व पोश्चर तपासणी',
      },
      feePaise: 90000,
      durationLabel: '15 min',
      status: 'Published',
    },
    {
      id: 'rc-5',
      category: 'Consultation',
      name: {
        en: 'Dermatology Consultation',
        hi: 'त्वचा रोग परामर्श',
        mr: 'त्वचारोग सल्लामसलत',
      },
      description: {
        en: 'Skin, hair, nail and allergy assessment',
        hi: 'त्वचा, बाल, नाखून और एलर्जी जांच',
        mr: 'त्वचा, केस, नखे व ॲलर्जी तपासणी',
      },
      feePaise: 85000,
      durationLabel: '12–15 min',
      status: 'Published',
    },
    {
      id: 'rc-6',
      category: 'Consultation',
      name: {
        en: 'Pediatrics Consultation',
        hi: 'बाल रोग परामर्श',
        mr: 'बालरोग सल्लामसलत',
      },
      description: {
        en: 'Infant, child growth & vaccination guidance',
        hi: 'शिशु, बाल विकास और टीकाकरण मार्गदर्शन',
        mr: 'बाल विकास व लसीकरण मार्गदर्शन',
      },
      feePaise: 70000,
      durationLabel: '12 min',
      status: 'Published',
    },
    {
      id: 'rc-7',
      category: 'Diagnostics',
      name: {
        en: '12-Lead Digital ECG',
        hi: '12-लीड डिजिटल ईसीजी',
        mr: '12-लीड डिजिटल ईसीजी',
      },
      description: {
        en: 'In-clinic resting electrocardiogram recording',
        hi: 'क्लिनिक में विश्राम इलेक्ट्रोकार्डियोग्राम जांच',
        mr: 'क्लिनिकमधील विश्रांती ईसीजी तपासणी',
      },
      feePaise: 45000,
      durationLabel: '10 min',
      status: 'Published',
    },
    {
      id: 'rc-8',
      category: 'Diagnostics',
      name: {
        en: 'HbA1c & Fasting Glucose',
        hi: 'एचबीए1सी एवं फास्टिंग शुगर',
        mr: 'HbA1c आणि फास्टिंग शुगर',
      },
      description: {
        en: 'Quarterly diabetes screening blood panel',
        hi: 'त्रैमासिक मधुमेह जांच रक्त परीक्षण',
        mr: 'तिमाही मधुमेह तपासणी रक्तचाचणी',
      },
      feePaise: 55000,
      durationLabel: 'Sample 5 min',
      status: 'Published',
    },
    {
      id: 'rc-9',
      category: 'Procedures',
      name: {
        en: 'Minor Wound Dressing',
        hi: 'सामान्य घाव ड्रेसिंग',
        mr: 'किरकोळ जखम ड्रेसिंग',
      },
      description: {
        en: 'Sterile outpatient dressing by trained nursing team',
        hi: 'प्रशिक्षित नर्सिंग टीम द्वारा स्वच्छ ड्रेसिंग',
        mr: 'प्रशिक्षित नर्सिंग टीमद्वारे निर्जंतुक ड्रेसिंग',
      },
      feePaise: 35000,
      durationLabel: '15 min',
      status: 'Published',
    },
    {
      id: 'rc-10',
      category: 'Packages',
      name: {
        en: 'Executive Preventive Health Check',
        hi: 'एक्जीक्यूटिव निवारक स्वास्थ्य पैकेज',
        mr: 'एक्झिक्युटिव्ह प्रतिबंधात्मक आरोग्य पॅकेज',
      },
      description: {
        en: 'Includes CBC, Lipid, HbA1c, ECG & Physician Review',
        hi: 'सीबीसी, लिपिड, एचबीए1सी, ईसीजी और डॉक्टर परामर्श शामिल',
        mr: 'CBC, लिपिड, HbA1c, ECG व डॉक्टर सल्लामसलत समाविष्ट',
      },
      feePaise: 249900,
      durationLabel: '45 min',
      status: 'Published',
    },
  ];

  const staff: StaffMember[] = [
    { id: 'st-1', name: 'Dr. Kavita Rao', role: 'Administrator', department: 'Management', email: 'admin@nexuspolyclinic.demo', phone: '9820001001', shift: 'Morning', active: true, joinedDate: '2023-02-10' },
    { id: 'st-2', name: 'Priya Menon', role: 'Receptionist', department: 'Front Desk', email: 'frontdesk@nexuspolyclinic.demo', phone: '9820001002', shift: 'Morning', active: true, joinedDate: '2023-05-18' },
    { id: 'st-3', name: 'Rohan Salunkhe', role: 'Receptionist', department: 'Front Desk', email: 'eveningdesk@nexuspolyclinic.demo', phone: '9820001003', shift: 'Evening', active: true, joinedDate: '2024-01-09' },
    { id: 'st-4', name: 'Aarti Gaikwad', role: 'Nurse', department: 'OPD Nursing', email: 'nursing@nexuspolyclinic.demo', phone: '9820001004', shift: 'Morning', active: true, joinedDate: '2023-08-22' },
    { id: 'st-5', name: 'Sameer Desai', role: 'Billing Executive', department: 'Accounts', email: 'billing@nexuspolyclinic.demo', phone: '9820001005', shift: 'Afternoon', active: true, joinedDate: '2024-03-14' },
    { id: 'st-6', name: 'Nandini Kulkarni', role: 'Content Editor', department: 'Patient Comms', email: 'editor@nexuspolyclinic.demo', phone: '9820001006', shift: 'Morning', active: true, joinedDate: '2024-07-01' },
  ];

  const leaves: DoctorLeave[] = [
    { id: 'lv-1', doctorId: 'doc-14', date: today, reason: 'Academic pediatric fellowship workshop', type: 'Conference' },
    { id: 'lv-2', doctorId: 'doc-7', date: dateOffset(-3), reason: 'Scheduled personal leave', type: 'Planned Leave' },
  ];

  const holidays: ClinicHoliday[] = [
    { id: 'hol-1', date: '2027-01-26', title: 'Republic Day' },
    { id: 'hol-2', date: '2027-05-01', title: 'Maharashtra Day' },
  ];

  const auditLogs: AuditLog[] = [
    { id: 'aud-1', category: 'Billing', actorRole: 'receptionist', actorName: 'Priya Menon', action: 'Invoice generated', entityRef: 'INV-2026-0001', details: 'Created OPD invoice for ₹1,200 (Demo)', timestamp: new Date(Date.now() - 4800_000).toISOString() },
    { id: 'aud-2', category: 'Token', actorRole: 'receptionist', actorName: 'Priya Menon', action: 'Token called', entityRef: 'Token 003 · Room 101', details: 'Called next patient for Dr. Rajesh Kulkarni', timestamp: new Date(Date.now() - 3200_000).toISOString() },
    { id: 'aud-3', category: 'Refund', actorRole: 'admin', actorName: 'Dr. Kavita Rao', action: 'Refund voucher issued', entityRef: 'REF-2026-0002', details: 'Partial refund recorded for INV-2026-0014', timestamp: new Date(Date.now() - 86_400_000).toISOString() },
    { id: 'aud-4', category: 'Clinical', actorRole: 'doctor', actorName: 'Dr. Rajesh Kulkarni', action: 'Consultation completed', entityRef: 'NXP-UHID-0001', details: 'Completed demo consultation notes', timestamp: new Date(Date.now() - 3600_000).toISOString() },
    { id: 'aud-5', category: 'Backup', actorRole: 'System', actorName: 'Simulated Scheduler', action: 'Backup snapshot verified', entityRef: 'BKP-2026-1226', details: 'Simulated local integrity check passed', timestamp: new Date(Date.now() - 7200_000).toISOString() },
  ];

  const backups: BackupRecord[] = [
    { id: 'bkp-1', timestamp: new Date(Date.now() - 7200_000).toISOString(), type: 'Scheduled', sizeLabel: '4.2 MB', integrity: 'Verified', encrypted: true, recordsCount: 254, checksum: 'SHA256:9f8a…41cd (Simulated)' },
    { id: 'bkp-2', timestamp: new Date(Date.now() - 93_600_000).toISOString(), type: 'Scheduled', sizeLabel: '4.1 MB', integrity: 'Verified', encrypted: true, recordsCount: 248, checksum: 'SHA256:3c2e…88ab (Simulated)' },
    { id: 'bkp-3', timestamp: new Date(Date.now() - 180_000_000).toISOString(), type: 'Manual', sizeLabel: '4.0 MB', integrity: 'Verified', encrypted: true, recordsCount: 241, checksum: 'SHA256:7d1f…09ef (Simulated)' },
  ];

  const settings: ClinicSettings = {
    clinicName: 'Nexus Polyclinic',
    tagline: 'Multispeciality Outpatient & Preventive Care',
    developedBy: 'DeepOffDuty',
    registrationInfo: 'DEMO REG NO: MH/PN/DEMO/2026/0148 (Fictional)',
    address: 'Plot 24, Karve Avenue, Near Central Park, Kothrud',
    city: 'Pune, Maharashtra 411038',
    phone: '+91 20 5550 0199',
    emergencyPhone: '+91 20 5550 0911 (Demo Only)',
    email: 'care@nexuspolyclinic.demo',
    gstDemoNo: '27AABCN0000D1Z5 (Demo)',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    openingHours: [
      { days: 'Monday – Saturday', morning: '08:30 AM – 01:30 PM IST', evening: '04:00 PM – 08:30 PM IST' },
      { days: 'Sunday (Select OPDs)', morning: '09:30 AM – 12:30 PM IST', evening: 'Closed' },
    ],
    slotDurationMinutes: 15,
    enableAutoAnnouncements: true,
    defaultAnnouncementLang: 'en',
    tokenPrefixEnabled: true,
  };

  const siteContent: SiteContent = {
    heroTitle: 'Coordinated multispeciality care built around your schedule',
    heroSubtitle: 'Nexus Polyclinic connects 14 specialists, transparent multilingual rate cards, OTP-verified online bookings, and real-time queue tracking under one calm outpatient roof.',
    aboutHeading: 'Modern outpatient care with clarity at every step',
    aboutBody: 'Designed as a neighbourhood multispeciality centre, Nexus Polyclinic brings together experienced consultants across Cardiology, Gynaecology, Orthopaedics, Dermatology, Pediatrics, Diabetology, and Internal Medicine. Every consultation includes transparent billing, digital token updates, and printed A4 care slips.',
    patientInfoHeading: 'Helpful information for your visit',
    patientInfoItems: [
      { title: 'Arrive 10 minutes early', detail: 'Check in at the reception desk using your appointment reference or UHID to receive your consultation token.' },
      { title: 'Bring previous reports', detail: 'Carry recent lab reports, imaging films, or ongoing medicine lists for a thorough specialist review.' },
      { title: 'Family member records', detail: 'Multiple family members can share one mobile number while retaining separate, private UHIDs and visit histories.' },
      { title: 'Transparent fee policy', detail: 'Consultation and diagnostic charges are displayed in English, Hindi, and Marathi prior to billing.' },
    ],
    services: [
      { id: 'srv-1', title: 'Specialist OPD Consultations', department: '12 Departments', description: 'Same-day and scheduled appointments with independent live token queues per doctor.' },
      { id: 'srv-2', title: 'Preventive Health Packages', department: 'General Medicine', description: 'Structured annual screening packages including ECG, HbA1c, lipid panels, and physician review.' },
      { id: 'srv-3', title: 'Women & Child Care Clinic', department: 'Gynaecology & Pediatrics', description: 'Antenatal follow-ups, growth tracking, and routine immunisation guidance in dedicated suites.' },
      { id: 'srv-4', title: 'In-Clinic Diagnostics', department: 'Diagnostics', description: 'Digital 12-lead ECG, fasting glucose, vitals screening, and sample collection under one roof.' },
      { id: 'srv-5', title: 'Orthopaedic & Spine Review', department: 'Orthopaedics & Spine', description: 'Joint evaluation, sports injury rehabilitation planning, and conservative posture care.' },
      { id: 'srv-6', title: 'Dermatology & Endocrine Care', department: 'Skin & Hormones', description: 'Dedicated clinics for skin allergies, thyroid monitoring, PCOS, and diabetes follow-up.' },
    ],
    contactNote: 'This is a fictional clinic website powered by DeepOffDuty Smart Clinic Management System for product demonstration.',
    draftStatus: 'Published',
    lastUpdated: new Date().toISOString(),
  };

  return {
    doctors,
    leaves,
    holidays,
    patients,
    appointments,
    tokens,
    consultations,
    invoices,
    payments,
    refunds,
    creditNotes,
    rateCard,
    staff,
    auditLogs,
    backups,
    settings,
    siteContent,
    dailyStats,
    lastBackupDate: new Date(Date.now() - 7200_000).toISOString(),
  };
}

export { formatTokenLabel };

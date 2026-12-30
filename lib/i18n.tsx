"use client";

/**
 * VaraKhata i18n — English default, Bangla toggle.
 * Persisted in localStorage; Bangla mode applies Hind Siliguri.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "bn";

const dict = {
  // nav / shell
  overview: ["Overview", "সারসংক্ষেপ"],
  buildings: ["Buildings", "ভবনসমূহ"],
  addBuilding: ["Add building", "ভবন যোগ করুন"],
  tenants: ["Residents", "বাসিন্দা"],
  collections: ["Collections", "ভাড়া সংগ্রহ"],
  adminPreview: ["Super Admin (preview)", "সুপার অ্যাডমিন (প্রিভিউ)"],
  brokerWorkspace: ["Manager workspace", "ব্যবস্থাপক ওয়ার্কস্পেস"],
  building: ["building", "টি ভবন"],
  activeSeats: ["active seats", "টি সক্রিয় সিট"],
  freePilot: ["Free pilot", "ফ্রি পাইলট"],
  perMonthAfterPilot: ["/month after pilot", "/মাস পাইলটের পর"],
  resetSample: ["Reset to sample data", "নমুনা ডেটায় ফিরে যান"],
  resetConfirm: [
    "Reset everything back to the sample building?",
    "সবকিছু নমুনা ভবনে ফিরিয়ে নেবেন?",
  ],
  viewSite: ["View site", "ওয়েবসাইট দেখুন"],
  localMode: [
    "Local test mode — data is saved in this browser only. Database and login come in the next phase.",
    "লোকাল টেস্ট মোড — ডেটা শুধু এই ব্রাউজারেই সংরক্ষিত। ডেটাবেস ও লগইন পরের ধাপে আসছে।",
  ],
  // landing header
  features: ["Features", "বৈশিষ্ট্য"],
  howItWorks: ["How it works", "কীভাবে কাজ করে"],
  pricing: ["Pricing", "মূল্য"],
  openDashboard: ["Open dashboard", "ড্যাশবোর্ড খুলুন"],
  // overview
  collectedMonth: ["Collected this month", "এ মাসে সংগৃহীত"],
  ofExpected: ["expected", "প্রত্যাশিত"],
  stillDue: ["Still due", "এখনো বাকি"],
  outstanding: ["outstanding", "বকেয়া"],
  overdue: ["Overdue", "মেয়াদোত্তীর্ণ"],
  pastDeadline: ["Past the deadline", "নির্ধারিত তারিখ পেরিয়ে গেছে"],
  vacantSeats: ["Vacant seats", "খালি সিট"],
  totalSeats: ["total seats", "মোট সিট"],
  openCollections: ["Open collections", "ভাড়া সংগ্রহ খুলুন"],
  monthProgress: ["Month progress", "মাসের অগ্রগতি"],
  collected: ["collected", "সংগৃহীত"],
  waitingApproval: ["Waiting for approval", "অনুমোদনের অপেক্ষায়"],
  waitingApprovalNote: [
    "Residents submitted these payments — check the TrxID, then approve.",
    "বাসিন্দারা এই পেমেন্টগুলো জমা দিয়েছেন — TrxID যাচাই করে অনুমোদন করুন।",
  ],
  approve: ["Approve", "অনুমোদন করুন"],
  reject: ["Reject", "প্রত্যাখ্যান করুন"],
  dueList: ["Due list", "বকেয়ার তালিকা"],
  tenantsToCollect: ["residents still to collect from", "জন বাসিন্দার কাছ থেকে এখনো সংগ্রহ বাকি"],
  seeAllBills: ["See all bills →", "সব বিল দেখুন →"],
  everyonePaid: ["Everyone has paid this month. 🎉", "এ মাসে সবাই ভাড়া পরিশোধ করেছেন। 🎉"],
  due: ["due", "বাকি"],
  recordPayment: ["Record payment", "পেমেন্ট লিখুন"],
  openComplaints: ["Open complaints", "খোলা অভিযোগ"],
  markResolved: ["Mark resolved", "সমাধান হয়েছে"],
  remind: ["Remind", "মনে করিয়ে দিন"],
  remindAll: ["Remind all on WhatsApp", "WhatsApp-এ সবাইকে মনে করিয়ে দিন"],
  bulkRemindNote: [
    "Tap each name to open WhatsApp with the message ready. One tap per resident — no API, no cost.",
    "প্রতিটি নামে ট্যাপ করলে বার্তা তৈরি অবস্থায় WhatsApp খুলবে। প্রতি বাসিন্দার জন্য এক ট্যাপ — কোনো API নেই, খরচও নেই।",
  ],
  receipt: ["Receipt", "রসিদ"],
  // statuses
  paid: ["Paid", "পরিশোধিত"],
  partPaid: ["Part paid", "আংশিক পরিশোধিত"],
  statusDue: ["Due", "বাকি"],
  statusOverdue: ["Overdue", "মেয়াদোত্তীর্ণ"],
  trxPending: ["TrxID pending", "TrxID অপেক্ষমাণ"],
  // collections
  bills: ["bills", "টি বিল"],
  generateBills: ["Generate bills", "বিল তৈরি করুন"],
  applyLateFees: ["Apply late fees", "বিলম্ব ফি যোগ করুন"],
  all: ["All", "সব"],
  waive: ["Waive late fee", "বিলম্ব ফি মওকুফ করুন"],
  lateFee: ["Late fee", "বিলম্ব ফি"],
  // residents / invites
  searchTenants: ["Search by name or phone…", "নাম বা ফোন নম্বর দিয়ে খুঁজুন…"],
  addTenant: ["Add resident", "বাসিন্দা যোগ করুন"],
  inviteTitle: ["Invite residents to vacant seats", "খালি সিটে বাসিন্দা আমন্ত্রণ জানান"],
  inviteNote: [
    "Generate a link for a vacant seat and send it on WhatsApp. The resident fills their own profile; you approve.",
    "খালি সিটের জন্য একটি লিংক তৈরি করে WhatsApp-এ পাঠান। বাসিন্দা নিজেই প্রোফাইল পূরণ করবেন; আপনি অনুমোদন করবেন।",
  ],
  generateInvite: ["Generate invite link", "আমন্ত্রণের লিংক তৈরি করুন"],
  copyLink: ["Copy link", "লিংক কপি করুন"],
  copied: ["Copied ✓", "কপি হয়েছে ✓"],
  pendingApprovals: ["Pending resident approvals", "বাসিন্দা অনুমোদনের অপেক্ষায়"],
  noVacant: ["No vacant seats right now.", "এখন কোনো খালি সিট নেই।"],
  seatRent: ["Seat rent", "সিট ভাড়া"],
  // join page
  joinTitle: ["Join your seat", "আপনার সিটে যোগ দিন"],
  joinNote: [
    "Please fill in your details. Your manager will approve and confirm your seat.",
    "অনুগ্রহ করে আপনার তথ্য পূরণ করুন। আপনার ব্যবস্থাপক অনুমোদন করে সিটটি নিশ্চিত করবেন।",
  ],
  fullName: ["Full name", "পুরো নাম"],
  phoneWhatsapp: ["Phone / WhatsApp number", "ফোন / WhatsApp নম্বর"],
  fatherName: ["Father's name", "পিতার নাম"],
  fatherPhone: ["Father's phone number", "পিতার ফোন নম্বর"],
  bkashOptional: ["bKash number (optional)", "bKash নম্বর (ঐচ্ছিক)"],
  facebookOptional: ["Facebook ID / link (optional)", "Facebook আইডি / লিংক (ঐচ্ছিক)"],
  submitJoin: ["Submit for approval", "অনুমোদনের জন্য জমা দিন"],
  joinDoneTitle: ["Thank you — submitted", "ধন্যবাদ — জমা দেওয়া হয়েছে"],
  joinDoneNote: [
    "Your details are with the manager. You will be confirmed once they approve.",
    "আপনার তথ্য ব্যবস্থাপকের কাছে পৌঁছেছে। অনুমোদন হলেই নিশ্চিত করা হবে।",
  ],
  inviteInvalid: [
    "This invite link is not valid or has already been used. Please ask your manager for a new link.",
    "এই আমন্ত্রণের লিংকটি সঠিক নয় অথবা ইতিমধ্যে ব্যবহার করা হয়েছে। অনুগ্রহ করে ব্যবস্থাপকের কাছে নতুন লিংক চান।",
  ],
  requiredNote: ["Please fill in all required fields.", "অনুগ্রহ করে আবশ্যক সব ঘর পূরণ করুন।"],
  // receipt
  rentReceipt: ["Rent receipt", "ভাড়ার রসিদ"],
  tenant: ["Resident", "বাসিন্দা"],
  roomSeat: ["Room / seat", "রুম / সিট"],
  month: ["Month", "মাস"],
  amountReceived: ["Amount received", "গৃহীত অর্থ"],
  method: ["Method", "মাধ্যম"],
  date: ["Date", "তারিখ"],
  printReceipt: ["Print receipt", "রসিদ প্রিন্ট করুন"],
  close: ["Close", "বন্ধ করুন"],
  thankYou: ["Thank you for your payment.", "পরিশোধের জন্য ধন্যবাদ।"],
  // admin
  adminTitle: ["Super Admin", "সুপার অ্যাডমিন"],
  previewOnly: [
    "Preview — sample managers with local state only. Real accounts come with database and login.",
    "প্রিভিউ — নমুনা ব্যবস্থাপক, শুধু লোকাল অবস্থা। ডেটাবেস ও লগইন এলে প্রকৃত অ্যাকাউন্ট আসবে।",
  ],
  brokers: ["Managers", "ব্যবস্থাপক"],
  platformTenants: ["Residents on platform", "প্ল্যাটফর্মে বাসিন্দা"],
  monthlyRevenue: ["Monthly bill (৳5/seat)", "মাসিক বিল (সিটপ্রতি ৳৫)"],
  status: ["Status", "অবস্থা"],
  trial: ["Trial", "ট্রায়াল"],
  active: ["Active", "সক্রিয়"],
  suspended: ["Suspended", "স্থগিত"],
  activate: ["Activate", "সক্রিয় করুন"],
  suspend: ["Suspend", "স্থগিত করুন"],
  youCurrent: ["You (current workspace)", "আপনি (বর্তমান ওয়ার্কস্পেস)"],
  area: ["Area", "এলাকা"],
  seats: ["Seats", "সিট"],
  monthlyBill: ["Monthly bill", "মাসিক বিল"],

  reports: ["Reports", "রিপোর্ট"],
  vacancies: ["Vacancies", "খালি সিট"],
  tenantPortal: ["Resident portal", "বাসিন্দা পোর্টাল"],
  cancel: ["Cancel", "বাতিল করুন"],
  save: ["Save", "সংরক্ষণ করুন"],
  done: ["Done", "সম্পন্ন"],
  settings: ["Settings", "সেটিংস"],
  pilotKit: ["Pilot Kit", "পাইলট কিট"],
  addRooms: ["Add rooms", "রুম যোগ করুন"],
  yourBuildings: ["Your buildings", "আপনার ভবনসমূহ"],
  buildingsNote: ["Floors, rooms and seats — tap a seat rent to change it.", "তলা, রুম ও সিট — সিট ভাড়া বদলাতে ট্যাপ করুন।"],
  buildingName: ["Building name *", "ভবনের নাম *"],
  areaReq: ["Area *", "এলাকা *"],
  advanceMonths: ["Advance (months)", "অগ্রিম (মাস)"],
  noAdvance: ["No advance", "অগ্রিম নেই"],
  oneMonth: ["1 month", "১ মাস"],
  twoMonths: ["2 months", "২ মাস"],
  deadlineDay: ["Deadline (day)", "শেষ তারিখ (দিন)"],
  lateFeeOff: ["Late fee (৳, 0 = off)", "বিলম্ব ফি (৳, ০ = বন্ধ)"],
  utilityBill: ["Utility bill", "ইউটিলিটি বিল"],
  utilitySeparate: ["Separate, fixed amount", "আলাদা, নির্দিষ্ট পরিমাণ"],
  utilityIncluded: ["Included in rent", "ভাড়ার মধ্যে অন্তর্ভুক্ত"],
  utilityPerSeat: ["Utility per seat (৳)", "সিটপ্রতি ইউটিলিটি (৳)"],
  yourBkashPay: ["Your bKash number (residents pay here)", "আপনার bKash নম্বর (বাসিন্দারা এখানে পরিশোধ করবেন)"],
  yourBkash: ["Your bKash number", "আপনার bKash নম্বর"],
  saveSettings: ["Save settings", "সেটিংস সংরক্ষণ করুন"],
  floor: ["Floor", "তলা"],
  flatOptional: ["Flat (optional)", "ফ্ল্যাট (ঐচ্ছিক)"],
  rentingStyle: ["Renting style", "ভাড়ার ধরন"],
  seatWise: ["Seat-wise", "সিট অনুযায়ী"],
  wholeRoom: ["Whole room", "পুরো রুম"],
  roomFrom: ["Room number from", "রুম নম্বর থেকে"],
  roomTo: ["Room number to", "রুম নম্বর পর্যন্ত"],
  roomRent: ["Room rent (৳)", "রুম ভাড়া (৳)"],
  seatsPerRoom: ["Seats per room", "রুমপ্রতি সিট"],
  createRooms: ["Create rooms", "রুম তৈরি করুন"],
  roomsExist: ["Those room numbers already exist in this building.", "ওই রুম নম্বরগুলো এই ভবনে ইতিমধ্যে আছে।"],
  noRoomsYet: ["No rooms yet. Use Add rooms to create a floor of rooms at once.", "এখনো কোনো রুম নেই। একসাথে এক তলার রুম তৈরি করতে রুম যোগ করুন ব্যবহার করুন।"],
  roomsWord: ["rooms", "টি রুম"],
  seatsWord: ["seats", "টি সিট"],
  vacantWord: ["vacant", "টি খালি"],
  deadlineWord: ["deadline", "শেষ তারিখ"],
  vacant: ["Vacant", "খালি"],
  tapEditSeatRent: ["Tap to edit seat rent", "সিট ভাড়া বদলাতে ট্যাপ করুন"],
  vacantSeatReq: ["Vacant seat *", "খালি সিট *"],
  tenantNameReq: ["Resident name *", "বাসিন্দার নাম *"],
  phoneReq: ["Phone / WhatsApp *", "ফোন / WhatsApp *"],
  fatherNameReq: ["Father's name *", "পিতার নাম *"],
  fatherPhoneReq: ["Father's phone *", "পিতার ফোন *"],
  bkashOptShort: ["bKash number (optional)", "bKash নম্বর (ঐচ্ছিক)"],
  facebookOptShort: ["Facebook ID (optional)", "Facebook আইডি (ঐচ্ছিক)"],
  nidOptional: ["NID / university ID no. (optional)", "জাতীয় পরিচয়পত্র / বিশ্ববিদ্যালয় আইডি নম্বর (ঐচ্ছিক)"],
  noVacantAddRooms: ["No vacant seats right now. Add rooms from the Buildings page first.", "এখন কোনো খালি সিট নেই। প্রথমে ভবন পৃষ্ঠা থেকে রুম যোগ করুন।"],
  moveInPayment: ["Move-in payment", "ওঠার সময় পরিশোধ"],
  firstMonth: ["first month", "প্রথম মাস"],
  advanceWord: ["advance", "অগ্রিম"],
  noAdvanceBuilding: ["no advance for this building", "এই ভবনে অগ্রিম নেই"],
  perMonthShort: ["/month", "/মাস"],
  // payment modal
  rentWord: ["Rent", "ভাড়া"],
  utilityWord: ["Utility", "ইউটিলিটি"],
  dueNow: ["Due now", "এখন বাকি"],
  amountReceivedTaka: ["Amount received (৳)", "গৃহীত অর্থ (৳)"],
  cash: ["Cash", "নগদ"],
  bank: ["Bank", "ব্যাংক"],
  trxOptional: ["TrxID (optional)", "TrxID (ঐচ্ছিক)"],
  needsApprovalCheck: ["Resident submitted this — needs my approval first", "বাসিন্দা এটি জমা দিয়েছেন — প্রথমে আমার অনুমোদন প্রয়োজন"],
  savePayment: ["Save payment", "পেমেন্ট সংরক্ষণ করুন"],
  // resident portal
  tenantPortalTitle: ["Your seat, your bill", "আপনার সিট, আপনার বিল"],
  tenantPortalNote: ["Enter your phone number to see your seat, this month's bill and payment history. Preview on local data — real login comes with the database phase.", "আপনার সিট, এ মাসের বিল ও পরিশোধের ইতিহাস দেখতে ফোন নম্বর দিন। লোকাল ডেটায় প্রিভিউ — ডেটাবেস ধাপে প্রকৃত লগইন আসবে।"],
  enterPhone: ["Your phone number", "আপনার ফোন নম্বর"],
  viewMyBill: ["View my bill", "আমার বিল দেখুন"],
  orPickSample: ["Or pick a sample resident to preview", "অথবা প্রিভিউ দেখতে নমুনা বাসিন্দা বেছে নিন"],
  tenantNotFound: ["No resident found with this phone number. Please check the number, or ask your manager.", "এই ফোন নম্বরে কোনো বাসিন্দা পাওয়া যায়নি। অনুগ্রহ করে নম্বরটি যাচাই করুন, অথবা ব্যবস্থাপককে জিজ্ঞাসা করুন।"],
  currentBill: ["This month's bill", "এ মাসের বিল"],
  totalBill: ["Total", "মোট"],
  paidSoFar: ["Paid so far", "এখন পর্যন্ত পরিশোধিত"],
  advanceHeld: ["Advance held", "জমা অগ্রিম"],
  payToBkash: ["Pay to this bKash number", "এই bKash নম্বরে পরিশোধ করুন"],
  copyNumber: ["Copy number", "নম্বর কপি করুন"],
  deadlineBy: ["Please pay by day", "অনুগ্রহ করে পরিশোধ করুন তারিখের মধ্যে"],
  submitPayment: ["I have paid — submit TrxID", "পরিশোধ করেছি — TrxID জমা দিন"],
  amountPaid: ["Amount paid (৳)", "পরিশোধিত অর্থ (৳)"],
  trxId: ["bKash TrxID", "bKash TrxID"],
  paymentSubmitted: ["Submitted — your manager will approve it. Thank you.", "জমা দেওয়া হয়েছে — আপনার ব্যবস্থাপক অনুমোদন করবেন। ধন্যবাদ।"],
  paymentHistory: ["Payment history", "পরিশোধের ইতিহাস"],
  noPaymentsYet: ["No payments recorded yet.", "এখনো কোনো পরিশোধ লেখা হয়নি।"],
  pendingApprovalShort: ["Waiting for manager approval", "ব্যবস্থাপকের অনুমোদনের অপেক্ষায়"],
  raiseComplaint: ["Raise a problem", "সমস্যা জানান"],
  complaintPlaceholder: ["e.g. Water, electricity, cleaning, repair…", "যেমন পানি, বিদ্যুৎ, পরিষ্কার-পরিচ্ছন্নতা, মেরামত…"],
  sendComplaint: ["Send to manager", "ব্যবস্থাপককে পাঠান"],
  complaintSent: ["Sent. Your manager can see it now.", "পাঠানো হয়েছে। আপনার ব্যবস্থাপক এখন এটি দেখতে পাচ্ছেন।"],
  yourComplaints: ["Your complaints", "আপনার অভিযোগ"],
  resolved: ["Resolved", "সমাধান হয়েছে"],
  openWord: ["Open", "খোলা"],
  leaveNotice: ["I will leave this seat", "আমি এই সিট ছেড়ে দেব"],
  leaveNoticeNote: ["Give notice at the start of your final month. The final month adjusts from your advance.", "শেষ মাসের শুরুতে জানিয়ে দিন। শেষ মাসের ভাড়া আপনার অগ্রিম থেকে সমন্বয় হবে।"],
  leaveConfirm: ["Give leave notice? Your manager will be informed and your seat will be marked as freeing next month.", "ছাড়ার নোটিশ দেবেন? আপনার ব্যবস্থাপক জানতে পারবেন এবং সিটটি আগামী মাসে খালি হবে বলে চিহ্নিত হবে।"],
  noticeGiven: ["Notice given — seat frees next month", "নোটিশ দেওয়া হয়েছে — আগামী মাসে সিট খালি হবে"],
  switchTenant: ["Use a different number", "অন্য নম্বর ব্যবহার করুন"],
  billNotGenerated: ["This month's bill is not generated yet. Please check again later.", "এ মাসের বিল এখনো তৈরি হয়নি। অনুগ্রহ করে পরে আবার দেখুন।"],
  // reports
  reportsTitle: ["Reports", "রিপোর্ট"],
  reportsNote: ["Month collection, owner statements and data export — your data is yours.", "মাসের সংগ্রহ, মালিকের বিবরণী ও ডেটা রপ্তানি — আপনার ডেটা আপনারই।"],
  expected: ["Expected", "প্রত্যাশিত"],
  collectedWord: ["Collected", "সংগৃহীত"],
  dueWord: ["Due", "বাকি"],
  collectionRate: ["Collection rate", "সংগ্রহের হার"],
  buildingWise: ["Building-wise", "ভবন অনুযায়ী"],
  floorWise: ["Floor-wise", "তলা অনুযায়ী"],
  ownerStatement: ["Owner statement", "মালিকের বিবরণী"],
  printStatement: ["Print statement", "বিবরণী প্রিন্ট করুন"],
  brokerNote: ["Manager note", "ব্যবস্থাপকের নোট"],
  brokerNotePlaceholder: ["Optional note for the owner…", "মালিকের জন্য ঐচ্ছিক নোট…"],
  vacantCount: ["Vacant seats", "খালি সিট"],
  occupiedCount: ["Occupied seats", "ভরা সিট"],
  exportCsv: ["Export CSV", "CSV রপ্তানি করুন"],
  exportTenants: ["Residents CSV", "বাসিন্দা CSV"],
  exportBills: ["Bills CSV", "বিল CSV"],
  exportPayments: ["Payments CSV", "পরিশোধ CSV"],
  previousMonth: ["Previous month", "আগের মাস"],
  nextMonth: ["Next month", "পরের মাস"],
  noBillsMonth: ["No bills for this month yet. Generate bills from Collections.", "এ মাসের কোনো বিল এখনো নেই। ভাড়া সংগ্রহ থেকে বিল তৈরি করুন।"],
  // vacancies
  vacanciesTitle: ["Vacancy board", "খালি সিটের বোর্ড"],
  vacanciesNote: ["Vacant seats and seats freeing next month — share each one on WhatsApp in a tap. This becomes the public To-Let feed later.", "খালি সিট ও আগামী মাসে খালি হতে যাওয়া সিট — এক ট্যাপে WhatsApp-এ শেয়ার করুন। পরে এটাই প্রকাশ্য টু-লেট ফিড হবে।"],
  vacantNow: ["Vacant now", "এখন খালি"],
  freeingNextMonth: ["Freeing next month", "আগামী মাসে খালি হবে"],
  availableNow: ["Available now", "এখনই পাওয়া যাবে"],
  availableNextMonth: ["Available next month", "আগামী মাসে পাওয়া যাবে"],
  shareWhatsApp: ["Share on WhatsApp", "WhatsApp-এ শেয়ার করুন"],
  copyText: ["Copy text", "লেখা কপি করুন"],
  noVacancies: ["No vacant or freeing seats right now.", "এখন কোনো খালি বা খালি হতে যাওয়া সিট নেই।"],
  currentTenant: ["Current resident", "বর্তমান বাসিন্দা"],
  roomsWillCreate: ["rooms will be created", "টি রুম তৈরি হবে"],
  seatsEachAt: ["seats each at", "টি করে সিট, প্রতিটি"],
  perSeatEditable: ["per seat (editable later).", "প্রতি সিটে (পরে বদলানো যাবে)।"],
  perRoom: ["per room.", "প্রতি রুমে।"],
  existingSkipped: ["Room numbers that already exist are skipped.", "ইতিমধ্যে থাকা রুম নম্বর বাদ দেওয়া হবে।"],
  roomsAddedMore: ["rooms added. Add more, or close.", "টি রুম যোগ হয়েছে। আরও যোগ করুন, অথবা বন্ধ করুন।"],
  // to-let feed / leads / waitlist
  tolet: ["To-Let feed", "টু-লেট ফিড"],
  leads: ["Leads", "আগ্রহী"],
  expenses: ["Expenses", "খরচ"],
  toletTitle: ["Find your seat", "আপনার সিট খুঁজুন"],
  toletNote: ["Vacant seats and rooms near the university, posted by managers and students. Contact on WhatsApp, or tap Interested and the manager will reach you.", "বিশ্ববিদ্যালয়ের কাছে খালি সিট ও রুম, ব্যবস্থাপক ও শিক্ষার্থীদের পোস্ট করা। WhatsApp-এ যোগাযোগ করুন, অথবা আগ্রহী চাপুন — ব্যবস্থাপক আপনার কাছে পৌঁছাবেন।"],
  searchArea: ["Search area…", "এলাকা খুঁজুন…"],
  allAreas: ["All areas", "সব এলাকা"],
  seatWord: ["Seat", "সিট"],
  roomWord: ["Room", "রুম"],
  male: ["Male", "ছেলে"],
  female: ["Female", "মেয়ে"],
  anyone: ["Anyone", "সবার জন্য"],
  maxRent: ["Max rent (৳)", "সর্বোচ্চ ভাড়া (৳)"],
  anyBudget: ["Any budget", "যেকোনো বাজেট"],
  availableFrom: ["Available", "পাওয়া যাবে"],
  advanceMonthsShort: ["advance", "অগ্রিম"],
  monthsWord: ["month(s)", "মাস"],
  noAdvanceShort: ["No advance", "অগ্রিম নেই"],
  utilityIncludedShort: ["Utility included", "ইউটিলিটি অন্তর্ভুক্ত"],
  contactWhatsApp: ["WhatsApp", "WhatsApp"],
  interested: ["Interested", "আগ্রহী"],
  interestedTitle: ["I am interested", "আমি আগ্রহী"],
  interestedNote: ["Leave your name and number — the manager will contact you.", "আপনার নাম ও নম্বর দিন — ব্যবস্থাপক আপনার সাথে যোগাযোগ করবেন।"],
  yourName: ["Your name *", "আপনার নাম *"],
  sendInterest: ["Send", "পাঠান"],
  interestSent: ["Sent — the manager has your number now. Thank you.", "পাঠানো হয়েছে — ব্যবস্থাপক এখন আপনার নম্বর পেয়েছেন। ধন্যবাদ।"],
  noListings: ["No seats match your search right now. Leave a seat alert below and we will keep your request.", "এখন আপনার খোঁজের সাথে মেলে এমন সিট নেই। নিচে সিট অ্যালার্ট দিয়ে রাখুন, আমরা আপনার অনুরোধ রাখব।"],
  listingsFound: ["listings", "টি বিজ্ঞাপন"],
  postListing: ["Post a to-let", "টু-লেট পোস্ট করুন"],
  postListingNote: ["Anyone can post. Your listing appears after the manager approves it.", "যে কেউ পোস্ট করতে পারেন। ব্যবস্থাপক অনুমোদন করলে আপনার বিজ্ঞাপন দেখা যাবে।"],
  posterName: ["Your name *", "আপনার নাম *"],
  listingType: ["Type", "ধরন"],
  forWhom: ["For", "কার জন্য"],
  rentTaka: ["Rent (৳/month) *", "ভাড়া (৳/মাস) *"],
  utilityTaka: ["Utility (৳, 0 = included)", "ইউটিলিটি (৳, ০ = অন্তর্ভুক্ত)"],
  availableDate: ["Available date", "পাওয়ার তারিখ"],
  detailsOptional: ["Details (optional)", "বিস্তারিত (ঐচ্ছিক)"],
  submitListing: ["Submit listing", "বিজ্ঞাপন জমা দিন"],
  listingSubmitted: ["Submitted — it will appear on the feed after approval. Thank you.", "জমা দেওয়া হয়েছে — অনুমোদনের পর ফিডে দেখা যাবে। ধন্যবাদ।"],
  seatAlert: ["Seat alert / waitlist", "সিট অ্যালার্ট / অপেক্ষা তালিকা"],
  seatAlertNote: ["Tell us what you need. When a matching seat opens, the manager can reach you first.", "আপনার প্রয়োজন জানান। মিলে যাওয়া সিট খালি হলে ব্যবস্থাপক সবার আগে আপনার কাছে পৌঁছাতে পারবেন।"],
  budgetTaka: ["Budget (৳/month) *", "বাজেট (৳/মাস) *"],
  joinWaitlist: ["Add me to waitlist", "অপেক্ষা তালিকায় যোগ করুন"],
  waitlistDone: ["Done — you are on the waitlist.", "হয়ে গেছে — আপনি অপেক্ষা তালিকায় আছেন।"],
  // leads page
  leadsTitle: ["Leads & waitlist", "আগ্রহী ও অপেক্ষা তালিকা"],
  leadsNote: ["Students who tapped Interested on the To-Let feed, listings waiting for approval, and the seat-alert waitlist.", "টু-লেট ফিডে আগ্রহী চাপা শিক্ষার্থী, অনুমোদনের অপেক্ষায় বিজ্ঞাপন, এবং সিট-অ্যালার্ট অপেক্ষা তালিকা।"],
  stageInterested: ["Interested", "আগ্রহী"],
  stageVisited: ["Visited", "দেখে গেছেন"],
  stageBooked: ["Booked", "বুকিং হয়েছে"],
  moveTo: ["Move to", "নিয়ে যান"],
  noLeads: ["No leads yet. Share the To-Let feed to get interested students.", "এখনো কোনো আগ্রহী নেই। আগ্রহী শিক্ষার্থী পেতে টু-লেট ফিড শেয়ার করুন।"],
  pendingListings: ["Listings waiting for approval", "বিজ্ঞাপন অনুমোদনের অপেক্ষায়"],
  noPendingListings: ["No listings waiting.", "কোনো বিজ্ঞাপন অপেক্ষায় নেই।"],
  publish: ["Publish", "প্রকাশ করুন"],
  waitlistTitle: ["Seat-alert waitlist", "সিট-অ্যালার্ট অপেক্ষা তালিকা"],
  noWaitlist: ["Nobody on the waitlist yet.", "এখনো অপেক্ষা তালিকায় কেউ নেই।"],
  matchFound: ["Matching vacancy available", "মিলে যাওয়া খালি সিট আছে"],
  noMatchYet: ["No match yet", "এখনো মিল নেই"],
  budgetWord: ["Budget", "বাজেট"],
  remove: ["Remove", "সরিয়ে ফেলুন"],
  viewFeed: ["View To-Let feed", "টু-লেট ফিড দেখুন"],
  // announcements
  announcements: ["Announcements", "ঘোষণা"],
  announcementNote: ["Broadcast a notice to all residents, or one building. Residents see it in their portal.", "সব বাসিন্দা বা একটি ভবনে নোটিশ পাঠান। বাসিন্দারা তাদের পোর্টালে দেখতে পাবেন।"],
  announcementTitle: ["Title *", "শিরোনাম *"],
  announcementBody: ["Message *", "বার্তা *"],
  sendTo: ["Send to", "পাঠান"],
  allBuildings: ["All buildings", "সব ভবন"],
  publishAnnouncement: ["Publish announcement", "ঘোষণা প্রকাশ করুন"],
  announcementSent: ["Published — residents can see it now.", "প্রকাশিত হয়েছে — বাসিন্দারা এখন দেখতে পাচ্ছেন।"],
  noAnnouncements: ["No announcements yet.", "এখনো কোনো ঘোষণা নেই।"],
  // expenses
  expensesTitle: ["Expense ledger", "খরচের খাতা"],
  expensesNote: ["Building expenses in one place — they flow into the owner statement as net.", "ভবনের খরচ এক জায়গায় — মালিকের বিবরণীতে নিট হিসেবে যুক্ত হয়।"],
  addExpense: ["Add expense", "খরচ যোগ করুন"],
  expenseCategory: ["Category", "খাত"],
  catRepair: ["Repair", "মেরামত"],
  catCleaning: ["Cleaning", "পরিষ্কার-পরিচ্ছন্নতা"],
  catElectricity: ["Electricity", "বিদ্যুৎ"],
  catWater: ["Water", "পানি"],
  catOther: ["Other", "অন্যান্য"],
  amountTaka: ["Amount (৳) *", "পরিমাণ (৳) *"],
  noteOptional: ["Note (optional)", "নোট (ঐচ্ছিক)"],
  monthExpenses: ["Expenses this month", "এ মাসের খরচ"],
  noExpenses: ["No expenses recorded for this month.", "এ মাসে কোনো খরচ লেখা হয়নি।"],
  netWord: ["Net (collected − expenses)", "নিট (সংগৃহীত − খরচ)"],
  expensesWord: ["Expenses", "খরচ"],
  // pwa
  installApp: ["Install VaraKhata", "VaraKhata ইনস্টল করুন"],
  installNote: ["Add it to your home screen — opens like an app, works offline for the shell.", "হোম স্ক্রিনে যোগ করুন — অ্যাপের মতো খুলবে।"],
  install: ["Install", "ইনস্টল করুন"],
  notNow: ["Not now", "এখন নয়"],
  offlineTitle: ["You are offline", "আপনি অফলাইনে আছেন"],
  offlineNote: ["VaraKhata needs a connection for live data. Please reconnect and try again.", "লাইভ ডেটার জন্য সংযোগ প্রয়োজন। অনুগ্রহ করে আবার সংযোগ দিয়ে চেষ্টা করুন।"],
  backHome: ["Back to home", "হোমে ফিরে যান"],
  // login / account
  login: ["Log in", "লগইন করুন"],
  signup: ["Create account", "অ্যাকাউন্ট তৈরি করুন"],
  loginTitle: ["Welcome to VaraKhata", "VaraKhata-তে স্বাগতম"],
  loginNote: ["Preview login — real accounts activate with the database. Demo data stays open, you can use the dashboard without logging in.", "প্রিভিউ লগইন — ডেটাবেস এলে প্রকৃত অ্যাকাউন্ট চালু হবে। ডেমো ডেটা খোলা আছে, লগইন ছাড়াও ড্যাশবোর্ড ব্যবহার করতে পারবেন।"],
  iAmBroker: ["I am a Property Manager", "আমি ব্যবস্থাপক"],
  iAmTenant: ["I am a resident", "আমি বাসিন্দা"],
  phoneOrEmail: ["Phone or email", "ফোন বা ইমেইল"],
  password: ["Password", "পাসওয়ার্ড"],
  yourFullName: ["Your full name", "আপনার পুরো নাম"],
  adminDemo: ["Super Admin demo", "সুপার অ্যাডমিন ডেমো"],
  continueDemo: ["Continue in demo mode →", "ডেমো মোডে চালিয়ে যান →"],
  logout: ["Log out", "লগআউট করুন"],
  loggedInAs: ["Logged in as", "লগইন করেছেন"],
  loginRequired: ["Please enter phone/email and a password of at least 4 characters.", "অনুগ্রহ করে ফোন/ইমেইল ও কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন।"],
  accountCreated: ["Account preview created — welcome!", "অ্যাকাউন্ট প্রিভিউ তৈরি হয়েছে — স্বাগতম!"],
  // settings
  settingsTitle: ["Settings", "সেটিংস"],
  settingsNote: ["Your profile, payment details, defaults and data backup.", "আপনার প্রোফাইল, পেমেন্টের তথ্য, ডিফল্ট ও ডেটা ব্যাকআপ।"],
  brokerProfile: ["Property Manager profile", "ব্যবস্থাপক প্রোফাইল"],
  bankDetails: ["Bank details (optional)", "ব্যাংকের তথ্য (ঐচ্ছিক)"],
  bankPlaceholder: ["Bank, branch, account name & number…", "ব্যাংক, শাখা, অ্যাকাউন্টের নাম ও নম্বর…"],
  defaultsTitle: ["Defaults for new buildings", "নতুন ভবনের জন্য ডিফল্ট"],
  language: ["Language", "ভাষা"],
  dataBackup: ["Data backup", "ডেটা ব্যাকআপ"],
  backupNote: ["Download a full JSON backup of your VaraKhata data, or restore from one. Keep a copy somewhere safe.", "আপনার VaraKhata ডেটার সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড করুন, অথবা সেখান থেকে ফিরিয়ে আনুন। একটি কপি নিরাপদ জায়গায় রাখুন।"],
  exportJson: ["Download backup (JSON)", "ব্যাকআপ ডাউনলোড করুন (JSON)"],
  importJson: ["Restore from backup", "ব্যাকআপ থেকে ফিরিয়ে আনুন"],
  importDone: ["Backup restored successfully.", "ব্যাকআপ সফলভাবে ফিরিয়ে আনা হয়েছে।"],
  importFailed: ["That file is not a valid VaraKhata backup.", "ওই ফাইলটি সঠিক VaraKhata ব্যাকআপ নয়।"],
  importConfirm: ["Restore this backup? Current data in this browser will be replaced.", "এই ব্যাকআপ ফিরিয়ে আনবেন? এই ব্রাউজারের বর্তমান ডেটা বদলে যাবে।"],
  profileSaved: ["Saved ✓", "সংরক্ষিত ✓"],
  dangerZone: ["Sample data", "নমুনা ডেটা"],
  // agreement
  agreement: ["Agreement", "চুক্তি"],
  rentAgreement: ["Rent agreement", "ভাড়া চুক্তি"],
  printAgreement: ["Print agreement", "চুক্তি প্রিন্ট করুন"],
  // rent increase
  rentIncrease: ["Rent increase", "ভাড়া বৃদ্ধি"],
  rentIncreaseNote: ["Increase rent for a whole building at once. Seat rents recalculate proportionally; seats you edited by hand stay unchanged.", "একবারে পুরো ভবনের ভাড়া বাড়ান। সিট ভাড়া আনুপাতিকভাবে বদলাবে; হাতে বদলানো সিট অপরিবর্তিত থাকবে।"],
  increaseBy: ["Increase by", "বৃদ্ধি"],
  percentWord: ["Percent (%)", "শতাংশ (%)"],
  fixedWord: ["Fixed amount (৳ per room)", "নির্দিষ্ট পরিমাণ (৳ প্রতি রুমে)"],
  effectiveFrom: ["Effective from (month)", "কার্যকর হবে (মাস থেকে)"],
  previewWord: ["Preview", "প্রিভিউ"],
  applyIncrease: ["Apply increase", "বৃদ্ধি প্রয়োগ করুন"],
  increaseConfirm: ["Apply this rent increase? New bills will use the new rent.", "এই ভাড়া বৃদ্ধি প্রয়োগ করবেন? নতুন বিলে নতুন ভাড়া আসবে।"],
  increaseDone: ["Rent increased for", "ভাড়া বেড়েছে"],
  roomsWord2: ["rooms.", "টি রুমে।"],
  manualSeatsKept: ["manually edited seat(s) kept unchanged", "টি হাতে বদলানো সিট অপরিবর্তিত রাখা হয়েছে"],
  exampleRoom: ["Example room", "উদাহরণ রুম"],
  // caretaker
  caretaker: ["Caretaker view", "কেয়ারটেকার ভিউ"],
  caretakerTitle: ["Today's collection", "আজকের সংগ্রহ"],
  caretakerNote: ["Due residents to collect from today. Mark cash collected — the manager approves it in the dashboard.", "আজ যাদের কাছ থেকে সংগ্রহ বাকি। নগদ সংগ্রহ হলে চিহ্নিত করুন — ব্যবস্থাপক ড্যাশবোর্ডে অনুমোদন করবেন।"],
  callWord: ["Call", "কল করুন"],
  cashCollected: ["Cash collected", "নগদ সংগ্রহ হয়েছে"],
  collectedPending: ["Collected — waiting for manager approval", "সংগ্রহ হয়েছে — ব্যবস্থাপকের অনুমোদনের অপেক্ষায়"],
  amountCollected: ["Amount collected (৳)", "সংগৃহীত অর্থ (৳)"],
  confirmCollected: ["Confirm collected", "সংগ্রহ নিশ্চিত করুন"],
  noDueToday: ["No one is due right now. 🎉", "এখন কারো বকেয়া নেই। 🎉"],
  dueTenants: ["due residents", "জন বকেয়া বাসিন্দা"],

  // meter billing
  utilityMeter: ["Meter (per unit)", "মিটার (প্রতি ইউনিট)"],
  meterBilling: ["Utility meter billing", "ইউটিলিটি মিটার বিলিং"],
  meterNote: ["Enter units used per room. The amount is split between the seats billed in that room.", "প্রতি রুমে ব্যবহৃত ইউনিট লিখুন। অর্থটি ওই রুমের বিল করা সিটগুলোর মধ্যে ভাগ হবে।"],
  ratePerUnit: ["Rate per unit (৳)", "প্রতি ইউনিটের দাম (৳)"],
  unitsWord: ["Units", "ইউনিট"],
  roomWord2: ["Room", "রুম"],
  perSeatWord: ["per seat", "প্রতি সিটে"],
  applyMeter: ["Apply to bills", "বিলে প্রয়োগ করুন"],
  meterApplied: ["Meter utility applied to", "মিটার ইউটিলিটি প্রয়োগ হয়েছে"],
  billsWord: ["bill(s).", "টি বিলে।"],
  meterPreviewTotal: ["Total utility", "মোট ইউটিলিটি"],
  noMeterBuilding: ["Set a building's utility to Meter in Buildings settings to use this.", "এটি ব্যবহার করতে ভবনের ইউটিলিটি সেটিংসে মিটার নির্বাচন করুন।"],
  generateFirst: ["Generate this month's bills first, then apply meter readings.", "আগে এ মাসের বিল তৈরি করুন, তারপর মিটার রিডিং প্রয়োগ করুন।"],
  // roommate matching
  roommateTitle: ["Find a roommate", "রুমমেট খুঁজুন"],
  roommateNote: ["Tell us about yourself and see students looking in the same area with a similar budget and routine.", "নিজের সম্পর্কে জানান এবং একই এলাকায় কাছাকাছি বাজেট ও রুটিনের শিক্ষার্থীদের দেখুন।"],
  batchWord: ["Batch", "ব্যাচ"],
  departmentWord: ["Department", "বিভাগ"],
  smokingWord: ["Smoking", "ধূমপান"],
  nonSmoking: ["Non-smoking", "ধূমপান করেন না"],
  smoker: ["Smoker", "ধূমপান করেন"],
  sleepWord: ["Sleep schedule", "ঘুমের রুটিন"],
  sleepEarly: ["Early sleeper", "তাড়াতাড়ি ঘুমান"],
  sleepLate: ["Night owl", "রাত জাগেন"],
  sleepFlexible: ["Flexible", "নমনীয়"],
  findMatches: ["Find matches", "ম্যাচ খুঁজুন"],
  matchWord: ["match", "ম্যাচ"],
  yourMatches: ["Your roommate matches", "আপনার রুমমেট ম্যাচ"],
  noMatches: ["No close matches yet — your profile is saved for others to find.", "এখনো কাছাকাছি ম্যাচ নেই — অন্যরা খুঁজে পেতে আপনার প্রোফাইল সংরক্ষিত হয়েছে।"],
  // trust / reports / holds
  verifiedWord: ["Verified", "যাচাইকৃত"],
  heldWord: ["Held", "হোল্ড করা"],
  reportListing: ["Report", "রিপোর্ট করুন"],
  reportTitle: ["Report this listing", "এই বিজ্ঞাপনটি রিপোর্ট করুন"],
  reportReason: ["Why are you reporting it?", "কেন রিপোর্ট করছেন?"],
  reportPlaceholder: ["e.g. Seat already taken, wrong rent, no response…", "যেমন: সিট ইতিমধ্যে ভরা, ভুল ভাড়া, সাড়া নেই…"],
  submitReport: ["Submit report", "রিপোর্ট জমা দিন"],
  reportSent: ["Thank you — the manager will review this listing.", "ধন্যবাদ — ব্যবস্থাপক এই বিজ্ঞাপনটি পর্যালোচনা করবেন।"],
  holdSeat: ["Hold for 48h", "৪৮ ঘণ্টা হোল্ড করুন"],
  holdTitle: ["Hold this seat for 48 hours", "এই সিটটি ৪৮ ঘণ্টা হোল্ড করুন"],
  holdNote: ["The manager keeps it for you while you arrange the token advance. Confirm on WhatsApp after holding.", "টোকেন অগ্রিমের ব্যবস্থা করার সময় ব্যবস্থাপক সিটটি আপনার জন্য রাখবেন। হোল্ডের পর WhatsApp-এ নিশ্চিত করুন।"],
  tokenAmount: ["Token amount (৳)", "টোকেনের পরিমাণ (৳)"],
  confirmHold: ["Confirm hold", "হোল্ড নিশ্চিত করুন"],
  holdDone: ["Held for 48 hours. Please contact the manager on WhatsApp to confirm the token.", "৪৮ ঘণ্টা হোল্ড করা হয়েছে। টোকেন নিশ্চিত করতে WhatsApp-এ ব্যবস্থাপকের সঙ্গে যোগাযোগ করুন।"],
  alreadyHeld: ["This seat is already on hold.", "এই সিটটি ইতিমধ্যে হোল্ড করা আছে।"],
  listingReports: ["Listing reports", "বিজ্ঞাপনের রিপোর্ট"],
  holdsTitle: ["Booking holds", "বুকিং হোল্ড"],
  hideListing: ["Hide listing", "বিজ্ঞাপন লুকান"],
  dismissWord: ["Dismiss", "খারিজ করুন"],
  confirmWord: ["Confirm", "নিশ্চিত করুন"],
  releaseWord: ["Release", "ছেড়ে দিন"],
  expiresIn: ["expires in", "মেয়াদ শেষ হতে বাকি"],
  expiredWord: ["Expired", "মেয়াদ শেষ"],
  confirmedWord: ["Confirmed", "নিশ্চিত"],
  releasedWord: ["Released", "ছেড়ে দেওয়া হয়েছে"],
  noReports: ["No open reports.", "কোনো খোলা রিপোর্ট নেই।"],
  noHolds: ["No booking holds yet.", "এখনো কোনো বুকিং হোল্ড নেই।"],
  verifiedToggle: ["Verified listings", "যাচাইকৃত বিজ্ঞাপন"],
  verifiedNote: ["Show a Verified badge on this building's public To-Let listings.", "এই ভবনের প্রকাশ্য টু-লেট বিজ্ঞাপনে যাচাইকৃত ব্যাজ দেখান।"],
  // yearly reports
  yearlySummary: ["Yearly summary", "বার্ষিক সারসংক্ষেপ"],
  expectedWord: ["Expected", "প্রত্যাশিত"],
  totalWord: ["Total", "মোট"],
  // onboarding
  onboardingTitle: ["Get your building running", "আপনার ভবন চালু করুন"],
  onboardingNote: ["A few steps and your rent khata is live.", "কয়েকটি ধাপেই আপনার ভাড়া খাতা চালু হবে।"],
  stepBuilding: ["Add your building", "আপনার ভবন যোগ করুন"],
  stepRooms: ["Add rooms and seats", "রুম ও সিট যোগ করুন"],
  stepTenant: ["Add or invite a resident", "বাসিন্দা যোগ বা আমন্ত্রণ জানান"],
  stepBills: ["Generate this month's bills", "এ মাসের বিল তৈরি করুন"],
  stepInvite: ["Share an invite link", "আমন্ত্রণের লিংক শেয়ার করুন"],
  dismissChecklist: ["Dismiss", "বন্ধ করুন"],
  doneWord: ["Done", "সম্পন্ন"],
  // public pages
  about: ["About", "আমাদের কথা"],
  help: ["Help", "সাহায্য"],
  privacy: ["Privacy", "গোপনীয়তা"],
  terms: ["Terms", "শর্তাবলি"],
  faq: ["Frequently asked questions", "সাধারণ জিজ্ঞাসা"],
  skipToContent: ["Skip to content", "মূল অংশে যান"],
  startFreePilot: ["Start free pilot", "ফ্রি পাইলট শুরু করুন"],
  pricingTitle: ["Simple pricing that follows your seats", "সহজ মূল্য — আপনার সিট অনুযায়ী"],
  pricingNote: [
    "BDT 5 per active seat per month, after a free 2-month pilot. A 100-resident building costs BDT 500 a month; a small manager pays less.",
    "ফ্রি ২ মাসের পাইলটের পর প্রতি সক্রিয় সিটে মাসে ৫ টাকা। ১০০ বাসিন্দার ভবনে মাসে ৫০০ টাকা; ছোট ব্যবস্থাপক কম দেবেন।",
  ],
  whatsIncluded: ["What's included", "যা যা পাবেন"],
  aboutTitle: ["The manager's notebook, digitised", "ব্যবস্থাপকের খাতা, এখন ডিজিটাল"],
  helpTitle: ["Help centre", "সাহায্য কেন্দ্র"],
  brokerGuide: ["Guide for managers", "ব্যবস্থাপকদের জন্য নির্দেশিকা"],
  tenantGuide: ["Guide for residents", "বাসিন্দাদের জন্য নির্দেশিকা"],
  contactUs: ["Contact us", "যোগাযোগ করুন"],
  privacyTitle: ["Privacy policy", "গোপনীয়তা নীতি"],
  termsTitle: ["Terms of use", "ব্যবহারের শর্তাবলি"],
  lastUpdated: ["Last updated", "সর্বশেষ হালনাগাদ"],
  notFoundTitle: ["This page is vacant", "এই পেজটি খালি"],
  notFoundNote: [
    "The page you are looking for does not exist — like a seat that was never built.",
    "আপনি যে পেজটি খুঁজছেন তা নেই — যেন এমন সিট যা কখনো বানানোই হয়নি।",
  ],
  errorTitle: ["Something went wrong", "কিছু একটা সমস্যা হয়েছে"],
  errorNote: [
    "Your data is safe in this browser. Please try again.",
    "আপনার ডেটা এই ব্রাউজারেই নিরাপদ আছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
  ],
  tryAgain: ["Try again", "আবার চেষ্টা করুন"],

} as const;

export type DictKey = keyof typeof dict;

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: DictKey) => string;
}

const Ctx = createContext<LangCtx | null>(null);
const KEY = "varakhata-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "bn" ? "bn" : "en";
  }, [lang]);

  const value = useMemo<LangCtx>(
    () => ({
      lang,
      setLang: (l) => {
        setLangState(l);
        localStorage.setItem(KEY, l);
      },
      t: (key) => dict[key][lang === "bn" ? 1 : 0],
    }),
    [lang],
  );

  return (
    <Ctx.Provider value={value}>
      <div className={lang === "bn" ? "font-bangla" : undefined}>{children}</div>
    </Ctx.Provider>
  );
}

export function useLang() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang must be used inside LangProvider");
  return ctx;
}

/** English / বাংলা pill toggle. */
export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  const base =
    "inline-flex items-center overflow-hidden rounded-full border text-xs font-semibold";
  const on = dark ? "bg-mint text-pine" : "bg-pine text-white";
  const off = dark ? "text-white/70" : "text-muted";
  return (
    <span role="group" aria-label="Language / ভাষা" className={`${base} ${dark ? "border-white/20" : "border-line bg-white"}`}>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`px-3 py-1.5 transition ${lang === "en" ? on : off}`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        className={`px-3 py-1.5 font-bangla transition ${lang === "bn" ? on : off}`}
      >
        বাংলা
      </button>
    </span>
  );
}

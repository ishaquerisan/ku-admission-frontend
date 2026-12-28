/**
 * Official Kerala Revenue Districts and Taluks (14 Districts, 78 Taluks).
 * Ordered with Kannur University jurisdiction districts (Kannur, Kasaragod, Wayanad)
 * available alongside all other Kerala districts for administrative selection.
 */
export interface DistrictTalukEntry {
  district: string;
  taluks: readonly string[];
}

export const KERALA_DISTRICT_TALUKS: readonly DistrictTalukEntry[] = [
  {
    district: 'Kannur',
    taluks: ['Kannur', 'Thalassery', 'Taliparamba', 'Iritty', 'Payyanur'],
  },
  {
    district: 'Kasaragod',
    taluks: ['Kasaragod', 'Hosdurg', 'Vellarikundu', 'Manjeshwaram'],
  },
  {
    district: 'Wayanad',
    taluks: ['Mananthavady', 'Sulthan Bathery', 'Vythiri'],
  },
  {
    district: 'Kozhikode',
    taluks: ['Kozhikode', 'Vadakara', 'Koyilandy', 'Thamarassery'],
  },
  {
    district: 'Malappuram',
    taluks: [
      'Eranad',
      'Kondotty',
      'Nilambur',
      'Perinthalmanna',
      'Ponnani',
      'Tirur',
      'Tirurangadi',
    ],
  },
  {
    district: 'Palakkad',
    taluks: ['Alathur', 'Chittur', 'Mannarkkad', 'Ottapalam', 'Palakkad', 'Pattambi', 'Attappady'],
  },
  {
    district: 'Thrissur',
    taluks: [
      'Chalakudy',
      'Chavakkad',
      'Kodungallur',
      'Kunnamkulam',
      'Mukundapuram',
      'Thalapilly',
      'Thrissur',
    ],
  },
  {
    district: 'Ernakulam',
    taluks: [
      'Aluva',
      'Kanayannur',
      'Kochi',
      'Kothamangalam',
      'Kunnathunad',
      'Muvattupuzha',
      'Paravur',
    ],
  },
  {
    district: 'Idukki',
    taluks: ['Devikulam', 'Idukki', 'Peermade', 'Thodupuzha', 'Udumbanchola'],
  },
  {
    district: 'Kottayam',
    taluks: ['Changanassery', 'Kanjirappally', 'Kottayam', 'Meenachil', 'Vaikom'],
  },
  {
    district: 'Alappuzha',
    taluks: ['Ambalappuzha', 'Chengannur', 'Cherthala', 'Karthikappally', 'Kuttanad', 'Mavelikkara'],
  },
  {
    district: 'Pathanamthitta',
    taluks: ['Adoor', 'Konni', 'Kozhencherry', 'Mallappally', 'Ranni', 'Thiruvalla'],
  },
  {
    district: 'Kollam',
    taluks: ['Karunagappally', 'Kollam', 'Kottarakkara', 'Kunnathur', 'Pathanapuram', 'Punalur'],
  },
  {
    district: 'Thiruvananthapuram',
    taluks: [
      'Chirayinkeezhu',
      'Kattakada',
      'Nedumangad',
      'Neyyattinkara',
      'Thiruvananthapuram',
      'Varkala',
    ],
  },
] as const;

export const KERALA_DISTRICTS: readonly string[] = KERALA_DISTRICT_TALUKS.map(
  (entry) => entry.district,
);

export function getTaluksByDistrict(district: string): readonly string[] {
  const normalized = district.trim().toLowerCase();
  const match = KERALA_DISTRICT_TALUKS.find(
    (entry) => entry.district.toLowerCase() === normalized,
  );
  return match ? match.taluks : [];
}

/**
 * Indian States & Union Territories with their districts.
 * Kerala is listed first (with Kannur, Kasaragod, Wayanad at the top of Kerala districts).
 */
export const INDIA_STATE_DISTRICTS: Record<string, readonly string[]> = {
  Kerala: KERALA_DISTRICTS,
  Karnataka: [
    'Kodagu',
    'Dakshina Kannada',
    'Mysuru',
    'Bengaluru Urban',
    'Bengaluru Rural',
    'Udupi',
    'Hassan',
    'Chikkamagaluru',
    'Shivamogga',
    'Mandya',
    'Chamarajanagar',
    'Tumakuru',
    'Belagavi',
    'Dharwad',
    'Ballari',
    'Kalaburagi',
    'Vijayapura',
    'Raichur',
    'Bidar',
    'Uttara Kannada',
    'Other',
  ],
  'Tamil Nadu': [
    'Nilgiris',
    'Coimbatore',
    'Chennai',
    'Kanyakumari',
    'Madurai',
    'Tiruchirappalli',
    'Salem',
    'Erode',
    'Tirunelveli',
    'Vellore',
    'Thanjavur',
    'Tiruppur',
    'Dindigul',
    'Thoothukudi',
    'Cuddalore',
    'Kanchipuram',
    'Other',
  ],
  'Andhra Pradesh': [
    'Anantapur',
    'Chittoor',
    'East Godavari',
    'Guntur',
    'Krishna',
    'Kurnool',
    'Nellore',
    'Prakasam',
    'Srikakulam',
    'Visakhapatnam',
    'Vizianagaram',
    'West Godavari',
    'YSR Kadapa',
    'Other',
  ],
  'Arunachal Pradesh': ['Itanagar', 'Tawang', 'Papum Pare', 'East Siang', 'Other'],
  Assam: ['Kamrup Metropolitan', 'Dibrugarh', 'Cachar', 'Jorhat', 'Nagaon', 'Tinsukia', 'Other'],
  Bihar: ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 'Other'],
  Chhattisgarh: ['Raipur', 'Bilaspur', 'Durg', 'Korba', 'Bastar', 'Other'],
  Goa: ['North Goa', 'South Goa'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Other'],
  Haryana: ['Gurugram', 'Faridabad', 'Ambala', 'Hisar', 'Karnal', 'Panipat', 'Rohtak', 'Other'],
  'Himachal Pradesh': ['Shimla', 'Kangra', 'Mandi', 'Kullu', 'Solan', 'Hamirpur', 'Other'],
  Jharkhand: ['Ranchi', 'East Singhbhum', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Other'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain', 'Sagar', 'Other'],
  Maharashtra: [
    'Mumbai',
    'Mumbai Suburban',
    'Pune',
    'Nagpur',
    'Thane',
    'Nashik',
    'Aurangabad',
    'Kolhapur',
    'Solapur',
    'Other',
  ],
  Manipur: ['Imphal West', 'Imphal East', 'Thoubal', 'Churachandpur', 'Other'],
  Meghalaya: ['East Khasi Hills', 'West Garo Hills', 'Ri Bhoi', 'Other'],
  Mizoram: ['Aizawl', 'Lunglei', 'Champhai', 'Other'],
  Nagaland: ['Kohima', 'Dimapur', 'Mokokchung', 'Other'],
  Odisha: ['Khordha', 'Cuttack', 'Puri', 'Ganjam', 'Sambalpur', 'Sundargarh', 'Other'],
  Punjab: ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'SAS Nagar (Mohali)', 'Bathinda', 'Other'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Other'],
  Sikkim: ['Gangtok', 'Namchi', 'Gyalshing', 'Mangan', 'Other'],
  Telangana: ['Hyderabad', 'Rangareddy', 'Medchal-Malkajgiri', 'Warangal', 'Karimnagar', 'Nizamabad', 'Other'],
  Tripura: ['West Tripura', 'South Tripura', 'North Tripura', 'Dhalai', 'Other'],
  'Uttar Pradesh': [
    'Lucknow',
    'Kanpur Nagar',
    'Varanasi',
    'Prayagraj',
    'Agra',
    'Ghaziabad',
    'Gautam Buddha Nagar',
    'Meerut',
    'Gorakhpur',
    'Other',
  ],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Nainital', 'Udham Singh Nagar', 'Almora', 'Other'],
  'West Bengal': ['Kolkata', 'Howrah', 'North 24 Parganas', 'South 24 Parganas', 'Darjeeling', 'Paschim Bardhaman', 'Other'],
  'Andaman and Nicobar Islands': ['South Andaman', 'North and Middle Andaman', 'Nicobar'],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Dadra and Nagar Haveli'],
  Delhi: ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'South Delhi', 'West Delhi', 'Other'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Other'],
  Ladakh: ['Leh', 'Kargil'],
  Lakshadweep: ['Lakshadweep'],
  Puducherry: ['Mahe', 'Puducherry', 'Karaikal', 'Yanam'],
};

export const INDIA_STATES: readonly string[] = Object.keys(INDIA_STATE_DISTRICTS);

export function getDistrictsByState(state: string): readonly string[] {
  const normalized = state.trim().toLowerCase();
  const key = INDIA_STATES.find((s) => s.toLowerCase() === normalized);
  return key ? INDIA_STATE_DISTRICTS[key] : [];
}

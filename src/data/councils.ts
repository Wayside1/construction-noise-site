// Council construction-noise pages. Only add facts checked on the council's own website.
export interface Council {
  slug: string;
  city: string;
  council: string;
  region: string;
  reportUrl: string;
  reportLabel: string;
  contractorUrl?: string;
  outOfHours?: string;
  hours?: string;
  notes: string[];
  checked: string;
}

export const COUNCILS: Council[] = [
  {
    slug: 'manchester',
    city: 'Manchester',
    council: 'Manchester City Council',
    region: 'North West',
    reportUrl: 'https://www.manchester.gov.uk/info/100006/environmental_problems/2956/tackle_a_noise_problem/9',
    reportLabel: 'Manchester City Council: noise from building sites',
    outOfHours: 'At weekends, or at night between 6pm and 9am, Manchester City Council takes noise reports by phone on 0161 234 5004.',
    hours: 'Manchester City Council says noisy building work should normally only take place between 7.30am and 6pm, Monday to Friday, and 8.30am to 2pm on Saturdays. No noisy work should be done on Sundays or bank holidays.',
    notes: [
      'Manchester City Council asks building contractors to tell local residents about the work, give them contact details and apply for prior consent under Section 61 before work starts.',
      'If a contractor has not done this, mention it when you report the noise.',
    ],
    checked: '2026-12-09',
  },
  {
    slug: 'birmingham',
    city: 'Birmingham',
    council: 'Birmingham City Council',
    region: 'West Midlands',
    reportUrl: 'https://www.birmingham.gov.uk/info/20140/environmental_concerns_and_requests/185/report_a_noise_nuisance',
    reportLabel: 'Birmingham City Council: report a noise nuisance',
    contractorUrl: 'https://www.birmingham.gov.uk/info/20076/pollution/2310/construction_and_demolition_advice_to_building_contractors/3',
    hours: 'Birmingham City Council recommends noisy construction work audible at the site boundary is limited to 8am to 6pm, Monday to Friday, and 8am to 1pm on Saturdays. Contractors should get the council\'s prior approval to work outside these hours.',
    notes: [
      'Birmingham City Council must investigate a complaint and assess whether a statutory nuisance exists.',
      'Contractors are expected to use "best practicable means" to keep noise down.',
    ],
    checked: '2026-12-09',
  },
  {
    slug: 'leeds',
    city: 'Leeds',
    council: 'Leeds City Council',
    region: 'Yorkshire',
    reportUrl: 'https://www.leeds.gov.uk/antisocial-behaviour-and-crime/making-a-noise-complaint',
    reportLabel: 'Leeds City Council: making a noise complaint',
    hours: 'Leeds City Council expects construction noise to be limited to 8am to 6pm, Monday to Friday, and 8am to 1pm on Saturdays. Construction should not take place on Sundays or bank holidays, although unplanned emergency works can sometimes happen.',
    notes: [
      'Check the council\'s noise complaint page for the latest out-of-hours arrangements before you call.',
    ],
    checked: '2026-12-09',
  },
];

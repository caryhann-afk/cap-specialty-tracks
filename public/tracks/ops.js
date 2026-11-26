/* CAPP 70-1 Operations Officer Specialty Track (REVISED 15 October 2025).
   Requirement text is word-for-word from the Training Checklists (pages 9, 12, 15).
   "auto" rules let the app work out time-based and qualification-based items from dates you enter.
   pdf.rows = [top, bottom] of each item's row on the checklist page, in PDF points measured from the TOP of the page. */
window.TRACKS = window.TRACKS || {};
window.TRACKS.ops = {
  id: 'ops',
  code: 'OPS',
  title: 'Operations Officer',
  pub: 'CAPP 70-1',
  rev: '15 OCT 2025',
  pdfFile: 'tracks/ops-checklists.pdf',
  prereq: 'Complete Professional Development Level 1 before enrolling. Have a basic knowledge of CAP aircraft operations and be able to use eServices, Ops Quals and CAP’s Mission Management System.',
  // Attachment 1
  quals: {
    any: ['ADIS', 'AP', 'AOBD', 'CERT', 'CUL', 'FASC', 'FLM', 'FLS', 'GBD', 'GTM', 'GTL', 'IC', 'LSC', 'MO', 'MSO', 'MS', 'OSC', 'PSC', 'MP', 'UASMP', 'UAST', 'TMP', 'UDF'],
    supervisory: ['AOBD', 'GBD', 'IC', 'OSC', 'PSC']
  },
  courses: ['NSARS Basic Inland SAR Course (BISC)', 'NSARS Inland SAR Planning Course', 'NESA ICS School — Intermediate Course', 'NESA ICS School — Advanced Course'],
  pubs: [
    { group: 'Primary regulations — master these (the exams come from them)', items: [
      ['CAPR 39-4', 'Operations Ratings, Awards and Badges'],
      ['CAPR 60-3(I)', 'CAP Emergency Services Training and Operational Missions'],
      ['CAPR 70-1', 'Civil Air Patrol Flight Management'],
      ['CAPR 70-4', 'Civil Air Patrol sUAS Flight Management'],
      ['CAPR 103-1', 'Payment for Mission Support'],
      ['CAPR 130-2', 'Civil Air Patrol Aircraft Maintenance Management']] },
    { group: 'Related regulations — be familiar with these', items: [
      ['CAPR 20-3', 'Inspections'],
      ['CAPR 30-1', 'Organization of Civil Air Patrol'],
      ['CAPR 39-1', 'Civil Air Patrol Uniform Regulation'],
      ['CAPR 40-1', 'Civil Air Patrol Senior Member Education & Training Program'],
      ['CAPR 100-1', 'Radio Communications Management'],
      ['CAPR 160-1', 'Civil Air Patrol Safety Program'],
      ['CAPR 160-2', 'Safety Reporting and Review']] }
  ],
  links: [
    ['CAP Emergency Services pages', 'https://www.gocivilairpatrol.com/programs/emergency-services'],
    ['WMIRS 2.0 instructional videos', 'https://vimeo.com/showcase/3064038']
  ],
  levels: [
    { id: 'tech', name: 'Technician', award: 'Basic Operations Officer badge + Leadership Ribbon',
      pdf: { page: 0, cellX: 466.8, nameTop: 576.4, rows: {"k1":[[107.6,121.3]],"k2":[[121.3,149.0]],"k3":[[149.0,162.6]],"k4":[[162.6,189.0]],"k5":[[189.0,202.7]],"k6":[[202.7,216.4]],"k7":[[216.4,242.8]],"k8":[[242.8,256.4]],"t1":[[270.1,285.0]],"t2":[[285.0,299.4]],"t3":[[299.4,326.6]],"t4":[[326.6,341.9]],"t5":[[341.9,368.3]],"t6":[[368.3,382.2]],"t7":[[382.2,396.1]],"t8":[[396.1,412.0]],"p1":[[426.5,441.1]],"p2":[[441.1,455.8]],"p3":[[455.8,470.3]],"p4":[[470.3,484.9]],"p5":[[484.9,499.6]],"p6":[[499.6,526.0]],"p7":[[526.0,540.5]],"p8":[[540.5,566.9]]} },
      sections: [
        { name: 'Knowledge Requirements', items: [
          { id: 'k1', text: 'Accurately state the purpose and duties of an Operations Officer' },
          { id: 'k2', text: 'Correctly explain the role of the Operations staff at each organizational level (unit, group, wing, and region)' },
          { id: 'k3', text: 'Read and understand CAP regulations and 14 CFR Part 91' },
          { id: 'k4', text: 'Accurately state all CAP aircrew and remote pilot requirements and how Ops Quals organizes those qualifications' },
          { id: 'k5', text: 'Accurately state aircraft maintenance requirements' },
          { id: 'k6', text: 'Explain the rules for retaining mission paperwork at the squadron level' },
          { id: 'k7', text: 'Explain how to enter a Significant Safety Occurrence (SSO) in the CAP Safety Information System (CAPSIS), including the deadline for reporting' },
          { id: 'k8', text: 'Use the NHQ website to obtain necessary information' } ] },
        { name: 'Training Requirements', items: [
          { id: 't1', text: 'Complete Level I of the Senior Member Professional Development Program', auto: { type: 'pd', level: 1 } },
          { id: 't2', text: 'Complete the online Flight Release Officer (FRO) course (need not be appointed as an FRO)' },
          { id: 't3', text: 'Attend a CAP wing, region, or national-level conference and actively participate in operations-related seminars', hint: 'Note which conference and which seminars.' },
          { id: 't4', text: 'Earn an aircrew qualification or operations-related incident staff qualification from Attachment 1', auto: { type: 'qual', set: 'any', months: 0 } },
          { id: 't5', text: 'Develop and implement (or assist with) an annual operations training plan for your unit or higher level, considering training from other units and higher echelons' },
          { id: 't6', text: 'Coordinate with the Safety Officer to develop and present three monthly safety briefings', count: 3 },
          { id: 't7', text: 'Successfully complete the online test for the Technician rating', hint: 'Open-book, 80% to pass, no time limit.' },
          { id: 't8', text: 'Train towards the Technician level of this specialty track for at least 6 months', auto: { type: 'since', from: 'enrolled', months: 6 } } ] },
        { name: 'Performance Requirements', items: [
          { id: 'p1', text: 'Demonstrate correct data entry into CAP’s Mission Management System and Ops Quals' },
          { id: 'p2', text: 'Demonstrate proper completion of squadron-level paperwork for pilots' },
          { id: 'p3', text: 'Correctly enter pilot and ES data, validate tasks, and approve achievements in Ops Quals' },
          { id: 'p4', text: 'Demonstrate paperwork processing procedures for squadron-level operations' },
          { id: 'p5', text: 'Manage the Aircraft Information File (AIF) and demonstrate how to make updates correctly' },
          { id: 'p6', text: 'Create training missions in CAP’s Mission Management System, including developing and uploading operations plans' },
          { id: 'p7', text: 'Demonstrate the ability to perform assigned duties with minimal supervision' },
          { id: 'p8', text: 'Serve as a squadron (or higher) Operations Officer or Assistant Operations Officer for a minimum of 6 months', auto: { type: 'duty', minLevel: 'squadron', months: 6 } } ] }
      ] },
    { id: 'senior', name: 'Senior', award: 'Senior Operations Officer badge + bronze star on the Leadership Ribbon',
      pdf: { page: 1, cellX: 476.6, nameTop: 538.6, rows: {"k1":[[107.6,122.0],[202.2,215.9]],"k2":[[122.0,135.6]],"k3":[[135.6,174.8]],"k4":[[174.8,188.5]],"k5":[[188.5,202.2]],"t1":[[229.6,243.2]],"t2":[[243.2,269.5]],"t3":[[269.5,284.6]],"t4":[[284.6,323.9]],"t5":[[323.9,350.2]],"t6":[[350.2,364.6]],"p1":[[379.2,405.6]],"p2":[[405.6,432.0]],"p3":[[432.0,458.4]],"p4":[[458.4,472.9]],"p5":[[472.9,487.6]],"p6":[[487.6,514.0]]} },
      sections: [
        { name: 'Knowledge Requirements', items: [
          { id: 'k1', text: 'Demonstrate an understanding of selected readings from CAP regulations, standards and pamphlets', hint: 'This line is printed twice on the official checklist; both rows get filled in.' },
          { id: 'k2', text: 'Correctly explain the role and responsibilities of the CAP National Operations Center' },
          { id: 'k3', text: 'Explain the roles and responsibilities of Operations staff at various organizational levels, including interrelationships with Standardization/Evaluation Officers, Aircraft Maintenance Officers, and Emergency Services Officers' },
          { id: 'k4', text: 'State when aircraft maintenance inspections are due and identify key maintenance items' },
          { id: 'k5', text: 'Explain aircraft maintenance procedures comprehensively' } ] },
        { name: 'Training Requirements', items: [
          { id: 't1', text: 'Complete Level II of the Senior Member Professional Development Program', auto: { type: 'pd', level: 2 } },
          { id: 't2', text: 'Attend a CAP wing, region, or national-level conference and actively participate in operations-related seminars since achieving the Technician rating', after: 'tech', hint: 'Must be after your Technician rating date.' },
          { id: 't3', text: 'Become a qualified and appointed Flight Release Officer (FRO)' },
          { id: 't4', text: 'Attend either the National Search and Rescue School Basic Inland SAR Course (BISC), Inland SAR Planning Course, or a CAP National Emergency Services Academy Incident Command System School Intermediate or Advanced Course', course: true, hint: 'Give supporting documentation to your OJT mentor.' },
          { id: 't5', text: 'Currently hold, of have held, at least one aircrew qualification or operations-related incident staff qualification from Attachment 1 for a minimum of 18 months', auto: { type: 'qual', set: 'any', months: 18 } },
          { id: 't6', text: 'Train in the Technician level of this specialty track for at least 12 months', auto: { type: 'since', from: 'tech', months: 12 } } ] },
        { name: 'Performance Requirements', items: [
          { id: 'p1', text: 'Demonstrate proficiency in data entry and report generation within CAP’s Mission Management System and eServices, including entering missions, viewing budget reports, and generating e108s' },
          { id: 'p2', text: 'Demonstrate the ability to input, locate, and interpret data accurately in CAP’s Mission Management System and Ops Quals' },
          { id: 'p3', text: 'Explain local and wing-level paperwork processing for both aircraft and sUAS activities, including how documentation supports operational accountability' },
          { id: 'p4', text: 'Assist in developing and implementing an annual operations training plan at group level or higher' },
          { id: 'p5', text: 'Demonstrate the ability to perform assigned duties with minimal supervision' },
          { id: 'p6', text: 'Serve as a group (or higher) Operations Officer or Assistant Operations Officer for 12 months after attaining the Technician rating', auto: { type: 'duty', minLevel: 'group', months: 12, after: 'tech' } } ] }
      ] },
    { id: 'master', name: 'Master', award: 'Master Operations Officer badge + silver star on the Leadership Ribbon',
      pdf: { page: 2, cellX: 467.6, nameTop: 624.2, rows: {"k1":[[107.6,134.0]],"k2":[[134.0,147.6]],"k3":[[147.6,174.0]],"k4":[[174.0,200.4]],"k5":[[200.4,214.0]],"t1":[[227.6,242.0]],"t2":[[242.0,269.3]],"t3":[[269.3,283.2]],"t4":[[283.2,335.2]],"t5":[[335.2,361.6]],"t6":[[361.6,388.0]],"t7":[[388.0,404.6]],"t8":[[404.6,418.6]],"p1":[[433.2,459.6]],"p2":[[459.6,486.0]],"p3":[[486.0,512.3]],"p4":[[512.3,538.7]],"p5":[[538.7,565.1]],"p6":[[565.1,579.7]],"p7":[[579.7,606.1]]} },
      sections: [
        { name: 'Knowledge Requirements', items: [
          { id: 'k1', text: 'Demonstrate a thorough understanding of all directives and instructions affecting operations, including those from CAP, the FAA, and other regulatory bodies' },
          { id: 'k2', text: 'Describe the Operations staff function accurately from the region level to the squadron level' },
          { id: 'k3', text: 'Explain consolidated maintenance procedures and the Operations Officer’s role in maintaining aircraft and ensuring fleet readiness' },
          { id: 'k4', text: 'State the requirements for all types of CAP pilots, including solo, transport, cadet orientation ride, counterdrug, and mission pilots' },
          { id: 'k5', text: 'Identify uses for and properly utilize CAPs special mission capabilities' } ] },
        { name: 'Training Requirements', items: [
          { id: 't1', text: 'Complete Level III of the Senior Member Professional Development Program', auto: { type: 'pd', level: 3 } },
          { id: 't2', text: 'Attend a CAP region or national-level conference and actively participate in operations-related seminars since achieving the Senior rating', after: 'senior', hint: 'Region or national only, after your Senior rating date. Give documentation to your OJT mentor.' },
          { id: 't3', text: 'Maintain Flight Release Officer (FRO) qualification' },
          { id: 't4', text: 'Attend either the National Search and Rescue School Basic Inland SAR Course (BISC), Inland SAR Planning Course, or a CAP National Emergency Services Academy Incident Command System School Intermediate or Advanced Course not used to satisfy the requirement from the Senior rating level', course: true, notSameAs: 'senior.t4', hint: 'Must be a different course from the one used for Senior. Give documentation to your OJT mentor.' },
          { id: 't5', text: 'Currently hold, of have held, at least one aircrew/operations-related incident staff qualification from Attachment 1 for a minimum of 24 months', auto: { type: 'qual', set: 'any', months: 24 } },
          { id: 't6', text: 'Must be qualified in at least one supervisory-level operations-related incident staff qualification from Attachment 1', auto: { type: 'qual', set: 'supervisory', months: 0 } },
          { id: 't7', text: 'Successfully complete the online test for the Master rating', hint: 'Open-book, 80% to pass, no time limit.' },
          { id: 't8', text: 'Train in the Senior level of this specialty track for at least 18 months', auto: { type: 'since', from: 'senior', months: 18 } } ] },
        { name: 'Performance Requirements', items: [
          { id: 'p1', text: 'Demonstrate the ability to enter all required wing (or region) data in CAP’s Mission Management System and eServices correctly' },
          { id: 'p2', text: 'Use data from CAP’s Mission management System and eServices reports to improve operations performance at the region or wing level' },
          { id: 'p3', text: 'Analyze data obtained from CAP’s Mission Management System and the CAP website to make strategic recommendations to wing or region commanders' },
          { id: 'p4', text: 'Coordinate operations-related matters with NHQ Operations and the CAP volunteer national operations staff to enhance communication within the region and wings' },
          { id: 'p5', text: 'Perform an accident investigation and make recommendations, given a fictional scenario, in accordance with CAPR 160-2, using the training feature of CAPSIS' },
          { id: 'p6', text: 'Demonstrate the ability to perform assigned duties with minimal supervision successfully' },
          { id: 'p7', text: 'Serve as a wing (or higher) Operations Officer or Assistant Operations Officer for 12 months after attaining the Senior rating', auto: { type: 'duty', minLevel: 'wing', months: 12, after: 'senior' } } ] }
      ] }
  ]
};

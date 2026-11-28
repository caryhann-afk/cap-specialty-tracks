# Tracks whose pamphlet has no fill-in checklist page (or only a scanned one): requirements typed from the pamphlet text.
# The app prints its own training record for these.
import sys
sys.path.insert(0, '/home/claude/scripts')
from gen import write_track, auto_for

def lv(lid, name, secs):
    out = []; n = 0
    for s in secs:
        title, items = s[0], s[1]
        sec = {'name': title, 'items': []}
        if len(s) > 2: sec['pick'] = s[2]
        for t in items:
            n += 1; it = {'id': 'i%d' % n, 'text': t}
            a = auto_for(t)
            if a: it['auto'] = a
            sec['items'].append(it)
        out.append(sec)
    return {'id': lid, 'name': name, 'sections': out}

TRACKS = []

# ---------------- CAPP 40-160 Safety Officer (15 Aug 2022) ----------------
TRACKS.append((dict(id='se', code='SE', title='Safety Officer', pub='CAPP 40-160', rev='15 AUG 2022',
    prereq='To enroll, complete Level I of the Senior Member Education and Training Program. Levels are evaluated on the Safety Officer Level Checklists (Attachments 1–3, downloaded separately from the pamphlet).'), [
  lv('tech', 'Technician', [
    ('Technician Level Service', [
      'Complete a minimum 6-month internship as a unit safety officer or assistant safety officer.',
      'Serve as the Activity Safety Officer for a unit activity, other than a regular unit meeting, completing all required risk assessments.']),
    ('Technician Level Training', [
      'Complete the “Activity Safety Officer Course” in AXIS.',
      'Complete the “Creating a Safety Education Briefing” course in AXIS.',
      'Complete the “CAPSIS – Reporting a Safety Significant Occurrence” course in AXIS.',
      'Complete the “CAPSIS – Reviewing a Safety Significant Occurrence” course in AXIS.',
      'Complete the “How to Validate Non-CAP Safety Education” course in LMS.',
      'Successfully complete the Aircraft Ground Handling Course in AXIS.',
      'Successfully complete IS-100 Introduction to the Incident Command System at the FEMA Emergency Management Institute.']),
    ('Technician Level Activities', [
      'Write a Safety Education briefing for a unit incorporating the five steps of Risk Management, using the resources on the Safety Education Page on gocivilairpatrol.com.',
      'Conduct three safety briefings/meetings for the unit IAW CAPR 160-1, 5.2.1.1 (four or more members/guests in attendance).',
      'Complete a CAPF 160 Deliberate Risk Assessment Worksheet for a unit event. As part of this, discuss with your mentor the different uses of the CAPF 160 and CAPF 160S for various unit activities.',
      'Complete one actual or simulated safety report in CAP Safety Information System (CAPSIS) involving an individual, an aircraft, and a vehicle.',
      'Complete one CAPSIS Improvement Suggestion/Hazard Report Entry (this may be entered as a “test entry” if no identifiable hazard exists).']),
    ('Technician Level Knowledge', [
      'Read CAPR 160-1, Civil Air Patrol Safety Program, Chapters 1 through 2, and complete quiz.',
      'Read CAPR 160-2, Safety Reporting Reviewing, and Action Planning, Chapters 1 through 5, and complete quiz.',
      'Read CAPP 163, Safety Assurance & Continuous Improvement, pages 1 through 8, and complete quiz.',
      'Read CAPR 60-1, Cadet Program Management, Chapter 2, and complete quiz.',
      'Read CAPR 70-1, Civil Air Patrol Flight Management, Paragraph 8, and complete quiz.',
      'Read CAPR 77-1, Operation and Maintenance of Civil Air Patrol Vehicles, Chapter 2 and Attachment 2, and complete quiz.',
      'Complete the on-line Safety Technician end-of-level test in AXIS.'])]),
  lv('senior', 'Senior', [
    ('Senior Level Service', [
      'Serve on squadron or higher-level staff as a technician rated safety officer for a minimum of 12 months.',
      'Serve as Activity Safety Officer for a unit activity lasting more than 24 hours and including an overnight stay, completing all required risk assessments.']),
    ('Senior Level Training', [
      'Successfully complete IS-700, An Introduction to the National Incident Management System at the FEMA Emergency Management Institute.',
      'Successfully complete CAPT 116 General ES in AXIS (not required if previously completed).',
      'Qualify in General Emergency Services (GES).',
      'Successfully complete the Intermediate RM course in AXIS.']),
    ('Senior Level Activities', [
      'Deliver a formal presentation on a CAP-related safety topic at a Group or higher-level activity.',
      'Organize and implement at least one safety day to meet the unit’s Annual Safety Risk Management Day (CAPR 160-1, 5.2.1.4.), or complete and document at least three RM familiarization training sessions for new members',
      'Complete a Safety Review of an actual safety significant occurrence in CAPSIS.',
      'Write and submit an article on safety for publication in a wing, region, or national newsletter.',
      'Complete a facility safety inspection (unit meeting area, Physical Training (PT) area, running track, aircraft hangar, etc.) under supervision of a qualified safety mentor using CAPF 160 Deliberate Risk Assessment Worksheet.']),
    ('Senior Level Knowledge', [
      'Read CAPR 160-1, Civil Air Patrol Safety Program, Chapter 3, and complete quiz.',
      'Read CAPR 160-2, Safety Reporting, Review, and Action Planning, Chapters 5 and 6, and complete quiz.',
      'Read CAPP 163, Safety Assurance & Continuous Improvement, pages 9-10, and complete quiz.',
      'Read The "5 M\'s"...A Guide to Mishap Reviews Handout, and complete quiz.',
      'Read CAPR 174-1, Property Management and Accountability, Chap. 2, Sect. D., and complete quiz.',
      'Successfully complete the on-line CAP Safety Senior end-of-level test in AXIS.'])]),
  lv('master', 'Master', [
    ('Master Level Service', [
      'Serve on squadron or higher-level staff as a safety officer for a minimum of 24 months after having achieved the senior rating in the Safety Specialty Track.',
      'Serve as the activity safety officer on staff at a group or higher-level activity spanning at least two overnight stays, as the primary activity safety officer with no additional duties. Provide documentation.',
      'Complete the requirements for and become a fully qualified Mission Staff Assistant, if not previously accomplished.']),
    ('Master Level Training', [
      'Successfully complete the National Safety Officer College in 2020 or later.',
      'Successfully complete the Advanced RM course in AXIS.']),
    ('Master Level Activities', [
      'Deliver a formal presentation on risk management at the group or wing level (this may be credited for the Annual Safety RM Day if conducted during January, February, or March following the guidance in CAPR 160-1, 5.2.1.4.1.).',
      'Support MSO on a mission, to include all planning and shadowing and assisting the MSO through the entire mission',
      'Conduct at least two RM safety analyses prior to a unit, squadron, group, wing or national level activity; list all hazards, assess and assign risk levels, select appropriate risk controls, and brief the activity/incident commander on the plan.',
      'Write and submit an article on safety for national-level safety publication, using real-life examples to reinforce the steps in the risk management process.']),
    ('Master Level Knowledge', [
      'Read CAPR 1-2, CAP Publications Management, Sections 1-4, and complete quiz.',
      'Read CAPR 160-1, Civil Air Patrol Safety Program, Chapters 4 and 5, and complete quiz.',
      'Read CAPR 160-1, Civil Air Patrol Safety Program, Attachment 1, and complete quiz.',
      'Read CAPR 160-2, Safety Reporting, Review, and Action Planning Chapter 6, and complete quiz.',
      'Read CAPR 160-2, Safety Reporting and Review, Attachment 1, and complete quiz.',
      'Read CAPP 163, Safety Assurance & Continuous Improvement, pages 11-19, and complete quiz.',
      'Read CAPR 20-3, Inspections, Chapters 1 and 2, and complete quiz.',
      'Read CAPR 35-2, Notification Procedures in Case Of Death, Injury or Serious Illness, and complete quiz.',
      'Read CAPR 40-1, Civil Air Patrol Senior Member Education & Training Program, and complete quiz.',
      'Read CAPR 50-1, Aerospace Education Mission, and complete quiz.',
      'Read CAPR 60-3, CAP Emergency Services Training and Operational Missions, and complete quiz.',
      'Read CAPR 160-1(I), Operation of the CAP Health Service Program, and complete quiz.',
      'Read CAPR 174-1, Property Management and Accountability, and complete quiz.',
      'Read CAPR 190-1, Civil Air Patrol Public Affairs Program, and complete quiz.',
      'Successfully complete the on-line CAP Safety Master end-of-level test in AXIS.'])])]))

# ---------------- CAPP 227 Information Technology Officer (14 Feb 2013) ----------------
TRACKS.append((dict(id='it', code='IT', title='Information Technology Officer', pub='CAPP 227', rev='14 FEB 2013',
    prereq='Training may formally begin once Level One of the Senior Member Professional Development Program is completed (including Cadet Protection Policy and OPSEC Awareness Training).'), [
  lv('tech', 'Technician', [
    ('Knowledge Requirements', [
      'Duties and tasks associated with CAP’s squadron, group, wing, and region ITO positions.',
      'Common types of information systems including their components and operation.',
      'Operating systems and applications used by Civil Air Patrol at the unit level.',
      'Internet applications including basic website layout and navigation.',
      'Use and administration of CAP automated information systems at the unit level.',
      'Ability to train squadron members in the basic operation and navigation of unit computer systems.',
      'Basic care of computer systems.',
      'Basic security principles.']),
    ('Activities — complete at least five of the following', [
      'Prepare at least one unit IT update each month, for a period of six months.',
      'Conduct at least two unit IT current event discussions.',
      'Conduct a unit IT lesson or activity for using necessary hardware and software to manage unit affairs.',
      'Develop one automated information tool for use by unit leadership for analysis of measurable performance data.',
      'Complete the online OPSEC awareness training.',
      'Become familiar with and provide updates as needed to the squadron, group, wing, and national IT plans.',
      'Attend a wing or region IT Activity, an online IT Workshop, or an Annual Conference IT Seminar.'], 5),
    ('Service Requirements', [
      'After completion of Level One, serve for a minimum of 6 months as a staff officer intern at the squadron level (Assistant to the Squadron ITO, Unit Webmaster, Unit Web Security Administrator, or Squadron ITO).',
      'Successfully complete the open-book, un-timed Information Technology Officer Technician Rating Test with a grade of 80% or higher, corrected to 100%.'])]),
  lv('senior', 'Senior', [
    ('Knowledge Requirements', [
      'Advanced information systems hardware and software',
      'Troubleshooting and resolving of problems with common information systems.',
      'Advanced operating systems knowledge including installation, configuration and troubleshooting.',
      'Basic networking principles.',
      'Intermediate security principles.',
      'Development and implementation of IT lessons and activities.',
      'Development or review of the unit IT Plan of Action.',
      'How to integrate IT into CAP activities at and above the squadron level.',
      'Knowledge verification via the Senior rating written examination.']),
    ('Activities — complete at least five of the following', [
      'Prepare at least one IT update for the unit each month for a period of twelve months.',
      'Conduct at least two unit IT current event discussions.',
      'Develop and implement an IT activity that will support the learning objectives of cadets and/or senior members.',
      'Write or update the Unit IT Plan of Action.',
      'Attend a wing or region IT Activity, an online IT Workshop, or an Annual Conference IT Seminar.',
      'Develop and maintain a collection of IT resources to support CAP missions.',
      'Directly participate in supporting a wing or higher level activity by supporting the IT infrastructure.'], 5),
    ('Service Requirements', [
      'Serve a minimum of twelve months (non-cumulative; in addition to the Technician rating service requirement) as a Senior level candidate as Squadron ITO, Assistant to the Group ITO (or higher), Group (or higher) Webmaster, or Group (or higher) Web Security Administrator.'])]),
  lv('master', 'Master', [
    ('Knowledge Requirements', [
      'CAP’s IT programs including CAP’s IT materials, testing and evaluation forms, award requirements, record keeping, and performance certification procedures.',
      'Computer & Internet security, including cryptography, intrusion detection, and vulnerability assessment.',
      'Development and implementation of comprehensive IT plans for units above the squadron level.',
      'Identify sources and procedures for acquiring and maintaining a variety of IT resources.',
      'IT staff positions, job descriptions/responsibilities, and staff relationships within CAP.',
      'Knowledge verification via the Master rating written examination.']),
    ('Activities — complete at least five of the following', [
      'Plan and conduct an IT Activity or online workshop.',
      'Attend a minimum of two events from the following IT areas: CAP wing or region IT Activities; IT online workshops or; Annual Conference IT Seminar.',
      'Conduct an IT presentation at a wing, region, or Annual Conference.',
      'Write a vulnerability assessment report of one unit’s IT infrastructure, including computers, web sites, e-mail systems, and personnel vulnerabilities, including follow up Security Awareness Training as appropriate.',
      'Develop, implement or improve upon an instruction program to prepare an ITO for the IT portion of a wing or higher headquarters conducted inspection.',
      'Mentor a senior member through successful completion of the Information Technology Senior rating.',
      'Mentor cadets in the concepts of information technology.'], 5),
    ('Service Requirements', [
      'Serve at least twenty-four months (non-cumulative; in addition to the technician and senior rating service requirement) as a master level candidate as Squadron ITO, Group ITO, Assistant to the Wing or Region Director of Information Technology, or Wing or Region Director of Information Technology.'])])]))

# ---------------- CAPP 226 Recruiting and Retention Officer (26 May 2005) ----------------
TRACKS.append((dict(id='rr', code='RR', title='Recruiting and Retention Officer', pub='CAPP 226', rev='26 MAY 2005'), [
  lv('tech', 'Technician', [
    ('Training Objectives', [
      'Read and become familiar with CAPR 20-1, CAPR 39-2, CAPP 50-5, CAPR 50-17, CAPR 52-16, and CAPR 60 Series, Emergency Services.',
      'Obtain a working knowledge of CAP history and its current missions.',
      'Become familiar with the required reporting system as it pertains to wing recruiting and retention policies and the requirements set forth by NHQ CAP/LMM.',
      'Become familiar with all dues applicable to your respective unit for all forms of membership.',
      'Obtain a working knowledge of membership requirements for all forms of membership and the specific requirements for those positions that require certain qualifications such as Medical and Legal Officer and Chaplain.']),
    ('Performance Requirements', [
      'Two consecutive years membership in Civil Air Patrol as cadet, senior, or a combination of both.',
      'Complete 6-month internship.',
      'Attend a minimum of one (1) recruiting and retention workshop/seminar.',
      'Obtain a “technician” rating in some other specialty track (preferably Public Affairs, Cadet Programs, or Senior Programs).',
      'Participate in at least one (1) planning session with the unit commander and/or command staff.',
      'Establish and maintain a list of local middle school, high school, college, EAA Chapters, AOPA Chapters, classified advertisers, and other educational, emergency services, and aerospace related contacts.',
      'Give a presentation on Civil Air Patrol to a non-CAP organization or group.',
      'Arrange for and visit at least one (1) non-CAP facility or meeting for the purpose of recruiting such as a school, college, or aerospace club.',
      'Complete and submit a recruiting and retention plan or report in accordance with wing policy.',
      'Earn a minimum of one (1) Senior Recruiting Ribbon or one (1) Cadet Recruiting Ribbon with three (3) bronze clasps.',
      'Counsel at least two (2) members upon membership expiration on issues regarding their retention and future with Civil Air Patrol.'])]),
  lv('senior', 'Senior', [
    ('Training Objectives', [
      'Obtain a working knowledge of the vital role Civil Air Patrol plays in support of the community youth, emergency services, and as a leader in aerospace education as its three primary missions for America.',
      'Obtain basic knowledge in professional human resources and career counseling skills through internal and external classes.',
      'Become an instrumental adviser to the unit commander in planning special events that could be used to attract new members and stimulate interests in currently active and inactive members.',
      'Learn the advantages of advanced human resource skills through involvement and participation in emergency services classes and events including the responsibilities of the Civil Air Patrol Incident Command System positions.',
      'Become proficient in the use of audio and visual aids to enhance the presentations to audiences.',
      'Become proficient in career counseling to current members to include jobs inside and outside Civil Air Patrol.',
      'Become familiar with jobs available in the United States military through alliances forged with area recruiters.',
      'Become proficient in the process and completion of CAPFs 2a, 12, 13, 15, 17, 31, 35, 58, and 120.',
      'Become familiar with the process and completion of CAPF 2b.',
      'Become familiar with area state legislators and work toward his/her possible induction into the wing’s state legislative squadron.',
      'Become familiar with area federal legislators and work toward his/her possible induction into the congressional squadron.']),
    ('Performance Requirements', [
      'Complete a 18-month internship as a Technician level Recruiting & Retention Officer.',
      'Attend a minimum of two (2) recruiting and retention workshops/seminars.',
      'Participate in at least two (2) planning sessions with unit commander and/or command staff.',
      'Submit a minimum of two (2) classified ads in local media to fill unit positions or attract new members.',
      'Give a minimum of two (2) Civil Air Patrol presentations to non-CAP organizations or group.',
      'Complete General Emergency Services training.',
      'Perform as trainee or qualified mission participant in any position for two (2) SAR/DR missions (practice or actual).',
      'Arrange participation in, plan for, implement and manage a (1) potential recruiting activity such as an open house, air show, festival, fair, or exposition.',
      'Complete and submit a minimum of two (2) recruiting and retention plans or reports in accordance with wing policy.',
      'Counsel at least three (3) members upon membership expiration on issues regarding their retention and future with Civil Air Patrol.'])]),
  lv('master', 'Master', [
    ('Training Objectives', [
      'Obtain advanced skills in human resources and career counseling as they relate to attracting prospective, active, and inactive members to Civil Air Patrol, its missions, and programs.',
      'Be able to interpret Civil Air Patrol policies, procedures, and regulations in order to apply them to any situation that might arise.',
      'Be able to analyze membership trends as they relate to the unit and advise the commander to appropriate action.',
      'Demonstrate proficiency in instructing other members in human resources/career counseling techniques and strategies by conducting workshops, seminars, and other related training events.',
      'Act as a mentor/instructor for other members to enhance their understanding of recruiting and retention.',
      'Aid in the expansion of Civil Air Patrol through the organization, guidance and assistance in the chartering of new units.',
      'Obtain a working knowledge of CAPR 20-3, CAPP 4, How to Start a Civil Air Patrol Unit, and CAPP 50-2, Civil Air Patrol Core Values.',
      'Become proficient in the process and completion of CAPF 27.']),
    ('Performance Requirements', [
      'Complete a 12-months (subsequent) internship at group or higher level or 24-months as a Senior level Recruiting & Retention Officer.',
      'Attend a minimum of one (1) wing or region conference.',
      'Participate in at least two (2) planning sessions with unit commander and/or command staff.',
      'Submit a minimum of four (4) classified ads in local media to fill unit positions or attract new members.',
      'Arrange participation in, plan for, implement and manage two (2) potential recruiting activities such as an open house, air show, festival, fair, or exposition.',
      'Perform as qualified mission participant in any positions for two (2) SAR/DR missions (practice, actual or evaluation).',
      'Plan and conduct a minimum of two (2) recruiting and retention workshops, seminars, or conferences for your unit.',
      'Complete and submit a minimum of two (2) recruiting and retention plans or reports in accordance with wing policy.',
      'Establish and maintain a list of local (unit), area (group), or selected (wing) schools, colleges, EAA chapters, AOPA chapters, armed forces recruiters, and other educational, emergency services, aerospace, and military related contacts.',
      'Establish a strategy for the organization, formation, and chartering of (a) new unit(s) where it is needed in your area (group), or wing.'])])]))

# ---------------- CAPP 40-20 Inspector General (15 Jan 2018) ----------------
TRACKS.append((dict(id='ig', code='IG', title='Inspector General', pub='CAPP 40-20', rev='15 JAN 2018',
    prereq='Requirements below are from the Technician, Senior and Master Rating Evaluation & Certification Worksheets in the pamphlet.'), [
  lv('tech', 'Technician', [
    ('Knowledge Requirements', [
      'Define the terms “compliance inspection” and “subordinate unit inspection”.',
      'Define the grades used for CAP inspections.',
      'Define the types of “special” report entries used in CAP inspection reports.',
      'Identify the functional areas (“tabs”) evaluated during an inspection.',
      'Explain key components to effective interviewing techniques.',
      'Describe specific tools used to assist units in closing discrepancies.',
      'Demonstrate proficiency in the use of eServices and other on-line resources to manage, record, and track inspections, including the Discrepancy Tracking System (DTS) and the use of the IG Inspection Knowledge Base (IKB).',
      'Identify the components of a wing SUI Plan of Action.',
      'Identify the 10 steps required to complete the complaint investigation process.',
      'Define: fraud, waste, abuse, abuse of authority, misconduct, reprisal and complaint.',
      'Identify those issues that are not addressed by the CAP Complaint Resolution program.',
      'Explain the specific steps to accomplish for a Complaint Analysis and each of the possible outcomes of a complaint.',
      'Describe the model plan for completion of a 10-step investigation according to the CAP Complaint Investigating Officer’s Guide.',
      'Explain the process steps used for Electronic Case Information Management (ECIM) storage and security.']),
    ('Academic Requirements', [
      'Successfully complete the CAP Inspector General Investigating Officer (IO) Course and Introduction to Inspection Course.',
      'Successfully complete the CAP Inspection Augmentee (IA) Qualification Course.']),
    ('Service Requirements', [
      'Successfully complete one complaint analysis (may be simulated).',
      'Participate in two inspections as a SUI Team member.',
      'Serve at least six months as an assistant at the wing level.',
      'Have prior or current staff experience at the squadron level or higher. Have been an active senior member of CAP for at least three years and hold a minimum of a Senior rating in any other CAP specialty track.'])]),
  lv('senior', 'Senior', [
    ('Knowledge Requirements', [
      'As a Team Chief, plan, organize and execute one Subordinate Unit Inspection (SUI).',
      'Assess the compliance level of each inspected functional area (“Tab”).',
      'Determine the overall results of an inspection using the grade resolution calculator.',
      'Use Plan-Do-Check-Act (PDCA) to identify and resolve process deficiencies through the identification of countermeasures for specific program issues that are current problems for regions and wings.',
      'Explain the Commander/Inspector General/Legal Officer relationship.',
      'Understand the complaint resolution process including complaint handling, analysis, trends, investigation plans, and document management.',
      'Develop a thorough written Complaint Analysis demonstrating understanding of the five possible outcomes.',
      'Select the correct template(s) in creating a Report of Investigation (ROI).',
      'Develop a concise ROI from facts acquired during an investigation.',
      'Demonstrate awareness of the role of Legal Officers at all critical phases of complaint resolution process.',
      'Submit graded and critiqued work products requested by the candidate’s OJT Mentor or Evaluator.']),
    ('Academic Requirements', [
      'Successful completion of the 2-day IG Senior Course.']),
    ('Service Requirements', [
      'Serve as a SUI Team member for two scheduled SUIs.',
      'Serve as a Team Chief for at least one of the two inspections to include SUI Report submission to the Wing IG.',
      'Demonstrate the ability to conduct a Complaint Analysis and a Report of Investigation, either actual or simulated in addition to the one completed for the Technician rating.',
      'Demonstrate the ability to manage complaint resolution documents in the Electronic Case Information Management (ECIM) system.',
      'Have prior or current command experience at a squadron level or higher; or group level or higher staff level experience. Candidate must have been an active senior member of CAP for at least 5 years and hold a master rating in any other CAP specialty track.',
      'Serve as a Wing/Region IG and/or Assistant IG for a minimum of 1 year.'])]),
  lv('master', 'Master', [
    ('Knowledge Requirements', [
      'Prepare and present to your wing an educational session on the IG Inspection Program at a wing staff meeting or wing conference.',
      'As an inspection Team Chief, plan, organize and execute one additional SUI since earning the Senior rating.',
      'Help prepare your wing for its upcoming Compliance Inspection (CI): staff briefing on the CI process; a plan of action for CI readiness; and monthly meetings with wing staff to track progress.',
      'Create and execute a post-inspection plan of action to ensure CI discrepancies are closed in a timely manner.',
      'Prepare a plan for completing a higher level review of a complaint. This may be simulated.',
      'Prepare and present an educational session on the IG Complaint Resolution Program at a wing staff meeting or wing conference.',
      'Submit graded and critiqued work products as requested.']),
    ('Academic Requirements', [
      'Complete all prerequisite courses and graduate from the CAP Inspector General College.']),
    ('Service Requirements', [
      'Participate as a team chief in two graded inspections. (The one team chief inspection required for the senior rating may count toward the master rating.)',
      'Demonstrate the ability to manage a wing’s IG program using process improvement tools such as Plan-Do-Check-Act (PDCA) and the 8-Step Problem Solving Process.',
      'Successfully complete the handling of a CAP complaint from start to finish, including the production of at least one Report of Investigation.',
      'Successfully complete two complaint analyses, in addition to the two previously completed for Technician and Senior ratings.',
      'Successfully complete a Reprisal Evaluation Worksheet for a complaint.',
      'Successfully complete a Frivolous Complaint Evaluation Worksheet for a complaint.',
      'Demonstrate the ability to manage complaint resolution documents in ECIM, in addition to the work performed for the Technician and Senior ratings.',
      'Be evaluated by a master IG at region or national level.',
      'Serve as a wing and/or region IG or on the IG staff at national level for more than 2 years; or upon recommendation by a wing or region IG an assistant who has served for a period of more than 2 years may apply for a master rating.',
      'Have prior or current wing/region commander experience, or wing staff director/region Deputy Chief of Staff position.',
      'Have been an active senior member of CAP for at least 7 years.'])])]))

for cfg, levels in TRACKS:
    write_track(cfg, levels, [])

// Fictional demo accounts and the eight sample reports carried over from Assignments 1 and 2.
export const users = [
  { username: 'ayesha', password: 'ayesha123', role: 'student' },
  { username: 'bilal', password: 'bilal123', role: 'student' },
  { username: 'sara', password: 'sara123', role: 'student' },
  { username: 'staff', password: 'staff123', role: 'staff' },
  { username: 'admin', password: 'admin123', role: 'admin' },
];

export const reports = [
  { owner: 'ayesha', category: 'Lighting', location: 'Parking lot B', date: '2026-10-02', severity: 'Medium',
    description: 'Two lamp posts near the east entrance have been off for a week.', status: 'In review',
    notes: [{ body: 'Work order sent to facilities.', at: '2026-10-03T09:10:00+05:00' }] },
  { owner: 'bilal', category: 'Theft', location: 'Library, ground floor', date: '2026-10-05', severity: 'Medium',
    description: 'A backpack left at a study desk was gone after a 10 minute break.', status: 'New', notes: [] },
  { owner: 'sara', category: 'Facilities hazard', location: 'Block C stairwell', date: '2026-10-07', severity: 'High',
    description: 'A handrail is loose on the second landing and moves when pulled.', status: 'In review',
    notes: [{ body: 'Area coned off. Repair booked.', at: '2026-10-07T14:30:00+05:00' }] },
  { owner: 'ayesha', category: 'Harassment', location: 'Cafeteria entrance', date: '2026-10-09', severity: 'High',
    description: 'A group repeatedly made unwanted comments toward people queuing at lunch.', status: 'New', notes: [] },
  { owner: 'bilal', category: 'Medical', location: 'Sports ground', date: '2026-10-12', severity: 'High',
    description: 'A player fainted and there was no first aid kit at the pavilion.', status: 'Resolved',
    notes: [{ body: 'Kit placed at pavilion. Checked.', at: '2026-10-13T11:00:00+05:00' }] },
  { owner: 'sara', category: 'Lighting', location: 'Hostel path', date: '2026-10-15', severity: 'Low',
    description: 'The path between the hostel and main gate is very dark after 8 pm.', status: 'New', notes: [] },
  { owner: 'ayesha', category: 'Facilities hazard', location: 'Lab 3', date: '2026-10-18', severity: 'Medium',
    description: 'A water leak near a power strip under the third bench.', status: 'Resolved',
    notes: [{ body: 'Pipe fixed, strip replaced.', at: '2026-10-19T16:45:00+05:00' }] },
  { owner: 'bilal', category: 'Other', location: 'Bus stop', date: '2026-10-21', severity: 'Low',
    description: 'The shelter roof has a gap and rain lands directly on the bench.', status: 'New', notes: [] },
];

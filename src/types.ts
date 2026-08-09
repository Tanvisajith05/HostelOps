export interface User {
  id: number;
  usn: string;
  username: string;
  role: 'student' | 'admin';
  full_name: string;
  email?: string;
  phone?: string;
}

export interface JoinedStudent {
  id: number;
  usn: string;
  full_name: string;
  joined_at: string;
}

export interface Complaint {
  id: number;
  student_id: number;
  usn: string;
  student_name: string;
  category: string;
  description: string;
  room_number: string;
  block: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'under-review' | 'in-progress' | 'resolved' | 'rejected';
  assigned_staff?: string;
  created_at: string;
  joined_count: number;
  joined_students?: JoinedStudent[];
  is_joined_by_user?: boolean;
}

export interface ComplaintHistory {
  id: number;
  complaint_id: number;
  status: string;
  comment?: string;
  assigned_staff?: string;
  admin_name: string;
  changed_at: string;
}

export type ComplaintCategory = 'Electrical' | 'Plumbing' | 'Carpentry' | 'Internet' | 'Cleaning' | 'Sanitation' | 'Other';

export const MAINTENANCE_STAFF = [
  'Unassigned',
  'Chandran (Electrician)',
  'aliyan (Plumber)',
  'Rajesh (Carpenter)',
  'Samu kutty (IT & Wi-Fi)',
  'george (Cleaning & Sanitation)',
  'David Le (General Maintenance)'
];

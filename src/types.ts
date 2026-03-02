export interface User {
  id: number;
  username: string;
  role: 'student' | 'admin';
  full_name?: string;
  email?: string;
  phone?: string;
}

export interface Complaint {
  id: number;
  student_id: number;
  student_name?: string;
  category: string;
  description: string;
  room_number: string;
  block: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in-progress' | 'resolved' | 'rejected';
  created_at: string;
}

export interface ComplaintHistory {
  id: number;
  complaint_id: number;
  status: string;
  comment?: string;
  admin_name: string;
  changed_at: string;
}

export type ComplaintCategory = 'Electrical' | 'Plumbing' | 'Carpentry' | 'Internet' | 'Cleaning' | 'Other';

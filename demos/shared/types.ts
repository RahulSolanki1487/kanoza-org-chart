// Fictitious demo data. Column names deliberately differ from the chart's field names,
// so the demos exercise the `fields` mapping.
export interface DemoRow {
  emp_id: string;
  manager_id: string | null;
  dotted_manager_ids: string;
  position_type: 'person' | 'vacant' | 'assistant';
  full_name: string;
  job_title: string;
  department: string;
  photo_url: string;
  /** Direct reports, vacancies included, assistants excluded. */
  child_count: number;
  employee_code: string;
  email: string;
  phone: string;
  location: string;
  joining_date: string;
}

export const demoFields = {
  id: 'emp_id',
  parentId: 'manager_id',
  dottedParentIds: 'dotted_manager_ids',
  type: 'position_type',
  name: 'full_name',
  title: 'job_title',
  department: 'department',
  photo: 'photo_url',
  childCount: 'child_count',
  employeeId: 'employee_code',
  email: 'email',
  phone: 'phone',
  location: 'location',
  joiningDate: 'joining_date',
};
